# Decisions

## Attendance arithmetic
Only present and absent sessions enter the denominator. A cancelled session stays visible in history. Attendance compares 100 × present with the integer threshold times total and floors the displayed percentage. The deficit divided by (100 − threshold) gives the number of consecutive classes needed, rounded up. This keeps 3 present and 2 absent at an 80% threshold at exactly 5 recovery classes. Subject thresholds start at the semester default and can change independently.

## Persistence
A screen reads one consistent snapshot. Read interfaces cover each collection and a repository commits the full unit of work. The bounded workload is one student's semester. SQLite rewrites these small collections in one transaction. An interrupted write rolls back. As the workload grows, change the native repository to issue only the affected row updates. The browser saves one validated JSON value per origin. A missing session is equivalent to unmarked. Opening a long history causes no writes. Marking or undoing upserts the slot and date pair.

## Migration and backups
The ordered SQL list in src/data/sqlite/migrations.ts is the schema source. At open, SQLite enables WAL and foreign keys, checks user_version, and migrates each missing version in a transaction. The app rejects newer versions. Both platforms validate imports with Zod, checking version, duplicate IDs, subject links, date bounds, and collisions before asking to replace the current data. Subject deletion explicitly removes linked tasks to match the deletion warning. Past attendance is cleared only after confirmation when moving a class to another day or subject.

## Local dates
All semester and session keys use local calendar dates. Slot times use minutes after midnight. Weekdays start on Monday. A task exactly due now is still current. Tomorrow and the following six days are separate groups. Stats use task due dates for the selected range. Sessions marked in advance count immediately.

## Planning and small screens

The forecast starts from all recorded marks, including marks entered in advance. It considers up to five future unmarked sessions, excludes cancellations and calculates the highest attainable percentage if every later session is attended. A simulated absence exists only while the forecast screen is open.

Each open task can reserve one local study block. The search uses the next seven calendar days between 08:00 and 22:00, up to the deadline. It offers the earliest start in each distinct free interval and excludes uncancelled classes and other open tasks’ saved blocks. A later timetable or deadline edit can flag a conflict. No reminder or deadline changes automatically. SQLite migration 2 adds a nullable study column. Old JSON backups remain valid because study blocks are optional.

Layout choices use safe area insets and the available width adjusted for system font scaling. On compact phones the add actions move to the header, class actions use their own row, and time fields stack. The weekly graph uses measured chart width. Longer date ranges can scroll horizontally.

## Platform choices
Android installs the ARM64 native libraries on disk. Direct APK loading failed to locate the React Native library on an Android 15 emulator using ARM translation. The Expo config plugin applies the same setting after a fresh prebuild.

Expo Router handles screens, with a persistent desktop navigation bar and compact phone tabs. The preview build uses synthetic data relative to first opening. It has its own browser storage key. Normal builds begin at setup. The standalone file embeds the web build and fonts and uses hash routes on file URLs. Run the source on localhost for a consistent storage origin. There is no service or cloud account.

Expo Document Picker, File System and Sharing implement the native JSON picker and share sheet. Expo's template supplies navigation and animation peer dependencies. Class alerts are reconciled against the next seven days using deterministic identifiers. An overdue reminder is delivered once after a minute. The device retains a record of scheduled deadlines to prevent repeated overdue alerts. Native delivery depends on user permission and OS policies.
