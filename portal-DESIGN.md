---
name: "Calm Frosted-Glass Indigo Design System"
description: "Importable dark-mode frosted-glass design system with medium-saturation indigo-blue accents, 6px uniform corners, Montserrat + Inter typography (zero monospace), and strict single-meaning semantic colors."
---

## Overview

A calm, high-legibility dark broadcast/control-room design system built for desktop-first web applications (`1440px` target, fluid down to `1024px` and below). It pairs a deep neutral near-black canvas (`#0f1013`) with translucent frosted-glass surfaces, faint cool ambient glows, and a crisp medium-saturation indigo-blue accent (`#4f5ef0`) reserved strictly for active, selected, and primary states.

### Core Design Principles

1. **State changes appearance, never position.** Toggling a switch, selecting an item, or changing status must never re-sort, resize, or shift neighboring elements. Keep fixed grid positions and fixed row heights so operators can rely on muscle memory.
2. **One component, one layout, everywhere.** Every instance of a component type shares the same header layout, control position, padding, and alignment. Group items by content size on one underlying 12-column grid (e.g., 4-up `col-span-3` compact cards and 3-up `col-span-4` multi-row cards) rather than inventing one-off horizontal variants.
3. **Visual weight follows importance and frequency.** Primary/active controls stand out; infrequent or session-changing actions sit quietly in headers or secondary areas; destructive actions are isolated and styled as outlined or ghost controls.
4. **One color, one meaning.** Indigo-blue marks active/selected/primary states; red marks destructive or error states only; green marks online/success; amber marks waiting/warning; neutral grey with a hollow dot marks offline/inactive. Never use red as decoration or for offline states.
5. **Controls change only what carries meaning.** Binary switches keep a constant light thumb (`#ffffff`) in both states—only the track color and thumb position change. Row-level choices make the entire row clickable with context-matched labels (`Assign` / `Select` for empty, `Change` for filled).

---

## Colors

Only the single most important action or active state in a group receives a solid `primary` fill (`#4f5ef0`, hover `#4352e0`, pressed `#3a48cc`) with crisp white `on-primary` text (`#ffffff`, `≥ 4.5:1` contrast in every state). Accent text and icons on dark glass use `#8f9bff` (`primary-text`, `~7.5:1` contrast)—never use `#4f5ef0` directly for small text on dark surfaces.

- **Active Glass Card Tint**: `rgba(79, 94, 240, 0.16)` with `1px solid rgba(143, 155, 255, 0.45)` border.
- **Focus Ring**: `2px solid #8f9bff` with a `2px` offset (`outline-offset: 2px`).
- **Danger / Destructive**: Text and icons `#ff6b6b`, hover tint `rgba(255, 107, 107, 0.12)` in outlined or ghost style. Use a solid `#d93a3a` fill with white text only for a final confirmation action.
- **Offline / Inactive**: Neutral grey (`#9ca3af`) paired with a **hollow** circular dot (`1.5px` border, transparent fill)—never red.
- **WCAG AA Compliance**: All normal text `≥ 4.5:1`; large text, switch tracks, input borders, and focus rings `≥ 3:1`.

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
  outline: "#323640"
```

---

## Typography

Strictly **two** sans-serif families—**zero monospace fonts** anywhere in the system (no `font-mono`, no `<kbd>`):

- **Structural Titles (`Montserrat`)**: Used exclusively for page titles, section titles, and card/modal/drawer headers at calm semibold weight (`600`) with light negative tracking.
- **Content & UI (`Inter`)**: Used for all content inside cards (entity names, item titles at `600` weight), body copy, labels, buttons, inputs, and keycaps. Numeric values (times, counts, IDs, metrics) use `tabular-nums` (`font-variant-numeric: tabular-nums`).

Each level of the hierarchy stays clearly distinct in font family, size, or weight so adjacent levels never compete.

```yaml
typography:
  headline-lg:
    fontFamily: "Montserrat"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Montserrat"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

---

## Layout & Spacing

Use one centered `12-column` grid (`max-w-[1200px]`, `24px` outer padding, `16px` grid gap) and one consistent spacing scale (`4 / 8 / 12 / 16 / 24 / 32 / 48`) across every page:

- **Top App Bar**: `64px` height, frosted glass surface (`rgba(255, 255, 255, 0.05)` with `backdrop-filter: blur(24px)`), brand mark + neutral navigation tabs on the left, borderless dot-and-text status indicators + quiet secondary/ghost actions on the right.
- **Equal-Height Rows Grouped by Size**: Match card heights within each row, and place items with similar content volume in the same row (`4-up` `col-span-3` for compact single-control/single-slot cards; `3-up` `col-span-4` for multi-row cards) so cards fit their content without large empty areas.
- **Avoid Duplicate Visual Elements**: Represent small indices (`1`, `2`, `3`) or short slot codes (`A`, `B`, `C`) as plain-text labels rather than separate bordered boxes beside avatars or thumbnails. Use at most one placeholder graphic per empty item.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  page-padding: 24px
```

---

## Elevation & Depth

Visible frosted-glass layering over a `#0f1013` canvas with large, soft ambient radial glows (indigo-blue top-left, cool slate mid-left, teal/blue bottom-right—**never red**):

- **Max Two Surface Levels**: Page background (Level 1) + frosted-glass card/drawer/modal (Level 2). Inside cards, separate items with spacing, `1px solid rgba(255, 255, 255, 0.07)` hairline dividers, or subtle borderless tonal shifts—never nested bordered boxes or dashed borders.
- **Glass Cards & Drawers**: `rgba(255, 255, 255, 0.055)` fill (`rgba(79, 94, 240, 0.16)` when active), `backdrop-filter: blur(24px)`, `1px solid rgba(255, 255, 255, 0.13)` border (`rgba(143, 155, 255, 0.45)` when active), `inset 0 1px 0 rgba(255, 255, 255, 0.12)` top highlight edge, and soft diffuse shadow `0 16px 40px -12px rgba(0, 0, 0, 0.55)`.
- **Modal & Drawer Backdrops**: Dimmed and blurred (`rgba(15, 16, 19, 0.70)` with `backdrop-filter: blur(12px)`), never flat black.

---

## Shapes

Uniform `6px` corner radius on every rectangular element: cards, buttons, toggle switch tracks, inputs, list rows, modals, drawers, chips, image thumbnails, keycaps, and segmented controls. No large pill-like rounding on rectangular controls. Status indicator dots remain circular (`9999px`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 6px
  lg: 6px
  full: 9999px
```

---

## Motion & Micro-interaction

Snappy, low-distraction feedback (`120ms` ease-out) for toggle switches and hover/focus states; `200ms` cubic-bezier for modal and drawer entrances.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  modal-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

---

## Voice & Content Strategy

Calm, direct sentence-case labels (`Assign`, `Change`, `Select`, `Create`) with no filler instructions. Reserve uppercase for brief status tags (`ONLINE`, `OFFLINE`, `WAITING`) or short single-letter/code identifiers.
