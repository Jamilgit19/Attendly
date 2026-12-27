# Interview notes

## A passing percentage that stays honest
The failure case is a displayed 75% for a student with 748 of 1,000 attended. Rounding makes the student look safe. The implementation floors the percentage and uses integer cross multiplication to decide status. The tests also check the recovery result is minimal by trying one fewer class.

## Two local stores, one contract
A student can mark attendance without a network. An interviewer should be able to use a browser without compiling native modules. The same snapshot and backup schema serve both. SQLite uses foreign keys, a transaction and ordered migrations. The web adapter uses localStorage. A failure-injection test checks a partial write cannot destroy the previous semester.

## Keeping reminders accurate
Editing a deadline or cancelling a class can leave a stale notification. Reconciliation compares the desired set with native pending identifiers and content keys. It removes obsolete alerts and creates missing ones. Calls are serialized to avoid scheduling races. Reopening the app refreshes the next week. The trade-off is that reminders beyond the rolling horizon need the student to reopen the app.
