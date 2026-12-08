export const styles = `
:root {
  color-scheme: dark;
  --bg: #131412;
  --paper: #f1eee7;
  --muted: #b7b7ac;
  --line: #393b34;
  --lime: #e1fa87;
  --copper: #efb39a;
}

.atelier {
  --lime: var(--copper);
  --line: #504039;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--paper);
  font: 1rem/1.5 system-ui,sans-serif;
}

header,main {
  width: min(100% - 2.5rem,68rem);
  margin-inline: auto;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 1.35rem 0;
  border-bottom: 1px solid var(--line);
}

a {
  color: inherit;
  text-underline-offset: .25em;
}

.mark {
  position: relative;
  display: inline-flex;
  align-items: center;
  color: var(--paper);
  text-decoration: none;
  font-weight: 800;
  letter-spacing: -.05em;
  font-size: 1.35rem;
}

.mark::before {
  content: "";
  width: .82em;
  height: .82em;
  margin-right: .68em;
  background: var(--copper);
  /* Le trait s’interrompt à l’angle inférieur droit, devant le point. */
  clip-path: polygon(0 0, 100% 0, 100% 60%, 89% 60%, 89% 11%, 11% 11%, 11% 89%, 60% 89%, 60% 100%, 0 100%);
}

.mark::after {
  content: "";
  position: absolute;
  left: .86em;
  top: calc(50% + .26em);
  width: .21em;
  height: .21em;
  border-radius: 50%;
  background: var(--copper);
  pointer-events: none;
}

.nav {
  font-size: .875rem;
  color: var(--muted);
}

.atelier-nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: .25rem 1rem;
  text-align: right;
}

.atelier .mark {
  flex-shrink: 0;
}

main {
  padding: clamp(2rem,7vw,5rem) 0;
}

h1 {
  font: 400 clamp(3rem,10vw,7.5rem)/.95 Georgia,serif;
  letter-spacing: -.065em;
  margin: 0 0 1.4rem;
}

p {
  margin: 0 0 1rem;
  color: var(--muted);
}

#caption {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-width: 60ch;
}

.gallery-footer {
  margin-top: 2rem;
  padding-top: .75rem;
  border-top: 1px solid var(--line);
}

.event-entry {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--copper);
  font-size: .875rem;
}

.event-entry:focus-visible {
  outline-color: var(--copper);
}

#leave-event {
  display: inline-block;
  margin-bottom: 1.25rem;
}

#event-access {
  --lime: var(--copper);
}

#event-access input {
  background: #211a17;
  border-color: #9c6856;
  caret-color: var(--copper);
}

#event-access input::placeholder {
  color: #b7a39a;
}

.format-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit,minmax(min(100%,9rem),1fr));
  gap: .55rem;
}

.format-cards label {
  display: flex;
  align-items: center;
  padding: .65rem;
  border: 1px solid var(--line);
  border-radius: .35rem;
  background: #211a17;
  cursor: pointer;
}

.format-cards label:has(:checked) {
  color: #261711;
  background: var(--copper);
  border-color: var(--copper);
}

.format-cards input {
  margin: 0;
  accent-color: #6b4235;
}

#visitor-preview {
  border: 1px solid var(--line);
  padding: 1rem;
  overflow-wrap: anywhere;
}

.studio-preview-grid.studio-preview-thumbnails {
  grid-template-columns: repeat(3,minmax(0,1fr));
}

.studio-preview-thumbnails img {
  aspect-ratio: 1;
  object-fit: cover;
}

#publication-video iframe,#visitor-preview iframe {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 0;
}

#publication-link > a {
  display: inline-block;
  background: var(--copper);
  color: #261711;
  overflow-wrap: anywhere;
}

#redirect-note {
  margin-top: 1rem;
}

form {
  max-width: 48rem;
  display: grid;
  gap: 1.2rem;
}

fieldset {
  margin: 0;
  padding: 1.25rem;
  border: 1px solid var(--line);
  display: grid;
  gap: 1rem;
}

legend {
  padding: 0 .4rem;
  color: var(--lime);
}

label {
  display: grid;
  gap: .45rem;
}

.download-option {
  display: flex;
  align-items: center;
  gap: .65rem;
  cursor: pointer;
}

.download-option input {
  width: 1.15rem;
  height: 1.15rem;
  flex: none;
  margin: 0;
  accent-color: var(--lime);
}

input,textarea,select,button,.button {
  font: inherit;
  border: 1px solid var(--line);
  border-radius: .35rem;
  padding: .75rem;
  color: inherit;
  background: #1e201a;
  min-width: 0;
}

input::file-selector-button {
  font: inherit;
  border: 0;
  border-radius: .2rem;
  padding: .4rem .6rem;
  margin-right: .6rem;
  cursor: pointer;
}

button,.button {
  cursor: pointer;
  background: var(--lime);
  color: #171a10;
  border-color: transparent;
  font-weight: 700;
  width: fit-content;
  text-decoration: none;
}

button:disabled {
  opacity: .55;
  cursor: wait;
}

:focus-visible {
  outline: 2px solid var(--lime);
  outline-offset: 3px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit,minmax(min(100%,15rem),1fr));
  gap: .75rem;
  margin: 1.5rem 0;
}

.grid img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: .25rem;
  background: #22231e;
}

#tenor {
  max-width: 34rem;
  margin: 1.5rem 0;
}

#tenor iframe {
  width: 100%;
  height: clamp(16rem,70vw,30rem);
  border: 0;
  display: block;
  background: #211a17;
  border-radius: .35rem;
}

#photos {
  grid-template-columns: repeat(2,minmax(0,1fr));
  align-items: start;
}

#photos article:first-child {
  grid-column: 1/-1;
}

#photos article {
  position: relative;
  min-width: 0;
}

#photos.thumbnails {
  grid-template-columns: repeat(3,minmax(0,1fr));
  gap: .4rem;
}

#photos.thumbnails article:first-child {
  grid-column: auto;
}

#photos.thumbnails img {
  aspect-ratio: 1;
  object-fit: cover;
}

.photo-tools {
  display: flex;
  flex-wrap: wrap;
  gap: .6rem;
  align-items: center;
  margin-block: 1rem;
}

#leave-event,.photo-tools button {
  border-color: #ad7260;
  background: #211a17;
  color: #f4c8b7;
}

#leave-event:hover,.photo-tools button:hover:not(:disabled) {
  background: #392820;
}

#instagram,.photo-tools #all,.photo-tools #download:not(:disabled) {
  background: #efb39a;
  border-color: #efb39a;
  color: #261711;
}

#instagram:hover,.photo-tools #all:hover,.photo-tools #download:not(:disabled):hover {
  background: #f8cfbc;
}

.photo-tools #download:disabled {
  background: #2c2522;
  border-color: #504039;
  color: #b5a29a;
  opacity: 1;
  cursor: default;
}

#instagram:focus-visible,#leave-event:focus-visible,.photo-tools button:focus-visible,.mark:focus-visible {
  outline-color: #efb39a;
}

.atelier :is(input,textarea,select) {
  background: #211a17;
}

.atelier input::file-selector-button {
  background: #392820;
  color: #f4c8b7;
}

.atelier input::file-selector-button:hover {
  background: #504039;
}

.atelier #publish:hover:not(:disabled) {
  background: #f8cfbc;
}

.atelier #clear {
  background: #211a17;
  border-color: #ad7260;
  color: #f4c8b7;
}

.atelier #clear:hover:not(:disabled) {
  background: #392820;
}

#photos label {
  position: absolute;
  inset: 0;
  cursor: pointer;
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
  padding: .4rem;
}

#photos input {
  appearance: auto;
  width: 1.55rem;
  height: 1.55rem;
  margin: 0;
  accent-color: var(--lime);
  outline: 2px solid #131412;
  outline-offset: 1px;
}

#photos article:has(input:checked) img {
  outline: 2px solid var(--lime);
  outline-offset: -2px;
}

@media (min-width: 42rem) {
  #photos.thumbnails {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}
#preview {
  grid-template-columns: repeat(auto-fill,minmax(7rem,1fr));
  margin: 0;
}

#preview img {
  aspect-ratio: 1;
  object-fit: cover;
}

.empty {
  border: 1px solid var(--line);
  padding: 2rem;
  margin-top: 1.5rem;
  color: var(--muted);
}

small {
  font-size: .875rem;
  color: var(--muted);
}

[hidden] {
  display: none!important;
}
`;
