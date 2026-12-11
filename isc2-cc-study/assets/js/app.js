/* ==========================================================================
   ISC2 CC Study — app.js
   Theme, sidebar/scroll-spy, progress tracker, client-side search,
   glossary tooltips. localStorage is always wrapped in try/catch with an
   in-memory fallback so the site works with storage disabled.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Safe storage ---------- */
  var memoryStore = {};
  var storage = {
    get: function (k) {
      try { var v = window.localStorage.getItem(k); return v === null ? (k in memoryStore ? memoryStore[k] : null) : v; }
      catch (e) { return k in memoryStore ? memoryStore[k] : null; }
    },
    set: function (k, v) {
      memoryStore[k] = v;
      try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; }
    },
    remove: function (k) {
      delete memoryStore[k];
      try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ }
    }
  };
  window.CCStorage = storage;

  var P = 'isc2cc.v1.';

  /* ---------- Section manifest (single source of truth) ----------
     sectionId → domain. Used to compute per-domain and total progress. */
  var SECTIONS = {
    '1.1a': 1, '1.1b': 1, '1.2': 1, '1.3': 1, '1.4': 1, '1.5': 1,
    '2.1': 2, '2.2bc': 2, '2.2dr': 2, '2.3': 2, '2.4': 2,
    '3.1': 3, '3.2a': 3, '3.2b': 3,
    '4.1a': 4, '4.1b': 4, '4.1c': 4, '4.2': 4, '4.3': 4, '4.1d': 4,
    '5.1a': 5, '5.1b': 5, '5.2a': 5, '5.2b': 5, '5.3': 5, '5.4': 5, '5.5': 5
  };
  var DOMAIN_COUNTS = { 1: 6, 2: 5, 3: 3, 4: 6, 5: 7 };
  var TOTAL_SECTIONS = Object.keys(SECTIONS).length; // 27

  function doneKey(id) { return P + 'progress.' + id; }
  function isDone(id) { return storage.get(doneKey(id)) === '1'; }
  function setDone(id, done) {
    if (done) storage.set(doneKey(id), '1'); else storage.remove(doneKey(id));
  }
  function domainDone(domain) {
    var n = 0;
    Object.keys(SECTIONS).forEach(function (id) {
      if (SECTIONS[id] === domain && isDone(id)) n++;
    });
    return n;
  }
  function totalDone() {
    return Object.keys(SECTIONS).filter(isDone).length;
  }

  window.CCProgress = { isDone: isDone, counts: DOMAIN_COUNTS, total: TOTAL_SECTIONS, domainDone: domainDone, totalDone: totalDone };

  function refreshProgress() {
    // Per-domain bars: elements with [data-progress-domain="N"]
    document.querySelectorAll('[data-progress-domain]').forEach(function (el) {
      var d = Number(el.getAttribute('data-progress-domain'));
      var done = domainDone(d), total = DOMAIN_COUNTS[d] || 0;
      var pct = total ? Math.round((done / total) * 100) : 0;
      var bar = el.querySelector('.progressbar > span');
      if (bar) bar.style.width = pct + '%';
      var label = el.querySelector('.progress-count');
      if (label) label.textContent = done + '/' + total;
    });
    // Total bar: elements with [data-progress-total]
    document.querySelectorAll('[data-progress-total]').forEach(function (el) {
      var done = totalDone();
      var pct = TOTAL_SECTIONS ? Math.round((done / TOTAL_SECTIONS) * 100) : 0;
      var bar = el.querySelector('.progressbar > span');
      if (bar) bar.style.width = pct + '%';
      var label = el.querySelector('.progress-count');
      if (label) label.textContent = done + '/' + TOTAL_SECTIONS + ' หัวข้อ (' + pct + '%)';
    });
    // Section checkboxes
    document.querySelectorAll('.section-done-toggle').forEach(function (cb) {
      var id = cb.getAttribute('data-section-id');
      if (id) cb.checked = isDone(id);
    });
  }

  /* ---------- Theme ---------- */
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') || 'light';
  }
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    storage.set(P + 'theme', t);
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      var isDark = t === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      var label = btn.querySelector('.theme-label');
      if (label) label.textContent = isDark ? 'โหมดสว่าง' : 'โหมดมืด';
    });
  }
  function initTheme() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
      });
    });
    setTheme(currentTheme()); // sync button labels with head-script value
  }

  /* ---------- Sidebar (mobile drawer) ---------- */
  function initSidebar() {
    var toggle = document.querySelector('[data-nav-toggle]');
    if (!toggle) return;
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('sidebar-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { document.body.classList.remove('sidebar-open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('click', function (e) {
      if (document.body.classList.contains('sidebar-open') && !e.target.closest('.sidebar') && !e.target.closest('[data-nav-toggle]')) {
        document.body.classList.remove('sidebar-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Scroll-spy ---------- */
  function initScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.sidebar a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var target = document.getElementById(id);
      if (target) map[id] = a;
    });
    var ids = Object.keys(map);
    if (!ids.length) return;
    var visible = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting;
      });
      // pick first visible in document order; else last passed
      var current = null;
      for (var i = 0; i < ids.length; i++) {
        if (visible[ids[i]]) { current = ids[i]; break; }
      }
      if (!current) {
        for (var j = ids.length - 1; j >= 0; j--) {
          var el = document.getElementById(ids[j]);
          if (el && el.getBoundingClientRect().top < 120) { current = ids[j]; break; }
        }
      }
      ids.forEach(function (id) {
        if (map[id]) map[id].setAttribute('aria-current', id === current ? 'true' : 'false');
      });
    }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });
    ids.forEach(function (id) { observer.observe(document.getElementById(id)); });
  }

  /* ---------- Progress checkboxes ---------- */
  function initProgress() {
    document.querySelectorAll('.section-done-toggle').forEach(function (cb) {
      var id = cb.getAttribute('data-section-id');
      if (!id) return;
      cb.checked = isDone(id);
      cb.addEventListener('change', function () {
        setDone(id, cb.checked);
        refreshProgress();
      });
    });
    refreshProgress();
  }

  /* ---------- Search ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  }); }
  function highlight(text, q) {
    if (!q) return esc(text);
    var i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i === -1) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }
  function initSearch() {
    var overlay = document.querySelector('.search-overlay');
    var openBtn = document.querySelector('[data-search-open]');
    if (!overlay || !openBtn) return;
    var input = overlay.querySelector('input[type="search"]');
    var results = overlay.querySelector('.search-results');
    var selected = -1;

    function open() {
      overlay.classList.add('open');
      openBtn.setAttribute('aria-expanded', 'true');
      input.value = '';
      render('');
      setTimeout(function () { input.focus(); }, 30);
    }
    function close() {
      overlay.classList.remove('open');
      openBtn.setAttribute('aria-expanded', 'false');
      openBtn.focus();
    }
    function render(q) {
      selected = -1;
      q = q.trim();
      var index = window.CC_SEARCH_INDEX || [];
      if (!index.length) {
        results.innerHTML = '<div class="search-empty">ดัชนีค้นหายังไม่ถูกสร้าง (สร้างด้วย qa/build_search_index.py)</div>';
        return;
      }
      if (q.length < 2) {
        results.innerHTML = '<div class="search-empty">พิมพ์อย่างน้อย 2 ตัวอักษร…</div>';
        return;
      }
      var ql = q.toLowerCase();
      var hits = [];
      index.forEach(function (page) {
        (page.sections || []).forEach(function (sec) {
          var hay = (sec.heading + ' ' + sec.text).toLowerCase();
          if (hay.indexOf(ql) !== -1) {
            hits.push({ page: page.page, pageTitle: page.title, id: sec.id, heading: sec.heading, text: sec.text });
          }
        });
      });
      if (!hits.length) {
        results.innerHTML = '<div class="search-empty">ไม่พบผลสำหรับ “' + esc(q) + '”</div>';
        return;
      }
      results.innerHTML = hits.slice(0, 40).map(function (h) {
        var snippet = h.text.length > 140 ? h.text.slice(0, 140) + '…' : h.text;
        return '<a href="' + esc(h.page) + '#' + esc(h.id) + '" role="option">' +
          '<span class="sr-title">' + highlight(h.heading, q) + '</span><br>' +
          '<span class="sr-snippet">' + esc(h.pageTitle) + ' — ' + highlight(snippet, q) + '</span></a>';
      }).join('');
    }
    function move(delta) {
      var items = results.querySelectorAll('a[role="option"]');
      if (!items.length) return;
      selected = (selected + delta + items.length) % items.length;
      items.forEach(function (a, i) { a.setAttribute('aria-selected', String(i === selected)); });
      items[selected].scrollIntoView({ block: 'nearest' });
    }
    openBtn.addEventListener('click', open);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter' && selected >= 0) {
        var a = results.querySelectorAll('a[role="option"]')[selected];
        if (a) { e.preventDefault(); window.location.href = a.getAttribute('href'); }
      } else if (e.key === 'Escape') { close(); }
    });
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); open(); }
      else if (e.key === '/' && !typing && !overlay.classList.contains('open')) { e.preventDefault(); open(); }
      else if (e.key === 'Escape' && overlay.classList.contains('open')) { close(); }
    });
  }

  /* ---------- Glossary tooltips ---------- */
  function initTooltips() {
    var terms = null;
    function lookup(term) {
      if (!window.CC_GLOSSARY) return null;
      if (!terms) {
        terms = {};
        window.CC_GLOSSARY.forEach(function (g) { terms[String(g.term).toLowerCase()] = g; });
      }
      return terms[String(term).toLowerCase()] || null;
    }
    var pop = null;
    function show(target) {
      var entry = lookup(target.getAttribute('data-term'));
      var text = entry ? (entry.term + ' — ' + entry.def) : target.getAttribute('data-term');
      hide();
      pop = document.createElement('div');
      pop.className = 'tooltip-pop';
      pop.setAttribute('role', 'tooltip');
      pop.textContent = text;
      document.body.appendChild(pop);
      var r = target.getBoundingClientRect();
      var left = Math.min(Math.max(8, r.left), window.innerWidth - pop.offsetWidth - 8);
      var top = r.bottom + 6;
      if (top + pop.offsetHeight > window.innerHeight - 8) top = r.top - pop.offsetHeight - 6;
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    }
    function hide() { if (pop) { pop.remove(); pop = null; } }
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest('.term[data-term]');
      if (t) show(t);
    });
    document.addEventListener('mouseout', function (e) {
      var t = e.target.closest('.term[data-term]');
      if (t) hide();
    });
    document.addEventListener('focusin', function (e) {
      var t = e.target.closest('.term[data-term]');
      if (t) show(t);
    });
    document.addEventListener('focusout', function () { hide(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  }

  /* ---------- Boot ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initSidebar();
    initScrollSpy();
    initProgress();
    initSearch();
    initTooltips();
  });
})();
