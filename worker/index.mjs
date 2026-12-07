import { empty, publicationKey } from "./config.mjs";
import { headers, reply } from "./http.mjs";
import { instagram } from "./links.mjs";
import { page } from "./pages/layout.mjs";
import { publish } from "./publication.mjs";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/publication" && request.method === "PUT") {
        return await publish(request, env);
      }
      if (request.method !== "GET") return reply({ error: "Méthode non autorisée." }, 405);
      if (url.pathname === "/atelier") return page(true);
      if (url.pathname !== "/" && url.pathname !== "/publication") {
        return reply({ error: "Page introuvable." }, 404);
      }
      const current = await env.BUCKET.get(publicationKey);
      const publication = current ? await current.json() : empty;
      if (url.pathname === "/publication") {
        const { mode, instagram, caption, photos, allowDownloads = true } = publication;
        return reply({ mode, instagram, caption, photos, allowDownloads });
      }
      const destination = instagram(publication.instagram);
      if (publication.mode === "instagram" && destination) {
        return new Response(null, { status: 302, headers: { ...headers, location: destination } });
      }
      return page(false);
    } catch {
      return reply({ error: "La galerie est momentanément indisponible." }, 503);
    }
  },
};
