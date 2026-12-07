import { limit, photoLimit, publicationSizeMiB } from "../config.mjs";
import { prepare } from "./prepare.mjs";

export const eventStudio = `<main><h1>Événements</h1>
<form id="event-unlock">
  <label>Code de publication<input name="code" type="password" required autocomplete="off"></label>
  <button>Afficher mes événements</button>
</form>
<form id="event-edit" hidden>
  <label>Choisir un événement<select name="event"></select></label>
  <fieldset>
    <legend>Galerie privée</legend>
    <label>Nom de l’événement<input name="title" maxlength="100" required></label>
    <label>Légende<textarea name="caption" maxlength="600" rows="3"></textarea></label>
    <label>Ajouter des images<input name="photos" type="file" accept="image/*" multiple></label>
    <small>Jusqu’à ${photoLimit} images et ${publicationSizeMiB} Mio par événement.</small>
    <label class="download-option"><input name="allowDownloads" type="checkbox" checked> Autoriser le téléchargement des images</label>
    <div id="event-preview" class="grid"></div>
  </fieldset>
  <button id="save-event">Créer l’événement</button>
  <label id="share-event" hidden>Code à partager avec les invités<input name="share" readonly></label>
</form>
<p id="event-status" role="status"></p></main>
<script>(${start.toString()})(${prepare.toString()}, ${limit}, ${photoLimit});</script>`;

function start(prepare, limit, photoLimit) {
  const api = '/atelier/evenements/api';
  const unlock = document.querySelector('#event-unlock');
  const edit = document.querySelector('#event-edit');
  const fields = edit.elements;
  const status = document.querySelector('#event-status');
  const save = document.querySelector('#save-event');
  const preview = document.querySelector('#event-preview');
  const share = document.querySelector('#share-event');
  const tasks = [unlock.querySelector('button'), fields.event, edit.querySelector('fieldset'), save];
  let code = '';
  let revision = '';
  let photos = [];

  function showPhotos() {
    preview.replaceChildren(...photos.map((src, index) => {
      const tile = document.createElement('article');
      const image = new Image();
      image.src = src;
      image.alt = 'Image ' + (index + 1);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Retirer l’image ' + (index + 1);
      remove.addEventListener('click', () => {
        photos.splice(index, 1);
        showPhotos();
      });
      tile.append(image, remove);
      return tile;
    }));
  }

  async function run(action) {
    if (save.disabled) return;
    tasks.forEach(control => { control.disabled = true; });
    status.textContent = 'Chargement…';
    try {
      status.textContent = await action() || '';
    } catch (error) {
      status.textContent = error.message || 'Impossible de terminer cette action.';
    } finally {
      tasks.forEach(control => { control.disabled = false; });
    }
  }

  async function request(eventCode = '', method = 'GET', body) {
    const response = await fetch(api + (eventCode ? '/' + eventCode : ''), {
      method,
      headers: { authorization: 'Bearer ' + unlock.elements.code.value.trim(), 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }

  function showEvent(eventCode, data) {
    code = eventCode;
    revision = data?.revision || '';
    photos = data?.photos || [];
    fields.event.value = code;
    fields.title.value = data?.title || '';
    fields.caption.value = data?.caption || '';
    fields.allowDownloads.checked = data?.allowDownloads ?? true;
    fields.share.value = code.match(/.{4}/g)?.join('-') || '';
    share.hidden = !code;
    save.textContent = code ? 'Enregistrer les modifications' : 'Créer l’événement';
    showPhotos();
  }

  unlock.addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const events = await request();
      fields.event.replaceChildren(new Option('Créer un événement', ''),
        ...events.sort((a, b) => a.title.localeCompare(b.title, 'fr')).map(entry => new Option(entry.title, entry.code)));
      showEvent('');
      edit.hidden = false;
    });
  });

  fields.event.addEventListener('change', () => {
    const selected = fields.event.value;
    // Keep the previous selection visible if loading fails.
    fields.event.value = code;
    run(async () => showEvent(selected, selected ? await request(selected) : undefined));
  });

  fields.photos.addEventListener('change', () => {
    const files = Array.from(fields.photos.files);
    fields.photos.value = '';
    if (!files.length) return;
    run(async () => {
      if (files.length + photos.length > photoLimit) throw new Error('Choisis au maximum ' + photoLimit + ' images.');
      const selection = [...photos];
      for (const file of files) selection.push(await prepare(file));
      if (selection.reduce((size, src) => size + src.length, 0) > limit - 4096) {
        throw new Error('La sélection est trop volumineuse. Essaie avec moins d’images.');
      }
      photos = selection;
      showPhotos();
      return 'Images prêtes à enregistrer.';
    });
  });

  edit.addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const data = { title: fields.title.value.trim(), caption: fields.caption.value,
        allowDownloads: fields.allowDownloads.checked, photos, revision };
      const saved = await request(code, code ? 'PUT' : 'POST', data);
      if (!code) fields.event.add(new Option(data.title, saved.code));
      else fields.event.selectedOptions[0].text = data.title;
      showEvent(saved.code, { ...data, revision: saved.revision });
      return 'Événement enregistré. Partage son code avec les invités.';
    });
  });
}
