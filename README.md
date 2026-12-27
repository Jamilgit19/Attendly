# Attendly

**An offline timetable, attendance tracker and deadline list for one student.**

Can you miss the next lecture and stay above your subject's threshold? If you are already below it, how many classes will get you back? Attendly answers both questions from your marked sessions. The same screen shows the next class, its room and the next three deadlines.

**Status** · Signed Android 1.0.0 release · Offline web preview · 35 automated tests passing · Android 15 emulator smoke test passed

![Light mode with next class, attendance, class list and deadlines](docs/screenshots/today.png)

[Watch the 36-second walkthrough](docs/screenshots/walkthrough.gif) · [Phone layout](docs/screenshots/mobile.png) · [Dark mode](docs/screenshots/dark.png)

## Try the preview

From a fresh checkout, run `npm ci` and `npm run demo` to generate **Attendly.html**. Open it in Chrome or Edge. It runs locally and includes its fonts, icons and demo data. The sample semester starts relative to the first visit. Tap a check, cross or minus for present, absent or cancelled. Open Attendance and select a subject to correct past entries or mark a future date. Tap a task title to edit it.

To enter your own schedule, go to **Settings → Reset all data**, type **RESET**, then select **Set up my semester**. Reset erases that local copy. Export it first if you want to keep changes. **Settings → Load demo data** restores sample data in preview and development builds.

## Install on Android

The signed version 1.0.0 APK targets ARM64 phones running Android 7.0 or later. The APK and temporary Wi-Fi download link are distributed separately. To install a local development build, run `npm ci` then `npm run android` with Android Studio and a device or emulator set up. Release build instructions are below.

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

The local checks passed strict type checking, ESLint, 35 Jest tests across four suites, Expo Doctor, web exports and Android JavaScript export. The domain suite reached 100% statement, branch, function and line coverage. SQLite tests run the application's SQL against Node's in-memory SQLite engine. Scheduling tests use a simulated native notification service.

The browser walkthrough covered setup, required fields, timetable conflicts, marking and undo, subject editing, task completion, statistics, dark mode, reloads and JSON export/reset/import. The preview uses a separate storage key from the regular build.

### Android verification and follow-up checks

The signed release passed Android APK signature and alignment checks. On an Android 15 emulator, the app installed, launched, created a semester and retained it through a forced stop and cold start. The Android HTTP download matched the release file by SHA-256. Physical phone behavior, notification delivery and screen reader navigation still need testing.

For a local rebuild, run `npm ci` and `npx expo prebuild --platform android`. The delivered build disabled backup in the generated application manifest and used `tools:node="remove"` for READ_EXTERNAL_STORAGE, WRITE_EXTERNAL_STORAGE and SYSTEM_ALERT_WINDOW. The release build removed the generated debug signing assignment in android/app/build.gradle. From android on Windows, use `.\gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a` with JDK 17 and the Android SDK. Align and sign the resulting unsigned APK with the Android build tools. Keep the original signing key for updates. Private signing material is excluded from the source archive.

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
