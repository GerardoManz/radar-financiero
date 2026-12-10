import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { RadarEmblem } from "@/components/motion-primitives";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Crear cuenta | Radar Financiero",
};

async function RegisterContent() {
  await connection();
  const signUpEnabled = process.env.ALLOW_SIGN_UP === "true";

  return <RegisterForm signUpEnabled={signUpEnabled} />;
}

export default function RegisterPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f7f6f2] px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))] text-[#181816]">
      <div className="w-full max-w-md">
        <Suspense
          fallback={
            <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 text-sm text-[#5e5b52]">
              <RadarEmblem size="sm" />
              Cargando registro…
            </div>
          }
        >
          <RegisterContent />
        </Suspense>
      </div>
    </main>
  );
}
