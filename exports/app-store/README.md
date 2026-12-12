# App Store listing — Friz Telemetry

Paste each file into the matching App Store Connect field.

| Field (App Store Connect) | File | Limit |
| --- | --- | --- |
| Name | `name.txt` | 30 |
| Subtitle | `subtitle.txt` | 30 |
| Promotional text | `promotional-text.txt` | 170 |
| Description | `description.txt` | 4000 |
| Keywords | `keywords.txt` | 100 |
| App Review notes | `review-notes.txt` (add the video link) | — |
| App icon | `app-icon-1024.png` (1024×1024, no alpha) | — |
| iPhone 6.9" screenshots | `screenshots-iphone-6.9/` (2868×1320, upload in file order) | 10 |
| iPhone 6.3" screenshots | `screenshots-iphone-6.3/` (2622×1206), only if you fill the 6.3" slot | 10 |
| iPhone 6.1" screenshots | `screenshots-iphone-6.1/` (2556×1179), only if you fill the 6.1" slot | 10 |

The app is iPhone-only (`TARGETED_DEVICE_FAMILY = 1`), so no iPad screenshots are needed.
App Store Connect scales the 6.9" set down for smaller iPhones, so only the 6.9" slot is required.
Each folder only fits its own slot: a 2868×1320 file dropped on the 6.3"/6.1" slot is rejected.

Still to fill in yourself: support URL, privacy policy URL, copyright line,
primary category (Utilities fits; Sports is the alternative), age rating (4+),
and App Privacy.
