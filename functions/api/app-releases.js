import { getAssets, readManifest, configuredAsset } from '../_lib/github-downloads.js';

export async function onRequestGet(context) {
  try {
    const manifest = await readManifest(context);
    const assets = await getAssets(context);
    for (const [id, app] of Object.entries(manifest.apps)) {
      const asset = assets === null ? null : configuredAsset(manifest, assets, id);
      app.available = assets === null ? null : Boolean(asset);
      app.size = asset ? asset.size : null;
      app.sha256 = asset ? asset.sha256 : '';
      app.updated = asset ? asset.updated : '';
    }
    return Response.json(manifest, {headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'}});
  } catch (_) {
    return Response.json({error:'unavailable'}, {status:503, headers:{'Cache-Control':'no-store'}});
  }
}
