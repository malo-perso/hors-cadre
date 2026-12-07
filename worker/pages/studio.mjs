import { limit, photoLimit, publicationSizeMiB, thumbnailThreshold } from "../config.mjs";
import { tenorId } from "../links.mjs";

export const studio = `<main><h1>Atelier</h1><form>
<fieldset><legend>Ce que le QR code ouvre</legend>
<label>Affichage<select name="mode"><option value="gallery">Photos ou fichier GIF</option><option value="tenor">GIF depuis un lien Tenor</option><option value="message">Texte</option><option value="instagram">Redirection vers Instagram</option></select></label>
<label>Identifiant Instagram pro<input name="instagram" placeholder="@tonprofil" maxlength="31" autocapitalize="none" spellcheck="false"></label>
<label id="caption-label"><span id="caption-title">Texte ou légende</span><textarea name="caption" maxlength="600" rows="3"></textarea></label>
</fieldset>
<fieldset id="media"><legend>Photos et GIF</legend>
<label>Choisir dans la galerie du téléphone<input name="photos" type="file" accept="image/*" multiple></label>
<label class="download-option"><input name="allowDownloads" type="checkbox" checked aria-describedby="download-hint"> Autoriser le téléchargement des images</label>
<small id="download-hint">Décoche cette option pour masquer les boutons de téléchargement sur la galerie publique.</small>
<small>Jusqu’à ${photoLimit} images, dans la limite de ${publicationSizeMiB} Mio par publication. Au-delà de ${thumbnailThreshold} images, la galerie passe en miniatures. Une nouvelle sélection remplace la précédente.</small>
<div class="grid" id="preview"></div><button id="clear" type="button" hidden>Retirer toutes les images</button>
</fieldset>
<label>Code de publication<input name="code" type="password" required autocomplete="off"></label>
<button id="publish" disabled>Publier</button><p id="status" role="status">Chargement de la publication…</p>
</form></main>
<script>(${start.toString()})(${tenorId.toString()}, ${limit}, ${photoLimit});</script>`;

// Ce code s’exécute dans le navigateur du photographe.
function start(tenorId, limit, photoLimit) {
  const form = document.querySelector('form');
  const fields = form.elements;
  const publish = document.querySelector('#publish');
  const status = document.querySelector('#status');
  const clear = document.querySelector('#clear');
  let photos = [];

  function display() {
    document.querySelector('#media').hidden = fields.mode.value !== 'gallery';
    document.querySelector('#caption-label').hidden = fields.mode.value === 'instagram';
    document.querySelector('#caption-title').textContent = fields.mode.value === 'tenor' ? 'Lien du GIF Tenor' : 'Texte ou légende';
    fields.caption.placeholder = fields.mode.value === 'tenor' ? 'https://tenor.com/view/…' : '';
    clear.hidden = !photos.length;
    document.querySelector('#preview').replaceChildren(...photos.map((source, index) => {
      const image = new Image();
      image.alt = 'Image sélectionnée ' + (index + 1);
      image.src = source;
      return image;
    }));
  }

  async function prepare(file) {
    if (file.type === 'image/gif') {
      if (file.size > 5 * 1024 * 1024) throw new Error('Choisis un GIF de 5 Mo maximum.');
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Impossible de lire ce GIF.'));
        reader.readAsDataURL(file);
      });
    }
    const source = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = source;
      await image.decode();
      const scale = Math.min(1, 1500 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d', { alpha: false });
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.83);
    } catch {
      throw new Error('Cette photo ne peut pas être ouverte. Essaie une copie en JPEG.');
    } finally {
      URL.revokeObjectURL(source);
    }
  }

  fields.mode.addEventListener('change', display);
  clear.addEventListener('click', () => {
    photos = [];
    fields.photos.value = '';
    display();
    status.textContent = 'Les images seront retirées après publication.';
  });
  fields.photos.addEventListener('change', async () => {
    const files = Array.from(fields.photos.files);
    if (!files.length) return;
    publish.disabled = clear.disabled = fields.photos.disabled = true;
    status.textContent = 'Préparation des images…';
    try {
      if (files.length > photoLimit) throw new Error('Sélectionne ' + photoLimit + ' images maximum.');
      const selection = [];
      for (const file of files) selection.push(await prepare(file));
      if (selection.reduce((size, source) => size + source.length, 0) > limit - 4096) {
        throw new Error('La sélection est trop volumineuse. Essaie avec moins de photos.');
      }
      photos = selection;
      display();
      status.textContent = 'Sélection prête à publier.';
    } catch (error) {
      status.textContent = error.message + ' La sélection précédente est conservée.';
    } finally {
      fields.photos.value = '';
      publish.disabled = clear.disabled = fields.photos.disabled = false;
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (publish.disabled) return;
    const state = {
      mode: fields.mode.value,
      instagram: fields.instagram.value.trim().replace(/^@/, ''),
      caption: fields.caption.value,
      photos,
      allowDownloads: fields.allowDownloads.checked,
    };
    if (state.mode === 'tenor' && !tenorId(state.caption)) {
      status.textContent = 'Colle le lien de partage d’un GIF Tenor.';
      fields.caption.focus();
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
      if (state.mode !== 'gallery') photos = [];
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
      fields.mode.value = state.mode;
      fields.instagram.value = state.instagram;
      fields.caption.value = state.caption;
      fields.allowDownloads.checked = state.allowDownloads;
      photos = state.photos;
      display();
      status.textContent = '';
      publish.disabled = fields.photos.disabled = false;
    } catch {
      status.textContent = 'Impossible de charger la galerie. Actualise cette page pour réessayer.';
    }
  }
  fields.photos.disabled = true;
  load();
}
