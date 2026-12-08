import { thumbnailThreshold } from "../config.mjs";
import { httpsLink, tenorId, videoEmbed } from "../links.mjs";
import { downloadZip } from "./zip.mjs";

export function gallery(privateEvent) {
  const eventAccess = privateEvent ? `<h1 id="event-title" hidden></h1>
<form id="event-access" hidden>
  <h1>Photos de ton événement</h1>
  <label>Code de l’événement<input name="code" required maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></label>
  <button>Ouvrir la galerie</button><p role="status"></p>
</form>
<button id="leave-event" type="button" hidden>Quitter l’événement</button>` : "";
  const footer = privateEvent ? "" :
    '<footer class="gallery-footer"><a class="event-entry" href="/evenement">Accéder à un événement</a></footer>';
  return `<main>${eventAccess}<p id="caption" hidden></p>
<div id="tenor" hidden><a target="_blank" rel="noopener noreferrer">Ouvrir sur Tenor</a></div>
<div id="publication-video" hidden></div>
<div id="publication-link" hidden><a class="button" rel="noopener noreferrer">Ouvrir le site</a>
<p id="redirect-note" hidden>Redirection dans 5 secondes. <button id="cancel-redirect" type="button">Rester sur Hors Cadre</button></p></div>
<div id="photo-tools" class="photo-tools" hidden>
<button id="select" type="button" aria-pressed="false">Sélectionner</button>
<button id="all" type="button">Tout télécharger</button>
<button id="download" type="button" hidden disabled>Télécharger la sélection</button>
</div><p id="download-status" role="status" hidden></p>
<div id="photos" class="grid" hidden></div><p id="empty" class="empty" role="status">Chargement de la galerie…</p>
<a id="instagram" class="button" rel="noopener noreferrer" hidden>Instagram</a>
${footer}</main>
<script>(${start.toString()})(${downloadZip.toString()}, ${tenorId.toString()}, ${thumbnailThreshold}, ${privateEvent}, ${httpsLink.toString()}, ${videoEmbed.toString()});</script>`;
}

// Ce code s’exécute dans le navigateur du visiteur.
function start(downloadZip, tenorId, thumbnailThreshold, privateEvent, httpsLink, videoEmbed) {
  if (privateEvent) {
    window.addEventListener('pageshow', event => {
      if (event.persisted) location.reload();
    });
    const form = document.querySelector('#event-access');
    const button = form.querySelector('button');
    const status = form.querySelector('[role="status"]');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      button.disabled = true;
      try {
        const response = await fetch('/evenement/acces', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ code: form.elements.code.value }),
        });
        if (!response.ok) throw new Error((await response.json()).error);
        location.reload();
      } catch (error) {
        status.textContent = error.message || 'Impossible d’ouvrir la galerie.';
        button.disabled = false;
      }
    });
    document.querySelector('#leave-event').addEventListener('click', async () => {
      const empty = document.querySelector('#empty');
      try {
        const response = await fetch('/evenement/acces', { method: 'DELETE' });
        if (!response.ok) throw new Error();
        location.reload();
      } catch {
        empty.hidden = false;
        empty.textContent = 'Impossible de quitter l’événement. Réessaie.';
      }
    });
  }
  function offerDownload(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function enableDownloads(grid, sources) {
    const select = document.querySelector('#select');
    const download = document.querySelector('#download');
    const status = document.querySelector('#download-status');
    status.hidden = false;
    const boxes = Array.from(grid.querySelectorAll('input'));
    function updateSelection() {
      const count = boxes.filter(box => box.checked).length;
      download.disabled = count === 0;
      download.textContent = count > 0
        ? 'Télécharger la sélection (' + count + ')'
        : 'Télécharger la sélection';
    }
    select.addEventListener('click', () => {
      const enabled = select.getAttribute('aria-pressed') !== 'true';
      select.setAttribute('aria-pressed', String(enabled));
      select.textContent = enabled ? 'Annuler la sélection' : 'Sélectionner';
      boxes.forEach(box => {
        box.parentElement.hidden = !enabled;
        if (!enabled) box.checked = false;
      });
      status.textContent = '';
      download.hidden = !enabled;
      updateSelection();
    });
    grid.addEventListener('change', updateSelection);

    function save(indices) {
      try {
        const files = indices.map(index => {
          const [type, base64] = sources[index].split(',');
          const gif = type === 'data:image/gif;base64';
          return {
            name: 'hors-cadre-' + (index + 1) + (gif ? '.gif' : '.jpg'),
            type: gif ? 'image/gif' : 'image/jpeg',
            bytes: Uint8Array.from(atob(base64), character => character.charCodeAt(0)),
          };
        });
        if (files.length === 1) offerDownload(new Blob([files[0].bytes], { type: files[0].type }), files[0].name);
        else offerDownload(downloadZip(files), 'hors-cadre-photos.zip');
        status.textContent = 'Téléchargement lancé.';
      } catch {
        status.textContent = 'Impossible de préparer le téléchargement. Réessaie.';
      }
    }
    document.querySelector('#all').addEventListener('click', () => save(sources.map((_, index) => index)));
    download.addEventListener('click', () => save(boxes.flatMap((box, index) => box.checked ? [index] : [])));
    document.querySelector('#photo-tools').hidden = false;
  }

  async function show() {
    const empty = document.querySelector('#empty');
    try {
      const response = await fetch(privateEvent ? '/evenement/publication' : '/publication');
      if (privateEvent && response.status === 401) {
        document.querySelector('#event-access').hidden = false;
        empty.hidden = true;
        return;
      }
      if (!response.ok) throw new Error();
      const state = await response.json();
      if (privateEvent) {
        const title = document.querySelector('#event-title');
        title.textContent = state.title;
        title.hidden = false;
        document.querySelector('#leave-event').hidden = false;
      }
      const caption = document.querySelector('#caption');
      const gifId = (state.mode === 'tenor' || state.mode === 'message' || !state.photos.length)
        ? tenorId(state.caption) : null;
      caption.textContent = state.caption;
      caption.hidden = !state.caption || Boolean(gifId);
      if (gifId) {
        const container = document.querySelector('#tenor');
        const link = container.querySelector('a');
        const frame = document.createElement('iframe');
        frame.title = 'GIF animé sur Tenor';
        frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
        frame.src = 'https://tenor.com/embed/' + gifId;
        link.href = 'https://tenor.com/view/' + gifId;
        container.prepend(frame);
        container.hidden = false;
      }
      const video = state.mode === 'video' && videoEmbed(state.destination, httpsLink);
      if (video) {
        const container = document.querySelector('#publication-video');
        const frame = document.createElement('iframe');
        frame.title = 'Vidéo de la publication';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allowFullscreen = true;
        frame.src = video;
        container.append(frame);
        container.hidden = false;
      }
      const destination = state.mode === 'link' && httpsLink(state.destination);
      if (destination) {
        const container = document.querySelector('#publication-link');
        const link = container.querySelector('a');
        const host = new URL(destination).hostname;
        // Ignore une ancienne destination qui renverrait sur cette page.
        const external = host !== location.hostname;
        link.href = destination;
        link.textContent = 'Ouvrir ' + host;
        container.hidden = false;
        if (external && state.opening === 'immediate') location.replace(destination);
        if (external && state.opening === 'delay') {
          const note = document.querySelector('#redirect-note');
          note.hidden = false;
          const timer = setTimeout(() => location.replace(destination), 5000);
          document.querySelector('#cancel-redirect').addEventListener('click', () => {
            clearTimeout(timer);
            note.hidden = true;
            link.focus();
          });
        }
      }
      const photos = document.querySelector('#photos');
      photos.hidden = !['gallery','gif'].includes(state.mode) || !state.photos.length;
      if (!photos.hidden) {
        photos.classList.toggle('thumbnails', state.layout === 'thumbnails' || state.photos.length > thumbnailThreshold);
        state.photos.forEach((source, index) => {
          const tile = document.createElement('article');
          const image = new Image();
          image.alt = 'Photo ' + (index + 1) + ' de la galerie';
          image.loading = index < 3 ? 'eager' : 'lazy';
          image.src = source;
          tile.append(image);
          if (state.allowDownloads) {
            const label = document.createElement('label');
            label.hidden = true;
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.setAttribute('aria-label', 'Sélectionner la photo ' + (index + 1));
            label.append(box);
            tile.append(label);
          }
          photos.append(tile);
        });
        if (state.allowDownloads) enableDownloads(photos, state.photos);
      }
      const link = document.querySelector('#instagram');
      link.hidden = !state.instagram;
      if (state.instagram) link.href = 'https://www.instagram.com/' + state.instagram + '/';
      empty.hidden = !photos.hidden || !caption.hidden || Boolean(gifId || video || destination) || state.mode === 'instagram';
      empty.textContent = 'Aucune photo publiée pour le moment.';
    } catch {
      empty.textContent = 'La galerie est momentanément indisponible.';
    }
  }
  show();
}
