// Behind Traefik the real client address is the LAST X-Forwarded-For entry:
// the proxy appends it, while earlier entries are whatever the client sent.
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (!forwarded) {
    return "unknown";
  }
  const last = forwarded.split(",").at(-1)?.trim();
  return last || "unknown";
}
