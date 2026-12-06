"use client";

import { useState } from "react";
import armLeft from "../../../components/mascot2d/arm-left.png";
import armRight from "../../../components/mascot2d/arm-right.png";
import body from "../../../components/mascot2d/body.png";
import bow from "../../../components/mascot2d/bow.png";
import brows from "../../../components/mascot2d/brows.png";
import eyeLeft from "../../../components/mascot2d/eye-left.png";
import eyeRight from "../../../components/mascot2d/eye-right.png";
import faceBase from "../../../components/mascot2d/face-base.png";
import hairBack from "../../../components/mascot2d/hair-back.png";
import hairFront from "../../../components/mascot2d/hair-front.png";
import hoodBack from "../../../components/mascot2d/hood-back.png";
import lantern from "../../../components/mascot2d/lantern.png";
import legLeft from "../../../components/mascot2d/leg-left.png";
import legRight from "../../../components/mascot2d/leg-right.png";
import mouth from "../../../components/mascot2d/mouth.png";

type Layer = {
  id: string;
  file: string;
  image: { src: string; width: number; height: number };
  sourceRect: [number, number, number, number];
  targetRect: [number, number, number, number];
  note: string;
};

const layers: Layer[] = [
  { id: "leg-left", file: "01_leg_r.png", image: legLeft, sourceRect: [337,119,336,1274], targetRect: [367,1060,137,430], note: "Character left leg" },
  { id: "leg-right", file: "02_leg_l.png", image: legRight, sourceRect: [346,82,336,1333], targetRect: [540,1060,137,430], note: "Character right leg" },
  { id: "arm-left", file: "03_arm_r.png", image: armLeft, sourceRect: [130,271,826,992], targetRect: [140,660,290,350], note: "Viewer-left arm; named character-right for Rigby2D. AutoRig can split a whole arm into upper and lower sections" },
  { id: "arm-right", file: "04_arm_l.png", image: armRight, sourceRect: [76,169,871,1078], targetRect: [630,690,292,370], note: "Viewer-right arm; named character-left for Rigby2D. AutoRig can split a whole arm into upper and lower sections" },
  { id: "body", file: "05_torso.png", image: body, sourceRect: [54,454,915,778], targetRect: [217,625,610,505], note: "Torso / dress" },
  { id: "bow", file: "06_bow.png", image: bow, sourceRect: [210,526,632,480], targetRect: [409,662,201,155], note: "Bow accessory" },
  { id: "hood-back", file: "07_hood.png", image: hoodBack, sourceRect: [62,103,903,626], targetRect: [140,95,748,530], note: "Hood accessory" },
  { id: "hair-back", file: "08_hair_back.png", image: hairBack, sourceRect: [62,197,928,691], targetRect: [190,165,650,490], note: "Back hair" },
  { id: "face-base", file: "09_head.png", image: faceBase, sourceRect: [191,400,642,694], targetRect: [323,290,430,365], note: "Head / face base" },
  { id: "brows", file: "10_brows.png", image: brows, sourceRect: [226,368,571,77], targetRect: [350,388,310,28], note: "Both eyebrows in one layer" },
  { id: "eye-left", file: "11_eye_r.png", image: eyeLeft, sourceRect: [205,526,627,433], targetRect: [344,440,120,99], note: "Viewer-left eye; named character-right for Rigby2D" },
  { id: "eye-right", file: "12_eye_l.png", image: eyeRight, sourceRect: [218,507,689,459], targetRect: [554,440,120,99], note: "Viewer-right eye; named character-left for Rigby2D" },
  { id: "mouth", file: "13_mouth.png", image: mouth, sourceRect: [442,756,136,33], targetRect: [488,573,43,9], note: "Current closed-smile artwork; not a viseme set" },
  { id: "hair-front", file: "14_hair_front.png", image: hairFront, sourceRect: [32,31,968,983], targetRect: [200,15,625,645], note: "Front hair and fringe" },
  { id: "lantern", file: "15_lantern.png", image: lantern, sourceRect: [125,61,774,1380], targetRect: [96,848,197,353], note: "Lantern accessory" },
];

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function u16(view: DataView, at: number, value: number) { view.setUint16(at, value, true); }
function u32(view: DataView, at: number, value: number) { view.setUint32(at, value, true); }

function zipStore(files: Array<{ name: string; data: Uint8Array }>) {
  const encoder = new TextEncoder();
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const header = new Uint8Array(30 + name.length);
    const h = new DataView(header.buffer);
    u32(h,0,0x04034b50); u16(h,4,20); u16(h,6,0x0800); u16(h,8,0);
    u16(h,10,0); u16(h,12,0x21); u32(h,14,crc); u32(h,18,file.data.length); u32(h,22,file.data.length);
    u16(h,26,name.length); u16(h,28,0); header.set(name,30);
    local.push(header,file.data);
    const entry = new Uint8Array(46 + name.length);
    const e = new DataView(entry.buffer);
    u32(e,0,0x02014b50); u16(e,4,20); u16(e,6,20); u16(e,8,0x0800); u16(e,10,0);
    u16(e,12,0); u16(e,14,0x21); u32(e,16,crc); u32(e,20,file.data.length); u32(e,24,file.data.length);
    u16(e,28,name.length); u16(e,30,0); u16(e,32,0); u16(e,34,0); u16(e,36,0); u32(e,38,0); u32(e,42,offset);
    entry.set(name,46); central.push(entry);
    offset += header.length + file.data.length;
  }
  const centralSize = central.reduce((n, part) => n + part.length, 0);
  const end = new Uint8Array(22);
  const v = new DataView(end.buffer);
  u32(v,0,0x06054b50); u16(v,4,0); u16(v,6,0); u16(v,8,files.length); u16(v,10,files.length);
  u32(v,12,centralSize); u32(v,16,offset); u16(v,20,0);
  const totalSize = [...local,...central,end].reduce((sum, part) => sum + part.length, 0);
  const zipBuffer = new ArrayBuffer(totalSize);
  const zipBytes = new Uint8Array(zipBuffer);
  let cursor = 0;
  for (const part of [...local,...central,end]) {
    zipBytes.set(part, cursor);
    cursor += part.length;
  }
  return new Blob([zipBuffer], { type: "application/zip" });
}

function canvasFacialVariant(kind: "eye-r-closed" | "eye-l-closed" | "mouth-a" | "mouth-o") {
  return new Promise<Uint8Array>((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1536;
    const ctx = canvas.getContext("2d");
    if (!ctx) return reject(new Error("Canvas is unavailable in this browser."));

    if (kind === "eye-r-closed" || kind === "eye-l-closed") {
      const x = kind === "eye-r-closed" ? 344 : 554;
      const y = 440;
      const w = 120;
      const h = 99;
      const mirror = kind === "eye-l-closed";
      ctx.save();
      if (mirror) {
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(x, y);
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#39232d";
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(12, 57);
      ctx.bezierCurveTo(31, 35, 82, 27, 108, 55);
      ctx.stroke();
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(13, 56);
      ctx.lineTo(3, 43);
      ctx.moveTo(19, 50);
      ctx.lineTo(13, 35);
      ctx.moveTo(26, 44);
      ctx.lineTo(23, 31);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,176,135,.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, 61);
      ctx.quadraticCurveTo(61, 43, 91, 59);
      ctx.stroke();
      ctx.restore();
    } else {
      const x = 488;
      const y = 566;
      ctx.save();
      ctx.lineJoin = "round";
      if (kind === "mouth-a") {
        ctx.fillStyle = "#38212b";
        ctx.beginPath();
        ctx.ellipse(x + 21.5, y + 13, 10.5, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d97878";
        ctx.beginPath();
        ctx.ellipse(x + 21.5, y + 18, 6.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,220,205,.8)";
        ctx.beginPath();
        ctx.ellipse(x + 18, y + 5, 3, 2, -.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = "#38212b";
        ctx.lineWidth = 3.2;
        ctx.fillStyle = "#38212b";
        ctx.beginPath();
        ctx.ellipse(x + 21.5, y + 12, 8.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d97878";
        ctx.beginPath();
        ctx.ellipse(x + 21.5, y + 17, 4.5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    canvas.toBlob(async blob => {
      if (!blob) return reject(new Error("Could not generate " + kind));
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, "image/png");
  });
}

function canvasLayer(layer: Layer) {
  return new Promise<Uint8Array>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024; canvas.height = 1536;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas is unavailable in this browser."));
      const [sx,sy,sw,sh] = layer.sourceRect;
      const [dx,dy,dw,dh] = layer.targetRect;
      ctx.drawImage(image,sx,sy,sw,sh,dx,dy,dw,dh);
      canvas.toBlob(async blob => {
        if (!blob) return reject(new Error("Could not export " + layer.file));
        resolve(new Uint8Array(await blob.arrayBuffer()));
      },"image/png");
    };
    image.onerror = () => reject(new Error("Could not load " + layer.id));
    image.src = layer.image.src;
  });
}

export default function MascotRigPrepPage() {
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState("");
  const [error,setError] = useState("");
  const [done,setDone] = useState(false);
  async function buildPack() {
    setBusy(true); setError(""); setDone(false); setStatus("Preparing aligned character layers…");
    try {
      const files = [];
      for (let i=0;i<layers.length;i++) {
        setStatus(`Aligning layer ${i+1} of ${layers.length}: ${layers[i].id}`);
        files.push({name:layers[i].file,data:await canvasLayer(layers[i])});
      }
      const guide = [
        "LANTERN-KO CORAL — AUTORIG PREPARATION",
        "",
        "These 15 PNGs have been aligned to one shared 1024 × 1536 canvas using the sourceRect and targetRect transforms in the original layers.json.",
        "The file order is back-to-front. Left/right filenames follow Rigby2D character-relative convention (the character’s left is on the image’s right). Import all PNGs together using Rigby2D > File > Import > PNG images…",
        "Then choose File > AutoRig artwork… and generate the rig. Save the resulting project as a .rigby work file and send that file back to ChatGPT; the animation keys can then be authored programmatically. Do not manually animate or change the character design.",
        "",
        "Important limitations: the supplied artwork has one combined brow layer, one closed-smile mouth, and no alternate visemes, eye-closure artwork, or separate forearm/hand pieces. AutoRig can estimate a useful first rig, but it cannot invent missing artwork or guarantee perfect joints.",
        "",
        "Layer notes:",
        ...layers.map(layer => `- ${layer.file}: ${layer.note}`),
        "",
        "Artwork source: Anime Nexus repository components/mascot2d. This preparation preserves source pixels inside the supplied crop and scale transforms; it does not redraw the character."
      ].join("\n");
      const facialVariants = [
        ["16_eye_r_closed.png", "eye-r-closed"],
        ["17_eye_l_closed.png", "eye-l-closed"],
        ["18_mouth_A.png", "mouth-a"],
        ["19_mouth_O.png", "mouth-o"],
      ] as const;
      for (const [file, kind] of facialVariants) {
        setStatus("Creating facial alternate: " + file);
        files.push({ name: file, data: await canvasFacialVariant(kind) });
      }
      const expandedGuide = guide + [
        "",
        "Generated facial alternates (new transparent artwork, aligned to the existing face layout):",
        "- 16_eye_r_closed.png and 17_eye_l_closed.png: closed-eye blink attachments",
        "- 18_mouth_A.png and 19_mouth_O.png: simple open-mouth speech attachments",
        "These are intentionally restrained first-pass vector drawings, not replacements for the original open-eye or closed-smile art. Check their appearance in the assembled rig before using them in animation."
      ].join("\\n");
      files.push({name:"README-AUTORIG.txt",data:new TextEncoder().encode(expandedGuide)});
      files.push({name:"lantern-ko-layer-map.json",data:new TextEncoder().encode(JSON.stringify({
        name:"Lantern-ko Coral",
        canvas:{width:1024,height:1536},
        layers:layers.map(({id,file,sourceRect,targetRect,note})=>({id,file,sourceRect,targetRect,note})),
        generatedFacialVariants:facialVariants.map(([file,kind])=>({file,kind,canvas:{width:1024,height:1536},purpose:"Rigby2D alternate attachment"}))
      },null,2))});
      const zip = zipStore(files);
      const url = URL.createObjectURL(zip);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = "lantern-ko-coral-autorig-layers.zip";
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      setStatus("Your aligned layer pack is ready.");
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong while preparing the layers.");
      setStatus("");
    } finally { setBusy(false); }
  }
  return (
    <main style={{minHeight:"100vh",background:"#100d14",color:"#faf6f1",padding:"clamp(20px,5vw,48px)",fontFamily:"inherit"}}>
      <div style={{maxWidth:760,margin:"0 auto"}}>
        <p style={{color:"#ffb087",fontSize:12,letterSpacing:2,textTransform:"uppercase",fontWeight:700}}>Anime Nexus · private development tool</p>
        <h1 style={{fontSize:"clamp(30px,6vw,48px)",lineHeight:1.05,margin:"12px 0"}}>Prepare Lantern-ko for AutoRig</h1>
        <p style={{color:"#c9bdc8",lineHeight:1.65}}>I’ve mapped the existing 15 artwork layers into one shared canvas and added four small facial alternates for blinking and speech. The original artwork remains unchanged. You do not need to draw, rig, or animate anything here.</p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,margin:"24px 0"}}>
          {[["15 + 4","original + generated face layers"],["1024 × 1536","shared canvas"],["0","manual animation steps"]].map(([value,label])=><div key={label} style={{background:"#211a27",border:"1px solid #3a2c40",borderRadius:14,padding:16}}><strong style={{fontSize:24,color:"#ffb087"}}>{value}</strong><p style={{fontSize:13,color:"#c9bdc8",margin:"6px 0 0"}}>{label}</p></div>)}
        </div>
        <div style={{background:"#211a27",border:"1px solid #3a2c40",borderRadius:16,padding:18}}>
          <h2 style={{fontSize:18,margin:"0 0 12px"}}>Included layers</h2>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:8}}>
            {layers.map(layer=><div key={layer.id} style={{display:"flex",alignItems:"center",gap:8,fontSize:13,color:"#e5dce6"}}><span style={{width:7,height:7,borderRadius:9,background:"#ffb087",flexShrink:0}}/>{layer.id}</div>)}
          </div>
        </div>
        <div style={{background:"#211a27",border:"1px solid #3a2c40",borderRadius:16,padding:18,marginTop:12}}>
          <h2 style={{fontSize:18,margin:"0 0 8px"}}>Generated facial alternates</h2>
          <p style={{fontSize:13,color:"#c9bdc8",lineHeight:1.55,margin:"0 0 10px"}}>Four transparent additions, made without replacing the original drawings:</p>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:8}}>
            {["Right eye · closed","Left eye · closed","Mouth · A shape","Mouth · O shape"].map(label=><div key={label} style={{fontSize:13,color:"#e5dce6",padding:"9px 10px",borderRadius:9,background:"#17121b"}}>{label}</div>)}
          </div>
          <p style={{fontSize:12,color:"#b6a8b9",lineHeight:1.5,margin:"10px 0 0"}}>These are first-pass vector drawings. They must be checked in the assembled rig before the blink and speech clips are accepted.</p>
        </div>
        <button disabled={busy} onClick={buildPack} style={{marginTop:20,width:"100%",minHeight:54,border:0,borderRadius:12,background:busy?"#756879":"#ffb087",color:"#21151a",fontSize:16,fontWeight:800,cursor:busy?"wait":"pointer"}}>
          {busy ? "Preparing artwork…" : "Generate aligned artwork pack"}
        </button>
        {status&&<p role="status" style={{color:"#ffcf9e",marginTop:14}}>{status}</p>}
        {error&&<p role="alert" style={{color:"#ff8f8f",marginTop:14}}>{error}</p>}
        {done&&<div style={{marginTop:16,padding:16,border:"1px solid #477b5a",borderRadius:12,background:"#17261d"}}>
          <strong>Pack generated.</strong>
          <p style={{color:"#c9d8cc",lineHeight:1.6,margin:"8px 0 0"}}>The ZIP should now be in your iPhone downloads. Open Rigby2D, import all PNGs together, then use AutoRig artwork. The README inside the ZIP has the exact steps.</p>
        </div>}
        <p style={{fontSize:12,color:"#9f91a2",lineHeight:1.6,marginTop:20}}>This is a preparation tool only. It does not change the live mascot, website assets, or production branch. The generated pack is derived from existing committed artwork.</p>
      </div>
    </main>
  );
}
