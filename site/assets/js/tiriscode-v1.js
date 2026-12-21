(function () {
  'use strict';
  var root = document.documentElement;
  var lang = (root.getAttribute('lang') || 'en').slice(0, 2);
  var rtl = root.getAttribute('dir') === 'rtl';

  var themeBtn = document.querySelector('.theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var current = root.getAttribute('data-theme');
      if (!current) current = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      var next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('tiris-theme', next); } catch (e) {}
    });
  }

  var header = document.querySelector('.site-header');
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('mainNav');
  function setMenu(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    var o = toggle.querySelector('.i-open'), c = toggle.querySelector('.i-close');
    if (o && c) { o.style.display = open ? 'none' : ''; c.style.display = open ? '' : 'none'; }
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });
  }

  root.classList.add('reveal-ready');
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (i) { io.observe(i); });
  } else {
    items.forEach(function (i) { i.classList.add('visible'); });
  }

  var shots = document.querySelector('.shots');
  if (shots) {
    var prev = document.querySelector('[data-shots="prev"]');
    var next = document.querySelector('[data-shots="next"]');
    var dir = rtl ? -1 : 1;
    function step() { var f = shots.querySelector('.shot'); return f ? f.getBoundingClientRect().width + 22 : 260; }
    function update() {
      if (!prev || !next) return;
      var max = shots.scrollWidth - shots.clientWidth - 2;
      var pos = Math.abs(shots.scrollLeft);
      prev.disabled = pos <= 2;
      next.disabled = pos >= max;
    }
    if (prev) prev.addEventListener('click', function () { shots.scrollBy({ left: -dir * step() * 2, behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { shots.scrollBy({ left: dir * step() * 2, behavior: 'smooth' }); });
    shots.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  var imgs = document.querySelectorAll('img[data-lightbox]');
  if (imgs.length) {
    var labels = {
      ar: ['عرض لقطة الشاشة', 'إغلاق'],
      fr: ['Aperçu de la capture', 'Fermer'],
      en: ['Screenshot preview', 'Close']
    }[lang] || ['Screenshot preview', 'Close'];
    var overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', labels[0]);
    var close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', labels[1]);
    close.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    var box = document.createElement('div');
    box.className = 'lb-shot';
    var big = document.createElement('img');
    big.alt = '';
    box.appendChild(big);
    overlay.appendChild(close);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    var opener = null;
    var background = [];
    function containFocus(event) {
      if (overlay.classList.contains('is-open') && !overlay.contains(event.target)) close.focus();
    }
    document.addEventListener('focusin', containFocus);
    overlay.addEventListener('keydown', function (event) {
      if (event.key === 'Tab') { event.preventDefault(); close.focus(); }
    });
    function openBox(img) {
      opener = img;
      box.style.setProperty('--ar', img.getAttribute('data-ar') || '0.489');
      big.style.setProperty('--i', img.getAttribute('data-i') || '0');
      big.style.setProperty('--n', img.getAttribute('data-n') || '6');
      big.src = img.currentSrc || img.src;
      big.alt = img.alt || '';
      overlay.classList.add('is-open');
      document.body.classList.add('lightbox-open');
      close.focus();
      background = Array.from(document.body.children).filter(function (node) {
        return node !== overlay && node.tagName !== 'SCRIPT' && !node.hasAttribute('inert');
      });
      background.forEach(function (node) { node.setAttribute('inert', ''); });
    }
    function closeBox() {
      overlay.classList.remove('is-open');
      document.body.classList.remove('lightbox-open');
      big.removeAttribute('src');
      background.forEach(function (node) { node.removeAttribute('inert'); });
      background = [];
      if (opener) opener.focus();
      opener = null;
    }
    imgs.forEach(function (img) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.addEventListener('click', function () { openBox(img); });
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBox(img); } });
    });
    close.addEventListener('click', closeBox);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeBox(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('is-open')) closeBox(); });
  }
})();

(function () {
  'use strict';

  var FALLBACKS = {
    en: {
      sending: 'Sending your message…',
      success: 'Your message has been sent successfully. Thank you for contacting us.',
      field_too_long: 'Please shorten the highlighted field to the indicated limit.',
      missing_fields: 'Please complete all required fields.',
      invalid_email: 'Please enter a valid email address.',
      too_fast: 'Please wait a few seconds before sending the form.',
      too_large: 'The message is too large. Please shorten it and try again.',
      not_configured: 'The contact form is not configured yet. Please use the email address shown on this page.',
      send_failed: 'The message could not be sent. Please try again later or use email directly.',
      invalid_request: 'The message could not be processed. Please check the fields and try again.',
      network: 'Could not connect to the service. Check your internet connection and try again.',
      generic: 'Your message could not be sent. Please try again or contact us by email.'
    },
    ar: {
      sending: 'جارٍ إرسال رسالتك…',
      success: 'تم إرسال رسالتك بنجاح. شكرًا لتواصلك معنا.',
      field_too_long: 'يتجاوز الحقل المحدد الحد المسموح به. يُرجى اختصار النص.',
      missing_fields: 'يُرجى استكمال جميع الحقول المطلوبة.',
      invalid_email: 'يُرجى إدخال عنوان بريد إلكتروني صالح.',
      too_fast: 'يرجى الانتظار بضع ثوانٍ قبل إرسال النموذج.',
      too_large: 'الرسالة طويلة جدا. يرجى اختصارها ثم المحاولة مرة أخرى.',
      not_configured: 'نموذج التواصل غير مفعّل بعد. يرجى استخدام عنوان البريد الظاهر في هذه الصفحة.',
      send_failed: 'تعذر إرسال الرسالة. يرجى المحاولة لاحقا أو استخدام البريد الإلكتروني مباشرة.',
      invalid_request: 'تعذرت معالجة الرسالة. يرجى مراجعة الحقول والمحاولة مرة أخرى.',
      network: 'تعذر الاتصال بالخدمة. تحقق من اتصالك بالإنترنت وحاول مجددًا.',
      generic: 'تعذر إرسال رسالتك. يُرجى المحاولة مجددًا أو التواصل معنا عبر البريد الإلكتروني.'
    },
    fr: {
      sending: 'Envoi de votre message…',
      success: 'Votre message a été envoyé avec succès. Merci de nous avoir contactés.',
      field_too_long: 'Veuillez raccourcir le champ indiqué pour respecter la limite affichée.',
      missing_fields: 'Veuillez remplir tous les champs obligatoires.',
      invalid_email: 'Veuillez saisir une adresse e-mail valide.',
      too_fast: 'Veuillez patienter quelques secondes avant d’envoyer le formulaire.',
      too_large: 'Le message est trop long. Veuillez le raccourcir puis réessayer.',
      not_configured: 'Le formulaire de contact n’est pas encore configuré. Veuillez utiliser l’adresse e-mail indiquée sur cette page.',
      send_failed: 'Le message n’a pas pu être envoyé. Veuillez réessayer plus tard ou utiliser l’e-mail directement.',
      invalid_request: 'Le message n’a pas pu être traité. Veuillez vérifier les champs puis réessayer.',
      network: 'Impossible de joindre le service. Vérifiez votre connexion Internet et réessayez.',
      generic: 'Votre message n’a pas pu être envoyé. Veuillez réessayer ou nous contacter par e-mail.'
    }
  };

  function lang() {
    var value = document.documentElement.getAttribute('lang') || 'en';
    return FALLBACKS[value] ? value : 'en';
  }

  function t(code) {
    return (FALLBACKS[lang()] && FALLBACKS[lang()][code]) || FALLBACKS.en[code] || FALLBACKS.en.generic;
  }

  function value(form, name) {
    var field = form.elements[name];
    return field && typeof field.value === 'string' ? field.value.trim() : '';
  }

  function setStatus(el, message, type) {
    if (!el) return;
    el.textContent = message || '';
    el.classList.remove('is-success', 'is-error', 'is-loading');
    if (type) el.classList.add('is-' + type);
  }

  function init() {
    var form = document.getElementById('contactForm');
    if (!form) return;
    var status = document.getElementById('contactStatus');
    var submit = form.querySelector('button[type="submit"]');
    var started = document.getElementById('contactStartedAt');
    if (started) started.value = String(Date.now());

    var limits = form.querySelectorAll('[data-limit]');
    function measure(field) {
      var count = field.value.length;
      var limit = Number(field.dataset.limit);
      document.getElementById(field.name + 'Count').textContent = count + ' / ' + limit;
      field.setAttribute('aria-invalid', String(count > limit));
      return count <= limit;
    }
    limits.forEach(function (field) {
      measure(field);
      field.addEventListener('input', function () {
        measure(field);
        if (status && status.classList.contains('is-error')) setStatus(status, '', 'idle');
      });
    });
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (submit && submit.disabled) return;
      for (var i = 0; i < limits.length; i++) {
        if (!measure(limits[i])) {
          setStatus(status, t('field_too_long'), 'error');
          limits[i].focus();
          return;
        }
      }
      var payload = {
        name: value(form, 'name'),
        email: value(form, 'email'),
        subject: value(form, 'subject'),
        message: value(form, 'message'),
        website: value(form, 'website'),
        startedAt: value(form, 'startedAt'),
        lang: lang(),
        page: location.pathname
      };

      if (!payload.name || !payload.email || !payload.subject || !payload.message) {
        setStatus(status, t('missing_fields'), 'error');
        return;
      }

      try {
        if (submit) submit.disabled = true;
        setStatus(status, t('sending'), 'loading');
        var response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'content-type': 'application/json; charset=UTF-8', accept: 'application/json' },
          body: JSON.stringify(payload),
          cache: 'no-store',
          credentials: 'same-origin',
          referrerPolicy: 'no-referrer'
        });
        var data = null;
        try { data = await response.json(); } catch (_) { data = null; }
        if (response.ok && data && data.ok) {
          form.reset();
          limits.forEach(measure);
          if (started) started.value = String(Date.now());
          setStatus(status, t('success'), 'success');
          return;
        }
        if (data && data.code === 'field_too_long') {
          var invalid = form.elements.namedItem(data.field);
          if (invalid && invalid.focus) invalid.focus();
        }
        setStatus(status, t((data && data.code) || 'generic'), 'error');
      } catch (_) {
        setStatus(status, t('network'), 'error');
      } finally {
        if (submit) submit.disabled = false;
      }
    });
    if (submit) submit.disabled = false;
    var fallback = document.getElementById('contactFallback');
    if (fallback) fallback.hidden = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

(function () {
  'use strict';
  var nodes = document.querySelectorAll('[data-dl-app][data-dl-field]');
  if (!nodes.length) return;
  var lang = document.documentElement.lang || 'en';
  var words = {
    ar: ['الملف غير متاح حاليًا', 'تعذّر التحقق من التوافر', 'إعادة المحاولة', 'جارٍ التحقق…', 'أندرويد ', ' أو أحدث'],
    fr: ['Fichier indisponible', 'Disponibilité à confirmer', 'Réessayer', 'Vérification…', 'Android ', ' ou version ultérieure'],
    en: ['File currently unavailable', 'Availability unknown', 'Try again', 'Checking…', 'Android ', ' or later']
  }[lang];
  var versions = {23:'6.0',24:'7.0',25:'7.1',26:'8.0',27:'8.1',28:'9.0',29:'10',30:'11',31:'12',32:'12L',33:'13',34:'14',35:'15',36:'16'};
  var links = Array.from(document.querySelectorAll('a[data-download]')).map(function (link) {
    var notice = document.createElement('span');
    notice.className = 'dl-notice';
    notice.hidden = true;
    var label = document.createElement('span');
    label.setAttribute('role', 'status');
    var retry = document.createElement('button');
    retry.className = 'btn btn-ghost btn-sm';
    retry.type = 'button';
    retry.textContent = words[2];
    retry.addEventListener('click', refresh);
    notice.append(label, retry);
    link.after(notice);
    link.addEventListener('click', function (event) {
      if (link.getAttribute('aria-disabled') === 'true') event.preventDefault();
    });
    link.setAttribute('aria-disabled', 'true');
    link.setAttribute('aria-busy', 'true');
    return { link: link, notice: notice, label: label, retry: retry };
  });
  function render(apps) {
    nodes.forEach(function (el) {
      var app = apps[el.dataset.dlApp];
      var field = el.dataset.dlField;
      var compact = el.dataset.dlFormat === 'compact';
      if (!app || app[field] == null || app[field] === '') {
        if (field === 'size' || field === 'sha256') el.textContent = '—';
        return;
      }
      var value = app[field];
      if (field === 'min_sdk') {
        var number = versions[value] || ('API ' + value);
        value = compact ? number + '+' : words[4] + number + words[5];
      }
      if (field === 'size') {
        var unit = lang === 'ar' && !compact ? 'ميغابايت' : lang === 'fr' ? 'Mo' : 'MB';
        value = new Intl.NumberFormat(lang, {maximumFractionDigits:2}).format(value / 1000000) + ' ' + unit;
      }
      el.textContent = value;
    });
    links.forEach(function (item) {
      var app = apps[item.link.dataset.download];
      var ready = app && app.available === true;
      var focused = document.activeElement === item.retry;
      item.link.removeAttribute('aria-busy');
      item.link.setAttribute('aria-disabled', String(!ready));
      item.link.hidden = !ready;
      item.notice.hidden = !!ready;
      item.retry.disabled = false;
      item.label.textContent = ready ? '' : words[app && app.available === false ? 0 : 1];
      if (ready && focused) item.link.focus();
    });
  }
  var pending = false;
  async function refresh() {
    if (pending) return;
    pending = true;
    links.forEach(function (item) {
      item.retry.disabled = true;
      if (!item.notice.hidden) item.label.textContent = words[3];
    });
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 12000);
    var apps = {};
    try {
      var response = await fetch('/api/app-releases', {cache:'no-store', signal:controller.signal});
      if (response.ok) apps = (await response.json()).apps || {};
    } catch (_) {
      // Keep the bundled version and minimum SDK while the service is unreachable.
    } finally {
      clearTimeout(timer);
      pending = false;
      render(apps);
    }
  }
  refresh();
})();

(function () {
  'use strict';
  var main = document.querySelector('main[data-not-found]');
  if (!main) return;
  var pathLang = location.pathname.split('/')[1];
  var lang = /^(ar|fr|en)$/.test(pathLang) ? pathLang : (navigator.language || 'en').slice(0,2);
  var words = {
    ar: ['الصفحة غير موجودة', 'الصفحة التي تبحث عنها غير موجودة أو نُقلت إلى مكان آخر.', 'العودة إلى الرئيسية', 'المنتجات'],
    fr: ['Page introuvable', 'La page que vous cherchez n’existe pas ou a été déplacée.', 'Retour à l’accueil', 'Produits']
  }[lang];
  if (!words) return;
  main.lang = lang;
  main.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = words[0] + ' — TirisCode';
  main.querySelector('h1').textContent = words[0];
  main.querySelector('.lead').textContent = words[1];
  main.querySelectorAll('.btn-row a').forEach(function (a, i) {
    a.href = '/' + lang + (i === 0 ? '/' : '/products/');
    a.textContent = words[i + 2];
  });
  main.querySelector('p[lang="' + lang + '"]').hidden = true;
})();
