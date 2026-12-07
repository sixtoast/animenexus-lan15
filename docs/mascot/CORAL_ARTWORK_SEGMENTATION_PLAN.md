# Coral replacement artwork — segmentation and paintover plan

Status: art-production brief, not exported assets
Reference: `components/mascot2d/design-reference.png`
Canvas: 1024 × 1536 logical pixels
Convention: L/R means viewer-left/viewer-right, matching the current layer manifest

## Visual identity lock

The approved reference is the authority for all replacement artwork. Preserve:
- white/ivory bob haircut and single curled ahoge
- dark plum hood with peach inner ears and lilac inner lining
- amber eyes, small gentle smile and warm cheek tint
- plum cape with peach piping and star details
- ivory dress with peach hem trim
- dark plum boots with peach sole/trim
- warm amber lantern with the existing cat motif

Do not change the silhouette, palette, facial proportions, outfit design or lantern identity to make rigging easier. Any hidden overlap must remain behind the visible contour in the neutral pose.

## Observed source-layer anatomy

The existing left and right arm PNGs are full sleeve-and-hand illustrations, not arm segments. They have different hand poses and orientations:
- viewer-left is the lantern-holding arm; its hand is curled around a grip
- viewer-right is an open/reaching hand

The leg PNGs each contain a complete leg and boot in one piece. The body PNG contains both the cape and dress as a single illustration. The source set therefore preserves the full design but does not provide the joints required by the v2 skeleton.

## Required replacement parts

### Torso and cloth
- torso base with clean shoulder/neck connection
- pelvis/waist mass beneath the dress
- dress/skirt as a separate stable piece
- cape back panel
- cape front-left and front-right panels
- bow centre, loops and tails only if their movement materially improves acting

The cape must layer behind the arms and over the dress exactly as in the reference. Preserve the visible peach piping and star placement. Avoid a gap between the cape opening and the dress during torso rotation.

### Each arm
- shoulder/clavicle overlap piece
- upper sleeve with hidden elbow overlap
- forearm sleeve with hidden elbow overlap
- separate hand
- optional hand-pose variants

Keep the sleeve broad and soft; do not make the arm look like a thin mechanical tube. Reconstruct the inner sleeve lining so bending never exposes a transparent wedge. The two sides must remain asymmetric: the viewer-left hand retains the lantern grip; the viewer-right hand retains the open/reaching character.

### Each leg
- upper thigh/skin segment
- lower leg/shin segment
- ankle transition
- separate boot/foot

Hide the knee overlap under the dress silhouette wherever possible. Hide the ankle seam inside the boot cuff. The boot must retain its wide rounded toe, plum upper, peach sole and cuff trim. Author a neutral planted-foot shape first, then a lifted/pointed variant if required.

### Head and face
- hood shell, left/right ears and inner ear pieces
- rear hair mass
- front fringe, with side locks separated only where the reference supports independent motion
- face base
- independent eye/lid/brow parts
- mouth variants or a verified procedural mouth

Do not split the front hair into arbitrary strips. Its current shape is a cohesive bob with a distinctive central fringe and side tufts; preserve that silhouette at rest. Rear hair must have tightly bounded secondary motion to address the earlier excessive side-to-side sway.

### Lantern
- handle/grip interface
- lantern body
- top cap and base
- internal warm light/cat motif as a separate emissive overlay if needed

The grip must align with the viewer-left hand. The lantern transform is parented to the hand socket, with a small damped follow-through only after the hand transform is evaluated.

## Joint overlap and authoring rules

1. All parts share the 1024 × 1536 logical canvas and a common registration origin.
2. Each bendable segment extends beneath its neighbour far enough to hide the seam throughout its tested joint range.
3. Do not crop existing flattened images into segments. Reconstruct the missing pixels and linework behind the joint.
4. Keep original line weight, soft cel shading, highlights, material texture and peach edge accents consistent.
5. Provide source alpha bounds, pivot, parent bone, draw order and overlap allowance for every export.
6. Neutral assembly must be pixel-compared against the approved reference before any action poses are authored.
7. Create a small pose sheet for extreme bend checks: neutral, elbow bend, knee bend, lantern hold, wave and reach.
8. Any replacement that changes the face, hair silhouette, outfit or proportions is rejected even if its rig deforms cleanly.

## Production order

1. Build neutral replacement torso/cape and lower-body pieces.
2. Build both arms and their distinct hand poses.
3. Build the head/hood/hair split while preserving the approved neutral silhouette.
4. Split the lantern into grip and prop attachments.
5. Assemble all parts in a neutral preview and tune registration/overlap.
6. Only after approval, create the first IK and animation test poses.
