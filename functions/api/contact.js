const DEFAULT_TO = 'contact@tiriscode.com';
const DEFAULT_CC = '';
const DEFAULT_FROM = 'TirisCode Contact <contact@tiriscode.com>';
const MAX_CONTENT_LENGTH = 16 * 1024;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=UTF-8',
      'cache-control': 'no-store, no-cache, must-revalidate',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}

function clean(value, max = 4000) {
  return String(value || '').replace(/\u0000/g, '').trim().slice(0, max);
}

function isValidEmail(value) {
  const email = String(value || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email) && email.length <= 180;
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function splitEmails(value) {
  return String(value || '').split(',').map((v) => v.trim()).filter(Boolean);
}

function subjectLine(subject) {
  const compact = clean(subject, 160).replace(/[\r\n]+/g, ' ');
  return compact ? `TirisCode website contact: ${compact}` : 'TirisCode website contact message';
}

async function readPayload(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len && len > MAX_CONTENT_LENGTH) return { error: 'too_large' };
  try {
    // Enforce the byte limit even when the request has no Content-Length.
    if (!request.body) return { error: 'invalid_request' };
    const reader = request.body.getReader();
    const bytes = new Uint8Array(MAX_CONTENT_LENGTH);
    let used = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (used + value.byteLength > bytes.length) {
        reader.cancel().catch(() => {});
        return { error: 'too_large' };
      }
      bytes.set(value, used);
      used += value.byteLength;
    }
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, used)));
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { error: 'invalid_request' };
    return { data };
  } catch (_) {
    return { error: 'invalid_request' };
  }
}

async function sendWithResend(env, payload) {
  const apiKey = clean(env.RESEND_API_KEY, 2000);
  if (!apiKey) return { ok: false, code: 'not_configured' };

  const to = splitEmails(env.CONTACT_TO_EMAIL || DEFAULT_TO);
  const cc = splitEmails(env.CONTACT_CC_EMAIL || DEFAULT_CC).filter((email) => !to.includes(email));
  const from = clean(env.CONTACT_FROM_EMAIL || DEFAULT_FROM, 220);

  const text = [
    `Source: TirisCode website`,
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    `Subject: ${payload.subject}`,
    `Language: ${payload.lang || 'unknown'}`,
    `Page: ${payload.page || 'unknown'}`,
    '',
    payload.message,
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827">
      <h2>New TirisCode website contact message</h2>
      <p><strong>Source:</strong> TirisCode website</p>
      <p><strong>Name:</strong> ${escapeHtml(payload.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(payload.email)}</p>
      <p><strong>Subject:</strong> ${escapeHtml(payload.subject)}</p>
      <p><strong>Language:</strong> ${escapeHtml(payload.lang || 'unknown')}</p>
      <p><strong>Page:</strong> ${escapeHtml(payload.page || 'unknown')}</p>
      <hr>
      <div style="white-space:pre-wrap">${escapeHtml(payload.message)}</div>
    </div>`;

  const body = { from, to, subject: subjectLine(payload.subject), text, html, reply_to: payload.email };
  if (cc.length) body.cc = cc;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) return { ok: false, code: 'send_failed', upstreamStatus: response.status };
  return { ok: true };
}

export async function onRequestPost(context) {
  const parsed = await readPayload(context.request);
  if (parsed.error) return json({ ok: false, code: parsed.error }, parsed.error === 'too_large' ? 413 : 400);

  const raw = parsed.data;
  if (clean(raw.website, 200)) return json({ ok: true, ignored: true });
  const lang = ['ar', 'fr', 'en'].includes(raw.lang) ? raw.lang : '';
  const payload = {
    lang,
    page: lang ? '/' + lang + '/contact/' : '',
    startedAt: clean(raw.startedAt, 40),
  };
  const limits = { name: 120, email: 180, subject: 160, message: 4000 };
  for (const [field, limit] of Object.entries(limits)) {
    const value = raw[field] ?? '';
    if (typeof value !== 'string' || value.includes('\u0000')) return json({ ok: false, code: 'invalid_request' }, 400);
    if (value.length > limit) return json({ ok: false, code: 'field_too_long', field }, 400);
    payload[field] = value.trim();
  }
  if (!payload.name || !payload.email || !payload.subject || !payload.message) return json({ ok: false, code: 'missing_fields' }, 400);
  if (!isValidEmail(payload.email)) return json({ ok: false, code: 'invalid_email' }, 400);

  const startedAt = Number(payload.startedAt || 0);
  if (startedAt && Date.now() - startedAt < 2500) return json({ ok: false, code: 'too_fast' }, 400);

  try {
    const result = await sendWithResend(context.env || {}, payload);
    if (result.ok) return json({ ok: true });
    return json({ ok: false, code: result.code || 'send_failed' }, result.code === 'not_configured' ? 503 : 502);
  } catch (_) {
    return json({ ok: false, code: 'send_failed' }, 502);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204 });
}
