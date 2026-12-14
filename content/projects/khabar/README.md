# Khabar

Khabar (خبر, "news") is a home page for the people who watch things on my home
Jellyfin server: one place to see whether the server is up, follow the shows and
films they've asked for, find what's new, and get recommendations.

It's the newest app under [Silsila Labs](https://silsilalabs.com) and the first
one built for my homelab rather than for everyone. It's at the very start: the
repository is set up, and the features below land one at a time.

## What it will do

- **Status.** A public page showing whether the server and its services are up,
  read from Uptime Kuma.
- **Sign in with Jellyfin.** People use the account they already have. Jellyfin
  admins are Khabar admins.
- **My dashboard.** Your requests and where they are, what was added recently,
  and what you were in the middle of watching.
- **Later.** Recommendations from watch history, a notice board, a message when
  something you asked for is ready, and a way to report a broken file.

## How it's built

- React and TypeScript on Vite, using the shared Silsila Labs design tokens so
  it looks like a sibling of Sifr and Sabr.
- A small Hono server on Node serves the app and its API. It's the only part
  that talks to Jellyfin, Jellyseerr and Uptime Kuma, so API keys and internal
  addresses never reach the browser.
- SQLite through Node's built-in `node:sqlite` for Khabar's own data: sessions,
  announcements and settings.
- It's packaged for Docker on the homelab and reached through a Cloudflare
  tunnel, with a health check that CI tests on every change.
