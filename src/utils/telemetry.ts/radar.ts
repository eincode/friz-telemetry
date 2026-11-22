import type { OverlayCar } from "@/store/overlayStore";

// Proximity radar: other cars placed relative to ours, in our car's frame
// (forward up, right to the right), and each quarter of the radar graded by
// how close the nearest car in it is.
//
// The radar is split into four sectors around the car. The sides are wider
// than front and back: a car alongside matters over a broad arc, from just
// off our rear wheel to just off our front one.
//
// Smoothing. Positions come from the server at ~20 Hz, and each car's sample
// is a different age: the server broadcasts the latest packet it holds for
// each driver, 0–50 ms old, which at race speed is metres of jitter between
// cars. So every car keeps a track (its last sample, the server time it
// arrived, and a velocity), and each display frame moves every car, ours
// included, forward to the same moment. What is left (network jitter on the
// arrival times) is eased out over a few tens of ms.
//
// The helpers marked 'worklet' run on the UI thread, once per display frame.

export type RadarSector = "front" | "right" | "back" | "left";
export type RadarLevel = "clear" | "warn" | "danger";

/** Half the angle the front (and back) sector covers, in degrees; each side gets the rest. */
export const FRONT_HALF_ANGLE = 30;
/** Cars further than this, in metres, are off the radar. */
export const RADAR_RANGE_M = 30;
/** Cars more than this far above or below us (a bridge crossing) are ignored, in metres. */
export const MAX_ELEVATION_DIFF_M = 8;
/** A track with no new sample for this long is dropped from the radar (pits, menu, link down), ms. */
export const STALE_MS = 1000;
/** Furthest a sample is moved forward in time, ms; beyond it the car is held. */
const MAX_PREDICT_MS = 300;
/** Time constant for easing out what prediction leaves over, ms. */
export const EASE_MS = 70;
/** Distance past a threshold a car must go before its level drops back, in metres. */
const LEVEL_HYSTERESIS_M = 1;
/** Angle past a sector boundary a car must go before it changes sector, in degrees. */
const SECTOR_HYSTERESIS_DEG = 5;
/** Below this movement between samples (m), the direction of travel is noise. */
const MIN_STEP_M = 0.05;

/**
 * Centre-to-centre distance, in metres, at which a car turns its sector
 * yellow / red. A car is ~4.5 m long and ~2 m wide, so a car alongside sits
 * far closer centre to centre than one nose-to-tail; the sides use tighter
 * thresholds.
 */
const THRESHOLDS: Record<RadarSector, { warn: number; danger: number }> = {
  front: { warn: 15, danger: 7.5 },
  back: { warn: 15, danger: 7.5 },
  left: { warn: 8, danger: 4.5 },
  right: { warn: 8, danger: 4.5 },
};

export const CLEAR_LEVELS: Record<RadarSector, RadarLevel> = {
  front: "clear",
  right: "clear",
  back: "clear",
  left: "clear",
};

/** One car's last sample, in world XZ, timed on the server clock (ms). */
export interface CarTrack {
  id: number;
  t: number;
  x: number;
  z: number;
  /** World Y, for the bridge check. */
  y: number;
  /** World velocity, m/s. */
  vx: number;
  vz: number;
}

/** Turns each car's samples into tracks, and keeps the server clock in step with ours. */
export class RadarTracker {
  private tracks = new Map<number, CarTrack>();
  /**
   * Our clock minus the server's, plus the quickest a frame has come
   * through: `Date.now() - offset` is the server time "now" as close as we
   * can tell. Null until a frame carries server times.
   */
  offset: number | null = null;

  feed(cars: OverlayCar[], receivedAt: number): CarTrack[] {
    let newest = -Infinity;
    for (const c of cars) if (c.sampledAt !== null && c.sampledAt > newest) newest = c.sampledAt;
    if (newest > -Infinity) {
      // Lowest arrival delay seen; frames held up on the way (network, a
      // busy JS thread) read longer and are ignored, but it creeps up
      // slowly so a lasting change of route or clock drift is followed.
      const sample = receivedAt - newest;
      if (this.offset === null || sample < this.offset) this.offset = sample;
      else this.offset += (sample - this.offset) * 0.01;
    }

    const next = new Map<number, CarTrack>();
    for (const c of cars) {
      if (!c.position) continue;
      const prev = this.tracks.get(c.id);
      // A server without per-driver times: fall back to when the frame came in.
      const t = c.sampledAt ?? receivedAt - (this.offset ?? 0);
      if (prev && prev.t === t) {
        // Same packet as last frame: the server had nothing newer.
        next.set(c.id, prev);
        continue;
      }
      const [x, z] = c.position;
      let vx = 0;
      let vz = 0;
      const dt = prev ? (t - prev.t) / 1000 : 0;
      if (prev && dt > 0 && dt <= 1) {
        const dx = x - prev.x;
        const dz = z - prev.z;
        const step = Math.hypot(dx, dz);
        if (c.speed === null) {
          vx = dx / dt;
          vz = dz / dt;
        } else if (step > MIN_STEP_M) {
          // Direction from the positions, size from the packet's own speed:
          // the arrival times jitter, so distance over time would too.
          vx = (dx / step) * c.speed;
          vz = (dz / step) * c.speed;
        } else {
          const prevSpeed = Math.hypot(prev.vx, prev.vz);
          if (prevSpeed > 0) {
            vx = (prev.vx / prevSpeed) * c.speed;
            vz = (prev.vz / prevSpeed) * c.speed;
          }
        }
      }
      next.set(c.id, { id: c.id, t, x, z, y: c.elevation ?? 0, vx, vz });
    }
    this.tracks = next;
    return [...next.values()];
  }
}

/** Where a track's car is at server time `now`. */
export function predict(track: CarTrack, now: number): [number, number] {
  "worklet";
  const ahead = Math.min(Math.max(now - track.t, 0), MAX_PREDICT_MS) / 1000;
  return [track.x + track.vx * ahead, track.z + track.vz * ahead];
}

/** Is `angle` (degrees clockwise from straight ahead, in [-180, 180]) in `sector`, widened by `margin`? */
function inSector(angle: number, sector: RadarSector, margin: number): boolean {
  "worklet";
  const a = Math.abs(angle);
  switch (sector) {
    case "front":
      return a <= FRONT_HALF_ANGLE + margin;
    case "back":
      return a >= 180 - FRONT_HALF_ANGLE - margin;
    case "right":
      return angle >= FRONT_HALF_ANGLE - margin && angle <= 180 - FRONT_HALF_ANGLE + margin;
    case "left":
      return -angle >= FRONT_HALF_ANGLE - margin && -angle <= 180 - FRONT_HALF_ANGLE + margin;
  }
}

/**
 * Sector for an angle in degrees, clockwise from straight ahead. A car keeps
 * its previous sector until it is clearly past the boundary, so one sitting
 * right on it doesn't flick between the two.
 */
export function sectorOf(angle: number, prev?: RadarSector): RadarSector {
  "worklet";
  if (prev && inSector(angle, prev, SECTOR_HYSTERESIS_DEG)) return prev;
  const a = Math.abs(angle);
  if (a <= FRONT_HALF_ANGLE) return "front";
  if (a >= 180 - FRONT_HALF_ANGLE) return "back";
  return angle > 0 ? "right" : "left";
}

/**
 * Level for a car `distance` metres away in `sector`. Levels go up at the
 * thresholds but only come back down a little past them, so a car holding
 * station right at one doesn't make the sector flicker.
 */
export function gradeLevel(sector: RadarSector, distance: number, prev: RadarLevel): RadarLevel {
  "worklet";
  const t = THRESHOLDS[sector];
  if (distance <= t.danger || (prev === "danger" && distance <= t.danger + LEVEL_HYSTERESIS_M)) return "danger";
  if (distance <= t.warn || (prev !== "clear" && distance <= t.warn + LEVEL_HYSTERESIS_M)) return "warn";
  return "clear";
}

export function worseLevel(a: RadarLevel, b: RadarLevel): RadarLevel {
  "worklet";
  return a === "danger" || b === "danger" ? "danger" : a === "warn" || b === "warn" ? "warn" : "clear";
}
