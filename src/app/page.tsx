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
        <main className="grid min-h-screen place-items-center bg-[#080b0f] text-zinc-100">
          <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-zinc-300">
            <RadarEmblem size="sm" />
            Verificando la fundación de datos…
          </div>
        </main>
      }
    >
      <FoundationContent />
    </Suspense>
  );
}
