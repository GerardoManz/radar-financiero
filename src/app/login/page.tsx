import type { Metadata } from "next";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Acceso | Radar Financiero",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#080b0f] px-5 py-10 text-zinc-100">
      <LoginForm />
    </main>
  );
}
