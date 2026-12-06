# Lantern-ko first animation set

This is a first-pass motion design, not a claim that the motion is already validated against the final rig. The authoring utility at `/dev/mascot-animation-author` generates Spine/Rigby2D JSON timelines after the actual AutoRig export is loaded.

## Clips

| Clip | Duration | Intent | Key motion |
|---|---:|---|---|
| `lantern_idle` | 4.0 s | Calm, alive, not mechanically looping | Low-amplitude root breathing, counter-rotation through hip/chest/head, delayed hair/bow/lantern follow-through |
| `lantern_listen` | 1.2 s | Attention shift | Small head tilt and chest response, with hair settling after the head |
| `lantern_think` | 1.6 s | Thoughtful pause | Slight head angle and chest counterbalance, accessory lag |
| `lantern_happy` | 1.1 s | Bright reaction | Two-stage bounce, body counterbalance, delayed hair and lantern |
| `lantern_surprised` | 0.85 s | Quick surprise and recovery | Short upward impulse, head/chest recoil, secondary motion |
| `lantern_wave` | 1.8 s | Greeting | Upper arm, forearm and hand sequence with repeated wrist/forearm wave and head acknowledgement |

## Authoring rules

- The tool matches bones by normalised names and only writes tracks for bones actually present.
- It adds new animation entries; it does not delete or overwrite existing clips. If a name already exists, a unique generated suffix is used.
- Rotations are relative to the rig's setup pose. Translation is a small vertical offset.
- The application must play the clips with crossfades and loop the idle clip.
- Motion amplitudes and signs are provisional until the first exported rig can be sampled and visually checked.
- No blink, mouth/viseme or eyebrow-shape animation is fabricated. The current art set has one eye drawing per side, one combined brow layer and one closed-smile mouth. We need new alternate drawings for convincing face animation.

## Required handoff

From the Rigby2D browser editor:
1. Import the aligned PNG layer pack from `/dev/mascot-rig-prep`.
2. Run AutoRig, check that the character is assembled correctly, and save the editable `.rigby` project.
3. Export **JSON + atlas**.
4. Upload the skeleton `.json`, atlas `.atlas`, atlas PNG page(s), and preferably the `.rigby` work file in this conversation.

Then load the skeleton JSON into `/dev/mascot-animation-author` and generate the initial animation JSON. The rig and atlas must be tested together in the editor before the website runtime is integrated.
