# Lantern-ko Motion System Rebuild

Status: architecture baseline + custom motion core + isolated OpenBone Coral rig prototype committed (live mascot integration pending)
Branch: `codex/mascot-motion-system-v1`
Base: `main` at `def89d535276409b7b3656d688662f711f4910f7`

## Objective

Replace the mascot's fragmented visual-animation implementation with one coherent, data-driven motion system. Preserve the existing mascot intelligence and all behaviour/physics contracts. The new system must let an AI developer author, tune, test and extend animation behaviours from reusable motion definitions without repeatedly changing the brain or asking the user to hand-author every animation.

This is a mascot-only rebuild. It is not a site-wide animation-library migration.

## Non-negotiable preservation boundary

The brain remains authoritative:

- Director, intention selection, Utility AI, behaviour decisions and priorities.
- Emotions and their semantic meaning.
- Personality, memory, affinity, social state and micro-behaviour selection.
- Context, thoughts, sound/conversation state and UI awareness.
- Movement commands, page-world coordinates, terrain discovery, navigation, climbing, Actor physics and drag/pet interactions.
- Existing event names and the public `MascotAnim` / emotion contracts unless a compatibility adapter is required.

The presentation system may interpret these outputs, but must never invent goals, destinations, intentions, emotion changes or new behavioural decisions.

Existing architecture contract:

`Director / store → MovementCommand → Actor (physics) → expression pipeline → CharacterRenderer → visual rig`

Existing renderer paths include the 3D GLB/procedural mesh route and the layered 2D artwork route. Keep the renderer boundary; replace the motion implementation behind it in controlled stages.

## Current repository findings

### Existing reusable intelligence and rig contracts

- `lib/mascot/store.ts` contains the behaviour-facing state and action API.
- `lib/mascot/types.ts` defines the current `MascotAnim` and `MascotEmotions` contracts.
- `lib/mascot/architecture.ts` documents the authority boundary.
- `lib/mascot/rig-adapter.ts` converts semantic expression/emotion/action/look state into continuous face channels.
- `components/mascot/Actor.tsx` owns physical movement; it must not be merged into the renderer.
- `components/mascot/CharacterRenderer.tsx` is the visual entry point for the 3D path.
- `components/mascot/GltfCompanion.tsx` already uses Drei's `useAnimations` and R3F's `useFrame` for GLB clips and procedural face/secondary motion.
- `components/mascot2d/Mascot2DEngineAdapter.tsx` is a useful example of a brain-to-visual adapter.
- `components/mascot2d/LanternKo2D.tsx` contains a large amount of valuable authored behaviour presentation: anticipation/commit/follow phases, face rig, speech gestures, listening, thinking, emotion body language, gaze, micro-motion and secondary spring motion.
- `components/mascot2d` contains the Coral layered artwork and its registration manifest. These assets are not a rig by themselves; the existing README explicitly says the suggested parent/pivot data is not an implemented skeletal rig.

### Problems the rebuild should address

1. **Too many independent animation clocks.** The 2D renderer and its hooks create several independent `requestAnimationFrame` loops for gaze, emotion inertia, secondary physics, breathing/saccades and related motion. The 2D live adapter also has its own gaze loop. This makes ownership, timing, pausing and profiling difficult.
2. **Per-frame React state updates.** Some visual hooks call React state setters on animation frames. This can cause avoidable component reconciliation and makes the renderer do more work than the pose calculation requires.
3. **CSS and JavaScript both own transforms.** The current 2D CSS contains many keyframe animations and transitions while the component also writes transform-related CSS variables and procedural values. Competing transform ownership makes blending and interruption harder to reason about.
4. **Motion definitions are scattered.** Behaviour presentation is split across component logic, hooks, CSS selectors and keyframes. A new animation often requires edits in multiple unrelated files.
5. **The 2D and 3D paths do not share a sufficiently explicit pose contract.** They should consume the same semantic motion frame, even if each renderer maps it to different rig controls.
6. **Current 2D artwork is not a fully authored skeletal model.** The existing PNG layers can be retained, but pivots, parent hierarchy, limb attachment, deformation and turn coverage need a deliberate rig specification and validation.

These are architectural observations from the current source, not claims that every existing animation is broken.

## Proposed architecture

### 1. Brain adapter (preserve)

A thin adapter reads the authoritative store/runtime and emits a read-only, renderer-neutral frame:

- action/state label (`idle`, `walk`, `jump`, `wave`, etc.)
- semantic expression and continuous emotion channels
- movement velocity, facing, grounded/airborne/landing signals
- gaze target and attention target
- conversation/listening/thinking/speaking state
- interaction impulses (pet, poke, drag, UI reaction)
- context/priority and interruption policy

The adapter must not mutate brain state. It translates existing data; it does not become a second brain.

### 2. Motion runtime (new, deterministic TypeScript core)

Build a small project-owned runtime with no React dependency:

- one timestamp/delta input per frame
- fixed maximum delta and stable behaviour after tab suspension
- deterministic spring integrator with bounded values
- named pose channels and rig controls
- base pose + additive overlays (emotion, gaze, speech, interaction, secondary physics)
- cross-fades and interruption/priority rules
- anticipation → action → follow-through → settle phases
- clip sampling and blend weights where authored clips exist
- reduced-motion mode and visibility/pause controls
- seeded procedural variation for reproducible tests
- explicit reset/dispose lifecycle

The runtime should produce one immutable `MascotMotionFrame`/pose snapshot per tick. It should not call React setters per animated property.

### 3. Rig definition (new, data-driven)

Define named controls, parents, pivots, ranges and constraints separately from animation definitions. Start with the actual controls supported by the current artwork/model. Avoid pretending missing geometry or profile artwork exists.

### 4. Renderer adapters

- **3D adapter:** maps pose channels to the existing GLB nodes / procedural mesh. Keep React Three Fiber as the sole 3D renderer and use its frame lifecycle; do not add another Three.js scene, renderer or RAF loop.
- **2D adapter:** maps the same semantic pose to the retained Coral artwork. First prove whether the current PNGs can be driven cleanly by a project-owned pivot rig or whether OpenBone is a better runtime. Preserve source images and registration metadata during the experiment.
- Keep DOM/UI animation libraries separate from the mascot's internal rig runtime.

### 5. Motion library / authoring format

Animations should be reusable definitions rather than new conditionals in components. Each definition should specify:

- id, category, priority and interruptibility
- entry/anticipation, main action, follow-through and settle
- pose channel targets and blend modes
- duration or spring parameters
- loop/one-shot behaviour
- emotion/context modifiers
- reduced-motion fallback
- expected rig controls and test assertions

A new animation should normally be authorable by adding a definition and tests, not editing the brain.

## Initial implementation on this branch

The first dependency-free runtime foundation now exists under `lib/mascot/motion/`:

- `types.ts`: renderer-neutral pose, layer, channel and runtime contracts.
- `blend.ts`: deterministic priority-ordered replace/add/multiply layer composition.
- `spring.ts`: bounded damped spring integration with capped frame delta and substeps.
- `runtime.ts`: stateful pose smoothing, reset, snapshot and dispose lifecycle.
- `index.ts`: public exports.
- `scripts/tests/mascot-motion-runtime.test.ts`: initial composition, stability, reset and settling tests.

This is deliberately not wired into Lantern-ko yet. The first integration must be a reversible pilot after the runtime passes CI; the old renderer remains authoritative until then.

## OpenBone Coral prototype

The branch now contains an isolated proof of concept at `/mascot-motion-lab`:

- `lib/mascot/openbone/createCoralOpenBoneDocument.ts` converts the existing `layers.json` registration manifest into an OpenBone document. It keeps the source PNGs unchanged and uses weighted-ready mesh attachment geometry with source-rectangle UVs, parent bones and pivots.
- `components/mascot-motion-lab/CoralOpenBonePreview.tsx` loads the document through `@openbone/three` and plays it inside React Three Fiber.
- `app/mascot-motion-lab/page.tsx` exposes the isolated preview route.
- Initial clips: idle, wave, curious, sleep and walk. Hair-back and lantern physics constraints provide first-pass follow-through.
- `scripts/tests/mascot-openbone-document.test.ts` validates the generated document, attachment geometry and runtime draw list.

The prototype is deliberately separate from `LiveMascot2D` and the live store. The project owner has now visually reviewed the isolated preview and accepted the current layer placements/proportions. Automated tests additionally check that source rectangles and target rectangles remain within their canvases and that every pivot stays within its registered target rectangle. This does not establish that the animation quality or mobile performance has passed visual/device QA. The PNG mouth is a closed smile, not a viseme set; lip-sync still needs a different face solution.

The project uses the OpenBone Three.js adapter with the already-installed Three.js / React Three Fiber stack. No additional rendering engine or independent animation loop is introduced into the production mascot.

## External research: tools worth evaluating

### OpenBone — strongest 2D rigging/AI-authoring candidate

- Project: https://github.com/UXCentury/open-bone
- Docs: https://openbone.io/
- Runtime: https://openbone.io/packages/runtime/
- Core: https://openbone.io/packages/core/

Why it is interesting: MIT-licensed 2D skeletal rigging, weighted meshes/free-form deformation, IK, transform/path/physics constraints, state machines, cross-fades, multiple runtimes including Three.js, and an MCP server through which an agent can edit animation documents. The runtime is renderer-agnostic and emits a draw list.

Risks / verification required: it is a young project (the site reported v0.4.18, updated 11 November 2026 when researched). Before adopting it, run a small isolated proof of concept using Lantern-ko's actual transparent PNG layers; verify runtime bundle size, mobile Safari performance, React integration, texture handling, state-machine control from our existing brain, licensing of any sample assets, and whether the MCP workflow is reproducible. Do not replace the live mascot with it until that passes.

### React Three Fiber + Drei — retain as the 3D runtime foundation

- R3F docs: https://r3f.docs.pmnd.rs/
- Drei useAnimations source/docs: https://github.com/pmndrs/drei

Already installed in AnimeNexus. The current GLB route uses `useAnimations` and `useFrame`. Keep a single R3F-owned frame lifecycle and use frame callbacks for Three.js object updates. Do not add a second scene or independent render loop. Check documentation against the repository's installed R3F 9.x version; do not copy v10-only scheduler APIs into this project.

### Motion — useful for surrounding DOM/SVG transitions, not the core mascot rig

- Docs: https://motion.dev/docs
- React docs: https://motion.dev/docs/react
- Animate API: https://motion.dev/docs/animate

Its hybrid engine supports springs, interruption, sequences and HTML/SVG/JavaScript values. It is a strong option for page-level DOM/SVG transitions, but adding it to the mascot core would duplicate the custom rig clock and would not solve skeletal rigging by itself. Keep it out of the first mascot runtime implementation unless a clearly separate DOM transition needs it.

### Theatre.js — optional visual timeline authoring tool

- Docs: https://www.theatrejs.com/docs/latest
- R3F integration: https://www.theatrejs.com/docs/latest/getting-started

Potentially useful for authoring cinematic, fixed sequences or tuning camera/scene choreography. It is not a replacement for the live behaviour-driven mascot runtime. Evaluate only if timeline authoring becomes a concrete need.

### Ekza Studio — optional 3D clip-authoring/reference tool

- Repository: https://github.com/ekza-space/ekza-studio
- Studio: https://www.ekza.io/studio

MIT-licensed browser-based GLB/VRM rigging and animation editor with IK legs, FK/IK controls, graph editor, dope sheet and GLB/VRMA export. The repository describes itself as alpha and says its npm package is not yet published. Treat it as an offline authoring tool/reference, not a runtime dependency. Confirm exported clips work with our actual Lantern-ko GLB before using them.

### Rive — already present, but not the default choice for this rebuild

- Web runtime: https://github.com/rive-app/rive-wasm
- React runtime: https://github.com/rive-app/rive-react

The project already has `@rive-app/react-canvas`. Rive state machines are attractive for self-contained interactive 2D assets, but converting Lantern-ko's current layered artwork into a Rive-authored asset changes the asset pipeline and can introduce export/account constraints. Keep as a comparison candidate only; do not add a second mascot brain or duplicate the current behaviour state machine.

## Recommended decision

1. Build the renderer-neutral motion contract and deterministic runtime ourselves. This is the durable system that keeps us in control and lets an AI author new motion definitions safely.
2. Keep R3F/Drei for 3D playback.
3. Prototype OpenBone with the actual Coral PNG assets as a separate experiment. It is the most promising external option for 2D deformation, IK and AI-assisted animation authoring, but it must earn adoption through a working device-tested prototype.
4. Use Motion only for separate DOM/SVG UI transitions; do not stack multiple engines on the same mascot transform.
5. Do not add GSAP, React Spring, Theatre.js, Rive or other dependencies to production until a specific gap is demonstrated. Avoid an animation-library pile.

## Build sequence and acceptance gates

### Phase 0 — baseline and contracts
- Record current brain inputs, renderer entry points, animation states, rig controls and existing tests.
- Add regression tests proving brain outputs and movement behaviour are unchanged.
- Capture baseline mobile/desktop performance and current visual states.

### Phase 1 — motion core
- Implement pure TypeScript channels, spring integration, blending, action phases, priorities, interruption and reduced-motion policy.
- Add deterministic unit tests and pose snapshot tests.
- No renderer migration yet.

### Phase 2 — renderer pilot
- Connect the new motion core to one small, reversible 2D or 3D pilot.
- Compare existing and new output for idle, walk, run, jump/land, wave, think, sleep, gaze, blink and one social interaction.
- Ensure one owner per transform/property.

### Phase 3 — full rig integration
- Migrate facial rig, body poses, limbs, hair/cloak and lantern secondary motion.
- Add 15°/30°/45° turn coverage and validate missing profile/seat artwork rather than faking it.
- Preserve all brain-owned animation/action semantics.

### Phase 4 — QA and rollout
- Typecheck, lint, targeted tests, full test suite and production build.
- Verify iPhone Safari and desktop Chromium, including resize, scrolling, visibility changes, reduced motion, touch interactions and long-running sessions.
- Profile frame time and React commits; compare against baseline.
- Keep the existing renderer available until acceptance gates pass.

## Hard constraints

- Never edit production `main` during this rebuild.
- Do not delete or rewrite brain modules to make the new renderer easier.
- Do not change the mascot's behaviour semantics without an explicit reason and regression tests.
- Do not introduce a second Three.js renderer/scene or independent R3F frame loop.
- Do not adopt an external runtime on marketing claims alone.
- Keep Lantern-ko's identity, proportions, artwork and existing interaction affordances intact.
- Any visual migration remains preview-only until mobile and desktop QA passes.

## Research snapshot

Research performed 6 December 2026. Primary project documentation and repositories were prioritised. Tool maturity statements are time-sensitive and must be rechecked before dependency adoption.
