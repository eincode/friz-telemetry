import { create } from "zustand";

import type { DirectorLevel } from "@/constants/theme";

/**
 * A race-director message, as the relay sends it over the driver WebSocket:
 * `{"type":"message","message":{id, level, body, sentAt}}`.
 */
export interface DirectorMessage {
  id: string;
  level: DirectorLevel;
  /** 1–200 characters. */
  body: string;
  /** Server clock, Unix ms. */
  sentAt: number;
}

/** Most messages held at once; past this the oldest waiting one is dropped. */
const QUEUE_MAX = 10;
/** Ids remembered after they leave the queue, so a re-sent message isn't shown twice. */
const SEEN_MAX = 50;

const LEVELS: readonly string[] = ["info", "warning", "penalty"] satisfies DirectorLevel[];

/**
 * Parses a driver-socket text frame into a director message, or null if it
 * isn't one. Never throws.
 */
export function parseDirectorFrame(data: string): DirectorMessage | null {
  let frame: unknown;
  try {
    frame = JSON.parse(data);
  } catch {
    return null;
  }
  if (typeof frame !== "object" || frame === null) return null;
  const { type, message } = frame as { type?: unknown; message?: unknown };
  if (type !== "message" || typeof message !== "object" || message === null) return null;
  const { id, level, body, sentAt } = message as Record<string, unknown>;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof level !== "string" || !LEVELS.includes(level)) return null;
  if (typeof body !== "string" || body.length === 0) return null;
  return {
    id,
    level: level as DirectorLevel,
    body,
    sentAt: typeof sentAt === "number" && Number.isFinite(sentAt) ? sentAt : Date.now(),
  };
}

interface DirectorMessageState {
  /** FIFO; `queue[0]` is the message on screen. */
  queue: DirectorMessage[];
  /** Adds a message to the back of the queue; a repeated id is ignored. */
  push: (message: DirectorMessage) => void;
  /** Removes the message with this id (normally the one on screen). */
  dismiss: (id: string) => void;
  clear: () => void;
}

/** Recently seen ids, oldest first (module scope: never rendered). */
let seen: string[] = [];

export const useDirectorMessageStore = create<DirectorMessageState>((set, get) => ({
  queue: [],

  push: (message) => {
    if (seen.includes(message.id)) return;
    seen.push(message.id);
    if (seen.length > SEEN_MAX) seen = seen.slice(-SEEN_MAX);

    const queue = [...get().queue, message];
    // Full: drop the oldest waiting message, never the one on screen.
    if (queue.length > QUEUE_MAX) queue.splice(1, 1);
    set({ queue });
  },

  dismiss: (id) => {
    const { queue } = get();
    if (!queue.some((m) => m.id === id)) return;
    set({ queue: queue.filter((m) => m.id !== id) });
  },

  clear: () => {
    seen = [];
    set({ queue: [] });
  },
}));

/** The message to show now, or null. */
export const selectCurrentDirectorMessage = (s: DirectorMessageState): DirectorMessage | null =>
  s.queue[0] ?? null;
