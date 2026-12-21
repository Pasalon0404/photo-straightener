// Lets the app open offline, and receives photos sent from Android's Share menu.
// Shared photos are held on this device only until the app opens them.
const SHELL = 'app-v1', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); if (url.origin !== location.origin) return;
  if (e.request.method === 'POST' && url.pathname.endsWith('/share')) return e.respondWith(receive(e.request));
  if (e.request.method === 'GET') e.respondWith(fresh(e.request));
});
async function receive(request) {
  await caches.delete('shared-photos'); const c = await caches.open('shared-photos');
  try {
    const files = (await request.formData()).getAll('photos').filter(f => f instanceof File);
    for (const [i, f] of files.entries()) await c.put('shared/' + i, new Response(f, { headers: { 'Content-Type': f.type || 'image/jpeg', 'X-Name': encodeURIComponent(f.name || 'photo.jpg') } }));
  } catch (err) { console.log(err); }
  return Response.redirect('./?shared', 303);
}
async function fresh(request) {              // newest version when online, saved copy when not
  const c = await caches.open(SHELL);
  try { const r = await fetch(request); if (r.ok && !new URL(request.url).search) c.put(request, r.clone()); return r; }
  catch (err) { const r = await c.match(request, { ignoreSearch: true }); if (r) return r; throw err; }
}
