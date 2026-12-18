# Thinkle

A Dutch and English creative learning world for desktop browsers on a trusted home network. Open [Thinkle](http://10.0.1.148:5067) with WebGL 2. Use the same browser profile and URL next time. The browser holds a random island key. Clearing site data or using private browsing can lose access to that island.

## Language

Open the cog in the upper right and choose Nederlands or English. The same menu contains nature sounds, camera view and zoom. Open the notebook (Mijn eiland / My island) for your objects and Pip’s ideas. Switching reloads the game and keeps the same island and learning history. Finish any preview and wait for the save confirmation first. The browser remembers the language. Try “a pink house 6 by 4” or “pool 8 by 4”. Both decimal points and commas work for money. English text and command aliases live in `public/lang-en.js`. Dutch is the fallback. Keep item names and topic identifiers in Dutch in saves and events.

## Explore

The original 20 × 16 plot remains in the meadow. The coastline now encloses about 33,200 square metres. Buildings use the same metre grid even when the camera rotates.

- Hold arrow keys or WASD to walk relative to the camera. Click open ground to walk there. Use Kaart for a longer trip and press a movement key to take over.
- Drag the view to turn and tilt. Scroll or use + and − to zoom. Bovenaanzicht gives a straight-down view.
- Follow the golden Bergpad to Sneeuwtop. Build on flat grass or the summit. Walk into the lake or sea to swim with Pip. Meer and Zee are also destinations on the map. Steep mountainsides and the map edges block travel. Choose a clear spot away from trees and other objects. Leave a metre around pools.
- Open Bouwen and choose Buiten, Binnen, Accessoires or Eten. Kleding is under Accessoires. Pip suggests one activity at a time near the character, with Ja, leuk! and Later. Select a placed object on the island or in Mijn eiland. Choose an exercise under Rekenen met, or use Verplaats, click a new spot and confirm with Plaatsen. Annuleren keeps the old position.
- Choose Draai 90° to turn a selected object. Each turn keeps the same grid corner and checks the new footprint. For a house, garden or pool, choose Formaat aanpassen, adjust Breedte and Lengte and choose Bewaren. The preview warns when a smaller size would remove tiles or decorations.
- Binnen includes Keuken and Wasruimte. Under Inrichting, choose Kaptafel to change the avatar’s hairstyle or Kattenmand to let Pip rest. Click Pip roepen or start walking to bring Pip along again.
- The avatar's last stop is local to this browser. Project saves still use the server.

## Try it

- **Tuin** — place a 5 × 4 garden. Accept Pip’s invitation or type Breuken, plant a design, compare the selected share and press Controleer. Bewaar ontwerp keeps the flowers even if you leave the challenge. Maak een hek turns a perimeter check into a fence.
- **Pizza** — pick slices, compare fractions, decimal commas and percentages, then serve them. Try Geld, Delen, Vermenigvuldigen and Korting. Enter money with a decimal comma. Koekjes, Donuts and Cupcakes have trays of ten pieces for the same exercises.
- **Zwembad** — ask for “zwembad 8 bij 4”. Try 30 tiles, inspect the gaps, request help, count squares and add more. Choose Glijbaan for a slide ride or Zwemmen to swim with Pip.
- **Huis** — adjust levels, add a roof and switch to Kijk binnen for a cutaway. Try different furniture, shapes and generated floor stamps. Rotate a sofa or bed while placing it. Click the door or use Deur openen and Deur sluiten.
- **Furniture** — select a sofa, armchair, chair or park bench and choose Zitten. Choose Liggen on a bed. Use Opstaan or a movement key to stand up.
- **Animals** — click a rabbit or robin to chat. Choose Ja, leuk! for a short counting or multiplication puzzle, or Tot ziens to leave.
- **Pip** — try “Organiseer een feestje met eten en drinken” or “Hoe lang is de rand?”. The companion can interpret supported Dutch requests and preview combinations. Select Ideeën van Pip for a model-independent path. Undo applies to world edits during the current session.
- **Kleding** — change outfit, hair, skin and hat. Use Van dichtbij to inspect a selected project and Eiland to zoom out.

## For parents

On the home network open [Ouders](http://10.0.1.148:5067/ouders). The server creates a local password on first run. Read it on the Mac mini with `cat ~/.thinkle.sqlite.parent`. The dashboard API accepts requests from the Mac mini and its home subnet (10.0.1.0/24) with that password. Browsing to /admin also opens the login page. Keep the service on a trusted private network. HTTP traffic is unencrypted.



**Overzicht** shows seven days of activity. Use **Verversen** to refresh. **Spelers** lets parents assign an optional nickname to a browser island or clear its playtime. Clear the nickname separately by saving an empty value. **Apparaten** groups usage by estimated device type. Shared profiles appear together. The game sends active seconds and device category every 15 seconds during play and on hiding the page. Counting stops after a minute without input. Offline time may be lost. SQLite stores daily totals and the latest report time per island and device category for 30 calendar days, pruning older rows on the next report. No raw user agent is stored.

**Leerinzichten** filters by island and the last 7 or 30 days. A play visit starts per island, device category and calendar day after a gap of at least 30 minutes or on first activity. Learning counts use the most recent 500 events. Each valid submission counts once. New exercises record difficulty, whether the result changed, and whether it was low, high or correct. Exact answers are never sent. Older events lack exercise identifiers and remain in aggregate counts only. Closing a tab without a recorded exit does not count as skipping. A declined invitation is separate from leaving an exercise. The report describes behavior and cannot determine intent or reasoning ability.

Under **Instellingen → Rekenniveau**, choose **Opwarmen** for short exercises, **Automatisch** for a warm-up followed by multi-step challenges after a correct answer per topic, or **Uitdaging** for immediate challenges. Save with **Opslaan** and reload the game. The choice applies to all islands. Automatic progression uses each island’s recent learning history. Animals start their own warm-up with each conversation.

Match the island code in the game to the dashboard. Select topics for invitations, choose intensity, adjust review spacing and verification reminders, and cap model calls per minute per device IP. Reload the game after changing settings. Learners can still open tools directly. Review up to 500 learning events per island or delete them. The log describes in-game actions and cannot establish mastery. Generated requests in the inbox are selected from supported categories. Approval never executes code. An adult can export an edited development request separately.

World saves live in `~/.thinkle.sqlite`. Confirmed edits, undo and appearance changes trigger autosave immediately. Rapid edits can share a revision. Bewaar saves the current confirmed island on demand. Place or confirm a preview first. Up to 30 previous snapshots per island are recoverable from the dashboard. Close the game before restoring and reload afterwards. The app retries transient errors while open. Wait for ✓ Opgeslagen. Pending changes are also stored in session storage when available and retried on refresh in that tab. Keep the tab open until the server confirms the save. If another tab changed the island, Bewaar asks before replacing its version. Keep separate database backups before upgrades. Historical backups require separate retention and deletion management.

## Installation and verification

Use Node 22.13+ with node:sqlite. Run `npm ci`, optionally `npm run model`, then `npm start`. HOST defaults to 10.0.1.148, PORT to 5067. Set THINKLE_DB to use a separate database. The home deployment uses PM2 process `thinkle`.

The model installer downloads a pinned [multilingual MiniLM model](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) into ~/.thinkle-models/pip. During play the server loads local files only. It embeds a short Dutch request and picks a matching intent from a fixed set. Capability checks and templates control actions and replies. Ambiguity can cause a poor match. No external model requests, free-form generated dialogue, raw chat logs, generated code or automated feature deployment. Without weights, the local keyword parser and manual tools remain available.

Run `npm test` for arithmetic, validation and scheduling. Use an isolated test server for browser journeys to avoid creating test islands on the home deployment. Install Chromium with `npx playwright install chromium` or set CHROME to a compatible executable. Run the server from the repository root in one terminal.

```sh
HOST=127.0.0.1 PORT=5167 THINKLE_DB=/private/tmp/thinkle-testing.sqlite npm start
```

In another terminal, with the local model installed and ready, run

```sh
export URL=http://127.0.0.1:5167 TEST_DB=/private/tmp/thinkle-testing.sqlite
node admin-browser.mjs # Chrome, fresh test database only
node check-ops.mjs
npm run journeys
node exploration.mjs
```

The operations test changes the test server's settings and restores them. Browser journeys create synthetic worlds, review the test proposal, simulate a dropped save and check persisted results.

## Delivery status

| Plan | Implemented and tested | Remaining evidence or limits |
|---|---|---|
| 0 · Architecture | Three.js with two cameras, plain JavaScript modules, SQLite, versioned saves and bounded commands | Verify responsiveness on the actual MacBook. No independent Phaser build |
| 1 · Pool | Free choice, contextual Pip, placement, previews, temporary visual feedback, counting, undo and saves | Observe voluntary investigation in a real playtest |
| 2 · Sandbox | Rooms, garden, fence, decorations, outfit, pizza, fractions and arithmetic | Furniture placement remains permissive. No detailed physics |
| 3 · Adaptation | Local records, delayed recall rules, hints, skip behavior, contextual invitations and parent controls | Initial heuristics require repeated playtests. No claim about learning outcomes |
| 4 · Expansion | Local semantic intent matching, compound projects, seeded visual patterns, roof and stacked levels, parent proposal workflow | Upper levels are visual. The ground floor is editable. Art uses constrained procedural generation, with no external image provider |
| 5 · Reassessment | Pizza table exercises food sharing, prices and discounts in the existing world | Rides, multiplayer, voice, larger worlds, other subjects and autonomous development remain optional directions |

The four design documents describe the longer-term product. This README describes the current playable release.

## Developer playtests

Start from the Git checkout with development dependencies installed and
`THINKLE_DEV=1 npm start`. Leave this variable unset for player deployments.
Visit `/dev` on the trusted home network and enter the parent password.
The game at `/` has no reporting controls. The developer view uses the same
world as the game, so use a separate THINKLE_DB for disposable playtests.

* Press F1 (Fn+F1 on a Mac) or click Report. Capture happens before the dialog
  appears. Mark the screenshot with arrows, circles or boxes. Esc returns to play.
  Use macOS Dictation on HTTP. Browser speech recognition requires a compatible
  secure context and may use an external service.
* Save for later writes a timestamped PNG and JSON under `.devnotes/<id>/`.
  Inspect the frame before sending. World state, build, camera, selected objects,
  annotations and recent errors accompany it. Keep personal details out of reports.
* Enter or Fix now releases the report to the local Factory service on port 8766.
  Inbox supports selecting multiple saved notes and retrying an unsent note.
  The Thinkle Factory project and watcher must be configured on this host.
  The coding agent can see the attachments and the note may appear in Git history.
  Each report requests its own fix commit and review. A merged report becomes
  processed. Review and deployment are separate. No coding credentials go in the game.

Run `npm test` for offline checks. For browser verification use a disposable
checkout with `THINKLE_DEV=1 THINKLE_DB=/private/tmp/thinkle-playtest.sqlite HOST=127.0.0.1 PORT=5167 npm start`
and run `node dev/check.mjs` there with Playwright Chromium installed.
This saves a local test note without dispatching a job.
