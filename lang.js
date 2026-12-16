/* EN / HU switch for program.balatonpark.com.
 *
 * The microsites' own switch, turned round: here the Hungarian stays where it
 * is, in the page, and the English lives in en.js as a table keyed by the
 * Hungarian string itself. A string with no English yet stays Hungarian.
 *
 * Same rule as the other microsites: the visitor's browser language decides
 * unless they press the flag, and that press is remembered. A ?lang=hu or
 * ?lang=en on the URL wins over both, so a link can land in one language.
 *
 * The button is the main website's flag: the flag of the language you would
 * switch to, no frame, 70% solid.
 */
(function (global) {
  'use strict';

  var STORE = 'bpc-lang';
  var EN = global.BPC_EN || {};
  var FORMAT = { STRONG: 1, EM: 1, B: 1, I: 1, SUP: 1, SUB: 1, U: 1, SMALL: 1 };
  var INLINE = { STRONG: 1, EM: 1, B: 1, I: 1, SUP: 1, SUB: 1, U: 1, SMALL: 1, BR: 1, SPAN: 1, A: 1 };
  var SKIP = 'script,style,noscript,svg,.lang-btn,[data-no-i18n]';
  var LETTER = /[A-Za-zÀ-ſ]/;

  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];

  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }

  // A key may carry %n where a number sits, so "Slide 1" and "Slide 2" both
  // come off one entry.
  function lookup(en) {
    var k = norm(en), t = EN[k];
    if (t) return t;
    var m = k.match(/^(.*?)(\d+)(.*)$/);
    if (m) {
      var tpl = EN[m[1] + '%n' + m[3]];
      if (tpl) return tpl.replace('%n', m[2]);
    }
    return null;
  }

  // An element is translated whole only if everything inside it is inline
  // text furniture. Anything holding blocks is left alone and its loose text
  // is handled node by node, so a gallery or a button never gets rebuilt.
  function inlineOnly(el) {
    var all = el.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++) if (!INLINE[all[i].tagName]) return false;
    return true;
  }

  var units = null, attrs = null;

  function collectAttrs() {
    var out = [];
    ATTRS.forEach(function (a) {
      document.querySelectorAll('[' + a + ']').forEach(function (el) {
        if (el.closest(SKIP)) return;
        var v = el.getAttribute(a);
        if (v && LETTER.test(v)) out.push({ el: el, attr: a, en: v });
      });
    });
    return out;
  }

  function collect() {
    var out = [], seen = [];
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      if (!LETTER.test(n.nodeValue)) continue;
      var p = n.parentElement;
      if (!p || p.closest(SKIP)) continue;
      var u = p.closest('[data-edit]');
      if (!u) { u = p; while (FORMAT[u.tagName] && u.parentElement) u = u.parentElement; }
      if (inlineOnly(u)) {
        if (seen.indexOf(u) === -1) { seen.push(u); out.push({ el: u, en: u.innerHTML }); }
      } else {
        out.push({ node: n, en: n.nodeValue });
      }
    }
    return out;
  }

  var meta = null;

  function apply(lang) {
    if (!units) {
      units = collect();
      attrs = collectAttrs();
      var d = document.querySelector('meta[name="description"]');
      meta = { title: document.title, desc: d, descEn: d ? d.getAttribute('content') : '' };
    }
    var hu = lang === 'en'; // 'hu' here means: translate (the page itself is Hungarian)
    units.forEach(function (u) {
      var tr = hu ? lookup(u.en) : null;
      if (u.el) {
        u.el.innerHTML = tr || u.en;
      } else {
        // keep the node's own leading and trailing space
        var lead = u.en.match(/^\s*/)[0], tail = u.en.match(/\s*$/)[0];
        u.node.nodeValue = tr ? lead + tr + tail : u.en;
      }
    });
    attrs.forEach(function (a) {
      var tr = hu ? lookup(a.en) : null;
      a.el.setAttribute(a.attr, tr || a.en);
    });
    document.title = (hu && lookup(meta.title)) || meta.title;
    if (meta.desc) meta.desc.setAttribute('content', (hu && lookup(meta.descEn)) || meta.descEn);
    // links that go elsewhere in English (Roy, 16 Dec 2026: the English page's buttons mail info@)
    document.querySelectorAll('[data-href-en]').forEach(function (el) {
      if (!el.hasAttribute('data-href-hu')) el.setAttribute('data-href-hu', el.getAttribute('href'));
      el.setAttribute('href', el.getAttribute(lang === 'en' ? 'data-href-en' : 'data-href-hu'));
    });
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
  }

  function saved() {
    try { return localStorage.getItem(STORE); } catch (e) { return null; }
  }
  // ?lang=hu or ?lang=en on the URL wins, and is remembered from then on.
  function fromQuery() {
    var m = /[?&]lang=(hu|en)(?![a-z])/i.exec(location.search);
    return m ? m[1].toLowerCase() : null;
  }

  function initial() {
    var q = fromQuery();
    if (q) {
      try { localStorage.setItem(STORE, q); } catch (e) {}
      return q;
    }
    var s = saved();
    if (s === 'hu' || s === 'en') return s;
    var nav = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    return nav.indexOf('hu') === 0 ? 'hu' : 'en';
  }

  var lang = initial();

  function set(next) {
    lang = next === 'hu' ? 'hu' : 'en';
    try { localStorage.setItem(STORE, lang); } catch (e) {}
    apply(lang);
  }

  // The main website's flag button: the flag of the language you would switch to.
  var CSS =
    '.lang-btn{position:fixed;top:14px;right:28px;z-index:90;display:inline-flex;align-items:center;justify-content:center;' +
      'padding:12px 10px;border:0;background:none;cursor:pointer;opacity:.7;transition:opacity .2s}' +
    '.lang-btn:hover,.lang-btn:focus-visible{opacity:1;outline:none}' +
    '.lang-btn svg{width:30px;height:18px;display:block;filter:drop-shadow(0 1px 6px rgba(0,0,0,.5))}' +
    'html[data-lang="hu"] .lang-btn .to-hu,html[data-lang="en"] .lang-btn .to-en{display:none}' +
    '@media(max-width:760px){.lang-btn{top:6px;right:8px}.lang-btn svg{width:27px;height:16px}}';

  function mount() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    var b = document.createElement('button');
    b.className = 'lang-btn';
    b.type = 'button';
    b.setAttribute('data-no-i18n', '');
    b.setAttribute('aria-label', 'Magyar / English');
    b.innerHTML =
      '<svg class="to-hu" viewBox="0 0 30 18" aria-hidden="true"><path fill="#e2574c" d="M0 0h30v6.1H0z"/><path fill="#f5f7fb" d="M0 6h30v6.1H0z"/><path fill="#4a9a6c" d="M0 12h30v6H0z"/></svg>' +
      '<svg class="to-en" viewBox="0 0 30 18" aria-hidden="true" fill="none"><path fill="#427ab7" d="M0 0h30v18H0z"/><path stroke="#f5f7fb" stroke-width="3.6" d="M0 0l30 18M30 0L0 18"/><path stroke="#e2574c" stroke-width="1.3" d="M0 0l30 18M30 0L0 18"/><path stroke="#f5f7fb" stroke-width="6" d="M15 0v18M0 9h30"/><path stroke="#e2574c" stroke-width="3.4" d="M15 0v18M0 9h30"/></svg>';
    b.addEventListener('click', function () { set(lang === 'hu' ? 'en' : 'hu'); });
    document.body.appendChild(b);
    apply(lang);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  // keys(): every Hungarian string on the page; missing(): those with no English yet.
  global.BPC_LANG = {
    get lang() { return lang; },
    set: set,
    keys: function () {
      var k = (units || collect()).map(function (u) { return norm(u.en); });
      var d = document.querySelector('meta[name="description"]');
      k.push(norm(meta ? meta.title : document.title));
      if (d) k.push(norm(meta ? meta.descEn : d.getAttribute('content')));
      return k;
    },
    missing: function () { return this.keys().filter(function (k) { return !lookup(k); }); }
  };
})(window);
