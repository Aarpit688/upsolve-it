/** Only public Codeforces and GitHub photos may use our image cache. */
export function trustedImageUrl(value: string): string | null {
  try {
    const url = new URL(value.startsWith("//") ? `https:${value}` : value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port ||
      url.hash
    )
      return null;
    // One size for everyone, whatever the address asked for.
    if (url.hostname === "avatars.githubusercontent.com")
      return /^\/u\/\d+$/.test(url.pathname)
        ? `https://${url.hostname}${url.pathname}?s=160`
        : null;
    if (url.hostname !== "userpic.codeforces.org" || url.search) return null;
    if (
      !/^\/(?:\d+\/(?:avatar|title)\/[a-zA-Z0-9_-]+\.(?:jpe?g|png|gif|webp)|(?:no-avatar|no-title)\.jpg)$/.test(
        url.pathname,
      )
    )
      return null;
    url.protocol = "https:";
    return url.href;
  } catch {
    return null;
  }
}

export function profileImageSrc(value?: string): string | undefined {
  if (!value) return undefined;
  const trusted = trustedImageUrl(value);
  return trusted
    ? `/api/profile-image?url=${encodeURIComponent(trusted)}`
    : value;
}
