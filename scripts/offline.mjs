import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const directory = "dist";
const paths = (await readdir(directory, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name !== "sw.js")
  .map(entry => join(entry.parentPath, entry.name).slice(directory.length + 1).replaceAll("\\", "/"))
  .sort();

const hash = createHash("sha256");
for (const file of paths) hash.update(await readFile(join(directory, file)));
const cacheName = "windows-ai-lab-" + hash.digest("hex").slice(0, 14);

await writeFile(join(directory, "sw.js"), `const cacheName = ${JSON.stringify(cacheName)};
const files = ${JSON.stringify(paths)};
const scope = self.registration.scope;
const index = new URL("index.html", scope).href;
const assets = new Set(files.map(file => new URL(file, scope).href));

self.addEventListener("install", event => {
  const requests = [...assets].map(url => new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("windows-ai-lab-") && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => (await (await caches.open(cacheName)).match(index)) || Response.error()));
  } else if (assets.has(request.url)) {
    event.respondWith((async () => (await (await caches.open(cacheName)).match(request, { ignoreVary: true })) || fetch(request))());
  }
});\n`);
