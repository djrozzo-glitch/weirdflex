# Berghain analytics

Use the tagged URL for organic Instagram placements. Keep the final slash. Append a room fragment only after the query string when sharing an invitation.

- Bio — https://weirdflex.online/berghain/?utm_source=instagram&utm_medium=social&utm_campaign=berghain&utm_content=bio
- Story — https://weirdflex.online/berghain/?utm_source=instagram&utm_medium=social&utm_campaign=berghain&utm_content=story

The gallery and lobby share the existing yes/no preference in browser storage. Only consenting browsers send events. PostHog pageviews count visits to the lobby, including direct links. This includes both `/berghain/` and its identical `/berghain2/` copy. Use `wf_route` to distinguish them. Filter on the event property `wf_page = berghain`. The `wf_source` property prefers the explicit UTM source, then Instagram's referrer or browser signature, then the referring host or direct. A browser signature indicates the app used to open a link, not proof of a campaign.

| Event | Meaning |
| --- | --- |
| `berghain_start` | One successful entry per play, with mode solo, host or guest |
| `berghain_room_created` | The host entered a new room |
| `berghain_room_joined` | A guest successfully connected |
| `berghain_play_time` | Incremental foreground seconds, every minute and on hide or leave |
| `berghain_leave` | Explicit in-game departure or disconnect |

Sum seconds for total visible play time. Browser termination can lose the final partial minute. A session can contain several starts. Counts exclude people who decline analytics or block the SDK. Do not equate server asset requests with visitors.

Run `node --test tests/berghain-analytics.mjs` to check the consent flow, event payloads, timing and integration points. For a live smoke test, open a tagged link, verify the lobby pageview and source, then enter Free roam and return to the lobby. Decline in a fresh browser and verify that no PostHog script loads.
