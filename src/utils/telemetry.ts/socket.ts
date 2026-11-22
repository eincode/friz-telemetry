import {
  HEARTBEAT_BYTE,
  HEARTBEAT_INTERVAL_MS,
  HEARTBEAT_PORT,
  TELEMETRY_PORT,
} from "@/constants/telemetry";
import { Buffer } from "buffer";
import type { Socket } from "react-native-udp";
import { Platform } from "react-native";
import dgram from "react-native-udp";
import { decryptPacket } from "./decode";
import { parseTelemetry } from "./parse";
import { getBroadcastTargets } from "./subnetBroadcast";
import { GT7Telemetry } from "./types";
import { detectVersion } from "./version";

export type OnTelemetry = (data: GT7Telemetry) => void;
/** The original encrypted datagram, called only for packets that decrypted and parsed. */
export type OnRawTelemetry = (encrypted: Uint8Array) => void;
export type OnError = (err: Error) => void;
export type OnDiscover = (ip: string) => void;

/**
 * How often discovery re-sends its broadcast until the console answers. A
 * single datagram is easily lost, and the console may only join the network
 * (or the phone's hotspot) after discovery starts.
 */
const DISCOVERY_RETRY_MS = 1000;

// Small buffer to let the OS fully release the discovery socket's port
// before the telemetry socket binds to the same port. Native `close()` on
// react-native-udp completes async, and rebinding too eagerly risks a
// transient EADDRINUSE or the OS handing the first telemetry reply to the
// wrong (dying) socket.
const PORT_RELEASE_DELAY_MS = 150;

/**
 * Packets that reach JS later than this after the OS received them are
 * dropped unprocessed. If the JS thread falls behind (slow phone, heavy
 * screen), packets wait in a queue; processing old ones only shows old data
 * and keeps the queue from ever draining, so the lag grows without bound.
 * Skipping them lets it catch up to the live stream right away.
 */
const STALE_PACKET_MS = 100;

let droppedStale = 0;
let lastDropLogAt = 0;

/** True when a packet waited too long to be worth processing. */
function isStale(receivedAt: number | undefined): boolean {
  if (!receivedAt) return false;
  if (Date.now() - receivedAt <= STALE_PACKET_MS) return false;
  droppedStale++;
  if (__DEV__ && Date.now() - lastDropLogAt > 2000) {
    lastDropLogAt = Date.now();
    console.warn(`GT7: JS thread behind, dropped ${droppedStale} stale packets so far`);
  }
  return true;
}

export interface GT7Connection {
  start: () => void;
  getLockedIp: () => string | null;
  close: () => void;
}

function handleIncomingPacket(
  msg: Uint8Array,
  onTelemetry: OnTelemetry,
  onRawTelemetry: OnRawTelemetry,
  onError?: OnError,
) {
  const version = detectVersion(msg.length);
  if (!version) return;

  const plaintext = decryptPacket(msg, version);
  if (!plaintext) return;

  try {
    const telemetry = parseTelemetry(plaintext);
    onTelemetry(telemetry);
    onRawTelemetry(msg);
  } catch (err) {
    onError?.(err instanceof Error ? err : new Error(String(err)));
  }
}

export function startGT7Discovery(
  onTelemetry: OnTelemetry,
  onRawTelemetry: OnRawTelemetry,
  onDiscover?: OnDiscover,
  onError?: OnError,
): GT7Connection {
  let closed = false;
  let startRequested = false;
  let discoveryStarted = false;

  let lockedIp: string | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let discoveryTimer: ReturnType<typeof setInterval> | null = null;

  // Tracked at this outer scope so close() can tear down whichever socket
  // happens to be active, regardless of which phase we're in.
  let discoverySock: Socket | null = null;
  let telemetrySock: Socket | null = null;
  const probeSocks = new Set<Socket>();

  const sendOn = (
    sock: Socket,
    targetIp: string,
    byte: number = HEARTBEAT_BYTE.C,
  ) => {
    if (closed) return;
    const buf = Buffer.from([byte]);
    sock.send(buf, 0, buf.length, HEARTBEAT_PORT, targetIp, (err?: Error) => {
      if (closed) return;
      if (err) console.warn(`GT7 heartbeat send error (${targetIp}):`, err);
    });
  };

  const stopDiscoveryTimer = () => {
    if (discoveryTimer) clearInterval(discoveryTimer);
    discoveryTimer = null;
  };

  // --- Phase 2: telemetry socket — unicast only, NEVER calls setBroadcast.
  // This mirrors the proven-working "hardcoded IP" path exactly.
  const startTelemetrySocket = (ip: string) => {
    if (closed) return;

    const sock: Socket = dgram.createSocket({ type: "udp4" });
    telemetrySock = sock;

    sock.on("error", (err: Error) => {
      if (closed) return;
      onError?.(err);
    });

    sock.on("message", (msg: Uint8Array, rinfo) => {
      if (closed || isStale(rinfo.ts)) return;
      handleIncomingPacket(msg, onTelemetry, onRawTelemetry, onError);
    });

    sock.bind(TELEMETRY_PORT, "0.0.0.0", () => {
      if (closed) return;
      sendOn(sock, ip);
      heartbeatTimer = setInterval(() => {
        if (closed) return;
        sendOn(sock, ip);
      }, HEARTBEAT_INTERVAL_MS);
    });
  };

  // --- Phase 1: discovery. A listener on the telemetry port waits for the
  // console's first packet; it never sends and never enables broadcast.
  // Each heartbeat broadcast goes out on its own throwaway probe socket,
  // because on iOS (GCDAsyncUdpSocket) one failed send — e.g. "no route to
  // host" for 255.255.255.255, or a hotspot subnet that isn't up — closes the
  // whole socket silently. Sharing one socket meant a single bad target took
  // down the socket waiting for the console's reply.
  const runDiscovery = () => {
    if (discoveryStarted || closed) return;
    discoveryStarted = true;

    const listener: Socket = dgram.createSocket({ type: "udp4" });
    discoverySock = listener;
    let discoveryDone = false;

    const closeProbes = () => {
      probeSocks.forEach((probe) => probe.close());
      probeSocks.clear();
    };

    const finishDiscovery = (ip: string, firstPacket: Uint8Array) => {
      if (discoveryDone || closed) return;
      discoveryDone = true;
      stopDiscoveryTimer();
      closeProbes();

      lockedIp = ip;
      onDiscover?.(ip);

      listener.close(() => {
        discoverySock = null;
        if (closed) return;
        // The first reply is already valid telemetry — use it immediately
        // rather than discarding it.
        handleIncomingPacket(firstPacket, onTelemetry, onRawTelemetry, onError);
        setTimeout(() => startTelemetrySocket(ip), PORT_RELEASE_DELAY_MS);
      });
    };

    const onReply = (msg: Uint8Array, rinfo: { address: string }) => {
      if (closed || discoveryDone) return;
      // Only a GT7 telemetry packet identifies the console.
      if (!detectVersion(msg.length)) return;
      finishDiscovery(rinfo.address, msg);
    };

    listener.on("error", (err: Error) => {
      if (closed || discoveryDone) return;
      onError?.(err);
    });
    listener.on("message", onReply);

    /**
     * One heartbeat to one broadcast address, from a fresh socket. It also
     * listens, in case the console answers the sender's port rather than the
     * telemetry port. Its failures only cost this one target.
     */
    const probe = (addr: string) => {
      const sock: Socket = dgram.createSocket({ type: "udp4" });
      probeSocks.add(sock);
      sock.on("error", (err: Error) => {
        if (__DEV__ && !closed && !discoveryDone) console.warn(`GT7 discovery probe (${addr}):`, err);
      });
      sock.on("message", onReply);
      sock.bind(0, "0.0.0.0", () => {
        if (closed || discoveryDone || !probeSocks.has(sock)) return;
        // Android sockets allow broadcast by default, and there setBroadcast
        // must not be called: react-native-udp starts a blocking receive()
        // as soon as the socket is bound, and DatagramSocket.setBroadcast
        // waits on the same lock, i.e. until a packet arrives. A probe never
        // gets one, so the call hangs and holds one of react-native-udp's two
        // worker threads; two of them stall every UDP socket in the app.
        if (Platform.OS !== "android") {
          try {
            sock.setBroadcast(true);
          } catch {
            return;
          }
        }
        sendOn(sock, addr);
      });
    };

    listener.bind(TELEMETRY_PORT, "0.0.0.0", () => {
      if (closed) return;
      // Targets are looked up again each round: interfaces come and go,
      // e.g. a hotspot turned on while discovery is already running.
      const broadcastRound = () => {
        getBroadcastTargets().then((targets) => {
          if (closed || discoveryDone) return;
          closeProbes(); // last round's probes have had their chance
          targets.forEach(probe);
        });
      };
      broadcastRound();
      discoveryTimer = setInterval(broadcastRound, DISCOVERY_RETRY_MS);
    });
  };

  return {
    start: () => {
      if (startRequested) return;
      startRequested = true;
      runDiscovery();
    },
    getLockedIp: () => lockedIp,
    close: () => {
      closed = true;
      stopDiscoveryTimer();
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      probeSocks.forEach((probe) => probe.close());
      probeSocks.clear();
      discoverySock?.close();
      discoverySock = null;
      telemetrySock?.close();
      telemetrySock = null;
    },
  };
}
