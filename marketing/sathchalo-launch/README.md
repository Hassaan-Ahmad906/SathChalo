# SathChalo promotion pack

Prepared 29 December 2026. Use `post-caption.txt` for a full post or
`short-caption.txt` for a shorter version. Open [gallery.html](gallery.html)
to browse the poster and all screenshots locally.

## Images

The poster is `poster@2x.png` (**2160 × 2700**). Its editable original is
[in Figma](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=118-228).

Seven uncropped screenshots are in `screenshots/`, each **1179 × 2556**:

| File | Screen |
| --- | --- |
| `01-welcome-dark.png` | Welcome, Forward logo and introductory route artwork |
| `02-home-dark.png` | Approved student Home and main navigation |
| `03-find-a-ride-dark.png` | Ride finder and Smart commute entry |
| `04-calendar-dark.png` | Mobile calendar selection |
| `05-map-dark.png` | Actual map rendering with a synthetic position and demo public point |
| `06-ride-details-dark.png` | Example ride, driver, vehicle and contribution |
| `07-chat-dark.png` | Private conversation with invented demo messages |

Suggested post order: poster, Home, map, chat; add the calendar or ride finder
when showing the planning flow. Images retain their full mobile aspect ratio.

## Capture and privacy

These are captures of the current **React Native web UI** at a 393×852 mobile
viewport and 3× pixel density, not physical-phone photographs or Figma mockups.
They use synthetic authentication/content in a loopback-only capture session.
Names, messages, coordinates, dates, seats and the PKR 150 contribution are examples,
not real users, a live booking, advertised pricing or guaranteed availability.
Retain the caption's demo-content and university-verification disclosure.

Actual map tiles come from the app's existing OpenFreeMap integration; visible
map attribution is retained. No live Supabase account, approval, booking, message,
call or provider setting was changed. No credential or identity-document screen
is included. App code and the published APK remain unchanged.

PNG dimensions, file decoding, capture completion, page errors and horizontal
overflow were checked. All seven screens were visually reviewed. The map was
allowed to finish loading before capture. See `capture-manifest.json` for source,
capture type, filenames, dimensions and checksums.
