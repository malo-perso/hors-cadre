import { reply, headers } from "./http.mjs";
import { page } from "./pages/layout.mjs";
import { authorized, readJson, validPhotos } from "./publication.mjs";

const prefix = "events/";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const sessionName = "hors_cadre_event";
const codePattern = /^[A-HJ-NP-Z2-9]{16}$/;

function session(request, code, age) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${sessionName}=${code}; Path=/evenement; Max-Age=${age}; HttpOnly; SameSite=Strict${secure}`;
}

async function allowedAttempt(request, env, scope) {
  if (!env.EDITOR_RATE_LIMIT) return true;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  return (await env.EDITOR_RATE_LIMIT.limit({ key: scope + ":" + ip })).success;
}

async function guestAccess(request, env) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({}, 403);
  if (request.method === "DELETE") {
    return new Response(null, { status: 204, headers: { ...headers, "set-cookie": session(request, "", 0) } });
  }
  if (!await allowedAttempt(request, env, "event-guest")) {
    return reply({ error: "Trop de tentatives. Réessaie dans une minute." }, 429);
  }
  let code;
  try {
    const body = await readJson(request, 1024);
    code = typeof body?.code === "string" ? body.code.toUpperCase().replace(/[-\s]/g, "") : "";
  } catch {
    return reply({ error: "Code d’événement invalide." }, 400);
  }
  if (!codePattern.test(code) || !await env.BUCKET.head(prefix + code)) {
    return reply({ error: "Ce code d’événement est introuvable." }, 404);
  }
  return Response.json({ opened: true }, { headers: { ...headers, "set-cookie": session(request, code, 86400) } });
}

async function guestPublication(request, env) {
  const cookie = (request.headers.get("cookie") || "").split(/;\s*/).find(value => value.startsWith(sessionName + "="));
  const code = cookie?.slice(sessionName.length + 1);
  const object = code && codePattern.test(code) && await env.BUCKET.get(prefix + code);
  if (!object) return reply({ error: "Saisis le code de ton événement." }, 401);
  const { title, caption, photos, allowDownloads } = await object.json();
  return reply({ mode: "gallery", title, caption, photos, allowDownloads });
}

async function listEvents(bucket) {
  const entries = [];
  let cursor;
  do {
    const result = await bucket.list({ prefix, cursor, include: ["customMetadata"] });
    for (const object of result.objects) {
      entries.push({ code: object.key.slice(prefix.length), title: decodeURIComponent(object.customMetadata.title) });
    }
    cursor = result.truncated ? result.cursor : undefined;
  } while (cursor);
  return reply(entries);
}

async function saveEvent(request, bucket, code) {
  let input;
  try {
    input = await readJson(request);
  } catch (error) {
    return reply({ error: error instanceof SyntaxError ? "Publication invalide." : error.message }, 400);
  }
  const { title, caption, photos, allowDownloads, revision } = input || {};
  if (typeof title !== "string" || !title.trim() || title.length > 100 ||
      typeof caption !== "string" || caption.length > 600 ||
      typeof allowDownloads !== "boolean" || !validPhotos(photos) ||
      (code && (typeof revision !== "string" || !revision || revision.length > 128))) {
    return reply({ error: "Vérifie le titre, la légende et les images." }, 400);
  }
  const newCode = code || Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => alphabet[byte % alphabet.length]).join("");
  const event = { title: title.trim(), caption, photos, allowDownloads };
  const saved = await bucket.put(prefix + newCode, JSON.stringify(event), {
    customMetadata: { title: encodeURIComponent(event.title.toWellFormed()) },
    onlyIf: code ? { etagMatches: revision } : { etagDoesNotMatch: "*" },
  });
  if (!saved) return reply({ error: "Conflit d’enregistrement. Recharge l’événement avant de réessayer." }, 409);
  return reply({ code: newCode, revision: saved.etag });
}

export async function events(request, env, path) {
  const method = request.method;
  if (path === "/evenement" && method === "GET") return page("event");
  if (path === "/atelier/evenements" && method === "GET") return page("eventStudio");
  if (path === "/evenement/acces" && ["POST", "DELETE"].includes(method)) return guestAccess(request, env);
  if (path === "/evenement/publication" && method === "GET") return guestPublication(request, env);

  const match = /^\/atelier\/evenements\/api(?:\/([A-HJ-NP-Z2-9]{16}))?$/.exec(path);
  if (!match) return reply({ error: "Page introuvable." }, 404);
  if (!await allowedAttempt(request, env, "event-editor")) {
    return reply({ error: "Trop de tentatives. Réessaie dans une minute." }, 429);
  }
  if (!await authorized(request, env.EDITOR_CODE)) return reply({ error: "Code de publication incorrect." }, 401);
  const code = match[1];
  if (method === "GET" && !code) return listEvents(env.BUCKET);
  if (method === "GET" && code) {
    const object = await env.BUCKET.get(prefix + code);
    if (!object) return reply({ error: "Événement introuvable." }, 404);
    return reply({ ...await object.json(), revision: object.etag });
  }
  if ((method === "POST" && !code) || (method === "PUT" && code)) return saveEvent(request, env.BUCKET, code);
  return reply({ error: "Méthode non autorisée." }, 405);
}
