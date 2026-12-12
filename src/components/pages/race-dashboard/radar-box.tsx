import { Box, smallFigureStyle } from "@/components/pages/race-dashboard/box";
import { ThemedText } from "@/components/themed-text";
import { alpha, DataColor, Glass, Palette, Radius, TABULAR, Type } from "@/constants/theme";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { useOverlayStore } from "@/store/overlayStore";
import { useServerStore } from "@/store/serverStore";
import {
  CarTrack,
  CLEAR_LEVELS,
  EASE_MS,
  FRONT_HALF_ANGLE,
  gradeLevel,
  MAX_ELEVATION_DIFF_M,
  predict,
  RADAR_RANGE_M,
  RadarLevel,
  RadarSector,
  RadarTracker,
  sectorOf,
  STALE_MS,
  worseLevel,
} from "@/utils/telemetry.ts/radar";
import { memo, useEffect, useState } from "react";
import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import Animated, { SharedValue, useAnimatedStyle, useFrameCallback, useSharedValue } from "react-native-reanimated";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

/** Car footprint drawn on the radar, in metres. */
const CAR_LENGTH_M = 4.5;
const CAR_WIDTH_M = 2;
/** Range rings, as fractions of the radar radius. */
const RINGS = [1 / 3, 2 / 3];
/** Shortest gap between two updates of the header readout, ms. */
const STATUS_INTERVAL_MS = 100;

/**
 * Sector and car colours by proximity: neutral when clear, amber (caution)
 * as a car closes in, red once it is alongside — critical, like an
 * overheating tyre.
 */
const SECTOR_FILL: Record<RadarLevel, string> = {
  clear: alpha(Palette.onSurfaceMuted, 0.05),
  warn: alpha(DataColor.proximityWarn, 0.3),
  danger: alpha(DataColor.proximityDanger, 0.42),
};
const CAR_FILL: Record<RadarLevel, string> = {
  clear: DataColor.other,
  warn: DataColor.proximityWarn,
  danger: DataColor.proximityDanger,
};
/** Solid hairlines (no dashes): sector dividers, range rings and the rim. */
const GRID = alpha(Palette.onSurface, 0.1);
const RING = Glass.divider;
const RIM = Glass.card.borderColor;

/**
 * Each sector's arc, in degrees clockwise from straight up (our nose). The
 * sides take what front and back leave over, so they are the wider pair.
 */
const SECTOR_ARCS: Record<RadarSector, [number, number]> = {
  front: [-FRONT_HALF_ANGLE, FRONT_HALF_ANGLE],
  right: [FRONT_HALF_ANGLE, 180 - FRONT_HALF_ANGLE],
  back: [180 - FRONT_HALF_ANGLE, 180 + FRONT_HALF_ANGLE],
  left: [180 + FRONT_HALF_ANGLE, 360 - FRONT_HALF_ANGLE],
};
const SECTORS = Object.keys(SECTOR_ARCS) as RadarSector[];

/** Everything the frame callback needs from the overlay feed. */
interface Feed {
  tracks: CarTrack[];
  /** See RadarTracker.offset. */
  offset: number | null;
  selfId: number | null;
}

/** Our car from local telemetry, for when the server has no sample of it. */
interface LocalSelf {
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  /** Our clock, ms. */
  at: number;
}

/** One other car as drawn this frame. */
interface Drawn {
  /** Eased offset from our car, world XZ, metres. */
  dx: number;
  dz: number;
  /** The same in our car's frame: metres ahead, metres to the right. */
  forward: number;
  right: number;
  sector: RadarSector;
  level: RadarLevel;
  visible: boolean;
}

type Levels = Record<RadarSector, RadarLevel>;

/** Point on a circle, `deg` clockwise from straight up, in screen coords. */
function polar(c: number, r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [c + r * Math.sin(a), c - r * Math.cos(a)];
}

function wedge(c: number, r: number, [from, to]: [number, number]): string {
  const [x0, y0] = polar(c, r, from);
  const [x1, y1] = polar(c, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${c} ${c}L${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z`;
}

/**
 * The static part of the radar: sector fills, rings and dividers. Memoised on
 * the levels, so the SVG only redraws when a sector changes colour, not per
 * frame (on Android every SVG change repaints its whole bitmap).
 */
const RadarBackdrop = memo(function RadarBackdrop({ size, levels }: { size: number; levels: Levels }) {
  const c = size / 2;
  const r = c - 1;
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      {SECTORS.map((s) => (
        <Path key={s} d={wedge(c, r, SECTOR_ARCS[s])} fill={SECTOR_FILL[levels[s]]} />
      ))}
      {SECTORS.map((s) => {
        const [x, y] = polar(c, r, SECTOR_ARCS[s][0]);
        return <Line key={`div-${s}`} x1={c} y1={c} x2={x} y2={y} stroke={GRID} strokeWidth={1} />;
      })}
      {RINGS.map((f) => (
        <Circle key={f} cx={c} cy={c} r={r * f} stroke={RING} strokeWidth={1} fill="none" />
      ))}
      <Circle cx={c} cy={c} r={r} stroke={RIM} strokeWidth={1.5} fill="none" />
    </Svg>
  );
});

const carSize = (pxPerM: number) => ({
  w: Math.max(6, CAR_WIDTH_M * pxPerM),
  h: Math.max(12, CAR_LENGTH_M * pxPerM),
});

/** Another car, moved by the frame callback on the UI thread, never by React. */
function OtherCar({ id, drawn, c, pxPerM }: { id: number; drawn: SharedValue<Record<number, Drawn>>; c: number; pxPerM: number }) {
  const { w, h } = carSize(pxPerM);
  const style = useAnimatedStyle(() => {
    const d = drawn.value[id];
    if (!d || !d.visible) return { opacity: 0 };
    return {
      opacity: 1,
      backgroundColor: CAR_FILL[d.level],
      transform: [{ translateX: c + d.right * pxPerM - w / 2 }, { translateY: c - d.forward * pxPerM - h / 2 }],
    };
  });
  return <Animated.View style={[styles.car, { width: w, height: h }, style]} />;
}

/**
 * Proximity radar for a server session: our car in the middle, nose up, and
 * every other driver within {@link RADAR_RANGE_M} around it. Each sector
 * turns yellow, then red, as the nearest car in it closes in.
 */
export function RadarBox() {
  const [size, setSize] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize(Math.floor(Math.min(width, height)));
  };

  // React state: only what changes rarely. Positions never go through it.
  const [ids, setIds] = useState<number[]>([]);
  const [levels, setLevels] = useState<Levels>(CLEAR_LEVELS);
  const [status, setStatus] = useState("Waiting");

  const feed = useSharedValue<Feed>({ tracks: [], offset: null, selfId: null });
  const local = useSharedValue<LocalSelf | null>(null);
  const heading = useSharedValue(0);
  const drawn = useSharedValue<Record<number, Drawn>>({});
  const shownLevels = useSharedValue<Levels>(CLEAR_LEVELS);
  const shownStatus = useSharedValue({ text: "Waiting", at: 0 });

  // Overlay frames → tracks, outside React.
  useEffect(() => {
    const tracker = new RadarTracker();
    let shownIds = "";
    const push = () => {
      const { cars, receivedAt } = useOverlayStore.getState();
      const selfId = useServerStore.getState().driverId;
      const tracks = tracker.feed(cars, receivedAt);
      feed.value = { tracks, offset: tracker.offset, selfId };
      const others = tracks.filter((t) => t.id !== selfId).map((t) => t.id);
      const key = others.join(",");
      if (key !== shownIds) {
        shownIds = key;
        setIds(others);
      }
    };
    push();
    return useOverlayStore.subscribe((s, prev) => {
      if (s.cars !== prev.cars) push();
    });
  }, [feed]);

  // Heading and our local position, every packet, outside React.
  useEffect(() => {
    const push = () => {
      const { carHeading, telemetry } = useConsoleConnectionStore.getState();
      heading.value = carHeading;
      const p = telemetry?.position;
      const onTrack = p && !(p.x === 0 && p.y === 0 && p.z === 0);
      local.value =
        telemetry && onTrack
          ? { x: p.x, z: p.z, y: p.y, vx: telemetry.worldVelocity.x, vz: telemetry.worldVelocity.z, at: Date.now() }
          : null;
    };
    push();
    return useConsoleConnectionStore.subscribe((s, prev) => {
      if (s.telemetry !== prev.telemetry || s.carHeading !== prev.carHeading) push();
    });
  }, [heading, local]);

  useFrameCallback((frame) => {
    "worklet";
    const now = Date.now();
    const { tracks, offset, selfId } = feed.value;
    const serverNow = now - (offset ?? 0);

    // Us: the server's sample of our car when it has a fresh one, so we carry
    // the same delay as everyone else and the gaps stay true; local otherwise.
    let sx = 0;
    let sz = 0;
    let sy = 0;
    let haveSelf = false;
    for (const t of tracks) {
      if (t.id === selfId && serverNow - t.t < STALE_MS) {
        [sx, sz] = predict(t, serverNow);
        sy = t.y;
        haveSelf = true;
      }
    }
    const l = local.value;
    if (!haveSelf && l && now - l.at < STALE_MS) {
      const ahead = Math.min(now - l.at, 300) / 1000;
      sx = l.x + l.vx * ahead;
      sz = l.z + l.vz * ahead;
      sy = l.y;
      haveSelf = true;
    }

    const cos = Math.cos(heading.value);
    const sin = Math.sin(heading.value);
    const ease = 1 - Math.exp(-(frame.timeSincePreviousFrame ?? 16) / EASE_MS);
    const prev = drawn.value;
    const next: Record<number, Drawn> = {};
    const lv: Levels = { front: "clear", right: "clear", back: "clear", left: "clear" };
    let nearest = Infinity;

    if (haveSelf) {
      for (const t of tracks) {
        if (t.id === selfId || serverNow - t.t >= STALE_MS) continue;
        if (Math.abs(t.y - sy) > MAX_ELEVATION_DIFF_M) continue;
        const [x, z] = predict(t, serverNow);
        const p = prev[t.id];
        // Eased in world axes and turned into our frame after, so the radar
        // turns with us at once; only the leftover jitter is smoothed.
        const dx = p ? p.dx + (x - sx - p.dx) * ease : x - sx;
        const dz = p ? p.dz + (z - sz - p.dz) * ease : z - sz;
        const distance = Math.hypot(dx, dz);
        // Well out of range: dropped, so it snaps in fresh when it returns.
        if (distance > RADAR_RANGE_M * 1.5) continue;
        const forward = dx * cos + dz * sin;
        const right = -dx * sin + dz * cos;
        const sector = sectorOf((Math.atan2(right, forward) * 180) / Math.PI, p?.sector);
        const visible = distance <= RADAR_RANGE_M;
        const level = visible ? gradeLevel(sector, distance, p?.level ?? "clear") : "clear";
        next[t.id] = { dx, dz, forward, right, sector, level, visible };
        if (visible) {
          lv[sector] = worseLevel(lv[sector], level);
          if (distance < nearest) nearest = distance;
        }
      }
    }
    drawn.value = next;

    const shown = shownLevels.value;
    if (lv.front !== shown.front || lv.right !== shown.right || lv.back !== shown.back || lv.left !== shown.left) {
      shownLevels.value = lv;
      scheduleOnRN(setLevels, lv);
    }

    const text = !haveSelf ? "Waiting" : nearest === Infinity ? "Clear" : `Nearest ${nearest.toFixed(1)} m`;
    const st = shownStatus.value;
    if (text !== st.text && now - st.at >= STATUS_INTERVAL_MS) {
      shownStatus.value = { text, at: now };
      scheduleOnRN(setStatus, text);
    }
  });

  const worst = Object.values(levels).reduce(worseLevel, "clear");
  const header = (
    <ThemedText variant="labelMd" style={[styles.status, worst !== "clear" && { color: CAR_FILL[worst] }]}>
      {status}
    </ThemedText>
  );

  const c = size / 2;
  const pxPerM = (c - 1) / RADAR_RANGE_M;
  const self = carSize(pxPerM);

  return (
    <Box label="Radar" right={header} style={styles.box}>
      <View style={styles.canvas} onLayout={onLayout}>
        {size > 0 ? (
          <View style={{ width: size, height: size }}>
            <RadarBackdrop size={size} levels={levels} />
            <View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: c }]} pointerEvents="none">
              {ids.map((id) => (
                <OtherCar key={id} id={id} drawn={drawn} c={c} pxPerM={pxPerM} />
              ))}
              <View
                style={[
                  styles.car,
                  styles.carSelf,
                  { left: c - self.w / 2, top: c - self.h / 2, width: self.w, height: self.h },
                ]}
              />
            </View>
            <ThemedText style={styles.range}>{RADAR_RANGE_M} m</ThemedText>
          </View>
        ) : null}
      </View>
    </Box>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, minHeight: 0 },
  canvas: { flex: 1, minHeight: 0, alignItems: "center", justifyContent: "center" },
  clip: { overflow: "hidden" },
  car: { position: "absolute", left: 0, top: 0, borderRadius: Radius.sm },
  carSelf: { backgroundColor: DataColor.self, borderWidth: 1, borderColor: Palette.onSurface },
  // Fixed width, right-aligned: "Nearest 9.8 m" → "Nearest 12.4 m" never
  // nudges the caption.
  status: { ...smallFigureStyle, color: Palette.onSurfaceMuted, minWidth: 104, textAlign: "right" },
  range: {
    ...Type.labelSm,
    fontVariant: TABULAR,
    position: "absolute",
    right: 0,
    bottom: 0,
    color: Palette.onSurfaceDim,
  },
});
