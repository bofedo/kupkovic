/*
 * Ladislav Kupkovič — Google Analytics 4 with a consent bar.
 *
 * Google Analytics loads only after the visitor clicks "Accept".
 * Without consent nothing is loaded and no cookie is set.
 * Advertising storage and ad personalisation stay denied.
 * The choice can be changed through any element with the attribute
 * data-lk-cookie-settings (footer link "Cookies").
 * Empty GA_ID = analytics off, no bar.
 */
(function () {
  'use strict';

  var GA_ID = 'G-SHBTQE9MP9';                // GA4 measurement ID (G-XXXXXXXXXX)
  var KEY = 'lk_consent_v1';       // '1' = accepted, '0' = declined

  function readChoice() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function writeChoice(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }

  // ── Google Analytics 4 (after consent) ──
  var gaLoaded = false;
  function loadGoogle() {
    if (!GA_ID) return;
    window['ga-disable-' + GA_ID] = false;
    if (gaLoaded) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }
  function stopGoogle() {
    if (!GA_ID) return;
    window['ga-disable-' + GA_ID] = true;
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0) {
        domains.forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  // ── Tracked actions (sent only after consent) ──
  function track(name, params) {
    if (gaLoaded && typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }
  function onClick(ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (a && (a.getAttribute('href') || '').indexOf('mailto:') === 0) track('contact_email');
  }
  function onSubmit() { track('contact_form'); }

  // ── Consent bar ──
  var STYLE =
    '#lk-consent{position:fixed;bottom:0;left:0;right:0;z-index:9999;' +
    'background:var(--white,#fafaf8);border-top:1px solid var(--gray-300,#d7d3ca);' +
    'padding:16px 20px;display:flex;align-items:center;justify-content:space-between;' +
    'gap:16px;flex-wrap:wrap;font-family:var(--sans,system-ui,sans-serif);font-size:.84rem;' +
    'color:var(--black,#0f0f0e);box-shadow:0 -2px 16px rgba(15,15,14,.08)}' +
    '#lk-consent p{flex:1;min-width:220px;line-height:1.55;margin:0}' +
    '#lk-consent-btns{display:flex;gap:8px;flex-shrink:0}' +
    '#lk-accept,#lk-decline{padding:8px 18px;border-radius:2px;cursor:pointer;font-size:.8rem;' +
    'font-family:inherit;min-height:44px}' +
    '#lk-accept{background:var(--black,#0f0f0e);color:var(--white,#fafaf8);border:1px solid var(--black,#0f0f0e)}' +
    '#lk-accept:hover{opacity:.85}' +
    '#lk-decline{background:transparent;color:var(--black,#0f0f0e);border:1px solid var(--gray-400,#999690)}' +
    '#lk-decline:hover{border-color:var(--black,#0f0f0e)}' +
    '#lk-accept:focus-visible,#lk-decline:focus-visible{outline:2px solid var(--accent,#8b7355);outline-offset:2px}' +
    '@media (max-height:480px){#lk-consent{padding:10px 14px;gap:8px}' +
    '#lk-consent p{max-height:calc(50vh - 76px);overflow-y:auto}}';

  var TEXT = {
    sk: ['Môžeme použiť Google Analytics? Ukladá cookies, aby sme videli, ako návštevníci túto stránku ' +
         'nachádzajú a používajú. Žiadna reklama. Voľbu zmeníte kedykoľvek cez odkaz Cookies v pätičke.',
         'Odmietnuť', 'Prijať', 'Súhlas s cookies'],
    de: ['Dürfen wir Google Analytics verwenden? Es setzt Cookies, damit wir sehen, wie Besucher diese Website ' +
         'finden und nutzen. Keine Werbung. Sie können Ihre Wahl jederzeit über den Link Cookies in der Fußzeile ändern.',
         'Ablehnen', 'Akzeptieren', 'Cookie-Einwilligung']
  };
  function text() {
    var lang = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().split('-')[0];
    return TEXT[lang] || TEXT.sk;
  }

  function showBar() {
    if (!GA_ID || document.getElementById('lk-consent')) return;
    if (!document.getElementById('lk-consent-style')) {
      var st = document.createElement('style');
      st.id = 'lk-consent-style';
      st.textContent = STYLE;
      document.head.appendChild(st);
    }
    var t = text();
    var box = document.createElement('div');
    box.id = 'lk-consent';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', t[3]);
    var p = document.createElement('p');
    p.textContent = t[0];
    var btns = document.createElement('div');
    btns.id = 'lk-consent-btns';
    var no = document.createElement('button');
    no.type = 'button'; no.id = 'lk-decline'; no.textContent = t[1];
    var yes = document.createElement('button');
    yes.type = 'button'; yes.id = 'lk-accept'; yes.textContent = t[2];
    btns.appendChild(no); btns.appendChild(yes);
    box.appendChild(p); box.appendChild(btns);
    document.body.appendChild(box);
    yes.addEventListener('click', function () { choose(true); });
    no.addEventListener('click', function () { choose(false); });
  }
  function hideBar() {
    var box = document.getElementById('lk-consent');
    if (box) box.parentNode.removeChild(box);
  }
  function choose(granted) {
    writeChoice(granted ? '1' : '0');
    hideBar();
    if (granted) loadGoogle(); else stopGoogle();
  }

  function init() {
    var links = document.querySelectorAll('[data-lk-cookie-settings]');
    for (var i = 0; i < links.length; i++) {
      if (!GA_ID) { links[i].style.display = 'none'; continue; }
      links[i].addEventListener('click', function (ev) { ev.preventDefault(); showBar(); });
    }
    if (!GA_ID) return;
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    var choice = readChoice();
    if (choice === '1') loadGoogle();
    else if (choice === null) showBar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
