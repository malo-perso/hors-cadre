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

export function httpsLink(value) {
  if (typeof value !== "string" || value.length > 2000) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function videoEmbed(value, httpsLink) {
  const link = httpsLink(value);
  if (!link) return null;
  const url = new URL(link);
  if (["www.youtube.com", "youtube.com", "youtu.be"].includes(url.host)) {
    const id = url.host === "youtu.be" ? url.pathname.slice(1) :
      url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)$/)?.[1];
    return /^[\w-]{11}$/.test(id || "") ? "https://www.youtube-nocookie.com/embed/" + id : null;
  }
  if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(url.host)) {
    const id = url.pathname.match(/^\/(?:video\/)?(\d{1,15})\/?$/)?.[1];
    return id ? "https://player.vimeo.com/video/" + id : null;
  }
  return null;
}
