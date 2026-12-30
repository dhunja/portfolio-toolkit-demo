/* DHMC report add-on: pop-over Views menu, slide-in element details, Model tree button.
   Only reads the report's own links and moves panes. Changes no report data. */
(function () {
  'use strict';
  // Groups come from js/dhmc-views.js, made at publishing. Model folders play no part.
  var DATA = window.DHMC_VIEWS || {};
  var ORDER_KNOWN = ['Capabilities', 'Value streams', 'Information', 'Stakeholders', 'Applications', 'Technology', 'Roadmap', 'Other views', 'Snapshots'];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function lay() { return $('body').data('layout'); }
  function init() {
    var links = [];
    $(".tree a[href][target='view']").each(function () {
      var a = this;
      var name = $(a).text().replace(/\s+/g, ' ').trim();
      var href = a.getAttribute('href'), d = DATA[href.split('/').pop().replace('.html', '')] || {};
      links.push({ a: a, href: href, name: name, group: d.g || 'Other views', sub: d.s || null, label: d.n || name });
    });
    if (!links.length) return;
    var groups = {};
    links.forEach(function (l) { (groups[l.group] = groups[l.group] || []).push(l); });
    var ORDER = ORDER_KNOWN.filter(function (g) { return groups[g]; });
    ORDER.forEach(function (g) { groups[g].sort(function (x, y) { return x.name.localeCompare(y.name); }); });
    var curHref = null;

    // Start loading a diagram when the pointer rests on its name.
    var aheadTimer = null, asked = {};
    function ahead(l) {
      if (asked[l.href]) return; asked[l.href] = new Image();
      var id = l.href.split('/').pop().replace('.html', '');
      asked[l.href].src = l.href.replace('/views/', '/images/').replace('.html', (DATA[id] || {}).x || '.webp');
    }

    function makePanel(kind) {
      var p = el('div', 'dhmc-panel dhmc-' + kind);
      var head = el('div', 'dhmc-head');
      head.appendChild(el('span', 'dhmc-title', 'Views (' + links.length + ')'));
      p.appendChild(head);
      var lab = el('label', 'dhmc-search');
      var sr = el('span', 'dhmc-sr', 'Search views'); lab.appendChild(sr);
      var inp = el('input'); inp.type = 'search'; inp.placeholder = 'Search views'; lab.appendChild(inp);
      p.appendChild(lab);
      var list = el('div', 'dhmc-groups'); p.appendChild(list);
      function makeGroup(name, items, isSub) {
        var box = el('div', 'dhmc-group' + (isSub ? ' dhmc-sub' : '')); box.setAttribute('data-group', name);
        var hb = el('button', 'dhmc-gh'); hb.type = 'button'; hb.setAttribute('aria-expanded', 'false');
        hb.appendChild(el('span', 'dhmc-caret', '\u25B8')); hb.appendChild(el('span', 'dhmc-gname', name)); hb.appendChild(el('span', 'dhmc-gcount', String(items.length)));
        var ul = el('ul', 'dhmc-items'); ul.hidden = true;
        var subs = {}, order = [];
        items.forEach(function (l) {
          if (!isSub && l.sub) { if (!subs[l.sub]) { subs[l.sub] = []; order.push(l.sub); } subs[l.sub].push(l); return; }
          var li = el('li', 'dhmc-li'); var a = el('a', 'dhmc-item', isSub ? l.label : l.name);
          a.href = l.href; a.title = l.name; a.setAttribute('data-href', l.href);
          a.addEventListener('click', function (ev) { ev.preventDefault(); pick(l); });
          a.addEventListener('mouseenter', function () { clearTimeout(aheadTimer); aheadTimer = setTimeout(function () { ahead(l); }, 120); });
          a.addEventListener('mouseleave', function () { clearTimeout(aheadTimer); });
          a.addEventListener('focus', function () { ahead(l); });
          li.appendChild(a); ul.appendChild(li);
        });
        order.forEach(function (k) { var li = el('li'); li.appendChild(makeGroup(k, subs[k], true)); ul.appendChild(li); });
        hb.addEventListener('click', function () { toggleGroup(box, ul.hidden); });
        box.appendChild(hb); box.appendChild(ul);
        return box;
      }
      ORDER.forEach(function (g) { list.appendChild(makeGroup(g, groups[g], false)); });
      var none = el('p', 'dhmc-none', 'No views match.'); none.hidden = true; list.appendChild(none);
      inp.addEventListener('input', function () {
        var q = inp.value.trim().toLowerCase();
        $(p).find('.dhmc-li').each(function () { this.hidden = !!q && $(this).find('a')[0].title.toLowerCase().indexOf(q) < 0; });
        var total = 0;
        $(p).find('.dhmc-group').each(function () {
          var any = $(this).find('.dhmc-li').filter(function () { return !this.hidden; }).length;
          this.hidden = !any; total += any; toggleGroup(this, !!q && any > 0);
        });
        none.hidden = total > 0;
        if (!q) markCurrent();
      });
      return p;
    }
    function toggleGroup(box, open) {
      var ul = box.querySelector('.dhmc-items'), hb = box.querySelector('.dhmc-gh');
      ul.hidden = !open; hb.setAttribute('aria-expanded', open ? 'true' : 'false');
      hb.querySelector('.dhmc-caret').textContent = open ? '\u25BE' : '\u25B8';
    }
    function markCurrent() {
      $('.dhmc-item').removeClass('dhmc-current').removeAttr('aria-current');
      if (!curHref) return;
      $('.dhmc-item').filter(function () { return this.getAttribute('data-href') === curHref; }).addClass('dhmc-current').attr('aria-current', 'page').each(function () {
        $(this).parents('.dhmc-group').each(function () { toggleGroup(this, true); });
      });
    }
    function pick(l) {
      curHref = l.href; $(l.a).trigger('click'); markCurrent(); closePop();
    }

    var pop = makePanel('pop'); pop.hidden = true; pop.id = 'dhmc-pop'; document.body.appendChild(pop);

    // Top bar
    var bar = el('div', 'dhmc-bar');
    var vb = el('button', 'dhmc-btn dhmc-viewsbtn', 'Views \u25BE'); vb.type = 'button'; vb.setAttribute('aria-controls', 'dhmc-pop'); vb.setAttribute('aria-expanded', 'false');
    var tb = el('button', 'dhmc-btn dhmc-sw', 'Model tree'); tb.type = 'button'; tb.title = 'Show or hide the full model tree';
    bar.appendChild(vb); bar.appendChild(tb);
    $('.ui-layout-north .navbar').append(bar);

    function closePop() { pop.hidden = true; vb.setAttribute('aria-expanded', 'false'); }
    function openPop() { pop.hidden = false; vb.setAttribute('aria-expanded', 'true'); var i = pop.querySelector('input'); if (i) i.focus(); }
    vb.addEventListener('click', function () { if (pop.hidden) openPop(); else closePop(); });
    document.addEventListener('click', function (ev) { if (!pop.hidden && !pop.contains(ev.target) && ev.target !== vb) closePop(); });

    // Model tree: the report's own left panel, closed at the start
    function syncTree() { var o = !lay().state.west.isClosed; tb.setAttribute('aria-pressed', String(o)); $(tb).toggleClass('dhmc-on', o); }
    tb.addEventListener('click', function () { lay().toggle('west'); });
    lay().options.west.onopen_end = syncTree; lay().options.west.onclose_end = syncTree;
    lay().close('west', false, true); syncTree();

    // Element details: the report's own details frame, moved from the left panel to a panel on the right
    var old = $("iframe[name='element']")[0], inner = $('.ui-layout-west').data('layout');
    var empty = old.getAttribute('src').split('/').pop();
    if (inner) inner.hide('south');
    $(old).remove();
    var dr = el('section', 'dhmc-drawer'); dr.setAttribute('aria-label', 'Element details'); dr.setAttribute('aria-hidden', 'true');
    var dh = el('div', 'dhmc-drhead'); dh.appendChild(el('span', 'dhmc-title', 'Element details'));
    var cb = el('button', 'dhmc-btn', '\u2715 Close'); cb.type = 'button'; cb.addEventListener('click', closeDrawer); dh.appendChild(cb);
    var fr = el('iframe'); fr.setAttribute('name', 'element'); fr.setAttribute('title', 'Element details'); fr.setAttribute('scrolling', 'no');
    fr.addEventListener('load', function () {
      var d = null, at = '';
      try { d = fr.contentDocument; at = fr.contentWindow.location.href; } catch (e) {}
      if (!at || at === 'about:blank' || at.indexOf(empty) >= 0) return;
      if (d && !d.querySelector('.root-panel')) d.body.innerHTML = '<p style="font:15px sans-serif;padding:16px">No details page is available for this item.</p>';
      listen(d); closePop(); openDrawer();
    });
    dr.appendChild(dh); dr.appendChild(fr); document.body.appendChild(dr);
    function openDrawer() { dr.classList.add('dhmc-open'); dr.setAttribute('aria-hidden', 'false'); }
    function closeDrawer() { dr.classList.remove('dhmc-open'); dr.setAttribute('aria-hidden', 'true'); }

    // Esc closes the menu first, then the details. Clicks inside the diagram close the menu.
    function onKey(ev) { if (ev.key !== 'Escape') return; if (!pop.hidden) closePop(); else closeDrawer(); }
    document.addEventListener('keydown', onKey);
    function listen(d) { if (!d) return; d.addEventListener('keydown', onKey); d.addEventListener('mousedown', closePop, true); }
    var vf = $("iframe[name='view']")[0];
    function onView() {
      var d = null; try { d = vf.contentDocument; } catch (e) {}
      if (!d) return;
      listen(d);
      // Notes, legend and title boxes only repeat the text already on the diagram, so they do not open the details.
      $(d).find('map area[target="element"]').each(function () { if ((this.getAttribute('href') || '').indexOf('../objects/') === 0) this.removeAttribute('href'); });
      var id = d.location.pathname.split('/').pop();
      curHref = null; links.forEach(function (l) { if (l.href.split('/').pop() === id) curHref = l.href; });
      markCurrent();
    }
    vf.addEventListener('load', function () { closeDrawer(); onView(); });
    if (vf.contentDocument && vf.contentDocument.readyState === 'complete') onView();

    // Follow the current view (also when opened from the diagram or the back button)
    function fromLocation() {
      var id = new URL(location.href).searchParams.get('view');
      curHref = null;
      if (id) links.forEach(function (l) { if (l.href.indexOf(id + '.html') >= 0) curHref = l.href; });
      markCurrent();
    }
    window.addEventListener('popstate', fromLocation);
    $(".tree a[href][target='view']").on('click', function () { curHref = this.getAttribute('href'); markCurrent(); });
    fromLocation();
  }
  $(function () { setTimeout(init, 0); });
})();
