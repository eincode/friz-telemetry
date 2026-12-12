import { memo, useId, useMemo, useState } from "react";
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { Fonts, TABULAR } from "@/constants/theme";

/*
 * The chamfered panel of View 7: a dark-grey (or colour-filled) plate with a
 * thin light edge, its bottom-right corner cut away and a small cut at the
 * top-left, plus an optional lighter label tab inset along the top.
 *
 * The plate is one SVG drawn from the cell's size. It is memoised on that
 * size and the colours, so the per-packet re-renders only touch the text.
 */

/** Default plate colours. The gradient overlay lightens the top and darkens the bottom. */
export const PANEL = { fill: "#2a2a2a", edge: "#555555", label: "#ffffff", ink: "#ffffff" } as const;

/** Label tab: inset from the plate's top, left and right edges, and its height. */
const TAB_INSET = 3;
const TAB_H = 15;
/** Small cut at the top-left of the plate and of the tab. */
const TOP_CUT = 4;
const EDGE_W = 1;
/** Room between the value and the plate's sides. */
export const CHAMFER_PAD_X = 6;

/** Size of the bottom-right cut for a plate of this size. */
function bottomCut(w: number, h: number) {
  return Math.round(Math.max(6, Math.min(14, h * 0.25, w * 0.2)));
}

/** A polygon as an SVG path, its points rounded to half a pixel. */
function polygon(points: [number, number][]) {
  return `${points.map(([x, y], i) => `${i ? "L" : "M"}${Math.round(x * 2) / 2} ${Math.round(y * 2) / 2}`).join("")}Z`;
}

/** Outline of the plate and its tab, inset by half the edge so the stroke stays inside. */
function chamferPaths(w: number, h: number, withTab: boolean) {
  const s = EDGE_W / 2;
  const cut = bottomCut(w, h);
  const body = polygon([
    [s + TOP_CUT, s],
    [w - s, s],
    [w - s, h - s - cut],
    [w - s - cut, h - s],
    [s, h - s],
    [s, s + TOP_CUT],
  ]);
  if (!withTab) return { body, tab: null };
  const l = TAB_INSET;
  const r = w - TAB_INSET;
  const b = TAB_INSET + TAB_H;
  const tab = polygon([
    [l + TOP_CUT, TAB_INSET],
    [r, TAB_INSET],
    [r, b],
    [l, b],
    [l, TAB_INSET + TOP_CUT],
  ]);
  return { body, tab };
}

/** The plate itself. Primitive props only, so `memo` skips it while just the value changes. */
const ChamferPlate = memo(function ChamferPlate({
  w,
  h,
  fill,
  edge,
  withTab,
  tabFill,
}: {
  w: number;
  h: number;
  fill: string;
  edge: string;
  withTab: boolean;
  tabFill?: string;
}) {
  const { body, tab } = useMemo(() => chamferPaths(w, h, withTab), [w, h, withTab]);
  // Gradient ids are document-wide on web, so each plate gets its own.
  const gradientId = `chamfer${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.1} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.35} />
        </LinearGradient>
      </Defs>
      <Path d={body} fill={fill} />
      <Path d={body} fill={`url(#${gradientId})`} stroke={edge} strokeWidth={EDGE_W} strokeLinejoin="miter" />
      {tab ? (
        <>
          <Path d={tab} fill={tabFill ?? fill} />
          {/* Without an explicit tab colour the tab is the plate's, a shade lighter. */}
          {tabFill ? null : <Path d={tab} fill="#ffffff" fillOpacity={0.14} />}
          <Path d={tab} fill="none" stroke={edge} strokeOpacity={0.7} strokeWidth={EDGE_W} />
        </>
      ) : null}
    </Svg>
  );
});

/**
 * Takes its size from a numeric `width` / `height` in `style` (the measured
 * grids of the dashes position cells that way), so the plate is drawn on the
 * first render. In a flex layout it measures itself once per size change.
 */
function useCellSize(style: StyleProp<ViewStyle>) {
  const flat = StyleSheet.flatten(style);
  const fixedW = typeof flat?.width === "number" ? flat.width : null;
  const fixedH = typeof flat?.height === "number" ? flat.height : null;
  const [measured, setMeasured] = useState<{ w: number; h: number } | null>(null);
  const fixed = fixedW != null && fixedH != null;
  const onLayout = fixed
    ? undefined
    : (e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        setMeasured((prev) => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
      };
  const size = fixed ? { w: fixedW, h: fixedH } : measured;
  return { size, onLayout };
}

export function ChamferCell({
  label,
  value,
  color = PANEL.ink,
  fill = PANEL.fill,
  edge = PANEL.edge,
  labelColor = PANEL.label,
  tabFill,
  align = "center",
  valueStyle,
  labelStyle,
  style,
  children,
}: {
  /** Caption in the tab along the top; no tab without one. */
  label?: string;
  value?: string;
  /** Value colour. */
  color?: string;
  /** Plate colour; a gradient overlay shades it from top to bottom. */
  fill?: string;
  /** Outline colour. */
  edge?: string;
  labelColor?: string;
  /** Tab colour. Defaults to the plate's, a shade lighter. */
  tabFill?: string;
  align?: "center" | "right";
  /** Font size and the like for the value (no default size: every slot sets its own). */
  valueStyle?: TextStyle;
  labelStyle?: TextStyle;
  style?: StyleProp<ViewStyle>;
  /** Replaces the value. */
  children?: React.ReactNode;
}) {
  const { size, onLayout } = useCellSize(style);
  return (
    <View style={[styles.cell, style]} onLayout={onLayout}>
      {size && size.w > 0 && size.h > 0 ? (
        <ChamferPlate w={size.w} h={size.h} fill={fill} edge={edge} withTab={!!label} tabFill={tabFill} />
      ) : null}
      {label ? (
        <ThemedText numberOfLines={1} style={[styles.label, { color: labelColor }, labelStyle]}>
          {label}
        </ThemedText>
      ) : null}
      <View style={[styles.body, label ? styles.bodyUnderTab : null]}>
        {children ?? (
          <ThemedText
            numberOfLines={1}
            style={[styles.value, align === "right" ? styles.right : null, valueStyle, { color }]}
          >
            {value}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { minWidth: 0 },
  label: {
    position: "absolute",
    top: TAB_INSET,
    left: TAB_INSET + 2,
    right: TAB_INSET + 2,
    height: TAB_H,
    fontFamily: Fonts.interSemiBold,
    fontSize: 11,
    lineHeight: TAB_H,
    textAlign: "center",
  },
  body: { flex: 1, justifyContent: "center", paddingHorizontal: CHAMFER_PAD_X },
  bodyUnderTab: { paddingTop: TAB_INSET + TAB_H },
  value: {
    fontFamily: Fonts.interBold,
    fontVariant: TABULAR,
    textAlign: "center",
    alignSelf: "stretch",
  },
  // A little extra room on the right keeps the figure clear of the cut corner.
  right: { textAlign: "right", paddingRight: 3 },
});
