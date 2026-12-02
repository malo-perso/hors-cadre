export function instagram(value) {
  return typeof value === "string" && /^[a-zA-Z0-9._]{1,30}$/.test(value)
    ? "https://www.instagram.com/" + value + "/"
    : null;
}

export function tenorId(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    if (!["https://tenor.com", "https://www.tenor.com"].includes(url.origin) ||
        url.username || url.password) return null;
    return url.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:view\/(?:[^/]+-gif-)?|embed\/)(\d{1,20})\/?$/i)?.[1] ?? null;
  } catch {
    return null;
  }
}
