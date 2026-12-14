# Deploy on Grok Build

The page is the static files in `public/`. Chat is `POST /api/chat`.

- `server.js` — Express, for local running (`npm start`)
- `api/chat.js` — the same handler, for Grok Build / Vercel

Both read `ANTHROPIC_API_KEY` from the environment. Neither file contains the key. The model and the knowledge-base prompt stay on the server. Without the key, the page still loads and chat replies that it is offline.

`npm run build` checks that the page and the prompt files agree. There is no asset compile step.

After the app is published, attach `www.byrdhouse.pro` from the app's Domain tab and copy the CNAME that tab shows into Cloudflare DNS (this domain's nameservers are Cloudflare). Turn the Cloudflare proxy off for that record. Point the apex at `www` with a redirect, or add the apex in the Domain tab and use the records it shows. Remove the old Railway address (`153.52.255.22`) when the new site answers.
