import { redirect } from "next/navigation";

export default async function ConnectionsRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (params.error) query.set("error", params.error);
  if (params.success) query.set("success", params.success);
  const qs = query.toString();
  redirect(qs ? `/settings?${qs}` : "/settings");
}
