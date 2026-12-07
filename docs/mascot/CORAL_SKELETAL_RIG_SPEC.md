# Coral full 2D skeletal character rebuild

Status: approved direction; full-art rebuild and rig implementation in progress
Branch: `codex/coral-full-skeletal-rig`
Parent: `codex/mascot-motion-system-v1`
Target: isolated preview only. Never merge directly into `main` or replace the live mascot before acceptance.

## Decision

Rebuild the complete Coral model as a proper 2D skeletal puppet with independently articulated limbs. Use a hybrid movement style: the neutral/resting silhouette stays close to the approved current design, while actions can use expressive but anatomically coherent poses.

This is a full model/rig rebuild, not a leg-only patch. The existing Coral PNG model is a visual reference and temporary source of design cues, not the final rig asset set.

## Preservation boundary

The existing mascot brain remains authoritative and unchanged:

- Director, Utility AI, intention selection, priorities and behaviour decisions
- personality, memory, affinity, social state and micro-behaviour selection
- emotion semantics, expression mapping, conversation state and UI awareness
- movement commands, Actor physics, terrain, navigation, climbing and drag/pet interactions
- public animation/action and emotion contracts

The new rig is a renderer/presentation implementation. It receives semantic inputs and emits poses. It must not invent goals, destinations, intentions or emotion changes.

Keep the current 3D renderer and live 2D renderer available as fallbacks until the new Coral rig passes visual and device QA.

## Model structure

The model is divided into independently authored art pieces, each with hidden overlap at joints. Do not simply crop the existing flattened limb PNGs: that would expose transparent gaps when bent.

### Root and torso
- root
- pelvis / hip mass
- torso
- chest / shoulder mass
- neck
- head

The pelvis and torso need a controlled relationship so weight shifts do not drag the head or feet unnaturally. Head movement should counter-stabilise the torso.

### Arms (both sides)
- clavicle / shoulder
- upper arm
- elbow
- forearm
- wrist
- hand
- optional finger/hand pose variants as separate attachments

Sleeves should retain Coral's soft silhouette. Shoulder, elbow and wrist joints need hidden overlap and clean deformation. The lantern hand needs a dedicated grip pose and a stable lantern attachment point; the lantern must not float independently of the hand.

### Legs (both sides)
- hip
- thigh
- knee
- shin / lower leg
- ankle
- foot

Each thigh, shin and foot is its own drawable attachment. Thigh and shin should overlap beneath the clothing/boot edges. The knee should bend without exposing seams. Feet need separate flat/contact and lifted/pointed pose handling. Add a pelvis control for weight transfer.

### Head and face
- head base
- rear hair mass
- front fringe
- independently movable side locks / ahoge where the artwork supports it
- hood / ears
- left and right eye whites, iris/pupil and lids
- brows
- mouth shapes, not only the existing closed smile
- optional blush / expression overlays

The facial rig must preserve the existing expression and speech contracts. Create a viseme-capable mouth set or an equivalent procedural mouth solution; do not claim lip-sync from a single closed-mouth PNG.

### Secondary parts
- cape / cloak panels separated where they need independent follow-through
- bow loops/tails if they materially improve acting
- lantern handle, body, cap and inner light as distinct pieces if needed
- hair tips / side locks as controlled secondary chains

Avoid adding bones to every decorative detail. Each control must have a clear visual purpose and a testable movement range.

## Skeleton hierarchy target

```text
root
├── pelvis
│   ├── torso
│   │   ├── chest
│   │   │   ├── shoulder_L -> upperArm_L -> elbow_L -> forearm_L -> wrist_L -> hand_L
│   │   │   └── shoulder_R -> upperArm_R -> elbow_R -> forearm_R -> wrist_R -> hand_R
│   │   ├── neck -> head
│   │   │   ├── hood
│   │   │   ├── hairBack -> hairTips / sideLocks
│   │   │   ├── hairFront -> bangs / ahoge
│   │   │   └── face -> eyes / lids / brows / mouth
│   │   └── capeRoot -> cape_L / cape_R
│   ├── hip_L -> thigh_L -> knee_L -> shin_L -> ankle_L -> foot_L
│   └── hip_R -> thigh_R -> knee_R -> shin_R -> ankle_R -> foot_R
└── lanternGrip (attached to the lantern-holding hand via a stable socket)
```

The final parentage must be checked against the chosen OpenBone coordinate conventions. The lantern socket follows the hand grip; it is not an independent world-space bone.

## Rigging and deformation requirements

1. Use mesh attachments with sufficient subdivisions around elbows, knees, shoulders, hips and cloth bends. A four-vertex rectangle is not enough for meaningful deformation.
2. Use weighted skinning for deforming parts, or overlapping rigid cutout pieces where this produces cleaner anime-style results. Choose per part; do not force one technique everywhere.
3. Use two-bone IK for legs and arms where target positions are meaningful. Keep joint limits and pole directions stable to prevent knee/elbow flips.
4. Implement foot planting/locking during the stance phase. A planted foot must not slide while the pelvis moves over it.
5. Preserve hidden overlap behind clothing and at joints so normal ranges never reveal gaps.
6. Provide front/back draw-order swaps for limbs where the pose crosses the body.
7. Support front, three-quarter and side-facing views only when the artwork supports them. Do not fake a profile by rotating a front-facing flat image through large angles.
8. Use deterministic pose evaluation and one animation clock. No per-bone React state updates or competing CSS transforms.
9. Secondary motion is bounded and layered after the primary pose: hair, cape, bow and lantern. It must never overpower the primary motion.
10. Reduced-motion and visibility pause behaviour must be supported.

## Authoring asset requirements

The final source should be a layered, editable master (or a documented set of high-resolution transparent layers) from which runtime PNG/WebP textures are exported. Keep all art parts registered to one logical canvas with consistent scale and anchor coordinates.

For every drawable part record:
- stable part ID and source filename
- logical canvas and source rectangle
- pivot and parent bone
- draw order / slot
- attachment type (rigid, weighted mesh, swap variant)
- joint overlap allowance
- skin/pose variants
- texture dimensions and alpha bounds

Asset generation must be checked against the approved Coral design reference. Preserve face, hair silhouette, hood/ears, outfit, palette, lantern identity and overall proportions. Do not invent costume changes.

The existing `components/mascot2d/layers.json` describes 15 independent pieces but explicitly does not describe an installed skeletal rig. Its two single-piece legs and two single-piece arms are insufficient for this target. Retain it as legacy/source-reference metadata; create a new versioned manifest for the full rig rather than silently changing its meaning.

## Animation acceptance set

First prove neutral rig integrity, then author these motion tests:

- idle breathing and subtle posture shifts
- walk: contact / down / passing / up, alternating planted feet and natural knee flexion
- run: increased stride, clear flight/impact phases and stable torso
- start / stop: anticipation, acceleration, deceleration and settle
- jump / fall / land: coherent pelvis, knee and foot response
- wave: shoulder, elbow, wrist and hand articulation
- point / reach / pick-up: target-driven arm IK
- hold lantern: stable grip and believable lantern follow-through
- turn / look: supported front and three-quarter poses
- sit / perch if the existing movement system requires it
- speech / listening / thinking / sleeping / social reactions
- interruption and blending between actions without snapping

## Technical implementation plan

### Stage A — source and asset audit
- Identify the canonical full-character reference and current approved artwork.
- Inventory all current PNGs, dimensions, alpha bounds and design inconsistencies.
- Define the final part list and registration coordinates.
- Produce a neutral full-model assembly before building animation clips.

### Stage B — redraw and export
- Reconstruct the complete model as hidden-overlap parts.
- Split arms, legs, feet, hands, hair and cloth only where independent motion is required.
- Create face/viseme assets while preserving the existing expression API.
- Export textures and a versioned full-rig manifest.

### Stage C — skeleton and deformation
- Build and validate the complete bone hierarchy.
- Add mesh weights / rigid attachments and joint limits.
- Add IK constraints and foot locking.
- Verify neutral assembly matches the accepted reference silhouette and proportions.

### Stage D — animation and runtime
- Bind the existing renderer-neutral motion runtime to the new rig.
- Add procedural pose layers and reusable motion definitions.
- Add animation transitions, interruption rules and secondary motion.
- Keep the brain adapter read-only.

### Stage E — QA and preview
- Add tests for hierarchy integrity, missing parents, cycles, pivots, attachment bounds, weights, IK stability, foot sliding and pose continuity.
- Run lint, typecheck, unit tests and production build.
- Inspect the preview at desktop and iPhone Safari sizes.
- Profile long sessions, resize, tab suspension, reduced motion and touch interactions.
- Keep the branch and preview isolated until the owner accepts the visual model and motion.

## Explicit non-goals

- No edits to production `main`.
- No live mascot cutover in this work.
- No rewriting the Director, Utility AI, store or Actor to accommodate the rig.
- No second animation brain or competing render loop.
- No claim that the rig is complete until the new artwork, hierarchy, IK and actual movement have all been verified.
