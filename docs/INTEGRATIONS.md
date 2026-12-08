# Integration contracts — before production

## Public site metadata and deployment

- Set `PUBLIC_SITE_URL` to the approved production origin (scheme + host). This enables absolute canonical/social URLs and the sitemap with reciprocal `ca-ES`, `es-ES`, and `/ca/` `x-default` alternates. Do not publish a guessed hostname.
- The static host should honor `public/_redirects` (`/` → `/ca/`). Keep `robots.txt` public and confirm sitemap availability after deploying with the site URL set.
- Supply `PUBLIC_CONTACT_EMAIL` only after the committee confirms the address. Member names remain hidden unless `PUBLIC_SHOW_MEMBERS=true` and explicitly authorized `Nom I. — curs` values are configured.

## Map tiles

- Leaflet and the accessible event list are already wired. Coordinates and venue names must come from confirmed content; never use approximate or demonstration coordinates as real meeting points.
- The default URL uses the OpenStreetMap standard tile service. Keep visible attribution, identify the application where appropriate, honor the tile server's caching headers, and do not prefetch, bulk-download, or offer offline tile packs. The standard OSM tile endpoint is best treated as a low-volume/demo default, not a production SLA.
- **Production recommendation:** for sustained public traffic, use a dedicated tile provider with a suitable free tier and published usage limits/terms instead of relying on the community standard tile endpoint. Compare privacy, attribution, cache policy, and rate limits before selection; put its XYZ template in `PUBLIC_MAP_TILE_URL`. No provider account, key, or tracking is configured by this repository.

## Contact and subscription

- Current forms use local mock services only: they validate in memory and store/transmit nothing. The API adapters in `src/services/` are contracts only; no endpoint is connected and no client secret is present.
- A real contact endpoint must validate server-side, protect against spam, rate-limit, minimize retention, disclose the recipient/retention policy, and return localized validation/error states.
- A real subscription endpoint must require affirmative consent, send a double-opt-in confirmation, persist status and consent evidence server-side, support confirmation and unsubscribe, and implement RFC 8058 one-click unsubscribe headers plus the corresponding POST endpoint. Do not send messages until the legal copy, sender identity, frequency, retention, and contact channel are approved.
- The under-14 consent wording, privacy notice, and legal notice are deliberately marked pending. Replace only after qualified review; do not infer or fabricate obligations, deadlines, or responsible-party details.

## Chat

- The current local simulated provider replies only with fixed, published-copy snippets; it sends no transcript to a service. `ApiChatProvider` documents a same-origin `/api/chat` adapter but remains unused. Any future server provider must enforce the displayed informational scope and political-persuasion/legal-advice guardrails, disclose retention, and keep credentials server-side.
