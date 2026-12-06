"use client";

import { useMemo, useState } from "react";

type Bone = { name: string; parent?: string };
type Slot = { name: string };
type AttachmentKey = { time: number; name: string | null };
type Key = { time: number; value?: number; x?: number; y?: number; curve?: string };
type Motion = { duration: number; tracks: Record<string, { rotate?: [number, number][]; translateY?: [number, number][] }> };

const motions: Record<string, Motion> = {
  lantern_idle: { duration: 4, tracks: {
    root: { translateY: [[0,0],[2,3],[4,0]] },
    hip: { rotate: [[0,0],[2,0.65],[4,0]] },
    chest: { rotate: [[0,0],[2,-0.75],[4,0]] },
    head: { rotate: [[0,0],[1.1,-1.2],[2.2,0.35],[3.1,0.9],[4,0]] },
    hair: { rotate: [[0,0],[1.1,1.5],[2.2,-0.7],[3.1,-1.1],[4,0]] },
    "hair-front": { rotate: [[0,0],[1.1,0.8],[2.2,-0.45],[3.1,-0.6],[4,0]] },
    bow: { rotate: [[0,0],[1.1,0.8],[2.2,-0.4],[3.1,-0.6],[4,0]] },
    lantern: { rotate: [[0,0],[1.2,-1.5],[2.2,0.8],[3.2,0.6],[4,0]] }
  }},
  lantern_listen: { duration: 1.2, tracks: {
    head: { rotate: [[0,0],[0.35,3.5],[1.2,3.5]] },
    chest: { rotate: [[0,0],[0.35,-0.7],[1.2,-0.7]] },
    hair: { rotate: [[0,0],[0.55,-1.2],[1.2,-0.6]] },
    "hair-front": { rotate: [[0,0],[0.55,-0.6],[1.2,-0.3]] }
  }},
  lantern_think: { duration: 1.6, tracks: {
    head: { rotate: [[0,0],[0.45,-5],[1.6,-5]] },
    chest: { rotate: [[0,0],[0.45,1.2],[1.6,1.2]] },
    hair: { rotate: [[0,0],[0.65,1.7],[1.6,0.8]] },
    bow: { rotate: [[0,0],[0.65,1.1],[1.6,0.5]] }
  }},
  lantern_happy: { duration: 1.1, tracks: {
    root: { translateY: [[0,0],[0.25,14],[0.55,0],[0.8,8],[1.1,0]] },
    hip: { rotate: [[0,0],[0.25,-2.5],[0.55,1.5],[0.8,-1.5],[1.1,0]] },
    chest: { rotate: [[0,0],[0.25,2.5],[0.55,-1.5],[0.8,1.5],[1.1,0]] },
    head: { rotate: [[0,0],[0.25,-4],[0.55,2],[0.8,-2],[1.1,0]] },
    hair: { rotate: [[0,0],[0.3,3.5],[0.65,-2.5],[1.1,0]] },
    lantern: { rotate: [[0,0],[0.3,-4],[0.65,3],[1.1,0]] }
  }},
  lantern_surprised: { duration: 0.85, tracks: {
    root: { translateY: [[0,0],[0.16,9],[0.85,0]] },
    chest: { rotate: [[0,0],[0.16,-3],[0.85,0]] },
    head: { rotate: [[0,0],[0.16,6],[0.4,4],[0.85,0]] },
    hair: { rotate: [[0,0],[0.2,-4],[0.55,2],[0.85,0]] },
    lantern: { rotate: [[0,0],[0.2,5],[0.55,-2],[0.85,0]] }
  }},
  lantern_wave: { duration: 1.8, tracks: {
    "upperarm-r": { rotate: [[0,0],[0.25,-28],[0.55,-28],[0.85,-18],[1.15,-28],[1.45,-18],[1.8,0]] },
    "forearm-r": { rotate: [[0,0],[0.25,-35],[0.55,28],[0.85,-35],[1.15,28],[1.45,-35],[1.8,0]] },
    "hand-r": { rotate: [[0,0],[0.25,12],[0.55,-12],[0.85,12],[1.15,-12],[1.45,12],[1.8,0]] },
    head: { rotate: [[0,0],[0.3,3],[1.45,3],[1.8,0]] },
    hair: { rotate: [[0,0],[0.5,1.8],[1.1,-1.5],[1.8,0]] }
  }}
};

const aliases: Record<string, string[]> = {
  root: ["root"],
  hip: ["hip","pelvis","waist"],
  chest: ["chest","torso","body"],
  head: ["head","skull","face"],
  hair: ["hair","hair-back","hood-back"],
  "hair-front": ["hair-front","fringe","bangs"],
  bow: ["bow"],
  lantern: ["lantern"],
  "upperarm-r": ["upperarm-r","upperarm_r","arm-r","arm_r","upper-arm-r","upper-arm_r"],
  "forearm-r": ["forearm-r","forearm_r","lowerarm-r","lowerarm_r"],
  "hand-r": ["hand-r","hand_r"]
};

function norm(s: string) { return s.toLowerCase().replace(/[^a-z0-9]/g, ""); }
function findBone(bones: Bone[], key: string) {
  const names = aliases[key] ?? [key];
  for (const name of names) {
    const match = bones.find(b => norm(b.name) === norm(name));
    if (match) return match.name;
  }
  return undefined;
}
function addTrack(out: any, bone: string, property: "rotate" | "translate", keys: [number,number][]) {
  out[bone] ??= {};
  out[bone][property] = keys.map(([time,value]) => property === "rotate"
    ? { time, value, curve: "easeInOut" }
    : { time, x: 0, y: value, curve: "easeInOut" });
}
function findSlot(slots: Slot[], candidates: string[]) {
  for (const candidate of candidates) {
    const match = slots.find(slot => norm(slot.name) === norm(candidate));
    if (match) return match.name;
  }
  return undefined;
}

function attachmentNames(input: any, slotName: string) {
  const names = new Set<string>();
  const skins = Array.isArray(input.skins) ? input.skins : [];
  for (const skin of skins) {
    const attachments = skin?.attachments?.[slotName];
    if (attachments && typeof attachments === "object") Object.keys(attachments).forEach(name => names.add(name));
  }
  return [...names];
}

function addSlotTrack(out: Record<string, any>, slot: string, keys: AttachmentKey[]) {
  out[slot] ??= {};
  out[slot].attachment = keys.map(({ time, name }) => ({ time, name }));
}

function uniqueAnimationName(animations: Record<string, any>, name: string) {
  let finalName = name;
  let suffix = 2;
  while (animations[finalName]) finalName = name + "_generated_" + suffix++;
  return finalName;
}

function buildAnimations(input: any) {
  const bones: Bone[] = Array.isArray(input.bones) ? input.bones : [];
  const slots: Slot[] = Array.isArray(input.slots) ? input.slots : [];
  const output = structuredClone(input);
  output.animations ??= {};
  const report: string[] = [];

  for (const [name, motion] of Object.entries(motions)) {
    const boneTracks: Record<string, any> = {};
    let matched = 0;
    for (const [trackName, channels] of Object.entries(motion.tracks)) {
      const bone = findBone(bones, trackName);
      if (!bone) continue;
      matched++;
      if (channels.rotate) addTrack(boneTracks, bone, "rotate", channels.rotate);
      if (channels.translateY) addTrack(boneTracks, bone, "translate", channels.translateY);
    }
    if (matched === 0) {
      report.push(name + ": skipped (no matching bones)");
      continue;
    }
    const finalName = uniqueAnimationName(output.animations, name);
    output.animations[finalName] = { bones: boneTracks };
    report.push(finalName + ": " + matched + " matched bones");
  }

  const blinkTracks: Record<string, any> = {};
  let blinkSlots = 0;
  const eyeSlots = [
    { candidates: ["eye_r", "eye-right", "right-eye"] },
    { candidates: ["eye_l", "eye-left", "left-eye"] }
  ];
  for (const eye of eyeSlots) {
    const slot = findSlot(slots, eye.candidates);
    if (!slot) continue;
    const names = attachmentNames(input, slot);
    const closed = names.find(name => /(closed|blink)/i.test(name));
    const open = names.find(name => !/(closed|blink)/i.test(name));
    if (!closed || !open) continue;
    addSlotTrack(blinkTracks, slot, [
      { time: 0, name: open },
      { time: 0.075, name: closed },
      { time: 0.16, name: open }
    ]);
    blinkSlots++;
  }
  if (blinkSlots > 0) {
    const name = uniqueAnimationName(output.animations, "lantern_blink");
    output.animations[name] = { slots: blinkTracks };
    report.push(name + ": " + blinkSlots + " eye slots");
  } else {
    report.push("lantern_blink: skipped (closed-eye attachments not found)");
  }

  const mouthSlot = findSlot(slots, ["mouth", "mouth-slot", "lips"]);
  if (mouthSlot) {
    const names = attachmentNames(input, mouthSlot);
    const neutral = names.find(name => /^(mouth|mouth_closed|closed)$/i.test(name)) ?? names.find(name => !/(^|[_-])(a|o|e|i|u)$/i.test(name));
    const vowelA = names.find(name => /mouth[_-]?a$/i.test(name) || /(^|[_-])a$/i.test(name));
    const vowelO = names.find(name => /mouth[_-]?o$/i.test(name) || /(^|[_-])o$/i.test(name));
    if (neutral && vowelA && vowelO) {
      const name = uniqueAnimationName(output.animations, "lantern_speak");
      output.animations[name] = { slots: {
        [mouthSlot]: { attachment: [
          { time: 0, name: neutral },
          { time: 0.08, name: vowelA },
          { time: 0.17, name: vowelO },
          { time: 0.27, name: vowelA },
          { time: 0.38, name: neutral }
        ] }
      }};
      report.push(name + ": mouth A/O/neutral attachments");
    } else {
      report.push("lantern_speak: skipped (neutral, A and O mouth attachments not all found)");
    }
  } else {
    report.push("lantern_speak: skipped (mouth slot not found)");
  }

  return { output, report };
}

export default function LanternAnimationAuthorPage() {
  const [fileName,setFileName] = useState("");
  const [source,setSource] = useState<any>(null);
  const [report,setReport] = useState<string[]>([]);
  const [error,setError] = useState("");
  const [done,setDone] = useState(false);
  const boneNames = useMemo(() => source?.bones?.map((b:Bone)=>b.name) ?? [], [source]);
  const slotNames = useMemo(() => source?.slots?.map((slot:Slot)=>slot.name) ?? [], [source]);
  async function loadFile(file?: File) {
    if (!file) return;
    setError(""); setDone(false); setReport([]);
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed.bones) || !Array.isArray(parsed.slots) || !Array.isArray(parsed.skins)) throw new Error("This export is missing its bones, slots or skins. Use Rigby2D → Export → JSON + atlas.");
      setSource(parsed); setFileName(file.name);
    } catch(e) { setSource(null); setError(e instanceof Error ? e.message : "Could not read that JSON file."); }
  }
  function download() {
    if (!source) return;
    const {output,report} = buildAnimations(source);
    const blob = new Blob([JSON.stringify(output,null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=fileName.replace(/\.json$/i,"") + "-lantern-ko-animations.json";
    document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(()=>URL.revokeObjectURL(url),30000);
    setReport(report); setDone(true);
  }
  return <main style={{minHeight:"100vh",background:"#100d14",color:"#faf6f1",padding:"clamp(20px,5vw,48px)"}}>
    <div style={{maxWidth:780,margin:"0 auto"}}>
      <p style={{color:"#ffb087",fontSize:12,letterSpacing:2,textTransform:"uppercase",fontWeight:700}}>Anime Nexus · private development tool</p>
      <h1 style={{fontSize:"clamp(30px,6vw,46px)",lineHeight:1.05}}>Author Lantern-ko's animations</h1>
      <p style={{color:"#c9bdc8",lineHeight:1.65}}>Load the skeleton JSON exported by Rigby2D. This tool matches actual bone and slot names, writes a first procedural animation set, and adds blink/speech attachment timelines when the generated alternate artwork is present. It preserves the original rig, images, skins, constraints and existing animations.</p>
      <label style={{display:"block",border:"1px dashed #806c85",borderRadius:14,padding:20,background:"#211a27",cursor:"pointer"}}>
        <strong>{fileName || "Choose the exported skeleton .json"}</strong>
        <p style={{color:"#c9bdc8",fontSize:13,marginBottom:0}}>Use Rigby2D: File → Export → JSON + atlas. Select the .json file here.</p>
        <input type="file" accept=".json,application/json" onChange={e=>loadFile(e.target.files?.[0])} style={{display:"block",marginTop:14,maxWidth:"100%"}}/>
      </label>
      {source&&<section style={{marginTop:16,padding:18,border:"1px solid #3a2c40",borderRadius:14,background:"#211a27"}}>
        <strong>Rig loaded · {boneNames.length} bones · {slotNames.length} slots · {Object.keys(source.animations ?? {}).length} existing animations</strong>
        <p style={{fontSize:13,color:"#c9bdc8"}}>Detected bones: {boneNames.slice(0,28).join(", ")}{boneNames.length>28?"…":""}</p>
        <p style={{fontSize:13,color:"#c9bdc8"}}>Detected slots: {slotNames.slice(0,18).join(", ")}{slotNames.length>18?"…":""}</p>
        <button onClick={download} style={{width:"100%",minHeight:52,border:0,borderRadius:12,background:"#ffb087",color:"#21151a",fontWeight:800,fontSize:15}}>Generate animation JSON</button>
      </section>}
      {error&&<p role="alert" style={{color:"#ff9292"}}>{error}</p>}
      {done&&<section style={{marginTop:16,padding:18,border:"1px solid #477b5a",borderRadius:14,background:"#17261d"}}>
        <strong>Animation file generated</strong>
        <ul style={{color:"#c9d8cc",fontSize:13}}>{report.map(x=><li key={x}>{x}</li>)}</ul>
        <p style={{fontSize:13,color:"#c9d8cc"}}>Download the JSON and send it back here with the original .rigby project or the atlas and images. I can then inspect the rig, improve the motion curves and integrate it behind the existing mascot adapter.</p>
      </section>}
      <p style={{fontSize:12,color:"#9f91a2",lineHeight:1.6,marginTop:20}}>No existing website assets are changed. This is a private authoring utility on the prototype branch. Animation tracks are generated only for bones actually present in the imported rig. Blink and speech clips are generated only when the imported rig contains matching alternate eye and mouth attachments. If those layers were not recognised as alternate attachments, the report explains that the clips were skipped.</p>
    </div>
  </main>;
}
