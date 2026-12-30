/* DHMC view add-on: easier panning and zooming of diagrams (preview). */
(function () {
  var css = '' +
    '.root-panel{display:flex!important;flex-direction:column}' +
    '.root-panel-heading{flex:0 0 auto}' +
    '.root-panel-body{flex:1 1 auto!important;min-height:0;height:auto!important;overflow:auto}' +
    '.root-panel-body::-webkit-scrollbar{width:14px;height:14px}' +
    '.root-panel-body::-webkit-scrollbar-track{background:#eef0f2}' +
    '.root-panel-body::-webkit-scrollbar-thumb{background:#9aa5b1;border-radius:7px;border:2px solid #eef0f2}' +
    '.root-panel-body{scrollbar-width:auto;scrollbar-color:#9aa5b1 #eef0f2}' +
    '.dhmc-pan{cursor:grab}.dhmc-pan img.diagram{-webkit-user-drag:none;user-select:none}' +
    '.dhmc-panning,.dhmc-panning *{cursor:grabbing!important;user-select:none}' +
    '#zoomSlider{width:auto!important;right:12px!important;display:flex;align-items:center;margin:0}' +
    '#zoomSlider>div{float:none;width:auto;padding:0 5px}#zoomSlider .col-xs-7{width:130px}' +
    '#btnFit{cursor:pointer;padding-top:2px}#btnFit span{font-size:12px;border:1px solid #999;border-radius:3px;padding:1px 6px;white-space:nowrap}' +
    '#btnFit:hover span{background:#e6edf5}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // Loading state: grey area until the diagram has arrived, then fade it in.
  document.addEventListener('DOMContentLoaded', function () {
    var img = document.querySelector('img.dhmc-loading'); if (!img) return;
    function done(fade) { img.classList.remove('dhmc-loading'); if (fade) img.classList.add('dhmc-ready'); }
    if (img.complete) { done(false); return; }
    img.addEventListener('load', function () { done(true); });
    img.addEventListener('error', function () { done(false); });
  });

  function init() {
    var body = document.querySelector('.root-panel-body');
    var slider = document.getElementById('zoomRange');
    var img = document.querySelector('img.diagram');
    if (!body || !slider || !img) return false;

    // Zoom: the original code measures the diagram once, 50 ms after the page starts. If the image has not
    // loaded by then (common in Safari) it measures 0 and the diagram collapses to nothing when you press +.
    // Measure again at each zoom, from the loaded image, instead.
    function baseWidth() {
      var w = img.style.width, m = img.style.maxWidth;
      img.style.width = ''; img.style.maxWidth = '100%';
      var r = img.getBoundingClientRect().width;
      img.style.width = w; img.style.maxWidth = m;
      return r;
    }
    function setZoom() {
      var v = Math.max(100, Math.min(400, parseInt(slider.value) || 100));
      slider.value = v;
      if (!(img.complete && img.naturalWidth > 0)) return;
      var b = baseWidth();
      if (b <= 0) return;
      img.style.maxWidth = v + '%';
      img.style.width = (b * v / 100) + 'px';
      if (window.imageMapResize) imageMapResize();
    }
    slider.onchange = setZoom; slider.oninput = setZoom;
    document.getElementById('btnZoomOut').onclick = function () { slider.value = (parseInt(slider.value) || 100) - 10; setZoom(); };
    document.getElementById('btnZoomIn').onclick = function () { slider.value = (parseInt(slider.value) || 100) + 10; setZoom(); };
    body.addEventListener('wheel', function (e) {
      if (e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); slider.value = (parseInt(slider.value) || 100) - e.deltaY / 10; setZoom(); }
    }, { capture: true, passive: false });
    img.addEventListener('load', function () { if (parseInt(slider.value) > 100) setZoom(); });

    // Fit button: back to 100% (= fit to the window width) and scroll to the top left.
    var row = document.getElementById('zoomSlider');
    if (row && !document.getElementById('btnFit')) {
      var d = document.createElement('div');
      d.className = 'col-xs-2'; d.id = 'btnFit'; d.title = 'Fit the diagram to the window';
      d.innerHTML = '<span>Fit</span>';
      d.onclick = function () {
        slider.value = 100;
        if (slider.oninput) slider.oninput();
        body.scrollLeft = 0; body.scrollTop = 0;
      };
      row.appendChild(d);
    }

    // Drag to pan, in any direction. A short click still follows the diagram links.
    var down = null, moved = false;
    function canPan() { return body.scrollWidth > body.clientWidth + 1 || body.scrollHeight > body.clientHeight + 1; }
    function mark() { body.classList.toggle('dhmc-pan', canPan()); }
    setInterval(mark, 400);
    body.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || !canPan() || e.target !== img && e.target.tagName !== 'AREA') return;
      if (e.offsetX > body.clientWidth || e.offsetY > body.clientHeight) return; // on a scrollbar
      var r = body.getBoundingClientRect();
      if (e.clientX > r.left + body.clientWidth || e.clientY > r.top + body.clientHeight) return;
      down = { x: e.clientX, y: e.clientY, sl: body.scrollLeft, st: body.scrollTop };
      moved = false;
      e.preventDefault();
    });
    window.addEventListener('mousemove', function (e) {
      if (!down) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 4) { moved = true; body.classList.add('dhmc-panning'); }
      if (moved) { body.scrollLeft = down.sl - dx; body.scrollTop = down.st - dy; }
    });
    function end() { down = null; body.classList.remove('dhmc-panning'); }
    window.addEventListener('mouseup', end);
    window.addEventListener('blur', end);
    body.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

    // Shift + wheel scrolls sideways even where the browser does not do it.
    body.addEventListener('wheel', function (e) {
      if (e.shiftKey && !e.ctrlKey && Math.abs(e.deltaX) < 1 && e.deltaY) {
        body.scrollLeft += e.deltaY; e.preventDefault();
      }
    }, { passive: false });
    return true;
  }
  var tries = 0;
  (function wait() { if (!init() && tries++ < 40) setTimeout(wait, 100); })();
})();
