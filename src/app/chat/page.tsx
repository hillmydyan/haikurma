import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ChatClient } from "@/components/ChatClient";
import { getCurrentUser } from "@/lib/auth";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{
    integrations?: string;
    success?: string;
    error?: string;
  }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;

  return (
    <AppShell userName={user.name} userEmail={user.email}>
      <ChatClient
        initialOpenIntegrations={params.integrations === "open"}
        initialSuccess={params.success}
        initialError={params.error}
      />
    </AppShell>
  );
}
