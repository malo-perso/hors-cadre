import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import app from "./worker/index.mjs";

const editorCode = process.env.EDITOR_CODE;
if (!editorCode || !/^[A-Za-z0-9_-]{20,128}$/.test(editorCode)) {
  throw new Error("EDITOR_CODE doit contenir 20 à 128 caractères alphanumériques, tirets ou underscores.");
}

const directory = resolve(process.env.HORS_CADRE_DATA_DIR || ".hors-cadre-data");
await mkdir(directory, { recursive: true, mode: 0o700 });
const eventFile = /^events\/([A-HJ-NP-Z2-9]{16})$/;

function filenameFor(key) {
  if (key === "publication.json") return join(directory, key);
  const match = eventFile.exec(key);
  if (!match) throw new Error("Clé de stockage invalide.");
  return join(directory, "event-" + match[1] + ".json");
}
let pendingWrite = Promise.resolve();
const storage = {
  async get(key) {
    try {
      const json = await readFile(filenameFor(key), "utf8");
      return {
        etag: createHash("sha256").update(json).digest("hex"),
        json: () => JSON.parse(json),
      };
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  },
  async head(key) {
    const current = await this.get(key);
    return current && { etag: current.etag, customMetadata: current.json().quota };
  },
  async list() {
    const objects = [];
    for (const file of await readdir(directory)) {
      const match = /^event-([A-HJ-NP-Z2-9]{16})\.json$/.exec(file);
      if (!match) continue;
      const key = "events/" + match[1];
      const current = await this.get(key);
      if (current) objects.push({ key, customMetadata: { title: encodeURIComponent(current.json().title.toWellFormed()) } });
    }
    return { objects, truncated: false };
  },
  put(key, content, { onlyIf }) {
    const write = pendingWrite.then(async () => {
      const current = await this.get(key);
      if (current ? current.etag !== onlyIf.etagMatches : onlyIf.etagDoesNotMatch !== "*") return null;
      const temporary = join(directory, randomUUID() + ".tmp");
      try {
        await writeFile(temporary, content, { mode: 0o600, flag: "wx" });
        await rename(temporary, filenameFor(key));
        return { etag: createHash("sha256").update(content).digest("hex") };
      } finally {
        await rm(temporary, { force: true });
      }
    });
    pendingWrite = write.catch(() => {});
    return write;
  },
};

const server = createServer(async (incoming, outgoing) => {
  try {
    if (!incoming.url?.startsWith("/") || incoming.url.startsWith("//")) {
      outgoing.writeHead(400).end();
      return;
    }

    const origin = new URL("http://" + (incoming.headers.host || "localhost")).origin;
    const request = new Request(origin + incoming.url, {
      method: incoming.method,
      headers: incoming.headers,
      ...(["GET", "HEAD"].includes(incoming.method)
        ? {}
        : { body: Readable.toWeb(incoming), duplex: "half" }),
    });
    const response = await app.fetch(request, { BUCKET: storage, EDITOR_CODE: editorCode });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) await pipeline(Readable.fromWeb(response.body), outgoing);
    else outgoing.end();
  } catch {
    if (outgoing.headersSent) outgoing.destroy();
    else outgoing.writeHead(500).end();
  }
});

server.listen(Number(process.env.PORT ?? 3000), process.env.HOST || "127.0.0.1", () => {
  console.log("Hors Cadre écoute sur le port " + server.address().port);
});
