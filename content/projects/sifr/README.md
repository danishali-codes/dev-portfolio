# Sifr

Sifr (صفر, "zero") is the budgeting app I wanted and couldn't find: one that
understands UAE bank SMS and statements, and doesn't need a paid AI service to
tell me where my salary went. It started out as Fuloos, was called Qadr for a
while, and lives under [Silsila Labs](https://silsilalabs.com), the small app
studio I set up for Sifr and Sabr. The name, logo and colours all come from one
brand file, so the next rename is a one-line change.

It's an Android app with a web workspace next to it. The phone reads bank
messages as they arrive, and the web is where I look at the bigger picture.
Try it at [qadr.silsilalabs.com](https://qadr.silsilalabs.com): "Explore the
demo" opens a sample workspace that runs entirely in your browser and is thrown
away when you leave. The APK is on the GitHub releases page.

## What it does

- **Bank SMS on Android.** The app picks up bank messages in the background,
  routes each one to the right account by its card number, and can go back
  through older messages. Nothing goes into the ledger until you approve it in
  the Inbox, grouped by merchant so a month of coffee is one tap. If a bank
  sends a format it hasn't seen, you can teach it once and that stays on the
  phone.
- **Category suggestions.** Expenses get a suggested category from the model I
  built for Ledger, my NLP project at uni (it's in the University folder). If
  you switch it on, it also learns from the categories you pick.
- **Accounts and transfers.** Current, savings, credit card and cash accounts,
  in more than one currency, with AED as the reporting currency. A transfer is
  a single row, so a credit card payment never counts as spending.
- **Imports.** CSV and PDF statements with saved column mappings per bank,
  plus pasted SMS or email alerts. Anything that looks like a duplicate is held
  back for review.
- **Recurring payments.** Sifr spots rent, bills and subscriptions in your
  history, matches new transactions to them, and forecasts the next 30, 60 and
  90 days without touching your real balances.
- **Planning.** Monthly budgets per category, savings goals, net worth, and
  reports with budget against actual over any date range.
- **Arabic.** The whole app works in Arabic with a right-to-left layout, in
  light and dark.
- **Households.** A shared home workspace next to your personal one, with
  shared budgets and categories, split expenses, and a month-end summary of who
  paid and who owes whom.
- **Alerts.** Optional email or push alerts for upcoming bills and budgets
  running out.

## How it's built

- React and TypeScript on Vite. The web app is on Vercel, and the Android app
  wraps the same code with Capacitor plus native Kotlin for SMS capture.
- Supabase for sign-in (email, Google and two-factor codes) and storage, with
  row level security so every record is visible to its owner only.
- Amounts are stored as whole numbers, never floating point.
- Tests cover the money maths, transfers, recurring schedules, matching,
  forecasts, SMS parsing and the database rules, with Playwright checks for
  the web and phone layouts.

## What's next

Offline editing on the phone, passkeys and OCR for scanned PDFs.
