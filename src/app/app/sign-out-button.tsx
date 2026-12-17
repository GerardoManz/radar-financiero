"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { useLocale } from "@/components/locale-provider";
import { authClient } from "@/lib/auth-client";
import { clearOfflineStorageForSignOut } from "@/lib/offline-queue";

export function SignOutButton() {
  const router = useRouter();
  const { dict } = useLocale();
  const [isPending, startTransition] = useTransition();

  function signOut() {
    startTransition(async () => {
      clearOfflineStorageForSignOut();
      await authClient.signOut();
      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={isPending}
      className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#e5e1d8] bg-white px-3 text-xs font-medium text-[#5e5b52] transition hover:border-[#d3cec2] hover:text-[#181816] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#155e4b] disabled:opacity-60"
      aria-label={dict.common.signOutAria}
    >
      <LogOut aria-hidden="true" className="size-3.5" />
      <span className="hidden sm:inline">{dict.common.signOut}</span>
    </button>
  );
}
