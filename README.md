# Attendly

**An offline timetable, attendance tracker and deadline list for one student.**

Can you miss the next lecture and stay above your subject's threshold? If you are already below it, how many classes will get you back? Attendly answers both questions from your marked sessions. The same screen shows the next class, its room and the next three deadlines.

**Version 1.1.0** · Offline study planner · Attendance forecast · Responsive phone preview

![Light mode with next class, attendance, class list and deadlines](docs/screenshots/today.png)

[Watch the 36-second walkthrough](docs/screenshots/walkthrough.gif) · [Phone layout](docs/screenshots/mobile.png) · [Dark mode](docs/screenshots/dark.png)

## What’s new in 1.1

- **Forecast** lets you try attending or missing up to five upcoming classes. The chart follows the subject’s own target. Try missing one of the next Linear Algebra classes, then tap Reset. The simulation leaves all attendance records untouched.
- **Study plan** finds gaps before a task deadline. Choose a 25, 50 or 90 minute session, then save a time. Open Tasks to move or remove the block. The task keeps its existing due date and reminder.
- **Small screens** use a compact header, a weekly chart that fits all seven days and class controls that move below their labels when space runs out. Add buttons sit in the header, clear of the scrolling content.

<p>
  <img src="docs/screenshots/forecast.png" alt="Attendance forecast with five upcoming classes" width="30%">
  <img src="docs/screenshots/study.png" alt="Available study sessions before a deadline" width="30%">
  <img src="docs/screenshots/saved.png" alt="Task list showing a saved study block" width="30%">
</p>

## Try the preview

From a fresh checkout, run `npm ci` and `npm run demo` to generate **Attendly.html**. Keep it beside **Attendly-Mobile.html**. Open the mobile preview in Chrome or Edge to switch between 320, 360, 390 and 430 pixel widths. Open **Attendly.html** directly for the full browser layout. It runs locally and includes its fonts, icons and demo data. The sample semester starts relative to the first visit. Tap a check, cross or minus for present, absent or cancelled. Open Attendance and select a subject to correct past entries or mark a future date. Tap a task title to edit it.

To enter your own schedule, go to **Settings → Reset all data**, type **RESET**, then select **Set up my semester**. Reset erases that local copy. Export it first if you want to keep changes. **Settings → Load demo data** restores sample data in preview and development builds.

## Install on Android

The version 1.1.0 APK targets ARM64 phones running Android 7.0 or later. The APK and temporary Wi-Fi download link are distributed separately. To install a local development build, run `npm ci` then `npm run android` with Android Studio and a device or emulator set up. Release build instructions are below.

The installed app works offline. It opens with an empty semester setup. To transfer your browser data, export a JSON backup from Settings and import it on the phone. Import replaces the semester already on the phone.

## Run the project

Use a current Node 22 LTS or newer and npm. From the folder containing package.json run

```sh
npm ci
npm run web
```

The regular app opens semester setup on first use. Add a subject under Attendance, then create a weekly class from Timetable. Use the chart button in Attendance to reach Stats. Open `/dev/kit` in a development build for the component gallery.

For a phone, run `npm start` and scan the QR code in a matching SDK 58 Expo Go client. A custom Android preview build is configured in eas.json. To build with a configured Expo account, run `npx eas-cli@latest build --platform android --profile preview`. This command sends the project to EAS and may consume build quota.

| Command | Result |
| --- | --- |
| `npm run build` | Regular Expo web export into dist |
| `npm run demo` | Seeded web export plus standalone Attendly.html |
| `npm run preview` | Serve the most recent dist on [localhost](http://127.0.0.1:4783) |
| `npm run typecheck` | Strict TypeScript |
| `npm run lint` | ESLint with Expo configuration |
| `npm test -- --coverage` | Domain rules, components, storage and reminder reconciliation |
| `npx expo-doctor` | Expo dependency and configuration checks |

## Architecture

```text
Expo Router screens → UI components → React context and state
                                      ├── Pure TypeScript domain rules
                                      ├── Versioned Zod backup schema
                                      ├── Repository → SQLite on native / localStorage on web
                                      └── Local notification reconciliation on native
```

Expo SDK 58, React Native 0.88, React 19.3 and strict TypeScript share one screen implementation across phone and desktop. Date-fns handles local calendar dates. SVG draws the ring, chart and campus. Reanimated handles motion and responds to reduced motion. FlashList renders grouped tasks.

At a 75% threshold, 9 present and 1 absent allow two more absences. With 7 present and 3 absent, the next two must be attended. The comparison uses integers and the display rounds down. Cancelled and unmarked classes contribute zero to both counts.

## Verification

The 41 tests cover the attendance math, free-time search, application components, reminders and SQLite migration. The browser layout check covered eight screens at nine widths from 320 to 1366 pixels, including landscape. It also exercised long labels, dark mode, simulated misses and study block persistence. SQLite tests run the application's SQL against Node's in-memory SQLite engine. Scheduling tests use a simulated native notification service.

The browser walkthrough covered setup, required fields, timetable conflicts, marking and undo, subject editing, task completion, statistics, dark mode, reloads and JSON export/reset/import. The preview uses a separate storage key from the regular build.

### Android verification and follow-up checks

The signed ARM64 update opened the existing semester on an Android 15 emulator. The test suite also checks that the database migration preserves an existing task and that a saved study block survives a round trip through SQLite. Export a backup from Settings before moving your data to a different device. Physical phone behavior, notification delivery and screen reader navigation still need testing.

For a local rebuild, run `npm ci` and `npx expo prebuild --platform android`. The Expo config disables Android backup and blocks legacy storage and overlay permissions. The local Android packaging plugin enables native library extraction for ARM64 and compatible emulators. The release build removed the generated debug signing assignment in android/app/build.gradle. From android on Windows, use `.\gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a '-Pexpo.useLegacyPackaging=true'` with JDK 17 and the Android SDK. Align and sign the resulting unsigned APK with the Android build tools. Keep the original signing key for updates. Private signing material is excluded from the source archive.

With a test APK installed and Maestro available, run the following commands on an isolated test device. Each flow clears the app's local data.

```sh
maestro test e2e/01-semester.yaml
maestro test e2e/02-tasks.yaml
maestro test e2e/03-overlap.yaml
```

For a delivery check, enable notifications, add a task two minutes ahead and background the app. Confirm it appears once. Repeat and complete the task before the deadline to verify cancellation. Set the class alert to 10 minutes and schedule a class 12 minutes ahead. Check that marking a second class cancels its alert. Browsers do not schedule reminders.

## Privacy

All data stays on your device. Attendly uses no account, analytics or cloud sync. A JSON export contains your personal schedule and notes. Only share it with people you trust.

Browser storage belongs to the current browser profile and origin. File storage behavior can vary by browser, filename and private mode. Use a stable localhost address for regular web use and keep a JSON backup before clearing browser data. Moving the HTML file does not transfer its records. Importing a validated backup replaces the current semester after confirmation.

## Project notes

[Decisions and trade-offs](docs/decisions.md) · [Demo script](docs/demo-script.md) · [Interview notes](docs/interview-notes.md) · [Future ideas](docs/backlog.md)

Future work includes testing larger semester histories and moving the SQLite adapter to incremental writes.
