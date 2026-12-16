# Thinkle | Implementation plan

Proposed sequence and acceptance checks for PRD 0.1. This document describes future work. No prototype results are assumed.

## First playtest priority

The strongest sign of success is **self-initiated investigation when something goes wrong**, even if the player leaves the project unfinished. Look for an uncued action such as measuring, inspecting gaps or trying a revised preview. Record the snag, first action and timing of any prompt. If no snag occurs, record that the behavior was unobserved. Track completion, help and voluntary return separately.

## First decision

Can the player ask for something new, encounter a relevant puzzle and still want to keep building? Test all three in the pool slice before expanding the catalogue. A reliable calculation alone cannot answer the product question.

| Hypothesis | Demonstration | Reason to revisit the design |
|---|---|---|
| Dynamic creativity | Ask for a turquoise pool with a path on one side. Preview, accept, undo, recreate and reload without a build or restart | The request requires a new preset, a deployment or manual data edits |
| Contextual intelligence | Select one of two pools, ask to widen it and inspect a tile claim based on the updated dimensions | The companion confuses objects, uses stale facts or interrupts with an unrelated task |
| Enjoyment | Let the player encounter uncertainty, then freely continue, change projects or leave | Progress depends on adult prompting, or the player feels obliged to finish |

## 0 — Test the architecture

Depends on the PRD and review of the proposed [world model](ARCHITECTURE.md), [challenge contract](LEARNING_ENGINE.md) and [companion protocol](COMPANION_PROTOCOL.md). Use synthetic data and a scripted provider first.

1. Define the snapshot, capability registry, command, challenge, event and tool schemas. Build a fixture containing a plot, a pool, a room and two selectable objects. Test validation before rendering.
2. On the intended MacBook browser, try a lightweight Three.js scene with one angled and one overhead camera. Move the avatar, select overlapping objects, drag an edge, count grid cells, change a material and inspect a raised floor. Repeat the same tasks in a small Phaser comparison if readability, responsiveness or implementation effort leaves the choice unclear.
3. Record device, browser, scene size, frame times during drag, selection errors, grid readability, camera disorientation and effort to represent elevation. Prefer one 3D scene if editing remains precise and responsive. Prefer 2D if it materially improves play and elevation remains manageable. Document the tradeoff before building more tools.
4. Save, restart and restore. Load a new configuration at runtime. Run a typed companion proposal through preview and undo. Reject malformed content with no partial changes.

**Exit** — One fixture drives rendering, deterministic measurements, tool calls and persistence. Record the renderer decision and unresolved risks. A scripted exchange proves wiring only.

## 1 — First playable pool

Depends on slice 0. Offer a genuine choice from the start. Include a movable, resizable house footprint alongside the optional pool and free building. Keep full room construction for slice 2. Build in the following order. Keep each increment playable.

| Increment | Player experience | Acceptance check |
|---|---|---|
| 1A · Enter and create | Move around a small plot with a visible companion. Choose a color, place a rectangle, pause and return | Player enters independently. Remote selection works. Reload and service restart preserve the same project |
| 1B · Make space | Choose custom dimensions and drag the pool away from a house | Clearance conflict is visible and reversible. A legal position works. Camera changes preserve geometry |
| 1C · Investigate | Inspect a missing measurement, compare border and bottom, preview orders and revise | 8 × 4 gives 32 m² and 24 m. Orders of 30, 32 and 50 show two gaps, exact coverage and 18 spare tiles. Resize to 6 × 5 and obtain 30 m² and 22 m |
| 1D · Collaborate | Use Dutch buttons or free text, check a correct or clumsy suggestion, request a hint or skip | The selected object controls the offer. Incorrect claims resolve. Skipping leaves building available. An unsupported ride is described honestly |
| 1E · Finish and return | Install tiles, decorate, undo an AI change and return tomorrow | Confirmed changes survive restart. Unfinished work can resume. A new approved configuration, recolor, blueprint and parameterized challenge load in the running app |

Build parent access and provider controls alongside 1A–1D. Before live child interaction verify server-side parent authentication, topic and intensity controls, provider review, input and output controls, secret isolation, request and spend limits, local activity review and deletion. Test a provider outage. Keep the local experience available if live access is deferred.

**Exit** — Run the three demonstrations above. Use an approved live provider for the contextual intelligence claim. Mark it untested if only a stub ran. Record observations and decide what to change before expanding.

## 2 — Prove reuse and introduce fractions

Depends on the pool loop. Turn the same surface into a bedroom with walls, furniture and paths, then a garden with a fence. Allow incremental layout, rotate, resize, decoration, wardrobe changes and resuming any draft. Verify that shared geometry supports all three projects and that a bedroom can revisit area with fewer cues.

Introduce equal garden sections early. Link one tenth to 10/100, 0,1 and 10%. Change the selection and verify all representations update together. Reuse equal parts for pizza, multiplication, division and basic euro amounts. This completes the broader initial project and topic scope beyond the first pool demo.

## 3 — Adapt across visits

Depends on reliable local events and at least two contexts per tested concept. Add scheduling, progressive assistance, retrieval and transfer. Expose topic priorities, difficulty, cue frequency and verification history to parents. Use a simulated clock to test missed visits. Verify fewer prompts never remove help. Review evidence across contexts before adjusting defaults.

## 4 — Extend creativity safely

Depends on validated runtime content and parent review. Add compatible moderated artwork, larger assemblies, multiple floors and feature proposals. Test a decorative cart when movement is missing. Confirm approval creates no live code change. Require separate development, tests and parent deployment approval.

## 5 — Reassess future directions

Consider shops, rides, voice, collaborative play, additional subjects and development automation only after evaluating earlier slices. Multiplayer, a large world, a currency economy and a full curriculum are outside the first release.

## Acceptance scenarios from the product interview

| Slice | Test | Expected result |
|---|---|---|
| 1 | Ask for a house, then move and resize its footprint | Preview changes before approval. The pool remains optional |
| 1 | Request a tile recolor, undo it, then request a resize or removal | Color changes immediately and reversibly. Layout and deletion wait for approval |
| 1 | Ask the companion to finish the pool floor | Build one row together. Visual completion works without typing a number |
| 2 | Place 18 tiles on a 20-square bedroom floor | No unsolicited hint before a finish attempt. Help is one click away. Leaving and reloading preserves two gaps and full decorating access |
| 2 | Try to finish, then guess five more tiles | Companion asks for the shortage before revealing it. Clicking the same gap twice counts once. After filling both gaps, briefly show 18 + 2 = 20 |
| 3 | Simulate repeated skips across sessions and decline the easier contextual offer | No new invitation until a different project or next session. Requested help still works |

## Regression strategy

Vitest and Playwright are candidates. Keep the following cases independent of framework choice.

| Layer | Checks |
|---|---|
| Domain | Generated rectangles preserve area and perimeter under rotation. Doubling both edges quadruples area and doubles perimeter. Reject zero, overflow, wrong units and invalid graphs |
| Content and tools | Unknown capability, invalid asset, stale selection, duplicate confirmation and failed validation leave the last committed state intact |
| Learning | Correct and false claims, missing facts, decimal commas, equal wholes, skipped tasks, cue order, zero denominator and deduplicated events |
| Storage | Interrupted save, reconnect, undo, restart, backup restore, migration rollback and deletion of derived summaries |
| Parent and provider | Denied player access, redacted requests and logs, concurrent budget limits, unavailable model and rejected output |
| Browser | Run the pool journey in Dutch with mouse and structured controls. Repeat with free text, minimized dialogue, help and skip. Verify a second project uses the same tools |

Run deterministic tests on every change, browser journeys before merging affected flows and restore checks before schema releases. Keep live provider trials separate from repeatable fixtures.

## Playtest and decision log

After the safety checks, invite the player to make something she likes. Run any unchosen pool acceptance cases separately with a tester. Avoid coaching or requiring a calculation. Offer an ordinary opportunity to stop. Observe what she chooses after the first surprise, whether she checks without a cue and whether she later returns voluntarily. Ask “Wat zou je de volgende keer willen maken?” Accept no answer.

Record a short local note with the build, context, observed action, cue, assistance and voluntary next choice. Keep interpretation separate. If the player leaves, distinguish a confusing control from an unwanted interruption before changing difficulty. Compare a later bedroom attempt with the pool and, where useful, an unfamiliar problem. One session cannot establish retention or general thinking skills.

For each decision record the date, options, evidence, chosen direction and revisit trigger. Resolve renderer and storage in discovery, provider eligibility before live use, and dialogue frequency, learning minimums, reward style and assistance defaults through playtesting. Keep the game title, companion identity and future feature commitments open.
