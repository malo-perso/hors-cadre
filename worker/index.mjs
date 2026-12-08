import { empty, publicationKey } from "./config.mjs";
import { reply } from "./http.mjs";
import { events } from "./events.mjs";
import { page } from "./pages/layout.mjs";
import { publish } from "./publication.mjs";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (/^\/(?:evenement|atelier\/evenements)(?:\/|$)/.test(url.pathname)) {
        return await events(request, env, url.pathname);
      }
      if (url.pathname === "/publication" && request.method === "PUT") {
        return await publish(request, env);
      }
      if (request.method !== "GET") return reply({ error: "Méthode non autorisée." }, 405);
      if (url.pathname === "/atelier") return page("studio");
      if (url.pathname === "/") return page("gallery");
      if (url.pathname !== "/publication") {
        return reply({ error: "Page introuvable." }, 404);
      }
      const current = await env.BUCKET.get(publicationKey);
      const publication = current ? await current.json() : empty;
      const { mode, instagram, caption, photos, allowDownloads = true,
        destination = "", opening = "button", layout = "auto" } = publication;
      return reply({ mode, instagram, caption, photos, allowDownloads, destination, opening, layout });
    } catch {
      return reply({ error: "La galerie est momentanément indisponible." }, 503);
    }
  },
};
