import { CoralOpenBonePreview } from "@/components/mascot-motion-lab/CoralOpenBonePreview";

export const metadata = {
  title: "Lantern-ko Motion Lab | AnimeNexus",
  description: "Isolated OpenBone skeletal animation experiment for Lantern-ko.",
};

export default function MascotMotionLabPage() {
  return (
    <main className="min-h-screen bg-[#100d13] px-4 py-8 text-[#faf6f1] sm:px-6">
      <div className="mx-auto mb-6 max-w-5xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#ffb087]">
          AnimeNexus · Experimental
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Lantern-ko Motion Lab
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#b6aebc]">
          A separate test bed for the new skeletal presentation system. The existing mascot brain and live renderer
          remain untouched while we validate the rig against the original artwork.
        </p>
      </div>
      <CoralOpenBonePreview />
    </main>
  );
}
