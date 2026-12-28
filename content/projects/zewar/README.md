# Zewar

Zewar (زیور, "jewellery") keeps a proper record of the gold, silver, platinum
and palladium I own, as jewellery or as coins and bars, and shows what it's
worth today against what I paid. In the UAE a lot of savings sit in a drawer as
22K bangles bought years apart, and I wanted to know what they're actually
worth without doing the sums on a calculator at the souk.

It's the newest app under [Silsila Labs](https://silsilalabs.com), and it can
feed a summary into Sifr so my metals show up in my net worth there. Try it at
[zewar.silsilalabs.com](https://zewar.silsilalabs.com): "Explore the demo" opens
a sample collection that lives in your browser and is gone when you close the
tab.

## What it does

- **Pieces.** Name, type, metal and purity (gold by karat, the others by
  fineness like 925 sterling), metal weight and total weight, where and when I
  bought it, what I paid, making charges, a stones estimate, condition, tags,
  notes and up to 12 photos.
- **Coins and bars.** A coin or bar is a piece too, with its mint and serial
  number, and its premium over metal value takes the place of making charges.
- **Portfolio.** What everything is worth today, what I paid, the gain or loss,
  a breakdown by metal and purity, and sold pieces against what they cost.
- **Rates.** Live prices in AED per gram for each metal and purity. If my
  jeweller quotes a different rate, I can enter it and Zewar uses that instead.
- **Zakat.** An estimate of zakat on gold and silver at today's prices, against
  the gold or silver nisab, with worn jewellery counted or left out. It's
  arithmetic, not a ruling.
- **Sifr link.** An optional one-time code links Zewar to Sifr, and a piece can
  be kept out of Sifr's net worth if I'd rather it stayed separate.
- **My records.** A JSON copy of every piece to download, and a way to add
  pieces back from one.

## How it's built

- React and TypeScript on Vite, built from the shared `@silsilalabs/ui`
  components with Zewar's own navy and ice blue theme, in light, dark and black.
- Supabase for sign-in (email link or Google) and storage, with row level
  security so every piece and photo is visible to its owner only.
- Prices come from a free public feed, refreshed at most every 15 minutes and
  kept on the device so the last known prices still show offline.
- Money is stored in fils and weight in milligrams, both whole numbers, the
  same as Sifr. The valuation and zakat maths are plain functions with tests.

Spot price isn't what a shop pays you. Dubai jewellers buy back a little under
their board rate and don't refund making charges, which is why the Rates page
takes your jeweller's numbers.
