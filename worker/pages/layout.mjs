import { headers } from "../http.mjs";
import { gallery } from "./gallery.mjs";
import { studio } from "./studio.mjs";
import { styles } from "./styles.mjs";

export function page(editor) {
  const content = editor ? studio : gallery;
  return new Response(`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#131412"><title>${editor ? "Atelier — " : ""}Hors Cadre</title>
<style>
${styles}
</style></head>
<body${editor ? ' class="atelier"' : ""}><header><a class="mark" href="/">Hors Cadre</a>${editor ? '<a class="nav" href="/">Voir la page publique</a>' : ""}</header>
${content}</body></html>`, { headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
}
