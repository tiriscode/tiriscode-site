const RELEASE =
  'https://github.com/tiriscode/tiriscode-site/releases/download/apps/';

const API =
  'https://api.github.com/repos/tiriscode/tiriscode-site/releases/tags/apps';
export const FILENAMES = new Set([
  'mutashabihat-warsh.apk',
  'textvoice.apk',
  'zad-al-muslim.apk',
  'nouakchott-cadastre.apk',
  'almoathen-shinqiti.apk',
  'my-agenda.apk',
  'safe-to-spend.apk',
]);

function versionOf(name, base) {
  if (name === base + '.apk') return '';
  const prefix = base + '-';
  if (!name.startsWith(prefix) || !name.endsWith('.apk')) return null;
  const version = name.slice(prefix.length, -4);
  return /^\d{1,8}(?:\.\d{1,8}){1,3}$/.test(version) ? version : null;
}

export function selectAssets(assets) {
  const result = Object.create(null);
  for (const asset of assets) {
    if (!asset || asset.state !== 'uploaded' || typeof asset.name !== 'string' ||
        !Number.isSafeInteger(asset.size) || asset.size <= 0) continue;
    if (![...FILENAMES].some(filename => versionOf(asset.name, filename.slice(0, -4)) !== null)) continue;
    result[asset.name] = {
      filename: asset.name,
      size: asset.size,
      sha256: typeof asset.digest === 'string' && /^sha256:[a-f0-9]{64}$/i.test(asset.digest) ? asset.digest.slice(7) : '',
      updated: typeof asset.updated_at === 'string' ? asset.updated_at : '',
      url: RELEASE + encodeURIComponent(asset.name),
    };
  }
  return result;
}

export async function readManifest(context) {
  const response = await context.env.ASSETS.fetch(new URL('/assets/downloads/releases.json', context.request.url));
  if (!response.ok) throw new Error('manifest unavailable');
  const manifest = await response.json();
  if (!manifest || !manifest.apps) throw new Error('invalid manifest');
  return manifest;
}

export function configuredAsset(manifest, assets, id) {
  const app = manifest.apps[id];
  if (!app || typeof app.filename !== 'string' || versionOf(app.filename, id) === null) return null;
  return Object.hasOwn(assets, app.filename) ? assets[app.filename] : null;
}

export async function getAssets(context) {
  const cache = globalThis.caches?.default;
  const key = new Request(new URL('/api/internal-release-metadata-v6', context.request.url));
  if (cache) {
    try {
      const hit = await cache.match(key);
      if (hit) return await hit.json();
    } catch (_) {}
  }
  try {
    const response = await fetch(API, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'TirisCode-Downloads' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return response.status === 404 ? {} : null;
    const release = await response.json();
    if (!Array.isArray(release.assets)) return null;
    const assets = selectAssets(release.assets);
    if (cache && typeof context.waitUntil === 'function') {
      const cached = new Response(JSON.stringify(assets), { headers: { 'Cache-Control': 'public, max-age=120', 'Content-Type': 'application/json' } });
      context.waitUntil(Promise.resolve().then(() => cache.put(key, cached)).catch(() => {}));
    }
    return assets;
  } catch (_) {
    return null;
  }
}

const messages = {
  ar: { lang:'ar', dir:'rtl', missing:'ملف التطبيق غير متاح حاليًا', temporary:'تعذّر التحقق من توفر ملف التطبيق', detail:'قد يكون الملف غير مرفوع بعد أو يجري تحديثه.', retry:'يرجى المحاولة مرة أخرى لاحقًا.', back:'العودة إلى التحميلات' },
  fr: { lang:'fr', dir:'ltr', missing:'Fichier indisponible', temporary:'Impossible de vérifier le fichier', detail:'Le fichier est peut-être en cours de mise à jour ou n’a pas encore été ajouté.', retry:'Veuillez réessayer plus tard.', back:'Retour aux téléchargements' },
  en: { lang:'en', dir:'ltr', missing:'Application file unavailable', temporary:'Unable to verify the application file', detail:'The file may not have been uploaded yet or may be being updated.', retry:'Please try again later.', back:'Back to downloads' },
};

function requestLanguage(request) {
  try {
    const ref = new URL(request.headers.get('referer') || '');
    const own = new URL(request.url);
    const lang = ref.pathname.split('/')[1];
    if (ref.origin === own.origin && Object.hasOwn(messages, lang)) return lang;
  } catch (_) {}
  const lang = (request.headers.get('accept-language') || '').slice(0, 2).toLowerCase();
  return Object.hasOwn(messages, lang) ? lang : 'en';
}

export function downloadError(request, status) {
  const lang = requestLanguage(request);
  const t = messages[lang];
  const title = status === 404 ? t.missing : t.temporary;
  const html = `<!doctype html><html lang="${t.lang}" dir="${t.dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#041544"><title>${title} — TirisCode</title><link rel="icon" href="/assets/images/brand/favicon-192.png"><link rel="stylesheet" href="/assets/css/tiriscode-v1.css?v=20261130"><script>(function(){try{var t=localStorage.getItem('tiris-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})()</script></head><body><main class="nf"><div class="container"><div class="stack"><a href="/${lang}/"><img src="/assets/images/brand/mark.webp" width="84" height="84" alt="TirisCode"></a><span class="code hl">${status}</span><h1 class="h2">${title}</h1><p class="lead" style="margin-inline:auto">${status === 404 ? t.detail : t.retry}</p><div class="btn-row"><a class="btn btn-primary btn-lg" href="/${lang}/downloads/">${t.back}</a></div></div></div></main></body></html>`;
  return new Response(request.method === 'HEAD' ? null : html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', ...(status === 503 ? {'Retry-After': '120'} : {}) } });
}
