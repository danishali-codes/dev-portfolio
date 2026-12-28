# Sabr

Sabr (صبر, "patience") started as a medicine reminder for Android and has grown
into a small health tracker. One pill a day is fine with a phone alarm. Five
medicines, some twice a day, one only on Fridays and one every other week, is
not. Sabr knows the schedule, asks "did you take it?" and remembers the answer.

It began as a replacement for Samsung Health's Medications feature, which
isn't available in the UAE. It's free and open source (GPL-3.0), and it now
lives under [Silsila Labs](https://silsilalabs.com), the small app studio I set
up for my apps. The APK is on
[sabr.silsilalabs.com](https://sabr.silsilalabs.com) and the GitHub releases
page.

## What it does

- **Today, at a glance.** Home shows two rings, doses taken and doses taken on
  time, above the day's schedule. Step back and forth through the days from the
  header, and a weekly dose you missed stays in a "Still due" card until you deal
  with it.
- **Schedules.** Every day, chosen weekdays, every few days or weeks, on/off
  cycles like 21 on and 7 off, monthly, or as needed. Work-day and weekend
  schedules move the dose times themselves, home time stays put while
  travelling, and Ramadan mode moves doses to suhoor and iftar using prayer times
  worked out on the phone.
- **Reminders you answer from the notification.** Taken, Snooze, Skip and
  "I didn't take it" buttons. They use Android's alarm-clock delivery so battery
  saver can't hold them back, and they can repeat until you answer. There's a
  Galaxy Watch tile and home screen widgets too.
- **Doses and stock.** Strength and amount are kept apart (500 mg, 3 tablets),
  half tablets, ml and partial doses work, and stock is counted so you get a
  refill alert with roughly how many days are left.
- **Medicine search and interactions.** Search a built-in list of common UAE
  brands and the US RxNorm list, or scan the box. Interactions are checked
  against a short built-in list and the US drug labels from openFDA. The app
  says plainly that this isn't complete.
- **A Health tab.** Cards for steps, sleep and heart rate (read from Samsung
  Health through Health Connect), mood, blood sugar, blood pressure and CPAP.
  Pick the dates and how each card sums them up: average, median, lowest,
  highest or total.
- **Machines and supplements.** CPAP, nebulizer and oxygen machines get a
  nightly check-in and parts reminders. Supplements get their own ring and stay
  out of the streak.
- **Insights that don't punish you.** A late dose still counts. Only a dose
  never taken breaks the streak, freezes cover the odd bad day, and planned
  skips don't count at all. There's a consistency score, a month and year in
  review, 43 badges, and a PDF report for any period to take to a doctor.
- **Only what you need.** First-run setup asks what you want to track, and
  everything else stays off until you turn it on.

## Privacy

There's no account, no analytics and no server by default. Everything stays on
the phone. Online medicine search and medicine names in reminders are off until
you turn them on. Backups are password-locked files you keep where you like
(Google Drive works), and there's an optional fingerprint or PIN lock.

If you run your own PocketBase server, Sabr can keep an encrypted backup there
and let a family member see whether today's doses were taken. It's encrypted on
the phone first, so the server can't read it.

## How it's built

- React Native and Expo with Expo Router, written in TypeScript, plus a small
  Java Wear OS tile. Its colours and spacing come from the shared Silsila Labs
  tokens, and its website is built from `@silsilalabs/ui`.
- SQLite on the phone for medicines, doses, readings and history.
- The schedule, streak, reminder and dose logic is plain TypeScript with unit
  tests, kept apart from the screens.
- GitHub Actions runs the tests, builds and signs the APK, opens it on an
  emulator for screenshots, and publishes a release. The screenshots here are
  from version 0.22.

## What's next

Arabic with a right-to-left layout, and an F-Droid listing. It's Android only
for now.

Sabr is a reminder tool, not medical advice.
