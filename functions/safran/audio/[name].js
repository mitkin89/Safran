// Cloudflare Pages: Aufnahme des Tanach (Kapiteldateien „Genesis_01.mp3“) aus dem R2-Speicher safran-audio.
// Bindung im Pages-Projekt: Settings → Bindings → R2 bucket, Name AUDIO. Ohne Bindung antwortet die Adresse mit 404,
// Safran zeigt dann keine ▶ an: Bindung entfernen und neu veröffentlichen schaltet die Aufnahme also ab.
const NAME = /^[1-3A-Z][A-Za-z0-9_]{1,40}_\d{2,3}\.mp3$/;
export async function onRequest({ request, env, params }) {
  const no = s => new Response(null, { status: s, headers: { 'Cache-Control': 'no-store' } }), get = request.method === 'GET';
  if (!get && request.method !== 'HEAD') return no(405); if (!env.AUDIO) return no(404);
  if (params.name === 'index.json') {
    const names = []; let cursor;
    do { const l = await env.AUDIO.list({ cursor, limit: 1000 }); for (const o of l.objects) if (NAME.test(o.key)) names.push(o.key); cursor = l.truncated ? l.cursor : null; } while (cursor);
    return new Response(JSON.stringify(names), { headers: { 'Content-Type': 'application/json', 'Cache-Control': names.length ? 'public, max-age=3600' : 'no-store' } });
  }
  if (!NAME.test(params.name)) return no(404);
  const h = new Headers({ 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=2592000' });
  if (!get) { const o = await env.AUDIO.head(params.name); if (!o) return no(404); h.set('Content-Length', o.size); h.set('ETag', o.httpEtag); return new Response(null, { headers: h }); }
  const want = request.headers.get('Range'); let o;
  try { o = await env.AUDIO.get(params.name, want ? { range: request.headers } : {}); } catch { return no(416); }
  if (!o) return no(404);
  h.set('ETag', o.httpEtag);
  if (!want || !o.range) return new Response(o.body, { headers: h });
  const from = o.range.suffix != null ? Math.max(0, o.size - o.range.suffix) : o.range.offset || 0, len = o.range.suffix != null ? o.size - from : o.range.length ?? o.size - from;
  h.set('Content-Range', `bytes ${from}-${from + len - 1}/${o.size}`); h.set('Content-Length', len);
  return new Response(o.body, { status: 206, headers: h });
}
