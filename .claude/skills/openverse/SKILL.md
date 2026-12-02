---
name: openverse
description: Find real recorded sound effects, music and images under Creative Commons / public domain licences via the Openverse API (api.openverse.org). Use when the user wants a real recording (not a synthesized one) of a sound, a CC0/free sound effect, or a free-licence image, and to download it with its licence and credit line.
---

# Openverse

Openverse (WordPress) indexes ~1B CC-licensed and public-domain images and audio (freesound, Jamendo, Wikimedia, ...).
No key is needed for light use (anonymous: about 100 requests/day, 20 per page).

## Search

```bash
# audio; for images use /v1/images/
curl -s "https://api.openverse.org/v1/audio/?q=footsteps+gravel&license=cc0&page_size=10" \
 | python3 -c "import sys,json;[print(r['id'],r['license'],r['duration'],r['title'],r['url'],sep=' | ') for r in json.load(sys.stdin)['results']]"
```

Useful filters (query string):
- `license=cc0,pdm` – no credit needed. `license_type=commercial` / `modification` – allowed for ads/edits.
- `source=freesound` (best for SFX), `category=sound_effect|music|podcast`, `length=short|medium|long`
- `extension=wav|mp3|ogg|flac`, `page=2`

Details for one result: `/v1/audio/<id>/`. `url` is the file to download; `foreign_landing_url` is the original page;
`attribution` is a ready-made credit line. `duration` is in milliseconds.
Files are served from the source's host (freesound: `cdn.freesound.org`, Wikimedia: `upload.wikimedia.org`).

## Download

```bash
curl -sL -o step.wav "<url from result>"
```

## Licence rules (always tell the user)

- `cc0`, `pdm`: free for anything, no credit.
- `by`, `by-sa`: credit required – paste the result's `attribution` text in the video description/credits.
- `*-nc`: not for commercial use (ads, paid client work). `*-nd`: no edits.

When none fits, `earshot make "<sound>"` synthesizes one in code instead.

If a request returns `CONNECT tunnel failed, response 403`, `api.openverse.org` is not in the environment's allowed hosts.

HTTP 429 "Request was throttled" means the anonymous quota for this machine's IP is used up (cloud IPs are shared).
Fix: register once (`POST /v1/auth_tokens/register/` with name, description, email; confirm the email), then get a
12-hour token with `POST /v1/auth_tokens/token/` (`grant_type=client_credentials`, client_id, client_secret) and send
`Authorization: Bearer <token>`. Never write the client secret into a file in the repo.
