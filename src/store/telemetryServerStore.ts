import { create } from "zustand";

import { parseDirectorFrame, useDirectorMessageStore } from "@/store/directorMessageStore";

export type TelemetryServerConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  /** The socket dropped mid-session; a retry is pending or in flight. */
  | "reconnecting"
  | "error";

interface TelemetryServerConnectionState {
  status: TelemetryServerConnectionStatus;
  serverUrl: string | null;
  error: Error | null;
  ws: WebSocket | null;
  /**
   * True while telemetry is actually going out: the socket is open and a
   * packet was sent within the last SENDING_STALE_MS. Flips only on change,
   * so subscribers don't re-render per packet.
   */
  sending: boolean;

  connect: (url: string, authToken?: string) => void;
  disconnect: () => void;
  /**
   * Internal: used by the telemetry bridge to send if open. Against a server
   * that acks, at most ACK_WINDOW frames are in flight; beyond that only the
   * newest frame is held back and sent when an ack makes room.
   */
  sendIfOpen: (data: string | Uint8Array) => void;
}

/** No send for this long and the link counts as idle. */
const SENDING_STALE_MS = 1000;

let lastSentAt = 0;
let staleHandle: ReturnType<typeof setTimeout> | null = null;

function clearStaleTimer() {
  if (staleHandle) {
    clearTimeout(staleHandle);
    staleHandle = null;
  }
}

/**
 * Ack window. RN's WebSocket never updates bufferedAmount, so on a choppy
 * link ws.send just piles frames into TCP and the server gets stale data.
 * Acking servers send a text frame with the count of frames received on the
 * connection ("0" on connect, then one per frame), which lets us cap how
 * many frames are in flight.
 */
/** Frames allowed in flight; covers full 20 Hz up to ~150 ms RTT. */
const ACK_WINDOW = 3;
/** Window full and no ack for this long: the link is wedged, so reconnect
 * (dropping the queued TCP backlog) instead of waiting it out. */
const ACK_STALL_MS = 2000;
/** A held-back frame older than this isn't worth sending once room frees. */
const PENDING_MAX_AGE_MS = 250;

/** False until the first ack, so servers that never ack behave as before. */
let ackMode = false;
let sent = 0;
let acked = 0;
/**
 * Start of the current wait for acks: the last ack, or the send that took the
 * window off empty, whichever is later. Measuring from the last ack alone
 * would flag a stall on the first burst after an idle spell (no packets, so
 * no acks), before any ack could have come back.
 */
let lastAckAt = 0;
/** Newest frame held back while the window is full; newer ones overwrite. */
let pending: { data: string | Uint8Array; at: number } | null = null;

let windowFullCount = 0;
let lastWindowLogAt = 0;

function noteWindowFull() {
  windowFullCount++;
  if (__DEV__ && Date.now() - lastWindowLogAt > 2000) {
    lastWindowLogAt = Date.now();
    console.warn(
      `Telemetry server: ack window full, held back/overwrote ${windowFullCount} frames so far`,
    );
  }
}

/** Reconnect backoff: 1s, 2s, 4s, … capped at RECONNECT_MAX_MS. */
const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 10000;

/** Where to reconnect to; set by connect, cleared by disconnect. */
let target: { url: string; authToken?: string } | null = null;
let retryAttempt = 0;
let retryHandle: ReturnType<typeof setTimeout> | null = null;

function clearRetryTimer() {
  if (retryHandle) {
    clearTimeout(retryHandle);
    retryHandle = null;
  }
}

function detach(ws: WebSocket) {
  ws.onopen = null;
  ws.onerror = null;
  ws.onclose = null;
  ws.onmessage = null;
  ws.close();
}

export const useTelemetryServerStore = create<TelemetryServerConnectionState>(
  (set, get) => {
    /** Opens a socket to `target`; drops are retried until disconnect. */
    const open = () => {
      if (!target) return;
      const { url, authToken } = target;

      // Auth mechanism TBD — for now, append as query param if provided.
      // Swap this out once we know what the real server expects
      // (header-based auth isn't available via the RN WebSocket API,
      // so query param or a post-connect auth message are the likely options).
      const fullUrl = authToken
        ? `${url}/driver${url.includes("?") ? "&" : "?"}token=${encodeURIComponent(authToken)}`
        : url;

      const ws = new WebSocket(fullUrl);

      // Fresh ack accounting per socket; ack mode starts again only once
      // this server acks.
      ackMode = false;
      sent = 0;
      acked = 0;
      lastAckAt = 0;
      pending = null;

      ws.onopen = () => {
        retryAttempt = 0;
        set({ status: "connected", error: null });
      };

      // RN usually fires onerror then onclose; whichever comes first handles
      // the drop and detaches the socket so the other is a no-op.
      ws.onerror = () => onDrop(ws, new Error(`WebSocket error for ${url}`));
      ws.onclose = () => onDrop(ws, null);

      // Text frames: acks (the count of frames the server received, after
      // every packet, so kept cheap) or a JSON race-director message.
      ws.onmessage = (e) => {
        if (get().ws !== ws) return;
        if (typeof e.data !== "string") return;
        if (e.data.charCodeAt(0) === 123 /* "{" */) {
          const message = parseDirectorFrame(e.data);
          if (message) useDirectorMessageStore.getState().push(message);
          return;
        }
        const count = Number(e.data);
        if (!Number.isFinite(count)) return;
        acked = count;
        lastAckAt = Date.now();
        ackMode = true;
        flushPending();
      };

      set({ ws });
    };

    /** Sends a frame and keeps the `sending` flag and its stale timer up. */
    const transmit = (ws: WebSocket, data: string | Uint8Array) => {
      ws.send(data);
      if (sent === acked) lastAckAt = Date.now();
      sent++;
      lastSentAt = Date.now();
      if (!get().sending) set({ sending: true });
      // One pending timer at a time; when it fires early it re-arms for the
      // remainder instead of being reset on every packet.
      if (!staleHandle) {
        const check = () => {
          const idle = Date.now() - lastSentAt;
          if (idle >= SENDING_STALE_MS) {
            staleHandle = null;
            set({ sending: false });
          } else {
            staleHandle = setTimeout(check, SENDING_STALE_MS - idle);
          }
        };
        staleHandle = setTimeout(check, SENDING_STALE_MS);
      }
    };

    /** After an ack: sends the held-back frame if there's room and it's fresh. */
    const flushPending = () => {
      if (!pending) return;
      const ws = get().ws;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      if (sent - acked >= ACK_WINDOW) return;
      const { data, at } = pending;
      pending = null;
      if (Date.now() - at <= PENDING_MAX_AGE_MS) transmit(ws, data);
    };

    const onDrop = (ws: WebSocket, error: Error | null) => {
      if (get().ws !== ws) return;
      detach(ws);
      clearStaleTimer();
      pending = null;
      if (!target) {
        set({ status: "idle", ws: null, sending: false, error });
        return;
      }
      const delay = Math.min(RECONNECT_BASE_MS * 2 ** retryAttempt, RECONNECT_MAX_MS);
      retryAttempt += 1;
      set({ status: "reconnecting", ws: null, sending: false, error });
      retryHandle = setTimeout(() => {
        retryHandle = null;
        open();
      }, delay);
    };

    return {
      status: "idle",
      serverUrl: null,
      error: null,
      ws: null,
      sending: false,

      connect: (url, authToken) => {
        target = { url, authToken };
        const existing = get().ws;
        if (
          existing &&
          (existing.readyState === WebSocket.OPEN ||
            existing.readyState === WebSocket.CONNECTING)
        ) {
          return;
        }
        // An explicit connect (e.g. app back in the foreground) skips any
        // pending backoff and tries right away.
        clearRetryTimer();
        retryAttempt = 0;
        set({ status: "connecting", serverUrl: url, error: null });
        open();
      },

      disconnect: () => {
        target = null;
        clearRetryTimer();
        retryAttempt = 0;
        const ws = get().ws;
        // Handlers are detached first so the close isn't treated as a drop.
        if (ws) detach(ws);
        clearStaleTimer();
        pending = null;
        // Leaving the session: pending director messages no longer apply.
        useDirectorMessageStore.getState().clear();
        set({ status: "idle", ws: null, error: null, sending: false });
      },

      sendIfOpen: (data) => {
        const ws = get().ws;
        // Not open: drop, per the "freshest data or nothing" decision.
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        // Servers that don't ack: send everything, as before.
        if (!ackMode || sent - acked < ACK_WINDOW) {
          transmit(ws, data);
          return;
        }
        // Window full: hold back only the newest frame for the next ack.
        pending = { data, at: Date.now() };
        noteWindowFull();
        if (Date.now() - lastAckAt > ACK_STALL_MS) {
          onDrop(ws, new Error("ack stall"));
        }
      },
    };
  },
);
