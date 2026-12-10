// Holt Cover und Artist-Bilder zur Laufzeit von den Diensten selbst.
// Reihenfolge: Spotify (exakt über die URI) → iTunes (Alben/Songs) bzw. Deezer/Wikipedia (Artists).
const cache = new Map();

const norm = (s = '') =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '').replace(/ - (single|ep)$/, '').replace(/[^\p{L}\p{N}]/gu, '');

async function getJson(url) {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Deezer erlaubt keine normalen Browser-Anfragen, aber JSONP.
function jsonp(url) {
  return new Promise((resolve) => {
    const name = `cb_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement('script');
    const done = (value) => { clearTimeout(timer); delete window[name]; script.remove(); resolve(value); };
    const timer = setTimeout(done, 6000, null);
    window[name] = done;
    script.onerror = () => done(null);
    script.src = `${url}&output=jsonp&callback=${name}`;
    document.head.append(script);
  });
}

async function fromSpotify(uri) {
  const [, kind, id] = (uri || '').split(':');
  if (!id) return '';
  const data = await getJson(`https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/${kind}/${id}`)}`);
  return data?.thumbnail_url || '';
}

async function fromItunes(type, title, artist) {
  const entity = type === 'albums' ? 'album' : 'song';
  const data = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(`${title} ${artist}`)}&entity=${entity}&limit=25`);
  const name = (r) => norm(type === 'albums' ? r.collectionName : r.trackName);
  const sameArtist = (data?.results || []).filter((r) => norm(r.artistName).includes(norm(artist)));
  // Erst exakter Titel, dann z. B. "Titel (Deluxe)". Lieber kein Bild als ein falsches.
  const hit = sameArtist.find((r) => name(r) === norm(title)) || sameArtist.find((r) => name(r).startsWith(norm(title)));
  return hit?.artworkUrl100?.replace('100x100bb', '600x600bb') || '';
}

const wikiPages = { XG: 'XG (group)', Duman: 'Duman (band)', SZA: 'SZA' };

async function artistImage(name) {
  const deezer = await jsonp(`https://api.deezer.com/search/artist?q=${encodeURIComponent(name)}&limit=10`);
  const hit = deezer?.data?.find((a) => norm(a.name) === norm(name));
  if (hit?.picture_xl) return hit.picture_xl;
  const wiki = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiPages[name] || name)}`);
  return wiki?.thumbnail?.source || '';
}

export async function findArtwork(type, item) {
  const title = type === 'artists' ? item.name : item.title;
  const key = `${type}|${title}|${item.artist || ''}`;
  if (!cache.has(key)) {
    const url = (await fromSpotify(item.spotifyUri)) ||
      (type === 'artists' ? await artistImage(title) : await fromItunes(type, title, item.artist || ''));
    if (!url) return '';
    cache.set(key, url);
  }
  return cache.get(key);
}
