import { STAGE_GAP } from "@/components/pages/race-dashboard/box";
import { DashView1 } from "@/components/pages/race-dashboard/dash-view-1";
import { DashView2 } from "@/components/pages/race-dashboard/dash-view-2";
import { DashView3 } from "@/components/pages/race-dashboard/dash-view-3";
import { DashView4 } from "@/components/pages/race-dashboard/dash-view-4";
import { DashView5 } from "@/components/pages/race-dashboard/dash-view-5";
import { DashView6 } from "@/components/pages/race-dashboard/dash-view-6";
import { DashView7 } from "@/components/pages/race-dashboard/dash-view-7";
import { DashView8 } from "@/components/pages/race-dashboard/dash-view-8";
import { DashView9 } from "@/components/pages/race-dashboard/dash-view-9";
import { DirectorMessage, DirectorPopup } from "@/components/pages/race-dashboard/director-popup";
import { GapBox } from "@/components/pages/race-dashboard/gap-box";
import { LeaderboardBox } from "@/components/pages/race-dashboard/leaderboard-box";
import { ManagerScreen } from "@/components/pages/race-dashboard/manager-screen";
import { MapBox } from "@/components/pages/race-dashboard/map-box";
import { ArrowDirection, NavArrows } from "@/components/pages/race-dashboard/nav-arrows";
import { PitOverlay } from "@/components/pages/race-dashboard/pit-box";
import { RadarBox } from "@/components/pages/race-dashboard/radar-box";
import { SectorBox } from "@/components/pages/race-dashboard/sector-box";
import { TimesBox } from "@/components/pages/race-dashboard/times-box";
import { ScaledStage } from "@/components/ui/scaled-stage";
import { ScreenBackground } from "@/components/ui/screen-background";
import { Space } from "@/constants/theme";
import { useTelemetryMapped } from "@/hooks/use-telemetry-mapped";
import { useConsoleConnectionStore } from "@/store/consoleConnectionStore";
import { useOverlayStore } from "@/store/overlayStore";
import { useServerStore } from "@/store/serverStore";
import { useTelemetryServerStore } from "@/store/telemetryServerStore";
import { DASHBOARD_VIEW_COUNT, DashboardView, loadDashboardView, saveDashboardView, stepDashboardView } from "@/utils/dashboardView";
import { formatLapTime } from "@/utils/formatLapTime";
import { wsUrl } from "@/utils/serverUrl";
import { startTelemetryBridge, stopTelemetryBridge } from "@/utils/telemetry.ts/telemetryServerBridge";
import { TRACKS } from "@/utils/telemetry.ts/trackMatch";
import { Vec3 } from "@/utils/telemetry.ts/types";
import { useRouter } from "expo-router";
import { ComponentType, memo, useCallback, useEffect, useMemo, useState } from "react";
import { AppState, LayoutChangeEvent, StyleSheet, View, ViewStyle } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

export type TyreCorner = "FL" | "FR" | "RL" | "RR";

/**
 * The midnight backdrop sits still behind the pager, so the glass cards slide
 * over it. Memoised: this screen re-renders on every telemetry packet.
 */
const Backdrop = memo(ScreenBackground);

/**
 * Page and view slides, swiped or from the arrows: withTiming + ease-out
 * settles exactly on target, with no spring overshoot or jiggle.
 */
const SLIDE = { duration: 220, easing: Easing.out(Easing.cubic) };

export interface Telemetry {
  position: number;
  positionOf: number;
  /** World position (x, y, z) from GT7 telemetry. */
  carPosition: Vec3;
  lap: number;
  lapOf: number;
  /** Degrees celsius, per corner. */
  tyreTemps: Record<TyreCorner, number>;
  /** 0–100. */
  brake: number;
  throttle: number;
  gear: number;
  /** km/h. */
  speed: number;
  rpm: number;
  minAlertRpm: number;
  maxAlertRpm: number;
  /** 0–100. */
  fuel: number;
  /** Milliseconds. */
  currentLapMs: number;
  lastLapMs: number | null;
  bestLapMs: number | null;
  /** Gap to the session's best lap at the same track point; negative = faster. */
  lapDeltaMs: number | null;
  /** Lap time of the best lap lapDeltaMs runs against; null until one is recorded. */
  lapDeltaRefMs: number | null;
  steeringWheelAngle: number | null;
}

export default function TelemetryDashboardScreen() {
  const router = useRouter();
  // Field by field: the screen re-renders only when one of these changes.
  const connectTelemetryServer = useTelemetryServerStore((s) => s.connect);
  const disconnectTelemetryServer = useTelemetryServerStore((s) => s.disconnect);
  const telemetryServerStatus = useTelemetryServerStore((s) => s.status);
  const token = useServerStore((s) => s.token);
  const serverUrl = useServerStore((s) => s.serverUrl);
  const connectOverlay = useOverlayStore((s) => s.connect);
  const disconnectOverlay = useOverlayStore((s) => s.disconnect);
  const disconnect = useConsoleConnectionStore((s) => s.disconnect);
  const onBack = () => {
    disconnect();
    router.back();
    if (telemetryServerStatus !== "idle") {
      disconnectTelemetryServer();
    }
  };
  const tripleTap = Gesture.Tap()
    .numberOfTaps(3)
    .onEnd((_, success) => {
      if (success) {
        scheduleOnRN(onBack);
      }
    });

  // Main dashboard layout, remembered across launches. The views sit in a
  // vertical pager that counts by an unbounded index (…, -1, 0, 1, …) from the
  // saved view, so it loops without ever jumping back: index i shows
  // stepDashboardView(firstView, i), and the pager scrolls to -i × height.
  const [firstView] = useState<DashboardView>(loadDashboardView);
  const [viewIdx, setViewIdx] = useState(0);
  const [viewSwiping, setViewSwiping] = useState(false);
  const [dashH, setDashH] = useState(0);
  const pageH = useSharedValue(0);
  const translateY = useSharedValue(0);
  const onDashLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    pageH.value = h;
    translateY.value = -viewIdx * h;
    setDashH(h);
  };
  const settleView = (idx: number) => {
    setViewIdx(idx);
    setViewSwiping(false);
    saveDashboardView(stepDashboardView(firstView, idx));
  };

  useEffect(() => {
    if (!token || !serverUrl) {
      return;
    }

    const connect = () => {
      connectTelemetryServer(wsUrl(serverUrl), token);
      startTelemetryBridge();
      // Everyone's live positions for the map.
      connectOverlay(`${wsUrl(serverUrl)}/overlay`);
    };

    connect();

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        connect();
      }
    });

    return () => {
      subscription.remove();
      disconnectTelemetryServer();
      stopTelemetryBridge();
      disconnectOverlay();
    };
  }, [token, serverUrl, connectTelemetryServer, disconnectTelemetryServer, connectOverlay, disconnectOverlay]);

  // Exact viewport width, measured from the real container (not window dims),
  // so pages are pixel-exact and the dashboard never pokes past the right edge.
  // Pages: [0] Manager (left) | [1] Dashboard | [2] Map | [3] Radar (right),
  // the radar only in a server session, as it needs everyone's positions.
  // The pager opens on the dashboard (index 1), so translateX starts at -pageW.
  const lastPage = token ? 3 : 2;
  const pageW = useSharedValue(0);
  const translateX = useSharedValue(0);
  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    // Re-aligned on every width change (rotation, system bars coming and
    // going), so the page in view always sits flush with both edges.
    translateX.value = -page * w;
    pageW.value = w;
  };
  // Only the page in view is rendered, so the others cost nothing per
  // packet; while a swipe is under way its neighbours are rendered too, so
  // they slide in with their content.
  const [page, setPage] = useState(1);
  const [swiping, setSwiping] = useState(false);
  const settle = (idx: number) => {
    setPage(idx);
    setSwiping(false);
  };
  const shows = (idx: number) => idx === page || (swiping && Math.abs(idx - page) === 1);

  const panStartX = useSharedValue(0);
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-15, 15])
    .onStart(() => {
      panStartX.value = translateX.value;
      scheduleOnRN(setSwiping, true);
    })
    .onUpdate((e) => {
      translateX.value = Math.max(-pageW.value * lastPage, Math.min(0, panStartX.value + e.translationX));
    })
    .onEnd((e) => {
      const w = pageW.value;
      let idx = Math.round(-translateX.value / w);
      if (e.velocityX < -500) idx += 1;
      else if (e.velocityX > 500) idx -= 1;
      idx = Math.max(0, Math.min(lastPage, idx));
      translateX.value = withTiming(
        -idx * w,
        SLIDE,
        (finished) => {
          // Not finished means a new swipe took over; that one settles instead.
          if (finished) scheduleOnRN(settle, idx);
        },
      );
    });
  // Vertical swipe slides through the views, on the dashboard page only:
  // up for the next, down for the previous, looping 9 → 1 and 1 → 9. One
  // view per swipe. It fails on sideways movement, so it never fights the
  // horizontal pager.
  const panStartY = useSharedValue(0);
  const viewSwipe = Gesture.Pan()
    .enabled(page === 1)
    .activeOffsetY([-15, 15])
    .failOffsetX([-10, 10])
    .onStart(() => {
      panStartY.value = translateY.value;
      scheduleOnRN(setViewSwiping, true);
    })
    .onUpdate((e) => {
      const h = pageH.value;
      translateY.value = Math.max(panStartY.value - h, Math.min(panStartY.value + h, panStartY.value + e.translationY));
    })
    .onEnd((e) => {
      const h = pageH.value;
      if (h === 0) return;
      const from = Math.round(-panStartY.value / h);
      let idx = Math.round(-translateY.value / h);
      if (e.velocityY < -500) idx = from + 1;
      else if (e.velocityY > 500) idx = from - 1;
      idx = Math.max(from - 1, Math.min(from + 1, idx));
      translateY.value = withTiming(
        -idx * h,
        SLIDE,
        (finished) => {
          if (finished) scheduleOnRN(settleView, idx);
        },
      );
    });

  // The arrows slide the pagers exactly as a swipe would, one page or view
  // per press, starting from wherever a slide in progress has got to.
  const goToPage = (step: number) => {
    const w = pageW.value;
    if (w === 0) return;
    const idx = Math.max(0, Math.min(lastPage, Math.round(-translateX.value / w) + step));
    setSwiping(true);
    translateX.value = withTiming(-idx * w, SLIDE, (finished) => {
      if (finished) scheduleOnRN(settle, idx);
    });
  };
  const goToView = (step: number) => {
    const h = pageH.value;
    if (h === 0) return;
    const idx = Math.round(-translateY.value / h) + step;
    setViewSwiping(true);
    translateY.value = withTiming(-idx * h, SLIDE, (finished) => {
      if (finished) scheduleOnRN(settleView, idx);
    });
  };
  // Each arrow points at where its page or view comes from: right brings in
  // the page on the right (as a swipe left does), down the next view (as a
  // swipe up does), up the previous one.
  const onArrow = (d: ArrowDirection) => {
    if (d === "left") goToPage(-1);
    else if (d === "right") goToPage(1);
    else goToView(d === "up" ? -1 : 1);
  };
  // Only the moves the page in view allows: Manager → right; Dashboard → all
  // four; Map → left, plus right to the radar in a server session; Radar → left.
  const arrowDirections: ArrowDirection[] = [];
  if (page > 0) arrowDirections.push("left");
  if (page < lastPage) arrowDirections.push("right");
  if (page === 1) arrowDirections.push("up", "down");

  // Any touch anywhere on the screen brings the arrows back for 5 s. A manual
  // gesture never activates, so it only watches and never takes a touch away
  // from the swipes, taps or buttons.
  const touches = useSharedValue(0);
  const anyTouch = Gesture.Manual()
    .onTouchesDown(() => {
      touches.value += 1;
    })
    .onTouchesUp((e, manager) => {
      if (e.numberOfTouches === 0) manager.end();
    });
  const dashColumnStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // The midnight backdrop belongs to the glass pages only. Views 2–9 are
  // pure-black wheel dashes, so it fades out, screen-wide (safe-area edges
  // included), as one slides into view, and back in as it slides away,
  // vertically or sideways.
  const firstViewOffset = firstView - 1;
  const backdropStyle = useAnimatedStyle(() => {
    const w = pageW.value;
    const h = pageH.value;
    if (w === 0 || h === 0) return { opacity: 1 };
    // 0 with the dashboard page in view, 1 with it a whole page away.
    const away = Math.min(1, Math.abs(translateX.value + w) / w);
    // How much of the dashboard in view is the glass View 1.
    const pos = -translateY.value / h;
    const top = Math.floor(pos);
    const frac = pos - top;
    const n = DASHBOARD_VIEW_COUNT;
    const glassAt = (i: number) => ((((firstViewOffset + i) % n) + n) % n === 0 ? 1 : 0);
    const glass = glassAt(top) * (1 - frac) + glassAt(top + 1) * frac;
    return { opacity: Math.max(away, glass) };
  });

  const pagerStyle = useAnimatedStyle(() => ({
    width: pageW.value * (lastPage + 1),
    transform: [{ translateX: translateX.value }],
  }));
  // Every page is exactly one viewport wide. With `flex: 1` Yoga never
  // shrinks a page below its padding, so the padded pages came out wider
  // than the unpadded dashboard and the later pages sat off-centre.
  const pageStyle = useAnimatedStyle(() => ({ width: pageW.value }));
  const [directorMessage] = useState<DirectorMessage>({
    kind: "info",
    title: "Tip",
    body: "Swipe up or down on the dashboard to cycle through its views. Triple-tap anywhere to go back to the previous screen.",
  });

  const insets = useSafeAreaInsets();
  const pad: ViewStyle = {
    paddingLeft: Math.max(Space.lg, insets.left),
    paddingRight: Math.max(Space.lg, insets.right),
  };

  // Dismissal is remembered per message, so a new message shows again
  // without resetting state in an effect.
  const [dismissedMessage, setDismissedMessage] = useState<DirectorMessage | null>(null);
  const dismissed = dismissedMessage === directorMessage;

  // Stable, so the memoised popup skips the per-packet re-renders.
  const dismiss = useCallback(() => {
    setDismissedMessage(directorMessage);
  }, [directorMessage]);

  return (
    <GestureHandlerRootView>
      <GestureDetector gesture={Gesture.Simultaneous(anyTouch, tripleTap, pan, viewSwipe)}>
        <View style={styles.swipeRoot} onLayout={onLayout}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, backdropStyle]}>
            <Backdrop />
          </Animated.View>
          <Animated.View style={[styles.pager, pagerStyle]}>
            {/* Swipe-left page — Manager */}
            <Animated.View style={[styles.root, styles.page, pad, pageStyle]}>
              <ScaledStage>{shows(0) ? <ManagerPage /> : null}</ScaledStage>
            </Animated.View>

            {/* Dashboard — a vertical pager of views. Only the selected view
                is mounted; while a vertical swipe is under way the views
                above and below it are too, so they slide in with their
                content. Slots are keyed and placed by their absolute index,
                so the view that slid in stays mounted where it is. */}
            <Animated.View style={[styles.dashPage, styles.page, pageStyle]} onLayout={onDashLayout}>
              <Animated.View style={[styles.dashColumn, dashColumnStyle]}>
                {dashH > 0
                  ? [viewIdx - 1, viewIdx, viewIdx + 1].map((i) => {
                      const v = stepDashboardView(firstView, i);
                      const Dash = DASH_VIEWS[v];
                      return (
                        <View
                          key={i}
                          style={[
                            styles.root,
                            pad,
                            styles.dashSlot,
                            { top: i * dashH, height: dashH },
                            v !== 1 && styles.wheelDashPage,
                          ]}
                        >
                          <ScaledStage style={styles.stage}>
                            {shows(1) && (i === viewIdx || viewSwiping) ? <Dash /> : null}
                          </ScaledStage>
                        </View>
                      );
                    })
                  : null}
              </Animated.View>

              {/* Over the pager, so it stays put while the views slide. */}
              {shows(1) ? <PitOverlay style={{ right: pad.paddingRight as number }} /> : null}
              {shows(1) && directorMessage && !dismissed ? (
                <LiveDirectorPopup message={directorMessage} onDismiss={dismiss} />
              ) : null}
            </Animated.View>

            {/* Swipe-right page — Map, with the leaderboard in a server session. */}
            <Animated.View style={[styles.root, styles.page, styles.mapPage, pad, pageStyle]}>
              {shows(2) ? <MapPage inSession={!!token} /> : null}
            </Animated.View>

            {/* Swipe-right page — Proximity radar, server session only. */}
            {token ? (
              <Animated.View style={[styles.root, styles.page, pad, pageStyle]}>
                {shows(3) ? <RadarBox /> : null}
              </Animated.View>
            ) : null}
          </Animated.View>

          {/* Over the pagers, so they stay put while the pages slide. */}
          <NavArrows touches={touches} directions={arrowDirections} onPress={onArrow} />
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

/** The dashboard views, by number. */
const DASH_VIEWS: Record<DashboardView, ComponentType> = {
  1: DashView1,
  2: DashView2,
  3: DashView3,
  4: DashView4,
  5: DashView5,
  6: DashView6,
  7: DashView7,
  8: DashView8,
  9: DashView9,
};

/*
 * Each page reads the telemetry it needs itself rather than taking it from
 * the screen, so the screen does not re-render on every packet and a page
 * that is not mounted maps, computes and renders nothing.
 */

function ManagerPage() {
  const d = useTelemetryMapped();
  return (
    <ManagerScreen
      throttle={d.throttle}
      brake={d.brake}
      tyreTemps={d.tyreTemps}
      fuel={d.fuel}
      lastLapMs={d.lastLapMs}
      bestLapMs={d.bestLapMs}
    />
  );
}

function MapPage({ inSession }: { inSession: boolean }) {
  const d = useTelemetryMapped();
  const trackMap = useConsoleConnectionStore((s) => s.trackMap);
  const resetSession = useConsoleConnectionStore((s) => s.resetSession);
  const carHeading = useConsoleConnectionStore((s) => s.carHeading);
  const track = useConsoleConnectionStore((s) => s.track);
  const sectorTimes = useConsoleConnectionStore((s) => s.sectorTimes);
  // In a server session the map is pinned to the session's track, so
  // everyone is drawn on the same layout. The local matcher doesn't run then
  // (see consoleConnectionStore), so `track` is only the offline match.
  const serverTrackId = useOverlayStore((s) => s.trackId);
  const serverTrack = useMemo(
    () => (serverTrackId ? (TRACKS.find((t) => t.id === serverTrackId) ?? null) : null),
    [serverTrackId],
  );

  return (
    <>
      <View style={styles.mapHalf}>
        <MapBox
          carPosition={d.carPosition}
          carHeading={carHeading}
          trackMap={trackMap}
          track={(inSession ? serverTrack : null) ?? track}
          onReset={resetSession}
        />
      </View>
      <View style={styles.mapHalf}>
        <TimesBox currentLapMs={d.currentLapMs} lastLapMs={d.lastLapMs} bestLapMs={d.bestLapMs} />
        {inSession ? <LeaderboardBox /> : <SectorBox sectors={sectorTimes} currentLapMs={d.currentLapMs} />}
        <GapBox gapMs={d.lapDeltaMs} />
      </View>
    </>
  );
}

/**
 * Feeds the memoised popup its lap and clock. Only these two values are
 * selected, so the popup re-renders when they change, not on every packet.
 */
function LiveDirectorPopup({ message, onDismiss }: { message: DirectorMessage; onDismiss: () => void }) {
  const lap = useConsoleConnectionStore((s) => Math.max(0, s.telemetry?.lapCount ?? 0));
  const elapsed = useConsoleConnectionStore((s) => formatLapTime(s.telemetry?.currentLap ?? 0).slice(0, 4));
  return <DirectorPopup message={message} lap={lap} elapsed={elapsed} onDismiss={onDismiss} />;
}

const styles = StyleSheet.create({
  // Black under the backdrop: what shows when it fades out for the wheel dashes.
  swipeRoot: { flex: 1, overflow: "hidden", backgroundColor: "#000000" },
  pager: { flex: 1, flexDirection: "row" },
  // Transparent: the shared backdrop shows through every page. DESIGN.md:
  // the dashboard uses 16px page padding (or the safe-area inset).
  root: {
    flex: 1,
    paddingTop: Space.lg,
    paddingBottom: Space.lg,
    gap: STAGE_GAP,
  },
  stage: { gap: STAGE_GAP },
  // A pager page: sized by `pageStyle`, never grown or shrunk by the row.
  // `flex: 0` replaces `root`'s `flex: 1` whole (grow, shrink and basis).
  page: { flex: 0 },
  dashPage: { flex: 1, overflow: "hidden" },
  dashColumn: { flex: 1 },
  dashSlot: { position: "absolute", left: 0, right: 0 },
  // Views 2–9 are pure-black wheel dashes, so they cover the shared backdrop
  // (and slide over it as a whole page, padding included).
  wheelDashPage: { backgroundColor: "#000000" },
  mapPage: { minHeight: 0, flexDirection: "row" },
  mapHalf: { flex: 1, minWidth: 0, gap: STAGE_GAP },

});
