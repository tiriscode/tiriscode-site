import { FILENAMES, getAssets, readManifest, configuredAsset, downloadError } from '../../../_lib/github-downloads.js';

export async function onRequest(context) {
  const { request, params } = context;
  if (!FILENAMES.has(params.filename)) return downloadError(request, 404);
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  try {
    const manifest = await readManifest(context);
    const assets = await getAssets(context);
    if (assets === null) return downloadError(request, 503);
    const asset = configuredAsset(manifest, assets, params.filename.slice(0, -4));
    if (!asset) return downloadError(request, 404);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let check;
    try { check = await fetch(asset.url, { method: request.method, redirect: 'manual', signal: controller.signal }); }
    finally { clearTimeout(timeout); }
    const location = check.headers.get('location');
    if (check.status === 404 || check.status === 410) {
      if (check.body) await check.body.cancel();
      return downloadError(request, 404);
    }
    if ([301, 302, 303, 307, 308].includes(check.status) && location) {
      if (check.body) await check.body.cancel();
      const destination = new URL(location, asset.url);
      if (destination.protocol !== 'https:' || !destination.hostname.endsWith('.githubusercontent.com')) return downloadError(request, 503);
      return new Response(null, {
        status: 302,
        headers: {
          Location: destination.href,
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }
    if (check.ok && /^(application\/(?:vnd\.android\.package-archive|octet-stream))(?:;|$)/i.test(check.headers.get('content-type') || '')) {
      const headers = new Headers(check.headers);
      headers.set('Content-Disposition', 'attachment; filename="' + asset.filename + '"');
      headers.set('Cache-Control', 'no-store');
      headers.set('X-Robots-Tag', 'noindex, nofollow');
      return new Response(request.method === 'HEAD' ? null : check.body, { status: check.status, headers });
    }
    if (check.body) await check.body.cancel();
    return downloadError(request, 503);
  } catch (_) {
    return downloadError(request, 503);
  }
}
