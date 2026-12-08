import { limit, photoLimit, publicationSizeMiB, thumbnailThreshold } from "../config.mjs";
import { httpsLink, tenorId, videoEmbed } from "../links.mjs";

import { prepare } from "./prepare.mjs";

export const studio = `<main><h1>Atelier</h1><form>
<fieldset><legend>Que veux-tu montrer après le scan ?</legend>
<div class="format-cards">
${[["gallery","Photos"],["gif","GIF"],["message","Texte"],["video","Vidéo"],["link","Site externe"],["instagram","Instagram"]]
  .map(([value,label]) => `<label><input type="radio" name="mode" value="${value}" ${value === "gallery" ? "checked" : ""}><span>${label}</span></label>`).join("")}
</div>
</fieldset>
<fieldset><legend>Contenu de la publication</legend>
<label>Identifiant Instagram pro<input name="instagram" placeholder="@tonprofil" maxlength="31" autocapitalize="none" spellcheck="false"></label>
<label id="gif-source" hidden>Source du GIF<select name="gifSource"><option value="tenor">Lien Tenor</option><option value="gif">Fichier GIF</option></select></label>
<label id="tenor-url" hidden>Lien Tenor<input name="tenorUrl" placeholder="https://tenor.com/view/…" maxlength="600"></label>
<label id="destination" hidden><span>Adresse HTTPS</span><input name="destination" maxlength="2000" inputmode="url" placeholder="https://…"></label>
<label id="opening" hidden>Ouverture<select name="opening"><option value="button">Bouton sur la page</option><option value="delay">Redirection après 5 secondes</option><option value="immediate">Redirection immédiate</option></select>
<small>La redirection immédiate envoie directement vers le site externe. Le lien vers les événements devient inaccessible depuis le QR pendant cette publication.</small></label>
<label id="caption-label"><span id="caption-title">Texte ou légende</span><textarea name="caption" maxlength="600" rows="3"></textarea></label>
</fieldset>
<fieldset id="media"><legend>Photos et GIF</legend>
<label>Choisir dans la galerie du téléphone<input name="photos" type="file" accept="image/*" multiple></label>
<label id="photo-layout">Disposition<select name="layout"><option value="auto">Automatique</option><option value="thumbnails">Miniatures</option></select></label>
<label class="download-option"><input name="allowDownloads" type="checkbox" checked aria-describedby="download-hint"> Autoriser le téléchargement des images</label>
<small id="download-hint">Décoche cette option pour masquer les boutons de téléchargement sur la galerie publique.</small>
<small>Jusqu’à ${photoLimit} images, dans la limite de ${publicationSizeMiB} Mio par publication. Au-delà de ${thumbnailThreshold} images, la galerie passe en miniatures. Une nouvelle sélection remplace la précédente.</small>
<div class="grid" id="preview"></div><button id="clear" type="button" hidden>Retirer toutes les images</button>
</fieldset>
<button id="show-preview" type="button" disabled>Voir l’aperçu</button>
<section id="visitor-preview" hidden aria-label="Aperçu visiteur"><h2>Aperçu visiteur</h2><div></div></section>
<label>Code de publication<input name="code" type="password" required autocomplete="off"></label>
<button id="publish" disabled>Publier</button><p id="status" role="status">Chargement de la publication…</p>
</form></main>
<script>(${start.toString()})(${tenorId.toString()}, ${limit}, ${photoLimit}, ${prepare.toString()}, ${httpsLink.toString()}, ${videoEmbed.toString()}, ${thumbnailThreshold});</script>`;

// Ce code s’exécute dans le navigateur du photographe.
function start(tenorId, limit, photoLimit, prepare, httpsLink, videoEmbed, thumbnailThreshold) {
  const form = document.querySelector('form');
  const fields = form.elements;
  const publish = document.querySelector('#publish');
  const status = document.querySelector('#status');
  const clear = document.querySelector('#clear');
  const previewButton = document.querySelector('#show-preview');
  const visitorPreview = document.querySelector('#visitor-preview');
  let photos = [];
  let gif = [];

  function mode() {
    return fields.mode.value === 'gif' ? fields.gifSource.value : fields.mode.value;
  }

  function images() {
    return mode() === 'gif' ? gif : mode() === 'gallery' ? photos : [];
  }

  function display() {
    const active = mode();
    const video = active === 'video';
    const destination = document.querySelector('#destination');
    destination.hidden = !video && active !== 'link';
    destination.querySelector('span').textContent = video ? 'Lien YouTube ou Vimeo' : 'Adresse du site (HTTPS)';
    document.querySelector('#opening').hidden = active !== 'link';
    document.querySelector('#gif-source').hidden = fields.mode.value !== 'gif';
    document.querySelector('#tenor-url').hidden = active !== 'tenor';
    document.querySelector('#media').hidden = !['gallery','gif'].includes(active);
    document.querySelector('#photo-layout').hidden = active !== 'gallery';
    document.querySelector('#caption-label').hidden = ['tenor','instagram'].includes(active);
    document.querySelector('#caption-title').textContent = active === 'message' ? 'Message' : 'Légende facultative';
    fields.photos.accept = active === 'gif' ? 'image/gif' : 'image/*';
    fields.photos.multiple = active !== 'gif';
    clear.hidden = !images().length;
    visitorPreview.hidden = true;
    document.querySelector('#preview').replaceChildren(...images().map((source, index) => {
      const image = new Image();
      image.alt = 'Image sélectionnée ' + (index + 1);
      image.src = source;
      return image;
    }));
  }

  form.addEventListener('change', event => {
    if (['mode','gifSource'].includes(event.target.name)) display();
  });
  form.addEventListener('input', event => {
    if (event.target.name !== 'code') visitorPreview.hidden = true;
  });
  previewButton.addEventListener('click', () => {
    const active = mode();
    const content = visitorPreview.querySelector('div');
    const caption = document.createElement('p');
    caption.textContent = ['tenor','instagram'].includes(active) ? '' : fields.caption.value;
    content.replaceChildren();
    if (caption.textContent) content.append(caption);
    const selected = images();
    if (selected.length) {
      const grid = document.createElement('div');
      grid.className = 'grid studio-preview-grid';
      grid.classList.toggle('studio-preview-thumbnails', fields.layout.value === 'thumbnails' || selected.length > thumbnailThreshold);
      selected.forEach((source, index) => {
        const image = new Image();
        image.src = source;
        image.alt = 'Image ' + (index + 1);
        grid.append(image);
      });
      content.append(grid);
    }
    const gifId = active === 'tenor' && tenorId(fields.tenorUrl.value);
    const source = active === 'video' ? videoEmbed(fields.destination.value, httpsLink) :
      gifId ? 'https://tenor.com/embed/' + gifId : null;
    if (source) {
      const frame = document.createElement('iframe');
      frame.title = 'Aperçu du média';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      if (gifId) frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      frame.src = source;
      content.append(frame);
    }
    if (['link','instagram'].includes(active)) {
      const label = document.createElement('p');
      label.textContent = active === 'link' ? fields.destination.value + ' · ' + fields.opening.selectedOptions[0].text :
        'Ouvrir Instagram · ' + fields.instagram.value;
      content.append(label);
    }
    if (!content.childElementCount) content.textContent = 'Ajoute un contenu pour voir son aperçu.';
    visitorPreview.hidden = false;
  });
  clear.addEventListener('click', () => {
    if (mode() === 'gif') gif = [];
    else photos = [];
    fields.photos.value = '';
    display();
    status.textContent = 'Les images seront retirées après publication.';
  });
  fields.photos.addEventListener('change', async () => {
    const files = Array.from(fields.photos.files);
    if (!files.length) return;
    const singleGif = mode() === 'gif';
    publish.disabled = previewButton.disabled = clear.disabled = fields.photos.disabled = true;
    status.textContent = 'Préparation des images…';
    try {
      if (files.length > photoLimit) throw new Error('Sélectionne ' + photoLimit + ' images maximum.');
      if (singleGif && (files.length !== 1 || files[0].type !== 'image/gif')) throw new Error('Choisis un fichier GIF.');
      const selection = [];
      for (const file of files) selection.push(await prepare(file));
      if (selection.reduce((size, source) => size + source.length, 0) > limit - 4096) {
        throw new Error('La sélection est trop volumineuse. Essaie avec moins de photos.');
      }
      if (singleGif) gif = selection;
      else photos = selection;
      display();
      status.textContent = 'Sélection prête à publier.';
    } catch (error) {
      status.textContent = error.message + ' La sélection précédente est conservée.';
    } finally {
      fields.photos.value = '';
      publish.disabled = previewButton.disabled = clear.disabled = fields.photos.disabled = false;
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (publish.disabled) return;
    const state = {
      mode: mode(),
      instagram: fields.instagram.value.trim().replace(/^@/, ''),
      caption: mode() === 'tenor' ? fields.tenorUrl.value : fields.caption.value,
      photos: images(),
      destination: fields.destination.value,
      opening: fields.opening.value,
      layout: fields.layout.value,
      allowDownloads: fields.allowDownloads.checked,
    };
    if (state.mode === 'tenor' && !tenorId(state.caption)) {
      status.textContent = 'Colle le lien de partage d’un GIF Tenor.';
      fields.tenorUrl.focus();
      return;
    }
    if ((state.mode === 'video' && !videoEmbed(state.destination, httpsLink)) ||
        (state.mode === 'link' && !httpsLink(state.destination))) {
      status.textContent = state.mode === 'video' ? 'Saisis un lien YouTube ou Vimeo valide.' : 'Saisis une adresse HTTPS valide.';
      fields.destination.focus();
      return;
    }
    if (state.mode === 'gif' && !state.photos.length) {
      status.textContent = 'Choisis un fichier GIF.';
      fields.photos.focus();
      return;
    }
    if ((state.instagram && !/^[a-zA-Z0-9._]{1,30}$/.test(state.instagram)) || (state.mode === 'instagram' && !state.instagram)) {
      status.textContent = 'Renseigne un identifiant Instagram valide.';
      fields.instagram.focus();
      return;
    }
    publish.disabled = clear.disabled = fields.photos.disabled = true;
    status.textContent = 'Publication en cours…';
    try {
      const response = await fetch('/publication', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + fields.code.value.trim() },
        body: JSON.stringify(state)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (state.mode === 'instagram') fields.caption.value = '';
      display();
      status.textContent = 'Publié. Le QR code ouvre maintenant cette publication.';
    } catch (error) {
      status.textContent = error.message || 'Échec de la publication. Réessaie.';
    } finally {
      publish.disabled = clear.disabled = fields.photos.disabled = false;
    }
  });
  async function load() {
    try {
      const response = await fetch('/publication');
      if (!response.ok) throw new Error();
      const state = await response.json();
      fields.mode.value = ['tenor','gif'].includes(state.mode) ? 'gif' : state.mode;
      if (['tenor','gif'].includes(state.mode)) fields.gifSource.value = state.mode;
      fields.instagram.value = state.instagram;
      fields.caption.value = state.mode === 'tenor' ? '' : state.caption;
      if (state.mode === 'tenor') fields.tenorUrl.value = state.caption;
      fields.destination.value = state.destination || '';
      fields.opening.value = state.opening || 'button';
      fields.layout.value = state.layout || 'auto';
      fields.allowDownloads.checked = state.allowDownloads;
      if (state.mode === 'gif') gif = state.photos;
      else photos = state.photos;
      display();
      status.textContent = '';
      publish.disabled = previewButton.disabled = fields.photos.disabled = false;
    } catch {
      status.textContent = 'Impossible de charger la galerie. Actualise cette page pour réessayer.';
    }
  }
  fields.photos.disabled = true;
  load();
}
