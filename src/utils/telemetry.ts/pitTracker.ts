// Ported from gt7-telemetry-server's src/pit-tracker.ts, for the one car this
// phone is connected to (the server version keeps one state per driver).
//
// GT7 doesn't report pit lane status, so it's inferred from the game taking
// over the car. On pit entry the speed snaps, within one packet, to a fixed
// value while the game plays the pit animation:
//   - "stop": 0 km/h (most tracks)
//   - "roll": a round 30/40/50/60/70/80 km/h (tracks with a full pit animation)
// A stop is judged on speed alone: the gear usually drops to 1st too, but not
// always on the same packet. A roll also needs 2nd gear, which keeps a car
// that just happens to hold a round speed after a knock from counting.
// The snap is what gives it away: no car can lose or gain that much speed
// between two packets, which separates it from a car stopped after a spin or
// taking a corner at 50. The stop is over once the driver has the car back,
// which shows as speed above the 80 km/h pit limit.
// Nothing is detected before the start (lap 0): a rolling start also holds the
// car at 80 km/h after a snap. A restart (lap count going back) resets the
// tracker to no stops.

const KMH = 1 / 3.6; // telemetry speed is m/s

// A speed change between consecutive packets steeper than this (~10 g) is a
// snap, not driving. At the ~24 Hz packet rate that's a ~15 km/h jump.
const SNAP_MIN_ACCEL = 100; // m/s²
// Packets further apart than this aren't compared (dropped frames, reconnect).
const SNAP_MAX_GAP_MS = 250;
// The value doesn't always land in one packet: on a "stop" the speed reads
// ~0.1–0.3 km/h and settles to 0 over ~0.5 s. The signature may start this
// long after the snap.
const SNAP_GRACE_MS = 300;
// Once started, the signature must hold this long to count as a pit entry.
const ENTRY_CONFIRM_MS = 500;

const STOP_MAX_KMH = 1;
// Full-animation speeds, always in 2nd gear. Each band runs from 1 km/h below
// to 2 above (a 50 roll reads 50/51 km/h).
const ROLL_GEAR = 2;
const ROLL_TARGETS_KMH = [30, 40, 50, 60, 70, 80];
const ROLL_BELOW_KMH = 1;
const ROLL_ABOVE_KMH = 2;

// Speed must stay above this for EXIT_HOLD_MS to count as leaving the pit.
// An 80 roll sits in 79–82 km/h, so after one the bar is the band's top.
const PIT_EXIT_KMH = 80;
const EXIT_HOLD_MS = 500;

/** The speed the game holds the car at, in km/h: 0 for a stop, else the roll target. */
type Signature = number;

function signature(speed: number, gear: number): Signature | null {
  const kmh = speed / KMH;
  if (kmh <= STOP_MAX_KMH) return 0;
  if (gear !== ROLL_GEAR) return null;
  for (const target of ROLL_TARGETS_KMH) {
    if (kmh >= target - ROLL_BELOW_KMH && kmh <= target + ROLL_ABOVE_KMH) return target;
  }
  return null;
}

export class PitTracker {
  inPit = false;
  /** Counted on entry. */
  pitStops = 0;
  /** ms, when the snap happened (not when it was confirmed). */
  private enteredAt = 0;
  /** Duration of the most recent completed stop. */
  private lastPitMs = 0;
  private prevSpeed: number | null = null;
  private prevAt = 0;
  private prevLapCount: number | null = null;
  /** Last packet whose speed change was a snap. */
  private snapAt: number | null = null;
  private candidate: { sig: Signature; since: number } | null = null;
  /** m/s, set on entry. */
  private exitSpeed = PIT_EXIT_KMH * KMH;
  private fastSince: number | null = null;

  reset() {
    this.inPit = false;
    this.pitStops = 0;
    this.enteredAt = 0;
    this.lastPitMs = 0;
    this.prevSpeed = null;
    this.prevAt = 0;
    this.prevLapCount = null;
    this.snapAt = null;
    this.candidate = null;
    this.exitSpeed = PIT_EXIT_KMH * KMH;
    this.fastSince = null;
  }

  private isSnap(speed: number, nowMs: number): boolean {
    if (this.prevSpeed === null) return false;
    const dtMs = nowMs - this.prevAt;
    if (dtMs <= 0 || dtMs > SNAP_MAX_GAP_MS) return false;
    return Math.abs(speed - this.prevSpeed) / (dtMs / 1000) >= SNAP_MIN_ACCEL;
  }

  /**
   * Feed every on-track packet, in order.
   * @param speed    m/s
   * @param gear     current gear (low nibble of the gears byte)
   * @param lapCount the packet's lapCount (0 before the start)
   * @param nowMs    monotonic clock in ms (performance.now())
   */
  feed(speed: number, gear: number, lapCount: number, nowMs: number): void {
    if (this.prevLapCount !== null && lapCount < this.prevLapCount) {
      this.reset(); // race restarted
    }
    this.prevLapCount = lapCount;

    if (lapCount < 1) {
      this.candidate = null;
      this.snapAt = null;
    } else if (!this.inPit) {
      if (this.isSnap(speed, nowMs)) this.snapAt = nowMs;
      const sig = signature(speed, gear);
      if (this.candidate && this.candidate.sig !== sig) this.candidate = null;
      if (!this.candidate && sig !== null && this.snapAt !== null && nowMs - this.snapAt <= SNAP_GRACE_MS) {
        // Timed from the snap: that's when the game took the car.
        this.candidate = { sig, since: this.snapAt };
      }
      if (this.candidate && nowMs - this.candidate.since >= ENTRY_CONFIRM_MS) {
        this.inPit = true;
        this.pitStops++;
        this.enteredAt = this.candidate.since;
        this.exitSpeed = Math.max(PIT_EXIT_KMH, this.candidate.sig + ROLL_ABOVE_KMH) * KMH;
        this.candidate = null;
        this.snapAt = null;
        this.fastSince = null;
      }
    } else if (speed > this.exitSpeed) {
      this.fastSince ??= nowMs;
      if (nowMs - this.fastSince >= EXIT_HOLD_MS) {
        this.inPit = false;
        // The stop ended when the car first went over the limit, not 0.5 s later.
        this.lastPitMs = this.fastSince - this.enteredAt;
        this.fastSince = null;
      }
    } else {
      this.fastSince = null;
    }

    this.prevSpeed = speed;
    this.prevAt = nowMs;
  }

  /**
   * Time in the pit: elapsed so far while in the pit, otherwise the duration
   * of the last completed stop (0 if none). Same clock as feed()'s nowMs.
   */
  pitTimeMs(nowMs: number): number {
    if (!this.inPit) return this.lastPitMs;
    // Freeze while the exit is being confirmed, so it doesn't jump back on exit.
    return Math.max(0, (this.fastSince ?? nowMs) - this.enteredAt);
  }
}
