/* App shell: routing, rendering, events, environment and scene wiring. */
(function (LC) {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var ROUTES = ['home', 'health', 'engine', 'service', 'apps', 'diag', 'nav', 'media', 'phone', 'prefs'];
  var DEFAULT_SHORTCUTS = ['maps', 'youtube', 'music', 'health', 'phone', 'prefs'];
  /* Synthetic plate label for the public prototype; "Hide plate number" masks it for anything you share. */
  var PLATE = 'DEMO', PLATE_OFFSET_Z = -0.36;
  var state = { route: 'home', arg: null, selected: null, q: '', cat: 'all' }, scene = null, toastTimer = null;

  LC.appById = function (id) { return LC.demo.apps.filter(function (a) { return a.id === id; })[0]; };
  LC.hotspotById = function (id) { return LC.demo.hotspots.filter(function (h) { return h.id === id; })[0]; };
  LC.shortcuts = function () {
    var s = LC.store.get('shortcuts', DEFAULT_SHORTCUTS);
    return Array.isArray(s) && s.length === 6 && s.every(LC.appById) ? s : DEFAULT_SHORTCUTS.slice();
  };
  LC.prefs = function () {
    var rm = false; try { rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var p = LC.store.get('prefs', {}), d = { colour: '#f1f0ea', platePos: 'offset', privacy: false, reducedMotion: rm };
    Object.keys(p).forEach(function (k) { d[k] = p[k]; }); return d;
  };
  function setPref(k, v) { var p = LC.store.get('prefs', {}); p[k] = v; LC.store.set('prefs', p); }

  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3600);
  }
  function moving() { var s = LC.telemetry.snapshot().speed; return s.availability === 'available' && !s.stale && s.value > 0; }

  /* ---- Environment and vehicle appearance ---- */
  function applyEnv(instant) {
    var e = LC.env.current(), p = LC.lightingPresets[e.phase];
    document.documentElement.dataset.phase = e.phase; document.documentElement.dataset.ui = p.ui;
    if (scene && !scene.failed) scene.setPhase(e.phase, instant);
  }
  function applyVehicle() {
    if (!scene || scene.failed) return;
    var p = LC.prefs();
    scene.vehicle.setColor(p.colour); scene.vehicle.setPlate(PLATE, p.privacy);
    scene.vehicle.setPlateOffset(p.platePos === 'centre' ? 0 : PLATE_OFFSET_Z);
    scene.setReducedMotion(p.reducedMotion); document.documentElement.dataset.motion = p.reducedMotion ? 'reduced' : 'full';
    scene.resize();
  }
  function layoutScene() {
    if (!scene || scene.failed) return;
    var portrait = window.innerWidth / window.innerHeight < 1.1, rtl = document.documentElement.dir === 'rtl';
    var az = rtl && !portrait ? 35 : -35; /* mirrored layout shows the mirrored three-quarter view */
    if (LC.views.hero.az !== az) { LC.views.hero.az = az; scene.setView('hero'); }
    if (portrait) scene.setFocus(0.5, 0.27); else scene.setFocus(rtl ? 0.31 : 0.69, 0.5);
  }
  function updateHotspots() {
    if (!scene || scene.failed) return;
    var snap = LC.telemetry.snapshot(), al = LC.telemetry.alerts(snap);
    LC.demo.hotspots.forEach(function (h) {
      var st = LC.telemetry.componentStatus(h.id, snap, al), mine = al.filter(function (a) { return a.component === h.id; });
      scene.updateHotspot(h.id, st, LC.t('c.' + h.id + '.name') + ': ' + LC.t('status.' + st), mine.length && mine[0].simulated ? LC.t('demo.badge') : '');
    });
    scene.selectHotspot(state.selected); scene.setLocked(moving());
  }

  /* ---- Rendering ---- */
  function renderHome() {
    $('#left-top').innerHTML = LC.homeTop(); $('#left-bottom').innerHTML = LC.homeApps();
    $('#status').innerHTML = LC.homeStatus(); $('#views').innerHTML = LC.homeViews();
    $('#apps-btn').innerHTML = LC.icon('grid') + '<span>' + LC.t('act.apps') + '</span>';
    var panel = $('#panel'), open = !!state.selected;
    panel.hidden = !open; $('#left-top').hidden = open; $('#left-bottom').hidden = open;
    if (open) panel.innerHTML = LC.componentPanel(state.selected);
    updateHotspots();
  }
  function render() {
    var home = state.route === 'home';
    document.body.dataset.route = state.route;
    $('#home').hidden = !home; $('#screen').hidden = home;
    if (scene && !scene.failed) scene.setRunning(home);
    if (home) { renderHome(); return; }
    var vehicleScreen = ['health', 'engine', 'diag'].indexOf(state.route) >= 0 && LC.telemetry.isSimulated();
    var body = state.route === 'apps' ? LC.screens.apps(state.q, state.cat) : LC.screens[state.route](state.arg);
    $('#screen').innerHTML = '<header class="screen-head"><button type="button" class="round" data-act="go" data-route="home" aria-label="' + LC.t('act.home') + '">' + LC.icon('home') + '</button>' +
      '<h1>' + LC.t('title.' + state.route) + '</h1>' + (vehicleScreen ? LC.ui.demoBadge() : '') + '<span class="spacer"></span>' +
      (state.route !== 'apps' ? '<button type="button" class="round" data-act="go" data-route="apps" aria-label="' + LC.t('act.apps') + '">' + LC.icon('grid') + '</button>' : '') +
      '</header><div class="screen-body">' + body + '</div>';
    if (state.arg) { var c = document.getElementById('card-' + state.arg); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'center' }); }
  }
  function go(route, arg) {
    state.route = ROUTES.indexOf(route) >= 0 ? route : 'home'; state.arg = arg || null;
    if (state.route !== 'home') state.selected = null;
    try { if (location.hash.slice(1) !== state.route) history.replaceState(null, '', '#' + state.route); } catch (e) {}
    render();
  }
  LC.go = go;
  function select(id) {
    if (!LC.hotspotById(id)) return;
    if (state.route !== 'home') go('home');
    state.selected = id; renderHome();
  }
  function launch(id) {
    var a = LC.appById(id); if (!a) return;
    var rec = LC.store.get('apps.recent', []).filter(function (x) { return x !== id; }); rec.unshift(id); LC.store.set('apps.recent', rec.slice(0, 5));
    if (a.route) { go(a.route); return; }
    if (a.video && moving()) { toast(LC.t('toast.video_locked')); return; }
    toast(LC.t('toast.launch', { app: LC.t('app.' + a.id), pkg: a.pkg }));
    if (state.route === 'apps') render();
  }
  function msg(id, res) { var el = document.getElementById(id); if (el) { el.textContent = res.ok ? LC.t('svc.saved') : LC.t(res.error); el.dataset.ok = res.ok ? '1' : '0'; } }
  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }

  /* ---- Events ---- */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest ? ev.target.closest('[data-act]') : null; if (!el || el.tagName === 'SELECT') return;
    var d = el.dataset, r;
    switch (d.act) {
      case 'go': go(d.route, d.arg); break;
      case 'app': launch(d.id); break;
      case 'select': select(d.id); break;
      case 'close-panel': state.selected = null; renderHome(); break;
      case 'zoom': if (moving()) toast(LC.t('toast.locked3d')); else if (scene && !scene.failed) scene.zoom(Number(d.factor)); break;
      case 'view': if (moving()) toast(LC.t('toast.locked3d')); else if (scene && !scene.failed) scene.setView(d.view); break;
      case 'fav': var f = LC.store.get('apps.favs', ['maps', 'music']), i = f.indexOf(d.id); if (i >= 0) f.splice(i, 1); else f.push(d.id); LC.store.set('apps.favs', f); render(); break;
      case 'cat': state.cat = d.cat; render(); break;
      case 'lang': LC.setLang(d.lang); break;
      case 'env': LC.env.setMode(d.mode); render(); break;
      case 'motion': setPref('reducedMotion', d.v === 'on'); applyVehicle(); render(); break;
      case 'colour': setPref('colour', d.c); applyVehicle(); render(); break;
      case 'platepos': setPref('platePos', d.v); applyVehicle(); render(); break;
      case 'privacy': setPref('privacy', d.v === 'on'); applyVehicle(); render(); break;
      case 'scenario': LC.telemetry.setScenario(d.sc); break;
      case 'reset': ['prefs', 'shortcuts', 'apps.favs', 'apps.recent', 'env.mode', 'demo.scenario', 'media.playing'].forEach(LC.store.remove); LC.maintenance.reset(); applyVehicle(); applyEnv(); render(); toast(LC.t('toast.reset')); break;
      case 'save-odo': r = LC.maintenance.setOdometer(val('odo-in') === '' ? NaN : val('odo-in')); if (r.ok) render(); msg('odo-msg', r); break;
      case 'save-interval': r = LC.maintenance.setInterval(val('iv-cat'), val('iv-km'), val('iv-mo')); if (r.ok) render(); msg('iv-msg', r); break;
      case 'edit-record':
        var record = LC.maintenance.records().filter(function(x) { return x.id === d.id && !x.demo; })[0];
        if (record) { ['cat','date','odo','prov','cost','notes'].forEach(function(k, i) { document.getElementById('r-' + k).value = record[['category','date','odometer','provider','cost','notes'][i]] ?? ''; }); document.querySelector('[data-act=add-record]').dataset.recordId = record.id; document.getElementById('r-date').scrollIntoView({block:'center'}); }
        break;
      case 'add-record': r = LC.maintenance.addRecord({ id: d.recordId, category: val('r-cat'), date: val('r-date'), odometer: val('r-odo') === '' ? NaN : val('r-odo'), provider: val('r-prov'), cost: val('r-cost'), notes: val('r-notes') }); if (r.ok) render(); msg('r-msg', r); break;
      case 'clear-demo': LC.maintenance.clearDemo(); render(); break;
      case 'playpause': LC.store.set('media.playing', !LC.store.get('media.playing', false)); render(); toast(LC.t('media.demo_ctl')); break;
      case 'toast': toast(LC.t(d.msg)); break;
    }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target; if (!el.dataset || el.dataset.act !== 'shortcut') return;
    var s = LC.shortcuts(); s[+el.dataset.slot] = el.value; LC.store.set('shortcuts', s);
  });
  document.addEventListener('input', function (ev) {
    if (ev.target.id !== 'app-q') return;
    state.q = ev.target.value; render();
    var q = document.getElementById('app-q'); if (q) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) {} }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    if (state.selected) { state.selected = null; renderHome(); } else if (state.route !== 'home') go('home');
  });
  window.addEventListener('hashchange', function () { var h = location.hash.slice(1); if (h !== state.route && ROUTES.indexOf(h) >= 0) go(h); });
  window.addEventListener('resize', layoutScene);

  LC.on('weather', function () { applyEnv(); if (state.route === 'home') renderHome(); });
  LC.on('env', function () { applyEnv(); });
  LC.on('telemetry', function () { render(); });
  LC.on('lang', function () { layoutScene(); render(); });

  /* ---- Boot ---- */
  function boot() {
    LC.setLang(LC.lang());
    var p = LC.prefs();
    scene = new LC.Scene3D($('#scene'), $('#hotspots'), {
      vehicle: { color: p.colour, plate: PLATE, masked: p.privacy, plateOffset: p.platePos === 'centre' ? 0 : PLATE_OFFSET_Z },
      onContextLost: function () { var m = $('#gl-msg'); m.textContent = LC.t('gl.lost'); m.hidden = false; },
      onContextRestored: function () { $('#gl-msg').hidden = true; }
    });
    LC.scene = scene;
    if (scene.failed) { var m = $('#gl-msg'); m.textContent = LC.t('gl.fallback'); m.hidden = false; document.body.classList.add('no-gl'); }
    else { scene.setHotspots(LC.demo.hotspots, select); applyVehicle(); layoutScene(); }
    applyEnv(true);
    var h = location.hash.slice(1); go(ROUTES.indexOf(h) >= 0 ? h : 'home');
    LC.weather.start();
    setInterval(function () { applyEnv(); if (state.route === 'home' && !state.selected) { $('#left-top').innerHTML = LC.homeTop(); $('#status').innerHTML = LC.homeStatus(); } }, 20000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.LC = window.LC || {});
