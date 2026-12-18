# Playing Thinkle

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

**Overzicht** shows seven days of activity. Use **Verversen** to refresh. **Spelers** lets parents assign an optional nickname to a browser island or clear its playtime. Clear the nickname separately by saving an empty value. **Apparaten** groups usage by estimated device type. Shared profiles appear together. The game sends active seconds and device category every 15 seconds during play and on hiding the page. Counting stops after a minute without input. Offline time may be lost. SQLite stores daily totals and the latest report time per island and device category for the selected retention period (30 days by default). No raw user agent is stored.

**Leerinzichten** filters by island and the last 7 or 30 days. A play visit starts per island, device category and calendar day after a gap of at least 30 minutes or on first activity. Learning counts use the most recent 500 events. Each valid submission counts once. New exercises record difficulty, whether the result changed, and whether it was low, high or correct. Exact answers are never sent. Older events lack exercise identifiers and remain in aggregate counts only. Closing a tab without a recorded exit does not count as skipping. A declined invitation is separate from leaving an exercise. The report describes behavior and cannot determine intent or reasoning ability.

Under **Instellingen → Rekenniveau**, choose **Opwarmen** for short exercises, **Automatisch** for a warm-up followed by multi-step challenges after a correct answer per topic, or **Uitdaging** for immediate challenges. Save with **Opslaan** and reload the game. The choice applies to all islands. Automatic progression uses each island’s recent learning history. Animals start their own warm-up with each conversation.

Match the island code in the game to the dashboard. Select topics for invitations, choose intensity, adjust review spacing and verification reminders, and cap model calls per minute per device IP. Reload the game after changing settings. Learners can still open tools directly. Review up to 500 learning events per island or delete them. The log describes in-game actions and cannot establish mastery. Generated requests in the inbox are selected from supported categories. Approval never executes code. An adult can export an edited development request separately.

World saves live in `~/.thinkle.sqlite`. Confirmed edits, undo and appearance changes trigger autosave immediately. Rapid edits can share a revision. Bewaar saves the current confirmed island on demand. Place or confirm a preview first. Up to 30 previous snapshots per island are recoverable from the dashboard. Close the game before restoring and reload afterwards. The app retries transient errors while open. Wait for ✓ Opgeslagen. Pending changes are also stored in session storage when available and retried on refresh in that tab. Keep the tab open until the server confirms the save. If another tab changed the island, Bewaar asks before replacing its version. Keep separate database backups before upgrades. Historical backups require separate retention and deletion management.
