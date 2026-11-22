---
name: "Friz Telemetry — GT7 Glass"
description: "A calm, frosted-glass dark telemetry design system for Gran Turismo 7 with rounded geometry and comfortable UI density."
---

## Overview

Friz Telemetry is a Gran Turismo 7 race telemetry companion designed for clarity under pressure without visual aggression. Moving away from harsh black backgrounds, sharp chamfered edges, and high-saturation neon borders, this system uses **frosted glassmorphism**, deep midnight-slate surfaces, soft rounded corners, and generous internal padding to create a composed, readable cockpit instrument on mobile.

The interface serves sim racers and race directors who glance at live lap times, tyre temperatures, fuel estimates, throttle/brake traces, and track position while seated in a rig.

## Colors

The system operates in **dark mode** by default, anchored on deep midnight-slate surfaces (`#000F21` to `#002749`) that prevent light halation. Semantic accents are softened for extended viewing:

- **Primary (`#A5CCE5`):** Calm sky-cyan for primary actions, active driver selection, and key telemetry highlights.
- **Secondary (`#45DFA4`):** Soft emerald for throttle input, live connection status, and optimal tyre temperature windows.
- **Tertiary (`#C890FF`):** Soft violet reserved exclusively for personal best lap times.
- **Error (`#FB7373`):** Coral red for brake input and critical alerts.
- **Warning (`#F9BD22`):** Warm amber for fuel levels, pit strategy estimates, and leaderboard headers.

```yaml
colors:
  light:
    primary: "#2D6581"
    on-primary: "#F4FAFF"
    primary-container: "#A9DEFF"
    on-primary-container: "#12506C"
    secondary: "#006D4B"
    on-secondary: "#E6FFEF"
    secondary-container: "#68FCBF"
    on-secondary-container: "#005E40"
    tertiary: "#7C41B5"
    on-tertiary: "#FFF6FF"
    tertiary-container: "#BC80F8"
    on-tertiary-container: "#2E0055"
    error: "#A9363A"
    on-error: "#FFF7F6"
    error-container: "#FB7373"
    on-error-container: "#6E0815"
    warning: "#795900"
    on-warning: "#FFFFFF"
    warning-container: "#FFDF9F"
    on-warning-container: "#261A00"
    background: "#F8F9FF"
    on-background: "#05345C"
    surface: "#F8F9FF"
    surface-dim: "#C4DCFF"
    surface-bright: "#F8F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF4FF"
    surface-container: "#E5EEFF"
    surface-container-high: "#DCE9FF"
    surface-container-highest: "#D2E4FF"
    on-surface: "#05345C"
    surface-variant: "#D2E4FF"
    on-surface-variant: "#3D618C"
    outline: "#5A7DA9"
    outline-variant: "#91B4E4"
    inverse-surface: "#000F21"
    inverse-on-surface: "#8E9EB7"
    inverse-primary: "#A9DEFF"
  dark:
    primary: "#A5CCE5"
    on-primary: "#1B4459"
    primary-container: "#30576C"
    on-primary-container: "#C5E8FF"
    secondary: "#45DFA4"
    on-secondary: "#004A32"
    secondary-container: "#00452E"
    on-secondary-container: "#3BD79D"
    tertiary: "#C890FF"
    on-tertiary: "#400072"
    tertiary-container: "#BC80F8"
    on-tertiary-container: "#2E0055"
    error: "#FB7373"
    on-error: "#490008"
    error-container: "#881D24"
    on-error-container: "#FF9996"
    warning: "#F9BD22"
    on-warning: "#402D00"
    warning-container: "#5C4300"
    on-warning-container: "#FFDF9F"
    background: "#000F21"
    on-background: "#D7E6FF"
    surface: "#000F21"
    surface-dim: "#000F21"
    surface-bright: "#002D53"
    surface-container-lowest: "#000000"
    surface-container-low: "#00142A"
    surface-container: "#001A34"
    surface-container-high: "#00203E"
    surface-container-highest: "#002749"
    on-surface: "#D7E6FF"
    surface-variant: "#002749"
    on-surface-variant: "#8AADDC"
    outline: "#5477A4"
    outline-variant: "#244A73"
    inverse-surface: "#F8F9FF"
    inverse-on-surface: "#46566C"
    inverse-primary: "#3D6479"
```

## Typography

**Montserrat** leads all display, headline, and title roles with clean geometric poise. **Instrument Sans** serves as the Google Fonts companion for **Avenir** across body copy and UI labels, preserving open apertures and effortless legibility. **Red Hat Mono** handles all tabular telemetry figures, lap times, and network addresses (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Montserrat"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Montserrat"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  display-gear:
    fontFamily: "Montserrat"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 60px
    letterSpacing: -1px
  display-gear-mobile:
    fontFamily: "Montserrat"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Montserrat"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Montserrat"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Montserrat"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Montserrat"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Montserrat"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.8px
  mono-lg:
    fontFamily: "Red Hat Mono"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
```

## Layout & Spacing

The mobile layout uses a **Fluid Grid** (`390px` viewport) with generous breathing room for a comfortable UI density. Page margins are `20px`, card internal padding is `20px`, and vertical/horizontal grid gaps are `16px`. Cards never touch edge-to-edge without breathing room, and secondary metrics are grouped cleanly in balanced 2-column or 3-column sub-grids.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **frosted glassmorphism** and **tonal layering** rather than harsh 1px neon outlines:

- **Glass Cards:** Use translucent dark surface containers (`bg-dark-surface-container/65 backdrop-blur-xl`) paired with a soft 1px ghost border (`border border-dark-outline-variant/35`) and subtle inner highlight.
- **Nested Tiles:** Inside a glass card (such as the 4 tyre temperature cells or fuel metrics), step up to `bg-dark-surface-container-high/55` with no heavy borders.
- **Ambient Depth:** Soft, wide-diffused ambient shadows (`shadow-xl shadow-black/25`) lift floating navigation pills and primary CTAs gently off the background.

## Shapes

Every surface, button, and indicator uses soft, continuous **rounded corners** instead of sharp 90° or chamfered racing cuts. Outer glass cards use `rounded-2xl` (`20px`) or `rounded-3xl` (`24px`), nested metric tiles use `rounded-xl` (`16px`), and buttons, status badges, and bottom navigation bars use `rounded-full` (`9999px`) or `rounded-2xl`.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are smooth, damped, and unobtrusive so live telemetry updates remain calm to read. Interactive controls respond immediately; glass sheets and view switches decelerate smoothly.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, precise, motorsport-authentic. Avoid aggressive all-caps shouting for body copy; use clean sentence case for descriptions and subtle uppercase tracking (`label-sm`) only for compact telemetry headers (`TYRE TEMP °C`, `FUEL MANAGEMENT`).
- **Terminology:** Keep Gran Turismo 7 telemetry terms exact (`Local Feed`, `Sample Rate`, `Server Connection`, `Connect as Director`, `Practice`, `Gap · Prev Lap`).
- **Numbers:** Always use `tabular-nums` with `font-mono` (`Red Hat Mono`) for lap times (`0:00.000`), speeds (`KM/H`), temperatures (`°C`), percentages, and gaps (`±-.---`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html`: `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html`: `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html`: `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html`: `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html`: `typography-display`, `typography-body`, `typography-label`
