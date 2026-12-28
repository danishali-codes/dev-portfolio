# Silsila Labs

Silsila (سلسلة) means a chain or a series. Once I had a few apps of my own, a
budget tracker, a medicine reminder and a jewellery tracker, I wanted them to
feel like one family without becoming copies of each other. Silsila Labs is the small studio I set
up to hold them, at [silsilalabs.com](https://silsilalabs.com), with the code
on [GitHub](https://github.com/silsilalabs).

## The apps

- **Sifr** (صفر, "zero"): a budget tracker for Android and the web that reads
  UAE bank SMS. It's in `~/projects/sifr`.
- **Zewar** (زیور, "jewellery"): a record of your gold, silver and jewellery,
  worth today against what you paid, that can feed Sifr's net worth. It's in
  `~/projects/zewar`.
- **Sabr** (صبر, "patience"): a free, open-source medicine reminder and health
  tracker for Android. It's in `~/projects/sabr`.
- **Khabar** (خبر, "news"): a home page for the people who use my Jellyfin
  server, still early. It's in `~/projects/khabar`.

Every name is an Urdu and Arabic word ending in R.

## How they fit together

- **One design system.** Every app builds from `@silsilalabs/ui`, an open
  package on npm with React components on React Aria, design tokens, English and
  Arabic messages, and the logos. Change it once and each app picks it up. Each
  app keeps its own colours, in light, dark and black themes: plum and lilac for
  Sifr, navy and ice blue for Zewar, teal and mint for Sabr.
- **Private by default.** No ads, no trackers and no selling data. Apps that
  sync keep a separate database per app, and Sabr needs no account at all.
- **Open where it can be.** The app code is public on GitHub, with plain-language
  privacy policies.
- **One template.** New apps start from a shared template, which is how Khabar
  began.
