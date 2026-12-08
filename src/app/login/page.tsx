import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { RadarEmblem } from "@/components/motion-primitives";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Acceso | Radar Financiero",
};

async function LoginContent() {
  await connection();
  const signUpEnabled = process.env.ALLOW_SIGN_UP === "true";

  return <LoginForm signUpEnabled={signUpEnabled} />;
}

export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#080b0f] px-5 py-10 text-zinc-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(16,185,129,0.14),transparent_36%),radial-gradient(circle_at_85%_85%,rgba(139,92,246,0.1),transparent_36%)]"
      />
      <div className="relative z-10 w-full max-w-md">
        <Suspense
          fallback={
            <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 text-sm text-zinc-300">
              <RadarEmblem size="sm" />
              Cargando acceso…
            </div>
          }
        >
          <LoginContent />
        </Suspense>
      </div>
    </main>
  );
}
