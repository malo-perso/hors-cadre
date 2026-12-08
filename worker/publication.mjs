import { dailyPublicationLimit, limit, photoLimit, publicationKey } from "./config.mjs";
import { reply } from "./http.mjs";
import { httpsLink, instagram, tenorId, videoEmbed } from "./links.mjs";

export async function authorized(request, secret) {
  const supplied = request.headers.get("authorization");
  if (!secret || !supplied || supplied.length > 200) return false;
  const encoder = new TextEncoder();
  const [actual, expected] = await Promise.all(
    [supplied, "Bearer " + secret].map(value => crypto.subtle.digest("SHA-256", encoder.encode(value)))
  );
  const left = new Uint8Array(actual);
  const right = new Uint8Array(expected);
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}

export async function readJson(request, maxBytes = limit) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Publication vide.");
  const decoder = new TextDecoder();
  let size = 0;
  let body = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error("La sélection est trop volumineuse. Essaie avec moins de photos.");
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
}

export function validPhotos(photos) {
  return Array.isArray(photos) && photos.length <= photoLimit &&
    photos.every(photo => typeof photo === "string" &&
      /^data:image\/(?:jpeg;base64,\/9j\/|gif;base64,R0lGOD)[a-zA-Z0-9+/]+={0,2}$/.test(photo));
}

async function readPublication(request) {
  const { mode, instagram: profile, caption, photos, allowDownloads = true,
    destination = "", opening = "button", layout = "auto" } = await readJson(request);
  if (mode === "tenor" && !tenorId(caption)) {
    throw new Error("Colle le lien de partage d’un GIF Tenor.");
  }
  if (!["gallery", "gif", "message", "instagram", "tenor", "video", "link"].includes(mode) ||
      typeof allowDownloads !== "boolean" ||
      typeof caption !== "string" || caption.length > 600 ||
      !(profile === "" || instagram(profile)) ||
      (mode === "instagram" && !instagram(profile)) ||
      !validPhotos(photos) ||
      (mode === "gif" && (photos.length !== 1 || !photos[0].startsWith("data:image/gif;"))) ||
      (mode === "video" && !videoEmbed(destination, httpsLink)) ||
      (mode === "link" && (!httpsLink(destination) || !["button", "delay", "immediate"].includes(opening))) ||
      !["auto", "thumbnails"].includes(layout)) {
    throw new Error("Vérifie le profil Instagram et la sélection de photos.");
  }
  return {
    mode, instagram: profile,
    caption: mode === "instagram" ? "" : caption,
    photos: ["gallery", "gif"].includes(mode) ? photos : [],
    allowDownloads,
    destination: ["video", "link"].includes(mode) ? httpsLink(destination) : "",
    opening: mode === "link" ? opening : "button",
    layout: mode === "gallery" ? layout : "auto",
  };
}

export async function publish(request, env) {
  // Cloudflare fournit l’adresse IP. Le serveur local n’utilise pas cette liaison.
  if (env.EDITOR_RATE_LIMIT) {
    const key = request.headers.get("CF-Connecting-IP") || "publication";
    const { success } = await env.EDITOR_RATE_LIMIT.limit({ key });
    if (!success) {
      return reply({ error: "Trop de tentatives de publication. Réessaie dans une minute." }, 429);
    }
  }
  if (!await authorized(request, env.EDITOR_CODE)) {
    return reply({ error: "Code de publication incorrect." }, 401);
  }
  let publication;
  try {
    publication = await readPublication(request);
  } catch (error) {
    return reply({ error: error instanceof SyntaxError ? "Publication invalide." : error.message }, 400);
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await env.BUCKET.head(publicationKey);
    const day = new Date().toISOString().slice(0, 10);
    const count = current?.customMetadata?.day === day
      ? Number(current.customMetadata.count)
      : 0;
    if (count >= dailyPublicationLimit) {
      return reply({ error: "Limite de 1 000 publications atteinte. Réessaie après minuit UTC." }, 429);
    }
    const quota = { day, count: String(count + 1) };
    const condition = current ? { etagMatches: current.etag } : { etagDoesNotMatch: "*" };
    // Include the quota in the body so identical consecutive selections have different ETags.
    const saved = await env.BUCKET.put(publicationKey, JSON.stringify({ ...publication, quota }), {
      onlyIf: condition,
      customMetadata: quota,
    });
    if (saved) return reply({ published: true });
  }
  return reply({ error: "Une autre publication est en cours. Réessaie." }, 409);
}
