import { thumbnailThreshold } from "../config.mjs";
import { tenorId } from "../links.mjs";
import { downloadZip } from "./zip.mjs";

export const gallery = `<main><p id="caption" hidden></p>
<div id="tenor" hidden><a target="_blank" rel="noopener noreferrer">Ouvrir sur Tenor</a></div>
<div id="photo-tools" class="photo-tools" hidden>
<button id="select" type="button" aria-pressed="false">Sélectionner</button>
<button id="all" type="button">Tout télécharger</button>
<button id="download" type="button" hidden disabled>Télécharger la sélection</button>
</div><p id="download-status" role="status" hidden></p>
<div id="photos" class="grid" hidden></div><p id="empty" class="empty" role="status">Chargement de la galerie…</p>
<a id="instagram" class="button" rel="noopener noreferrer" hidden>Instagram</a></main>
<script>(${start.toString()})(${downloadZip.toString()}, ${tenorId.toString()}, ${thumbnailThreshold});</script>`;

// Ce code s’exécute dans le navigateur du visiteur.
function start(downloadZip, tenorId, thumbnailThreshold) {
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
      const response = await fetch('/publication');
      if (!response.ok) throw new Error();
      const state = await response.json();
      if (state.mode === 'instagram') return location.replace('/');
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
      const photos = document.querySelector('#photos');
      photos.hidden = state.mode !== 'gallery' || !state.photos.length;
      if (!photos.hidden) {
        photos.classList.toggle('thumbnails', state.photos.length > thumbnailThreshold);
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
      empty.hidden = !photos.hidden || !caption.hidden || Boolean(gifId);
      empty.textContent = 'Aucune photo publiée pour le moment.';
    } catch {
      empty.textContent = 'La galerie est momentanément indisponible.';
    }
  }
  show();
}
