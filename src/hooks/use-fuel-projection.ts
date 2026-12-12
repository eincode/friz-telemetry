import { useEffect, useState } from "react";

import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";

/**
 * Re-renders once a second so the countdown keeps moving between recalculations
 * rather than sitting frozen for ten seconds at a time. Kept off the telemetry
 * render path so the clock still runs if the feed stalls.
 */
function useSecondsTick() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** H:MM:SS, dropping the hour when there isn't one. */
export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export interface FuelProjection {
  /** Average % burnt per completed lap, null until a whole lap is logged. */
  lapAverage: number | null;
  /** Laps that average is taken over. */
  laps: number;
  /** % burnt on the last completed lap. */
  lastLap: number | null;
  /** Per-lap estimate from the live burn rate, used until a lap is logged. */
  liveEstimate: number | null;
  /** % per lap: the lap average, else the live estimate. */
  perLap: number | null;
  /** Laps of fuel left at that rate. */
  lapsLeft: number | null;
  /** Time to empty, counting down every second. */
  countdownMs: number | null;
}

/**
 * Fuel projections from the connection store's FuelTracker, shared by the
 * manager page and View 3. Everything is in % of the tank.
 */
export function useFuelProjection({
  fuel,
  lastLapMs,
  bestLapMs,
}: {
  /** Tank level, 0–100. */
  fuel: number;
  lastLapMs: number | null;
  bestLapMs: number | null;
}): FuelProjection {
  // Measured from every packet by the connection store (see FuelTracker), so
  // the figures keep building while the page showing them is not rendered.
  const stats = useConsoleConnectionStore((s) => s.fuelStats);
  const now = useSecondsTick();
  const lapAverage = stats?.perLap ?? null;
  const ratePerMs = stats?.ratePerMs ?? null;
  const sampledFuel = stats?.sampledFuel ?? fuel;
  const sampledAt = stats?.sampledAt ?? now;

  // GT7 reports 0 for "no time set", so fall back to the best lap rather than
  // inventing a reference lap time.
  const refLapMs = lastLapMs || bestLapMs || null;

  // Completed laps are the better measurement; the live rate stands in until
  // one exists, which needs a lap length to convert into a per-lap figure.
  const liveEstimate = ratePerMs != null && refLapMs ? ratePerMs * refLapMs : null;
  const perLap = lapAverage ?? liveEstimate;

  const lapsLeft = perLap && perLap > 0 ? sampledFuel / perLap : null;

  // Time to empty comes straight from the clock-based rate when there is one —
  // it needs no lap length, so it reads out well before the first lap is done.
  const timeLeftMs =
    ratePerMs != null ? sampledFuel / ratePerMs : lapsLeft != null && refLapMs ? lapsLeft * refLapMs : null;

  // The projection is made at sample time, so run it down by however long ago
  // that was — the readout ticks every second and the 10 s recalculation only
  // nudges it back onto the latest burn rate.
  const countdownMs = timeLeftMs != null ? Math.max(0, timeLeftMs - Math.max(0, now - sampledAt)) : null;

  return {
    lapAverage,
    laps: stats?.laps ?? 0,
    lastLap: stats?.lastLap ?? null,
    liveEstimate,
    perLap,
    lapsLeft,
    countdownMs,
  };
}
