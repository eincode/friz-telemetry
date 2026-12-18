---
name: "Friz Telemetry — Calm Frosted-Glass Indigo"
description: "The app adaptation of the portal's dark frosted-glass indigo system: near-black canvas, translucent glass cards, a medium-saturation indigo accent reserved for active and primary states, uniform 6px corners, Montserrat + Inter (zero monospace), and strict single-meaning semantic colors — tuned for a landscape phone/tablet race cockpit."
---

## Overview

Friz Telemetry is the Gran Turismo 7 companion app to the Friz portal (see
`portal-DESIGN.md`). It shares the portal's **Calm Frosted-Glass Indigo**
system so the two read as one product: a deep neutral near-black canvas
(`#0f1013`), translucent frosted-glass surfaces, faint cool ambient glows, and
a crisp indigo-blue accent (`#4f5ef0`) reserved strictly for active, selected
and primary states.

Where the portal targets a `1440px` desktop control room, the app targets a
**landscape phone or tablet** mounted in a sim rig and read at a glance while
driving. This document keeps every portal rule and only adds what a live
telemetry cockpit needs (large numeric readouts, data-series colours, a dense
fixed stage). Anything not covered here follows `portal-DESIGN.md`.

The app is **dark-only**.

### Core Design Principles

1. **State changes appearance, never position.** A driver being selected, a
   connection going live, or a value changing must never re-sort, resize or
   shift neighbouring elements. Readouts use `tabular-nums` and fixed widths so
   digits never jitter; rows keep fixed heights.
2. **One component, one layout, everywhere.** Every instance of a component
   type shares header layout, control position, padding and alignment. Cards
   in a row share a height; items of similar content volume share a row.
3. **Visual weight follows importance and frequency.** The live figures a
   driver needs (gear, speed, lap delta, position) are the largest things on
   screen. Session-changing actions (Back, Disconnect, Change server) sit
   quietly in the top bar or a card header. Destructive actions are outlined
   or ghost, never solid, until a final confirmation.
4. **One color, one meaning.** Indigo marks active/selected/primary; red marks
   destructive or error; green marks online/success; amber marks
   waiting/warning; neutral grey with a **hollow** dot marks offline/inactive.
   Never use red as decoration or for an offline state.
5. **Controls change only what carries meaning.** Switches keep a constant
   white thumb; only the track colour and thumb position change. Selectable
   rows/cards are clickable across their whole area with context-matched
   labels (`Select`, `Change`, `Assign`).

---

## Colors

Only the single most important action or active state in a group receives a
solid `primary` fill (`#4f5ef0`, pressed `#3a48cc`) with white `on-primary`
text. Accent **text and icons** on dark glass use `primary-text` (`#8f9bff`,
~7.5:1) — never `#4f5ef0` for small text.

- **Active glass tint:** `rgba(79, 94, 240, 0.16)` fill, `1px solid rgba(143, 155, 255, 0.45)` border.
- **Focus ring:** `2px` `#8f9bff`, `2px` offset (keyboard/web and TV focus).
- **Danger / destructive:** text and icons `#ff6b6b`, pressed tint `rgba(255, 107, 107, 0.12)`, outlined or ghost. A solid `#d93a3a` fill with white text only for a final confirmation.
- **Offline / inactive:** `#9ca3af` with a hollow dot (`1.5px` border, transparent fill) — never red.
- **Race-director popup:** the message level colours the code tag, drain bar and border and names the headline (`Info`, `Warning`, `Penalty`). Info is neutral `on-surface-muted` and steady; warning is `waiting`; penalty is `penalty` (`#ff9e9e`), a pastel red kept apart from `destructive` so a penalty reads as a notice, not an error. Warning and penalty also get a full-height level-coloured bar on each side, running from a 16 px gap beside the card to the screen edge, and flash (see Motion); info has no side bars. Auto-dismiss after 6 s / 10 s / 15 s; a tap dismisses.
- **WCAG AA:** normal text ≥ 4.5:1; large text, switch tracks, input borders and focus rings ≥ 3:1.

```yaml
colors:
  surface: "#0f1013"
  on-surface: "#f4f4f6"
  on-surface-muted: "#bec2cc"
  on-surface-dim: "#9196a1"
  surface-container: "#181a1f"
  on-surface-container: "#f4f4f6"
  surface-elevated: "#20232a"
  on-surface-elevated: "#f4f4f6"
  primary: "#4f5ef0"
  primary-hover: "#4352e0"
  primary-pressed: "#3a48cc"
  on-primary: "#ffffff"
  primary-text: "#8f9bff"
  primary-container: "#1b2048"
  on-primary-container: "#f4f4f6"
  online: "#34d399"
  on-online: "#052e1e"
  waiting: "#fbbf24"
  on-waiting: "#2b2004"
  offline: "#9ca3af"
  on-offline: "#111317"
  destructive: "#ff6b6b"
  destructive-fill: "#d93a3a"
  on-destructive: "#333333"
  penalty: "#ff9e9e"          # app extension: race-director penalty popup only
  outline: "#323640"
  outline-strong: "#6b707b"   # app extension: input / checkbox / switch edges, ≥ 3:1 on glass
```

### Telemetry data colours (app extension)

Live data visualisations (traces, bars, tyre heat, map and radar markers)
reuse the semantic hues **with the same meaning** — no new hues are added:

| Data                          | Token            | Why                                  |
| ----------------------------- | ---------------- | ------------------------------------ |
| Throttle trace / bar          | `online`         | green = go                           |
| Brake trace / bar             | `destructive`    | red = stop; the motorsport convention, confined to the brake series |
| Steering, neutral series      | `on-surface-muted` | no state                           |
| Your car (map, radar, standings row) | `primary-text` / active tint | you = the selected entity |
| Personal / session best lap   | `primary-text`   | highlighted value                    |
| Tyre cold (< 70 °C)           | `primary-text`   | cool, not yet in window              |
| Tyre optimal (70–95 °C)       | `online`         | good                                 |
| Tyre overheating (> 95 °C)    | `destructive`    | critical                             |
| Low fuel, pit window, caution | `waiting`        | warning                              |
| RPM bar                       | `primary` → `waiting` in the shift window → `destructive` past redline | rising urgency |
| Radar: car closing / alongside | `waiting` / `destructive` | caution / critical          |
| Other cars                    | `on-surface-dim` | neutral                              |

Gains vs. losses on a delta (faster `online`, slower `destructive`) are the
only other place red appears outside an error.

---

## Typography

Strictly **two** sans-serif families — **zero monospace** anywhere:

- **Montserrat (600)** — screen titles, section titles, card / popup / sheet
  headers, and the brand wordmark. Light negative tracking.
- **Inter** — everything inside cards: entity names (600), body copy, labels,
  buttons, inputs. **All numbers** (lap times, speeds, temperatures, gaps,
  IPs, ports, counts) use Inter with `tabular-nums`.

Each level stays distinct in family, size or weight so adjacent levels never
compete.

```yaml
typography:
  headline-lg:   { fontFamily: Montserrat, fontSize: 24px, fontWeight: 600, lineHeight: 30px, letterSpacing: -0.3px }
  headline-md:   { fontFamily: Montserrat, fontSize: 17px, fontWeight: 600, lineHeight: 22px, letterSpacing: -0.1px }
  title-md:      { fontFamily: Inter, fontSize: 14px, fontWeight: 600, lineHeight: 20px, letterSpacing: 0px }
  body-md:       { fontFamily: Inter, fontSize: 14px, fontWeight: 500, lineHeight: 20px, letterSpacing: 0px }
  body-sm:       { fontFamily: Inter, fontSize: 13px, fontWeight: 400, lineHeight: 18px, letterSpacing: 0px }
  label-lg:      { fontFamily: Inter, fontSize: 13px, fontWeight: 600, lineHeight: 18px, letterSpacing: 0.1px }
  label-md:      { fontFamily: Inter, fontSize: 12px, fontWeight: 500, lineHeight: 16px, letterSpacing: 0.1px }
  label-sm:      { fontFamily: Inter, fontSize: 11px, fontWeight: 500, lineHeight: 14px, letterSpacing: 0.2px }
```

### Numeric readouts (app extension)

Glanceable telemetry needs sizes above the portal scale. Readouts are Inter
`600`, `tabular-nums`, slight negative tracking, and are the **only** text
allowed above `headline-lg`:

```yaml
readout:
  readout-hero: { fontFamily: Inter, fontSize: 98px, fontWeight: 600, lineHeight: 102px, letterSpacing: -2px }  # the gear — one per page
  readout-xl: { fontFamily: Inter, fontSize: 56px, fontWeight: 600, lineHeight: 60px, letterSpacing: -1.5px }
  readout-lg: { fontFamily: Inter, fontSize: 32px, fontWeight: 600, lineHeight: 36px, letterSpacing: -0.6px }  # speed, position, delta
  readout-md: { fontFamily: Inter, fontSize: 20px, fontWeight: 600, lineHeight: 24px, letterSpacing: -0.3px }  # lap times, fuel
  readout-sm: { fontFamily: Inter, fontSize: 14px, fontWeight: 500, lineHeight: 18px, letterSpacing: 0px }     # table cells, small figures
```

Instrument captions on the dashboard (`Speed`, `Tyre temp °C`, `Fuel`) are
`label-md` in `on-surface-muted`, sentence case — a dashboard tile is a
readout, not a card with a header, so it does not take a Montserrat title.

---

## Layout & Spacing

One spacing scale everywhere: `4 / 8 / 12 / 16 / 24 / 32 / 48`.

- **Page padding:** `24px` (or the safe-area inset, whichever is larger) on
  setup screens; the dashboard uses `16px` to give the instruments room.
- **Grid gap:** `16px` between cards; `12px` inside the dense dashboard stage.
- **Card padding:** `16px` (`24px` on large setup cards such as the connect form).
- **Top app bar:** `56px` (the portal's `64px`, reduced for landscape phones),
  transparent over the canvas with a bottom hairline. Brand mark + wordmark on
  the left; borderless dot-and-text status indicators and quiet ghost actions
  on the right.
- **Equal-height rows grouped by size.** Cards in a row share a height; put
  compact single-value cards together and multi-row cards together so cards
  fit their content without large empty areas.
- **Avoid duplicate visual elements.** Small indices (`1`, `2`) and short codes
  (`P3`, `A`) are plain text labels, not bordered boxes beside a name. At most
  one placeholder graphic per empty item.
- **Dashboard stage:** the race dashboard lays out on a fixed `750 × 350`
  stage that scales down (never up past 1:1) to fit the device (`ScaledStage`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  gutter-2xl: 32px
  gutter-3xl: 48px
  page-padding: 24px
```

---

## Elevation & Depth

Visible frosted-glass layering over the `#0f1013` canvas with large, soft
ambient glows — **indigo top-left, cool slate mid-left, teal/blue
bottom-right, never red**.

- **Max two surface levels:** canvas (level 1) + glass card / popup / sheet
  (level 2). Inside a card, separate items with spacing, `1px` hairlines
  (`rgba(255, 255, 255, 0.07)`), or a borderless tonal shift
  (`rgba(255, 255, 255, 0.04)`) — never nested bordered boxes, never dashed
  borders.
- **Glass card:** `rgba(255, 255, 255, 0.055)` fill
  (`rgba(79, 94, 240, 0.16)` when active), `1px solid rgba(255, 255, 255, 0.13)`
  border (`rgba(143, 155, 255, 0.45)` when active), a `1px`
  `rgba(255, 255, 255, 0.12)` top highlight edge, and a soft diffuse shadow
  `0 16px 40px -12px rgba(0, 0, 0, 0.55)` on floating surfaces.
- **Backdrop blur:** React Native has no cheap `backdrop-filter`; the frost is
  the translucent tint over the ambient glows. Do not add live blur views to
  the dashboard — it redraws at telemetry rate.
- **Popup / sheet backdrops:** dimmed `rgba(15, 16, 19, 0.70)`, never flat black.

---

## Shapes

Uniform **6px** radius on every rectangular element: cards, buttons, inputs,
list rows, popups, chips, tiles, bars, segmented controls and switch tracks.
No pill rounding on rectangular controls. Status dots, the switch thumb, radar
blips and map markers stay circular.

```yaml
rounded:
  sm: 4px      # bars and small inner fills
  DEFAULT: 6px
  full: 9999px # dots only
```

---

## Components

Shared implementations live in `src/components/ui/`. Screens compose these
rather than restyling them.

- **`GlassCard`** — level-2 glass surface; `active` applies the indigo tint and
  border; `elevated` adds the floating shadow.
- **`GlassTile`** — borderless tonal shift inside a card (not a nested box).
- **`PrimaryButton`** — solid indigo, white Inter `label-lg`, 6px, 44px min
  height. One per group.
- **`SecondaryButton`** — outlined glass; `tone="destructive"` gives red
  text/icon with an outline, never a fill; `ghost` drops the outline.
- **`StatusIndicator`** — borderless dot + text: `online` (green, solid dot),
  `waiting` (amber, pulsing dot), `offline` (grey, hollow dot), `error` (red).
  Status words are short uppercase tags (`ONLINE`, `WAITING`, `OFFLINE`) or
  calm sentence case when longer (`Waiting for console`).
- **`TopBar`** — the `56px` app bar with brand on the left and a `right` slot.
- **`Stat`** — `label-md` caption over an Inter tabular value.
- **`ScreenBackground`** — the canvas and ambient glows.

---

## Motion & Micro-interaction

Snappy, low-distraction feedback; live telemetry values never animate between
readings (they update in place).

```yaml
motion:
  state-change: { duration: 120ms, timingFunction: ease-out }                     # press, toggle, select
  modal-enter:  { duration: 200ms, timingFunction: cubic-bezier(0.2, 0, 0, 1) }   # popups, sheets
  modal-exit:   { duration: 160ms, timingFunction: cubic-bezier(0.3, 0, 1, 1) }
```

Pressed states change colour (e.g. `primary` → `primary-pressed`), not scale
or position. Loading uses one calm skeleton shimmer per item.

Race-director warning and penalty popups flash their border, code tag,
drain bar and side bars (side bars 20–100% opacity): an eased opacity pulse
at 1.25 flashes a second, under WCAG's three per second. With reduce motion
on they hold a steady colour; info never flashes. Enter and exit use `modal-enter` / `modal-exit`.

---

## Voice & Content Strategy

- **Tone:** calm, direct, motorsport-authentic. Sentence-case labels with no
  filler instructions (`Connect`, `Select`, `Change server`, `Use local feed`).
- **Uppercase** only for brief status tags (`ONLINE`, `OFFLINE`, `WAITING`,
  `JOINED`), director message codes (`INFO`, `WARN`, `PEN`) and short codes
  (`P1`, `S2`, `KM/H`).
- **Terminology:** keep GT7 terms exact (`Local feed`, `Sample rate`,
  `Server connection`, `Connect as director`, `Practice`, `Gap · best lap`).
- **Numbers:** always Inter `tabular-nums` — lap times `0:00.000`, speeds with
  `KM/H`, temperatures with `°C`, gaps signed `+0.000` / `−0.000`, empty
  values as `—` or `-:--.---`.
