# Changelog

All notable changes to Friz Telemetry. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions match
`expo.version` in `app.json`.

## [Unreleased]

### Added

- Driver selection shows each driver's photo from the relay server. The photo
  fills the card behind the name; drivers without one show their initials.

### Changed

- Driver cards are tall portrait cards that reach the bottom of the screen,
  with the first name large and the rest of the name beneath it.
- "Select driver" sits in the top bar. The subtitle, the registered-drivers
  count and the app logo and name are gone from the driver selection screen.

## [1.0.2] - 2026-12-18

Earlier versions were not tagged, so this entry covers everything up to 1.0.2.

### Added

- Live race-director messages from the relay, shown as popups on the
  dashboard.
- Le Mans (Circuit de la Sarthe).
- Yellow PIT timer overlay while the car is in the pit, with pit stops
  worked out from the car's speed.
- Nine dashboard layouts, switched by swiping up and down, with navigation
  arrows.
- Last-lap fuel use and a fuel projection.
- Live lap delta against the session's best lap.
- Proximity radar page in server sessions.
- Finds the console on any LAN or hotspot.
- Game-reported standings, unknown rows and session best laps in the
  overlay.
- Director mode with camera and replay controls and a position grid; the
  controls work without a selected driver.
- Track map with live driver positions, a leaderboard from the server's
  standings, and sector and gap boxes.
- Bundled track data, with per-session tracking of the map, lap delta,
  sectors and heading.
- Driver PSN IDs, and the app remembers which driver you joined as.
- The telemetry socket reconnects on its own, and http(s)/ws(s) is picked
  from the server address.

### Changed

- Calm Frosted-Glass Indigo redesign, following an earlier GT7 Glass
  redesign.
- New app icon, adaptive icon and splash screen.
- Local track matching is skipped during server sessions.
- Raw decrypted telemetry is what gets sent to the server.

### Fixed

- Each dashboard page is exactly one screen wide.
- Dashboard pages scale down to fit smaller screens.
- Track detection stops once a full lap matches no known track.
- The Buffer polyfill is set through `globalThis`.

### Performance

- Telemetry is batched into one store update per frame, capped at about
  20 Hz, and packets that reach JavaScript too late are dropped.
- Server packets round their floats and the number of frames in flight is
  capped with an ack window.
- Only the dashboard page in view renders, and moving map markers are native
  views over a memoised track.
- The newest overlay frame is published at about 25 Hz.

[Unreleased]: https://github.com/eincode/friz-telemetry/compare/833c957...HEAD
[1.0.2]: https://github.com/eincode/friz-telemetry/commits/833c957
