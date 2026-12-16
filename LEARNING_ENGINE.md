# Thinkle | Learning engine

PRD 0.1 design proposal. Give conceptual mathematics and independent thinking roughly equal attention across activities. A child can decorate for an entire stretch of play without answering a question.

## From play to an opportunity

On a meaningful event such as opening a tile preview, the director reads the [world hooks](ARCHITECTURE.md#capability-registry), enabled topics, project, recent interactions and due concepts. Filter out unsupported tasks, stale geometry, declined invitations and interruptions during active editing. Prefer a relevant due concept, then a different mechanic from the previous one. If nothing fits, stay quiet.

Relaxed, Balanced and Focused are proposed parent presets for frequency, repetition, assistance and verification cues. Test Balanced first. Leave cooldowns and practice minimums open. A skip always returns control. The [companion](COMPANION_PROTOCOL.md) can phrase an invitation. The director owns eligibility and the engine owns the result.

## Confirmed rules for play

Keep practice optional while enforcing physical outcomes at meaningful milestones. An order of 18 tiles leaves two gaps in a 20-square floor. Acknowledge full coverage only when the gaps are filled. A skip leaves the goal open and the entire room usable. Never require a written calculation to finish.

- **First encounter.** If the player requests help finishing the pool, build one row together. Let her complete the rest visually.
- **Transfer.** Start the bedroom without a prompt. Keep help one click away. Wait for a finish attempt or help request before pointing out incomplete coverage. Ask her to find the shortage first. After another guess or uncertainty, count distinct empty squares interactively. On completion briefly display the actual addition.
- **Repeated skips.** After several sessions of declining opportunities, offer an easier challenge in an activity she already enjoys. If she declines that offer, suppress further invitations until a different project starts or the next session begins. Keep requested help available. The threshold for repeated skips remains open.

Record whether investigation began before any cue. A guided count demonstrates participation with help. Keep it separate from an independent check. An unfinished task can still contain evidence of independent investigation.

## Concept map

| Concept | World action | Evidence to look for |
|---|---|---|
| Oppervlakte | Cover a pool bottom or bedroom floor | Counts square units, then connects rows × columns to m² |
| Omtrek | Trace the edge or build a fence | Adds side lengths in m and distinguishes edge from interior |
| Breuken | Share a pizza, divide a garden | Identifies the whole, equal parts, numerator and denominator. Compares fractions and repeats a portion |
| Kommagetallen and procenten | Link a grid, number line and price | Places tenths and hundredths and connects them to a fraction and percentage |
| Vermenigvuldigen and delen | Buy several portions or share a total | Selects the operation from what is known and what is sought |
| Geld | Compare unit and total prices | Uses cents, estimates and checks a euro amount |

Start with area and perimeter, then fractions early. Add cross-topic challenges after the individual relationships are familiar. A 6 × 5 m floor at € 12 per m² costs € 360. Ask separately what to cover, how much material is needed and what it costs.

## Proposed challenge contract

A server instance binds a registered template to facts at a specific revision. The illustration uses a controlled overestimate. Send only the visible subset to the browser. Keep the evaluator and concealed facts server-side.

```json
{
  "schemaVersion":1,"id":"c1","template":"coverRectangle@1",
  "source":{"worldId":"plot1","revision":17,"objectId":"bottom1"},
  "concept":"area.rectangle","context":"pool.bottom",
  "mechanic":"checkClaim","goal":"exactCoverage",
  "visible":["length","width"],"discoverable":[],
  "claim":{"value":50,"unit":"m2"},
  "input":{"kind":"quantity","units":["m","m2"]},
  "tools":["measure","grid","preview"],
  "evaluator":"rectangleArea@1","assistance":3,
  "exit":["help","skip","pause"]
}
```

Require registered template, compatible hook, resolvable source, supported input and units, valid assistance range 1–5 and a reachable solution. Restrict parameters to data. Reject arbitrary expressions. Recompute on the server before judging. If the source changed, retire the attempt without counting an error and offer a refreshed preview.

Other input kinds include goal, information sufficiency, operation, prediction, ordering, comparison and equal-part selection. Separate a judgment about a claim from a replacement quantity. A child can demonstrate a solution with tiles. Free text can request help without becoming the grading channel.

## Evaluator examples

- For 8,000 × 4,000 mm, divide the product by 1,000,000 to obtain **32 m²**. Divide twice the sum by 1,000 for **24 m**. Exclude walls, depth and walking space. Highlight the interior or trace the outline to explain a unit mismatch.
- Use whole metre edges and 1 m² tiles for the first order. Preview 30 with two empty squares, 32 with full coverage and 50 with 18 left over. Fifty is sufficient. Ask whether it fits **exactly**. Resolve the claim visually even when the player leaves early. Avoid fractional tile purchasing until cutting and rounding rules exist.
- For a rectangular garden showing only 6 m length, accept “Ik mis de breedte”. Measuring reveals 4 m. Trace 6 + 4 + 6 + 4 = 20 m. Do not silently assume a square.
- For one of ten equal slices synchronize 1/10, 10/100, 0,1 and 10% on the same whole. Four such slices give 4 × 1/10 = 2/5. Compare 1/4 and 1/5 on equal wholes. Store rational values exactly. Distinguish rounded displays from exact equivalence.
- Four slices at € 2,50 each cost € 10,00. A different € 20,00 pizza shared five ways costs € 4,00 per share. Parse Dutch decimal commas, store integer cents and reject ambiguous input with a formatting example.

## Assistance and return visits

Move from (1) manipulating every square to (2) guided rows, (3) a partial grid, (4) independent calculation with optional tools and (5) applying the relationship in an unfamiliar setting. Keep help available at every level. Level 5 changes context, so record context separately.

Proposed first scheduling rule, subject to playtesting:

1. Record concept, context, strategy, assistance actually used, outcome and next eligible date. A single correct answer never establishes mastery.
2. After independent success, try one less cue next time. Offer retrieval on days 2, 4 and 7 after a day 1 encounter, if play provides a suitable opening. Carry missed opportunities forward without stacking them.
3. After assisted success, keep similar support available on request in the next context. After repeated guesses offer a concrete tool or one worked row. A skip supplies no correctness evidence. Respect a break immediately.
4. Alternate recall and transfer. Try halves with a pizza, a container, a garden and finally a short unfamiliar prompt connecting 1/2, 0,5 and 50%. Offer feedback after the attempt. Track delayed recall separately from same-session practice.

Occasional confidence choices can guide the next hint. Rapid revisions, help requests and abandonment are ambiguous. Never infer intelligence, diagnosis or mood.

## Proposed local event model

```json
{"v":1,"eventId":"e9","sessionId":"s2","challengeId":"c1","seq":9,
 "type":"verification_started","concept":"area.rectangle","context":"pool.bottom",
 "tool":"grid","cue":"none","assistanceUsed":0,"elapsedDaysSincePractice":3}
```

Deduplicate by event ID. Order by session sequence and store the local encounter date for scheduling. Zero assistance used means no hint taken. Record offered support separately. Suggested events cover presentation, inspection, missing information, prediction, operation, answer, cue, check, revision, hint, skip, completion and revisit. Avoid raw chat.

Count one opportunity per presented challenge with usable pre-commit verification. Record the strongest cue preceding the first deliberate check as none, subtle or explicit. A visible default grid alone is no check. A later prompt cannot change an earlier independent check.

**Independent verification rate** = eligible challenges with a deliberate uncued check before commitment ÷ eligible challenges. Include skips in the denominator and show their count separately. Show counts and “geen gegevens” for zero opportunities. Test how skips affect interpretation.

Link a revision to an intervening inspection or preview to flag possible evidence use. A sequence of guesses alone earns no reasoning acknowledgment. Show parents concrete observations by concept, assistance, delay and context. Compare with occasional unfamiliar tasks before drawing broader conclusions. See [evaluation and tests](IMPLEMENTATION_PLAN.md).
