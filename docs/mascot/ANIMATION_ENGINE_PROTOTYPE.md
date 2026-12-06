# Lantern-ko animation engine prototype

Status: isolated research/prototype branch. No production mascot code is changed by this document.

## Goal

Improve the *visual quality and physical believability* of Lantern-ko's animation without replacing her identity, artwork, personality, memory, attention system, or website awareness. The existing mascot brain remains authoritative. A renderer/rig adapter translates its state into animation controls.

Constraints:
- The owner works from an iPhone and does not have a PC or laptop.
- The authoring workflow must therefore be browser-based, with export/import through files that can be handled from a phone.
- Keep the existing production renderer available until a replacement passes visual, functional, and mobile-performance checks.
- Do not touch `main`, existing Lantern-ko components, or production deployment during this experiment.

## Findings in the current Anime Nexus repository

The existing implementation is more substantial than a simple sprite:
- `components/mascot2d/LiveMascot2D.tsx` owns page-terrain movement, perching, pointer interaction, and environment reactions.
- `components/mascot2d/Mascot2DEngineAdapter.tsx` bridges the mascot store, emotions, conversation state, reactions, gaze persistence, and the visual renderer.
- `components/mascot2d/LanternKo2D.tsx`, `FaceRig2D.tsx`, and the related hooks/CSS provide a layered 2D renderer, expression channels, gaze, speech gestures, and secondary motion.
- `lib/mascot/rig-adapter.ts`, `anim-machine.ts`, `procedural-motion.ts`, `physics.ts`, and `anim-layers.ts` already contain animation and presentation logic.
- The repository has layered PNG artwork and a `layers.json` layout, but its own README explicitly says the layout is a suggested starting point rather than a verified rig. The included mouth artwork is not a viseme set.
- `package.json` already includes `@rive-app/react-canvas`, but does not include PixiJS or a skeletal-animation runtime.

This means we should not add another behaviour/AI framework. The target is a better authored rig, deformation, animation blending, and a renderer that can be driven by the existing mascot state.

## Rigby2D research update

Rigby2D has a particularly useful feature we initially missed: its own AutoRig and MCP authoring pipeline. Its AutoRig implementation can turn separately named image layers into a skeleton, weighted meshes, IK, and face/hair bones. The MCP server can then inspect the rig, add/edit bones, generate animation keys in batches, sample poses, validate projects, lint animations, and export sprite sheets. This is much closer to the desired workflow than asking the owner to animate by hand.

Relevant official documentation:
- https://github.com/jaisurya-dev-art/rigby2d/blob/develop/docs/autorig.md
- https://github.com/jaisurya-dev-art/rigby2d/blob/develop/docs/mcp.md
- https://github.com/jaisurya-dev-art/rigby2d/blob/develop/docs/importing-art.md
- https://github.com/jaisurya-dev-art/rigby2d/blob/develop/docs/export.md

The repository is dual-licensed MIT OR Apache-2.0, and the PixiJS runtime package declares the same dual licence. The project is still 0.6.x / public beta, so pin versions and keep a fallback renderer.

### A. Rigby2D + PixiJS 8

Repository: https://github.com/jaisurya-dev-art/rigby2d
Browser editor: https://rigby2d.com/editor/
Runtime docs: https://rigby2d.com/docs/runtimes.html
PixiJS runtime package: `@rigby2d/pixi-js`

Verified from the repository and its documentation:
- The project advertises MIT OR Apache-2.0 licensing.
- The editor runs in the browser; no desktop installation is required to open it.
- It has a PixiJS 8 runtime and a published npm package.
- The runtime exposes animation playback, crossfades, queues, tracks, skins, events, bone transforms, and bone attachments.
- The documented rigging/animation feature set includes weighted meshes, IK, constraints, physics, clipping, draw order, and mesh deformation.
- The current public website describes the project as a public beta and lists a 1.0 stable release target in Q1 2027. Treat the format/API as pre-1.0 until that changes.

Risks to validate:
- Whether the editor is practically usable with touch on iPhone Safari, not merely whether it loads.
- PixiJS adds a renderer and dependency to a site that currently uses React Three Fiber/Three.js and custom DOM/CSS rendering.
- WebGL context count, bundle size, DPR, memory and battery use on iPhone.
- Whether our current layered PNG artwork can be imported and rigged without desktop-only tooling.
- How to preserve the existing world movement and UI awareness while allowing the skeletal runtime to own local character posing.

### B. Bone 2D

Repository: https://github.com/iamgatz/Bone-2D
Browser editor: https://iamgatz.github.io/Bone-2D/
License: MIT

Verified from its repository:
- It is a browser-based 2D skeletal editor.
- It exports a self-contained HTML player page and Spine 4.3-compatible skeleton data.
- It has a WebGL2 player/runtime with an API for loading a character, playing/queuing animations, moving bones, and drawing to a canvas.
- The editor/runtime supports weighted meshes, IK, physics, skins, animation curves and events.
- Its player/runtime source is part of the MIT-licensed repository.

Risks to validate:
- Its project README describes the player page as a review/export page; host-controlled runtime integration would need a proper adapter or a carefully scoped fork/vendor of the runtime.
- The official Spine compatibility test dependency is not itself a grant to use Esoteric Software's commercial runtime. Use Bone 2D's own MIT runtime or confirm separate licensing before using any third-party runtime.
- Confirm iPhone touch support and the export/import workflow.

### C. Existing Rive dependency

The repository already has `@rive-app/react-canvas`. Rive could provide a high-quality state-machine-driven renderer if we can author a compatible rig and export it. It is not selected yet: authoring/export terms, mobile browser authoring, asset portability, and long-term licensing need a separate check. Do not add a Rive asset or change the current renderer until those are resolved.

## Current artwork preparation

A private development utility now exists at `/dev/mascot-rig-prep` on this branch. It uses the existing 15 Coral PNG layers and `layers.json` transforms to create full-canvas 1024 × 1536 PNGs in a ZIP, ready for Rigby2D's PNG-layer import and AutoRig workflow. It also generates four transparent facial alternates (two closed-eye blink drawings and A/O mouth shapes) as separate same-canvas layers. The original artwork and production assets remain unchanged.

Important artwork limitations recorded in the generated ZIP:
- The brows are one combined layer.
- There is only one closed-smile mouth image, not a viseme set.
- There are no separate forearm/hand or thigh/shin/foot source images; AutoRig must infer and split whole arm/leg layers.
- The `layers.json` layout is explicitly described by its authoring README as a suggested starting layout, not a tested rig. The first assembly must be visually checked before animation work proceeds.
- The layer filenames convert viewer-relative left/right into Rigby2D's character-relative convention.

The preparation route has been committed but is not yet verified in a Vercel preview. Vercel's deployment API currently rejects new deployments because the team's free daily deployment quota has been exceeded. Do not claim the page has been preview-tested until a new deployment is available.

## Prototype decision

Do not select a winner based on feature lists alone. Build a small isolated comparison with the same Lantern-ko artwork and the same host-controlled actions.

First test Rigby2D and Bone 2D in their browser editors on an iPhone. If both are usable, create a small proof rig with:
- neutral idle with breathing and subtle weight shift;
- blink and eye direction;
- head tilt/turn;
- one anticipatory reaction and one settle;
- hair/accessory secondary motion;
- crossfade between idle, listening, thinking, happy and surprised.

The first rig should be intentionally small. Do not attempt to reproduce every existing action at once.

## Integration boundary

The existing mascot brain remains the source of truth. The replacement renderer must accept a narrow, typed presentation state, for example:
- locomotion / body action;
- social action;
- expression and emotion channels;
- gaze target;
- speech activity / viseme value;
- reduced-motion and visibility flags.

The adapter must:
- resolve conflicting actions deterministically;
- blend transitions rather than abruptly replacing poses;
- avoid creating a second emotion or behaviour system;
- support pause/low-power behaviour when off-screen or in a background tab;
- expose a fallback to the existing renderer until the new rig is proven.

The website's page-terrain movement remains outside the skeletal engine initially. The rig receives movement direction/speed and landing impulses; the skeletal engine owns local pose, face, deformation and secondary motion.

## Acceptance criteria

A candidate only advances beyond prototype if:
1. It can be authored/exported using a browser on the owner's iPhone, or the owner can reliably provide the exported project from that workflow.
2. The same Lantern-ko art is recognisably the same character; no replacement mascot design.
3. Motion visibly improves over the current renderer in a side-by-side comparison, especially transitions, idle life, head/face movement, and secondary motion.
4. The runtime is controllable from React without iframe hacks or hidden coupling.
5. It passes iPhone Safari checks for smoothness, memory, touch interaction, resize/orientation and reduced-motion.
6. It does not break existing AI, movement, UI-awareness, memory, or accessibility behaviour.
7. The dependency and all artwork/runtime licences are recorded.

## Next implementation steps

1. Restore Vercel preview deployments when the team's daily deployment quota permits, then test `/dev/mascot-rig-prep` on iPhone Safari.
2. Generate and download the aligned PNG layer pack; import all PNGs together in Rigby2D and run AutoRig. This is a one-step rig generation, not manual animation.
3. Visually inspect the generated setup pose and correct only obvious joint/overlap issues.
4. Export the Rigby2D work file or skeleton JSON + atlas + PNG; upload the result so the rig and its coordinates can be inspected.
5. Generate a first animation set programmatically (idle, blink, look, listen, think, happy, surprised, walk, wave) and validate/lint/sample poses.
6. Integrate the pinned PixiJS runtime behind a feature-flagged adapter only after the rig and animations look good.
7. Run typecheck, lint, tests and iPhone Safari performance checks. Keep the branch isolated until the user approves a visual comparison.

## Scope guard

This prototype is not permission to redesign Lantern-ko, replace her personality/AI, change production behaviour, merge to `main`, or deploy to production. Preserve existing mascot files and assets unless a later, explicit implementation step requires a new file.


## Browser-based animation authoring update

Two private authoring routes now exist on this branch:

- `/dev/mascot-rig-prep`: aligns the existing 15 PNG layers into same-size images and packages them for the Rigby2D importer.
- `/dev/mascot-animation-author`: accepts the exported skeleton JSON, matches the rig's actual bone and slot names, and writes the initial body clips plus blink and starter speech-mouth attachment timelines when the corresponding alternate attachments are present. Existing animations are preserved.

The first motion set is specified in [LANTERN_KO_FIRST_ANIMATION_SET.md](./LANTERN_KO_FIRST_ANIMATION_SET.md). It covers idle, listen, think, happy, surprised and wave. The amplitudes and rotation signs are provisional and must be checked against the actual rig. The rig pack now contains first-pass blink and A/O mouth alternatives. The generated speech cycle is not phoneme-synchronised; it is only a basic attachment-swap proof of concept.

### MCP availability caveat

Rigby2D's MCP server is documented as a local Node.js process (Node 20+) operating on files in local workspace folders. That is useful when a desktop environment is available, but it is not a viable setup requirement for an iPhone-only owner. The branch therefore includes a browser-side JSON animation authoring route instead. We can use the editor once to create/export the rig, then generate and iterate the animation data in the browser without asking the owner to hand-key frames.

### Current validation state

- Both authoring pages are committed to this branch.
- An earlier Vercel build compiled the Next.js application but failed during TypeScript validation at the ZIP Blob construction in the rig-preparation page. That issue has been corrected by assembling a concrete ArrayBuffer before creating the ZIP Blob.
- The latest facial-artwork and animation-authoring changes have not yet been typechecked in a fresh build.
- A fresh deployment attempt was rejected by Vercel with HTTP 402: the team has exceeded the free daily deployment allowance (retry after 24 hours). No new preview could be produced, so neither route has been verified in a browser yet.
- No production files, main-branch files, mascot source artwork, or deployments have been changed.
- The animation JSON generator has not yet been run against a real Lantern-ko AutoRig export. Its output is a starting pass, not an approved animation set.
