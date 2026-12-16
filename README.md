# Thinkle

Dutch home-network prototype. Open http://10.0.1.148:5067 on the home network in a desktop browser with WebGL 2. Use the same browser profile and URL to return to the same island. Each browser holds a random plot key in local storage. Clearing site data or using private browsing can lose access. Undo history lasts only until reload.

Try “zwembad 8 bij 4”, click Plaatsen and inspect Pip’s idea. Try laying 30 tiles. Use Klaar? and Help, switch to Bovenaanzicht and click the gaps. For a fresh project choose Huis and click a clear patch of grass. Pip understands a small set of Dutch keywords, dimensions and colors locally. No external model or chat history. Names and art are provisional.

## Operations

Node 22.13+ with node:sqlite. Run npm ci and npm start. HOST defaults to the Mac mini LAN address. Use HOST=127.0.0.1 for local-only development. Saves live in ~/.thinkle.sqlite. The installed service is managed with pm2 under the name thinkle. Use pm2 restart thinkle after server changes.

Run npm test for geometry. Install Chromium with npx playwright install chromium and run node browser.mjs against the running LAN service for an isolated test plot. CHROME can point to an existing Chromium binary. RESTART=1 additionally restarts the local Thinkle PM2 service during that test.

## Scope

Three.js orthographic views share a single scene. This first experiment uses plain JavaScript with no build step. Test editing clarity and performance on the player's MacBook before deciding on a renderer. SQLite stores revision-checked snapshots. Geometry validation runs in the client. This prototype assumes a trusted LAN with plain HTTP and no accounts. Keep it off the public internet and avoid personal data.

Still open are server-side world validation, backup and recovery UI, parent controls, live provider review, adaptive scheduling, fractions, full construction tools and child playtesting. The four design documents describe the intended product.
