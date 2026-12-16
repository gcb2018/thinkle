# Thinkle | Technical architecture

Design proposal for PRD 0.1 · Thinkle is the repository name. The game title remains open.

A child opens a desktop browser on the home network, builds on a persistent plot and returns tomorrow. The same pool must have the same dimensions in the building view, the companion's reply and the saved world. One authoritative world model makes that possible.

## Deployment and boundaries

Start with one Mac mini service and a browser client. Keep these modules independently testable within that service.

| Boundary | Owns | Contract |
|---|---|---|
| Browser | Dutch controls, avatar movement, camera, selection, grid and tentative edits | Sends intent and revision. Renders accepted state and labelled previews |
| World | Object graph, geometry, placement, construction rules and undo | Pure command evaluation returns a change set or a reason |
| Content | Versioned schemas, capabilities, blueprints and local assets | Resolves definitions into validated components |
| Mathematics | Units, exact quantities, measurements and comparisons | Computes facts from canonical geometry |
| Learning director | Opportunity selection, assistance, evidence and scheduling | Uses [learning contracts](LEARNING_ENGINE.md) and may choose silence |
| Companion gateway | Context filtering, provider calls, moderation and tool dispatch | Accepts [typed proposals](COMPANION_PROTOCOL.md) |
| Storage | Atomic saves, migrations, backup and recovery | Commits validated changes against a revision |
| Parent service | Authentication, permissions, policy, usage and data controls | Checks authority on every parent operation |

Proposed baseline for discovery is TypeScript, React, Node.js, SQLite, versioned JSON Schema and local asset files. Compare a local service with Docker Compose on restart, backup and operator effort. No external player account is required. Keep provider adapters optional.

## Rendering decision

Try Three.js with simple stylized meshes first. Consider React Three Fiber if it simplifies synchronization. Use one scene with angled exploration and orthographic overhead editing. Map pointer hits to world coordinates, then snap in domain units. Direct editing works even when the avatar stands elsewhere.

Use the [prototype comparison](IMPLEMENTATION_PLAN.md#0--test-the-architecture) before committing. A second floor and interchangeable assets are useful probes even though full multilevel construction comes later. Keep meshes, pixel coordinates, camera and animations out of saves. Record the decision, measurements, tradeoffs and conditions for revisiting it.

## Proposed world snapshot

Ground axes are x and z. Elevation is y. Store whole millimetres and quarter turns initially. The origin is a corner of the footprint. A child transform is relative to its parent. Derive world bounds before testing collisions.

```json
{
  "schemaVersion": 1,
  "worldId": "plot1",
  "revision": 17,
  "projects": [{"id":"p1","kind":"pool","status":"building"}],
  "objects": [{
    "id":"bottom1","projectId":"p1","parentId":null,"type":"surface",
    "positionMm":[2000,0,3000],"quarterTurns":0,
    "components":{
      "rectangle@1":{"lengthMm":8000,"widthMm":4000},
      "finish@1":{"material":"tile","color":"turquoise"}
    }
  }]
}
```

Require unique stable IDs, valid project and parent references, acyclic containment, finite bounded dimensions, allowed materials and compatible components. Reject unknown fields and versions. Revalidate children and clearance on resize. Derive area and perimeter on demand. A walking margin affects placement only. Its size remains a design parameter.

A blueprint is a reusable assembly with local IDs, parameters, constraints and component references. Instantiate with fresh IDs in one transaction. A room adds wall segments and furniture to a surface. A garden uses boundary segments. A pool uses the surface and a clearance constraint. Preserve unfinished assemblies as projects.

## Capability registry

Each entry binds declarative data to an installed implementation. Example entry for a rectangular footprint follows. The whole metre step is a pool exercise option, independent of geometry precision.

```json
{
  "id":"rectangle","version":1,
  "parameters":{"lengthMm":"positiveInteger","widthMm":"positiveInteger"},
  "constraints":["withinPlot","permittedOverlap"],
  "interactions":["resize","measure","preview"],
  "dependencies":[],
  "learningHooks":["area","perimeter","compareLengths"]
}
```

Resolve parameter types and constraint names against a closed catalogue. Check dependency versions and parent policy before exposing interactions. Bind hooks to deterministic functions. Supply the companion only the eligible subset.

1. Recombine installed parts or change a supported property at runtime. Validate the entire assembly and apply the edit policy below.
2. For future artwork, stage the file separately. Check moderation, decoded type, dimensions, size, attachment points and renderer compatibility. Publish an immutable local asset reference only after validation. Keep the prior version on failure.
3. For missing behavior, offer an honest simplification or a parent proposal. A decorative cart cannot carry a rider without a movement capability. Only separately tested software releases can register executable behavior.

## Edit policy and project progress

Apply a small, reversible change immediately when the player explicitly requests it and the target is unambiguous. For example, recolor the selected tiles and show Undo. The server checks the actual change set. Preview layout changes, removals, new assemblies and companion suggestions, then require approval. Clarify ambiguous requests first. Both paths use the same permission, revision, validation and undo checks.

Keep task completion separate from room availability. Persist an exact-coverage goal and the placed tiles. Derive remaining gaps from current geometry on load and after edits. Leaving a task or dismissing a challenge keeps the unfinished floor visible. Movement, furnishing and decoration remain available throughout the room.

## One edit from request to save

For “Maak dit zwembad groter”, resolve the selection and ask which edge to extend. A drag and a companion suggestion both submit an object ID, expected revision, command ID and typed arguments.

1. Authorize the actor, check schema and capability, then simulate against revision 17. Show the proposed footprint, clearance conflicts and new measurements.
2. On confirmation, recheck revision and constraints. A stale preview prompts a fresh review. Invalidate challenges bound to changed facts.
3. Atomically write the new snapshot, command receipt and reversible change. Deduplicate retries by command ID. Publish revision 18 only after commit. On failure retain the last save and offer retry.
4. Undo applies a validated inverse as a new revision. Prevent dangling references. Keep historical learning observations separate from build history.

## Persistence and operations

Proposed SQLite records cover profiles and avatars, world snapshots and projects, command receipts and undo history, versioned content manifests, parent settings, usage, proposals, learning events and derived profiles, project summaries and optional conversation history. Keep credentials in a server secret store referenced by configuration. Keep asset blobs outside the web root.

Save each committed edit and durable project draft. Show pending saves explicitly. On reconnect load the last committed revision before retrying pending commands. Never depend on a browser close event.

Back up a consistent database snapshot with its referenced assets before migrations and on a schedule. Test restore in an isolated directory. Validate versions, references and asset integrity before switching. Preserve the prior save if migration fails. Decide backup retention and deletion propagation before recording child data.

## Conditions for live use

The PRD sets the safety boundaries. The controls below are a proposed implementation.

- Restrict access to the household network. Protect credentials and sessions in transit. Separate player and password-protected parent sessions. Enforce server permissions even for direct requests.
- Keep secrets out of browser responses, prompts, content and logs. Apply usage reservations before provider calls, reconcile actual cost and enforce rate, spending and asset limits.
- Review provider conditions for child use and data handling before enabling external interaction. Minimize outgoing context. Keep learning history local. Support parent review and deletion of conversations, summaries and learning records including derived data.
- If a provider is disabled, unavailable or over budget, preserve building, saving, deterministic challenges and local Dutch hints. Never retry a world mutation through the model.

Open decisions include renderer, service packaging, provider, plot limits, save retention and recovery targets. Resolve them with the evidence in the [delivery plan](IMPLEMENTATION_PLAN.md).
