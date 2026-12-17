/**
 * Builds an absolute app URL safe behind reverse proxies (e.g. hai.kurmagroup.com),
 * preferring NEXT_PUBLIC_APP_URL or forwarded host headers over req.url origin.
 */
export function buildAppUrl(pathWithQuery: string, req: Request): URL {
  const configuredBase = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredBase) {
    return new URL(pathWithQuery, configuredBase.replace(/\/+$/, "") + "/");
  }

  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  if (forwardedHost) {
    return new URL(pathWithQuery, `${forwardedProto}://${forwardedHost}/`);
  }

  return new URL(pathWithQuery, req.url);
}

/**
 * Converts a TikTok expiration value (either Unix epoch seconds or relative TTL seconds) into a Date.
 */
export function resolveExpiryDate(expireIn?: number | null): Date | null {
  if (!expireIn || !Number.isFinite(expireIn) || expireIn <= 0) {
    return null;
  }
  const ms = expireIn > 1_000_000_000 ? expireIn * 1000 : Date.now() + expireIn * 1000;
  return new Date(ms);
}
