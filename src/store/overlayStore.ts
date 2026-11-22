import { RosterEntry } from "@/service/getSession";
import { create } from "zustand";

// Live race state for everyone in the session, read from the server's
// `/overlay` WebSocket (the same feed the broadcast overlay uses). Only the
// bits the map needs are kept: who is where, and in which order.

export type OverlayConnectionStatus = "idle" | "connecting" | "connected" | "reconnecting";

export type SessionMode = "race" | "qualifying" | "practice";

/**
 * Where the standings order comes from, picked on the overlay control page:
 * "game" = the positions each driver's game reports (`standingsV2`),
 * "inferred" = the server's own `raceState.order`.
 */
export type StandingsSource = "game" | "inferred";
const DEFAULT_STANDINGS_SOURCE: StandingsSource = "game";

/** Where one driver is on track, as the server last reported them. */
export interface OverlayCar {
  id: number;
  /** World XZ, same space as local telemetry; null until they send a packet on track. */
  position: [number, number] | null;
  /** World Y (height); null whenever `position` is. */
  elevation: number | null;
  /**
   * When the server got this driver's latest packet, in the server's clock
   * (ms). Cars are sampled at different moments, so this lines them up.
   */
  sampledAt: number | null;
  /** m/s, from the same packet as `position`; null with it. */
  speed: number | null;
}

/** One row of the standings snapshot. */
export interface OverlayStanding {
  /** Driver ID; negative (-rank) for an unknown-driver row, so it never matches a real driver. */
  id: number;
  /** 1-based place in the standings order (see StandingsSource). */
  rank: number;
  /**
   * A place the game counts but no connected driver reports (game order
   * only): no name, no gaps, just holds the place so the ranks after it are right.
   */
  unknown: boolean;
  /** False while the driver's telemetry link is down; true for unknown rows. */
  connected: boolean;
  /**
   * Seconds behind the leader and the car ahead: on track in a race, on best
   * lap otherwise. Null for the leader, for drivers outside the order, behind
   * an unknown row (for the car ahead), and while the server has nothing to
   * compare yet.
   */
  toLeader: number | null;
  toAhead: number | null;
  /**
   * The game-order gap to the car ahead as the server labels it ("+2.986",
   * "+1 Lap", "Leader", "--"). Only in game order, since it is measured to the
   * car ahead there; null otherwise and when the server sends none.
   */
  gapText: string | null;
  /** The driver's fastest lap this session (ms), kept across outlaps; null until they set one. */
  bestLapMs: number | null;
}

interface OverlayStore {
  status: OverlayConnectionStatus;
  roster: RosterEntry[];
  /** Track the session runs on; matches the ids in TRACKS. */
  trackId: string | null;
  mode: SessionMode | null;
  /** Live car positions, up to 20 Hz (every frame from a 20 Hz server). */
  cars: OverlayCar[];
  /** When the frame `cars` came from arrived, in our clock (ms); 0 before any. */
  receivedAt: number;
  /**
   * Places and gaps, leader first, refreshed once a second so two drivers
   * swapping back and forth don't keep reshuffling the leaderboard.
   */
  standings: OverlayStanding[];
  connect: (url: string) => void;
  disconnect: () => void;
}

/** Wire shapes, trimmed to the fields read here. */
interface RosterMessage {
  type: "roster";
  session?: { id: string | number } | null;
  roster: RosterEntry[];
}

/** One row of the server's game-reported standings. */
interface StandingsV2Row {
  /** null for an unknown-driver row. */
  driverId: string | null;
  position: number;
  gapText: string;
}

interface StateMessage {
  type: "state";
  raceState: { mode: SessionMode; trackId: string | null; order: number[] };
  drivers: Record<
    string,
    {
      connected: boolean;
      /** Server clock (ms) of the driver's latest packet. */
      lastSeen?: number;
      telemetry: { position: [number, number, number]; speed?: number; bestLaptime?: number } | null;
      derived: { gapToLeader: number; gapToAhead: number };
    }
  >;
  /** Optional until every server sends them. */
  overlayState?: { standings?: { source?: StandingsSource } };
  standingsV2?: StandingsV2Row[];
}

/**
 * State frames are published at most this often (20 Hz, the server's broadcast
 * rate), always the newest: a frame arriving sooner waits for the remainder,
 * and is replaced by any newer one that comes in meanwhile, unparsed. A
 * slightly early frame is delayed a few ms rather than dropped; a faster
 * server is thinned out, and after a choppy patch, when delayed frames arrive
 * in a burst, the latest of them is shown rather than the first.
 */
const PUBLISH_INTERVAL_MS = 50;
/** Standings are republished at most this often, independent of positions. */
const STANDINGS_INTERVAL_MS = 1000;
/** JSON.stringify keeps key order, so every state frame starts like this. */
const STATE_PREFIX = '{"type":"state"';

/** Reconnect backoff: 1s, 2s, 4s, … capped at RECONNECT_MAX_MS. */
const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 10000;

let target: string | null = null;
let ws: WebSocket | null = null;
let retryAttempt = 0;
let retryHandle: ReturnType<typeof setTimeout> | null = null;
let lastStateAt = 0;
let lastStandingsAt = 0;
/** Newest state frame not yet published, raw, and when it arrived. */
let pendingState: string | null = null;
let pendingStateAt = 0;
let stateHandle: ReturnType<typeof setTimeout> | null = null;
/** Session the roster last named; with the mode, scopes `bestLaps`. */
let sessionId: string | number | null = null;
/** Each driver's fastest lap (ms) under `bestLapsKey`, since GT7 resets bestLaptime on a new outlap. */
let bestLaps = new Map<number, number>();
let bestLapsKey = "";

function clearPendingState() {
  if (stateHandle) clearTimeout(stateHandle);
  stateHandle = null;
  pendingState = null;
}

function clearRetryTimer() {
  if (retryHandle) {
    clearTimeout(retryHandle);
    retryHandle = null;
  }
}

function detach(socket: WebSocket) {
  socket.onopen = null;
  socket.onmessage = null;
  socket.onerror = null;
  socket.onclose = null;
  socket.close();
}

/** The server sends 0 where it has no gap; only a positive one is real. */
const gapOrNull = (ranked: boolean, gap: number | undefined) => (ranked && gap && gap > 0 ? gap : null);

/** A place in the base order: a driver ID, or null for an unknown-driver row. */
type Slot = number | null;

/**
 * The ordered places (leader first) for the chosen source, as the broadcast
 * overlay does it: the game's standings, where the server already seats
 * drivers at their reported positions and fills the gaps with unknown rows,
 * or the server-inferred race order. Game order falls back to the inferred
 * one while the server has no game standings yet.
 */
function baseOrder(msg: StateMessage, source: StandingsSource): Slot[] {
  const v2 = msg.standingsV2 ?? [];
  if (source === "inferred" || v2.length === 0) return msg.raceState.order;
  return [...v2].sort((a, b) => a.position - b.position).map((r) => (r.driverId === null ? null : Number(r.driverId)));
}

/** Base order, then anyone it leaves out; a row's rank is its place in this list. */
function rankedIds(msg: StateMessage, order: Slot[]): Slot[] {
  return [...order, ...Object.keys(msg.drivers).map(Number).filter((id) => !order.includes(id))];
}

/** Folds this frame's best laps into the session bests, starting over on a new session or mode. */
function updateBestLaps(msg: StateMessage) {
  const key = `${sessionId}:${msg.raceState.mode}`;
  if (key !== bestLapsKey) {
    bestLapsKey = key;
    bestLaps = new Map();
  }
  for (const [id, d] of Object.entries(msg.drivers)) {
    const best = d.telemetry?.bestLaptime ?? 0;
    const kept = bestLaps.get(Number(id));
    if (best > 0 && (kept === undefined || best < kept)) bestLaps.set(Number(id), best);
  }
}

function toCars(msg: StateMessage): OverlayCar[] {
  return Object.entries(msg.drivers).map(([id, d]) => {
    const p = d.telemetry?.position;
    // All-zero position is what GT7 sends outside of a session.
    const onTrack = p && !(p[0] === 0 && p[1] === 0 && p[2] === 0);
    return {
      id: Number(id),
      position: onTrack ? [p[0], p[2]] : null,
      elevation: onTrack ? p[1] : null,
      sampledAt: onTrack ? (d.lastSeen ?? null) : null,
      speed: onTrack ? (d.telemetry?.speed ?? null) : null,
    };
  });
}

/**
 * Same as the broadcast overlay's standings: base order for the chosen
 * source, then everyone it leaves out. Drivers with no state entry are
 * skipped, and only drivers behind the leader and in the base order get a gap.
 */
function toStandings(msg: StateMessage): OverlayStanding[] {
  const source = msg.overlayState?.standings?.source ?? DEFAULT_STANDINGS_SOURCE;
  const order = baseOrder(msg, source);
  // baseOrder hands back raceState.order itself unless it built a game order.
  const gameOrder = order !== msg.raceState.order;
  const gapTexts = new Map(
    gameOrder ? (msg.standingsV2 ?? []).flatMap((r) => (r.driverId === null ? [] : [[Number(r.driverId), r.gapText] as const])) : [],
  );
  updateBestLaps(msg);
  return rankedIds(msg, order).flatMap((id, i): OverlayStanding[] => {
    const rank = i + 1;
    if (id === null) {
      return [
        { id: -rank, rank, unknown: true, connected: true, toLeader: null, toAhead: null, gapText: null, bestLapMs: null },
      ];
    }
    const d = msg.drivers[id];
    if (!d) return [];
    const ranked = i > 0 && i < order.length;
    // The server's derived gap is to the car ahead in its inferred order, not
    // the unknown car ahead here.
    const aheadUnknown = i > 0 && order[i - 1] === null;
    return [
      {
        id,
        rank,
        unknown: false,
        connected: d.connected,
        toLeader: gapOrNull(ranked, d.derived?.gapToLeader),
        toAhead: aheadUnknown ? null : gapOrNull(ranked, d.derived?.gapToAhead),
        gapText: gapTexts.get(id) ?? null,
        bestLapMs: bestLaps.get(id) ?? null,
      },
    ];
  });
}

export const useOverlayStore = create<OverlayStore>()((set) => {
  /** Parses and publishes the newest pending state frame. */
  const publishState = () => {
    stateHandle = null;
    const data = pendingState;
    const receivedAt = pendingStateAt;
    pendingState = null;
    if (!data) return;
    let msg: StateMessage;
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }
    const now = Date.now();
    lastStateAt = now;
    const standingsDue = now - lastStandingsAt >= STANDINGS_INTERVAL_MS;
    if (standingsDue) lastStandingsAt = now;
    set({
      trackId: msg.raceState.trackId,
      mode: msg.raceState.mode,
      cars: toCars(msg),
      receivedAt,
      ...(standingsDue ? { standings: toStandings(msg) } : null),
    });
  };

  const open = () => {
    if (!target) return;
    const socket = new WebSocket(target);
    ws = socket;

    socket.onopen = () => {
      retryAttempt = 0;
      set({ status: "connected" });
    };

    socket.onmessage = (e: WebSocketMessageEvent) => {
      if (typeof e.data !== "string") return;
      if (e.data.startsWith(STATE_PREFIX)) {
        pendingState = e.data;
        pendingStateAt = Date.now();
        stateHandle ??= setTimeout(publishState, Math.max(0, PUBLISH_INTERVAL_MS - (Date.now() - lastStateAt)));
        return;
      }
      let msg: RosterMessage | StateMessage;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (msg.type === "roster") {
        sessionId = msg.session?.id ?? null;
        set({ roster: msg.roster });
      }
    };

    // RN usually fires onerror then onclose; whichever comes first handles
    // the drop and detaches the socket so the other is a no-op.
    socket.onerror = () => onDrop(socket);
    socket.onclose = () => onDrop(socket);
  };

  const onDrop = (socket: WebSocket) => {
    if (ws !== socket) return;
    detach(socket);
    ws = null;
    if (!target) {
      set({ status: "idle" });
      return;
    }
    const delay = Math.min(RECONNECT_BASE_MS * 2 ** retryAttempt, RECONNECT_MAX_MS);
    retryAttempt += 1;
    set({ status: "reconnecting" });
    retryHandle = setTimeout(() => {
      retryHandle = null;
      open();
    }, delay);
  };

  return {
    status: "idle",
    roster: [],
    trackId: null,
    mode: null,
    cars: [],
    receivedAt: 0,
    standings: [],

    connect: (url) => {
      const sameTarget = target === url;
      target = url;
      if (sameTarget && ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        return;
      }
      if (ws) detach(ws);
      ws = null;
      clearPendingState();
      // An explicit connect (e.g. app back in the foreground) skips any
      // pending backoff and tries right away.
      clearRetryTimer();
      retryAttempt = 0;
      set({ status: "connecting" });
      open();
    },

    disconnect: () => {
      target = null;
      clearRetryTimer();
      retryAttempt = 0;
      // Handlers are detached first so the close isn't treated as a drop.
      if (ws) detach(ws);
      ws = null;
      clearPendingState();
      lastStateAt = 0;
      lastStandingsAt = 0;
      sessionId = null;
      bestLaps = new Map();
      bestLapsKey = "";
      set({ status: "idle", roster: [], trackId: null, mode: null, cars: [], receivedAt: 0, standings: [] });
    },
  };
});
