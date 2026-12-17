import { AppShell } from "@/components/app-shell";

import { SignOutButton } from "./sign-out-button";

export default function PrivateAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell headerRight={<SignOutButton />}>{children}</AppShell>;
}
