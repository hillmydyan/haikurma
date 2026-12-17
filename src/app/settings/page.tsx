import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ConnectionsClient } from "@/components/ConnectionsClient";
import { getCurrentUser } from "@/lib/auth";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;

  return (
    <AppShell userName={user.name} userEmail={user.email}>
      <ConnectionsClient
        initialError={params.error}
        initialSuccess={params.success}
      />
    </AppShell>
  );
}
