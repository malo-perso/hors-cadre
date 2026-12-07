import { headers } from "../http.mjs";
import { gallery } from "./gallery.mjs";
import { studio } from "./studio.mjs";
import { eventStudio } from "./event-studio.mjs";
import { styles } from "./styles.mjs";

// Le fond charbon garde le symbole lisible dans un onglet clair ou sombre.
const favicon = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
  '<rect width="32" height="32" rx="6" fill="#131412"/>' +
  '<path d="M22 16V7H7v15h9" fill="none" stroke="#efb39a" stroke-width="2.6"/>' +
  '<circle cx="25" cy="25" r="2.4" fill="#efb39a"/>' +
  '</svg>'
);

export function page(view) {
  const editor = view === "studio" || view === "eventStudio";
  const content = { studio, eventStudio }[view] ?? gallery(view === "event");
  const workshopLink = view === "studio"
    ? '<a class="nav" href="/atelier/evenements">Événements</a>'
    : '<a class="nav" href="/atelier">Publication publique</a>';
  const navigation = editor ? `<nav class="atelier-nav" aria-label="Atelier">
  ${workshopLink}<a class="nav" href="/">Voir la page publique</a>
</nav>` : "";
  return new Response(`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#131412"><title>${editor ? "Atelier — " : ""}Hors Cadre</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${favicon}">
<style>
${styles}
</style></head>
<body${editor ? ' class="atelier"' : ""}><header><a class="mark" href="/">Hors Cadre</a>${navigation}</header>
${content}</body></html>`, { headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
}
