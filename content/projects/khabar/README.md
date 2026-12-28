# Khabar

Khabar (خبر, "news") is a home page for the people who watch things on my home
Jellyfin server: one place to see whether the server is up, follow the shows and
films they've asked for, find what's new, and get recommendations.

It's part of [Silsila Labs](https://silsilalabs.com), and the first app there
built for my homelab rather than for everyone. It's still early: the app, the
server and the hosting are in place, and the features below land one at a
time.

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

- React and TypeScript on Vite, built from the shared `@silsilalabs/ui`
  components with Khabar's own theme, so it looks like a sibling of Sifr, Zewar
  and Sabr.
- The site is on Vercel, and a small Hono server on Node runs the API on the
  homelab. It's the only part that talks to Jellyfin, Jellyseerr and Uptime
  Kuma, so API keys and internal addresses never reach the browser.
- SQLite through Node's built-in `node:sqlite` for Khabar's own data: sessions,
  announcements and settings.
- The server is published as a Docker image for amd64 and arm64 on every
  change, and the homelab pulls it and serves it through a Cloudflare tunnel.
  CI builds the image and checks its health endpoint first.
