import { connection } from "next/server";
import { Suspense } from "react";

import { RadarEmblem } from "@/components/motion-primitives";
import { product } from "@/config/product";
import { getFoundationStatus } from "@/data/foundation";

import { HomeExperience } from "./home-experience";

async function FoundationContent() {
  await connection();
  const status = await getFoundationStatus();

  return <HomeExperience productName={product.name} status={status} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#f7f6f2] text-[#181816]">
          <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-[#5e5b52]">
            <RadarEmblem size="sm" />
            Cargando…
          </div>
        </main>
      }
    >
      <FoundationContent />
    </Suspense>
  );
}
