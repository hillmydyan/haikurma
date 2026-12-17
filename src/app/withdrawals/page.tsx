import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { WithdrawalsClient } from "@/components/WithdrawalsClient";
import { getCurrentUser } from "@/lib/auth";

export default async function WithdrawalsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell userName={user.name} userEmail={user.email}>
      <WithdrawalsClient />
    </AppShell>
  );
}
