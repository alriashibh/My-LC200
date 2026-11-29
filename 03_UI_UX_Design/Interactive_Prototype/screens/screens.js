/* Screen renderers. Each returns an HTML string; app.js owns routing and events (data-act attributes). */
(function (LC) {
  'use strict';
  var t = function (k, v) { return LC.t(k, v); }, esc = LC.esc;

  var P = {
    maps: '<path d="M12 21s-6.5-6.2-6.5-11A6.5 6.5 0 0 1 12 3.5 6.5 6.5 0 0 1 18.5 10c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    video: '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="M10.5 9.6v4.8l4-2.4z"/>',
    music: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.8" cy="17.5" r="2.3"/><circle cx="16.8" cy="15.5" r="2.3"/>',
    health: '<path d="M4 15.5v-3l1.8-4.2A2 2 0 0 1 7.6 7h8.8a2 2 0 0 1 1.8 1.3L20 12.5v3"/><path d="M3.5 15.5h17v2.5h-17z"/><path d="M8 12h2l1-2 1.6 3.5 1-1.5H16"/>',
    phone: '<path d="M6.5 3.5h3l1.3 4-2 1.4a11 11 0 0 0 6.3 6.3l1.4-2 4 1.3v3c0 1.1-.9 2-2 2C10.6 19.5 4.5 13.4 4.5 5.5c0-1.1.9-2 2-2z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
    engine: '<path d="M7 9h7l2 2h3v6h-3l-1.5 1.5H9L7 16.5H4.5V12H7z"/><path d="M9 9V6.5h4V9M2.5 11v6"/>',
    wrench: '<path d="M14.5 4a4.5 4.5 0 0 0-4.2 6.1L4 16.4V20h3.6l6.3-6.3A4.5 4.5 0 0 0 20 9.5l-3 3-2.5-.5-.5-2.5 3-3A4.5 4.5 0 0 0 14.5 4z"/>',
    diag: '<path d="M3 12h4l2-6 4 12 2.5-6H21"/>',
    radio: '<rect x="3" y="8" width="18" height="11" rx="2.5"/><path d="M6 8l10-4"/><circle cx="8.5" cy="13.5" r="2.5"/><path d="M14 12h4M14 15h4"/>',
    folder: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>',
    camera: '<rect x="3" y="7" width="18" height="12" rx="2.5"/><circle cx="12" cy="13" r="3.2"/><path d="M8.5 7l1.2-2h4.6l1.2 2"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    grid: '<circle cx="6" cy="6" r="1.6"/><circle cx="12" cy="6" r="1.6"/><circle cx="18" cy="6" r="1.6"/><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/><circle cx="6" cy="18" r="1.6"/><circle cx="12" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/>',
    home: '<path d="M4 11.5 12 4.5l8 7"/><path d="M6.5 10.5V19h11v-8.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    star: '<path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5 20 20"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    partly: '<circle cx="8.5" cy="8.5" r="3"/><path d="M8.5 2.5v1.8M2.5 8.5h1.8M4.3 4.3l1.3 1.3M12.7 4.3l-1.3 1.3"/><path d="M8 19.5h9a3.5 3.5 0 0 0 .4-7 4.8 4.8 0 0 0-9-.6A3.8 3.8 0 0 0 8 19.5z"/>',
    cloud: '<path d="M7 19h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.4-.8A4.4 4.4 0 0 0 7 19z"/>',
    haze: '<path d="M4 8h16M6 12h12M4 16h16"/>',
    rain: '<path d="M7 15h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.4-.8A4.4 4.4 0 0 0 7 15z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
    storm: '<path d="M7 14h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.4-.8A4.4 4.4 0 0 0 7 14z"/><path d="M12.5 14 10 18h3l-1.5 3.5"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>', pause: '<path d="M8 5.5v13M16 5.5v13"/>',
    prev: '<path d="M18 6v12l-9-6zM6 6v12"/>', next: '<path d="M6 6v12l9-6zM18 6v12"/>',
    warn: '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17v.3"/>'
  };
  function icon(n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>'; }
  LC.icon = icon;

  function demoBadge() { return '<span class="badge demo">' + t('demo.badge') + '</span>'; }
  function pill(status) { return '<span class="pill" data-status="' + status + '">' + t('status.' + status) + '</span>'; }

  function fmtValue(m) {
    if (m.type === 'engine_running') return t(m.value ? 'v.running' : 'v.off');
    return LC.fmtNum(m.value, LC.telemetry.meta[m.type].digits || 0) + (m.unit ? '<small> ' + esc(m.unit) + '</small>' : '');
  }
  function measRow(m) {
    var lang = LC.lang();
    if (m.availability !== 'available') {
      return '<div class="meas na"><div class="meas-l">' + t('m.' + m.type) + '</div><div class="meas-v">' + t('data.na_short') + '</div>' +
             '<div class="meas-s">' + t('obd.' + LC.telemetry.meta[m.type].obd) + '</div></div>';
    }
    return '<div class="meas' + (m.stale ? ' stale' : '') + '"><div class="meas-l">' + t('m.' + m.type) + '</div><div class="meas-v">' + fmtValue(m) + '</div>' +
      '<div class="meas-s"><span>' + t('src.' + m.source) + '</span><span>' + LC.fmtClock(m.timestamp, lang, true) + '</span>' +
      (m.stale ? '<span class="badge stale">' + t('data.stale') + '</span>' : '') + (m.simulated ? demoBadge() : '') + '</div></div>';
  }
  LC.ui = { measRow: measRow, pill: pill, demoBadge: demoBadge };

  /* ---- Home pieces ------------------------------------------------------- */
  LC.homeTop = function () {
    var lang = LC.lang(), now = Date.now(), w = LC.weather.get(), env = LC.env.current(), html = '';
    html += '<div class="clock"><div class="clock-time">' + LC.fmtClock(now, lang) + '</div><div class="clock-date">' + LC.fmtDate(now, lang, true) + '</div></div>';
    html += '<div class="weather glass">';
    if (!w.data) {
      html += '<div class="wx-empty">' + t(w.status === 'loading' ? 'wx.loading' : 'wx.unavailable') + '</div>';
    } else {
      var c = LC.weather.condition(w.data.code);
      html += '<div class="wx-main">' + icon(c.icon, 'wx-ic') + '<div class="wx-temp">' + w.data.temp + '<small>°C</small></div>' +
              '<div class="wx-cond"><div class="wx-cond-t">' + t(c.key) + '</div><div class="wx-loc">' + t('wx.location') + '</div></div></div>';
      html += '<div class="wx-meta"><span>' + t('wx.humidity') + ' ' + w.data.humidity + '%</span><span>' + t('wx.wind') + ' ' + w.data.wind + ' km/h</span>' +
              (w.data.sunrise ? '<span>' + t('wx.sunrise') + ' ' + w.data.sunrise + '</span><span>' + t('wx.sunset') + ' ' + w.data.sunset + '</span>' : '') + '</div>';
      html += '<div class="wx-days">' + w.data.daily.map(function (d) {
        var dc = LC.weather.condition(d.code);
        return '<div class="wx-day"><span>' + LC.fmtWeekday(d.date + 'T12:00:00+03:00', lang) + '</span>' + icon(dc.icon) + '<span>' + d.max + '° <small>' + d.min + '°</small></span></div>';
      }).join('') + '</div>';
      html += '<div class="wx-foot">';
      if (w.status === 'live') html += '<span class="badge live">' + t('wx.live') + '</span><span>' + t('wx.updated', { time: LC.fmtClock(w.fetchedAt, lang) }) + '</span>';
      else if (w.status === 'cached') html += '<span class="badge stale">' + t('wx.cached') + '</span><span>' + t('wx.updated', { time: LC.fmtDate(w.fetchedAt, lang) + ' ' + LC.fmtClock(w.fetchedAt, lang) }) + '</span>';
      else html += demoBadge() + '<span>' + t('wx.demo_note') + '</span>';
      html += '<span class="wx-attr">' + (w.status === 'demo' ? '' : 'Weather data by Open-Meteo.com') + '</span></div>';
    }
    if (env.sunSource === 'clock-fallback') html += '<div class="wx-foot"><span>' + t('env.clock_fallback') + '</span></div>';
    return html + '</div>';
  };
  LC.homeApps = function () {
    var ids = LC.shortcuts();
    return '<div class="tiles">' + ids.map(function (id) {
      var a = LC.appById(id);
      return '<button type="button" class="tile glass" data-act="app" data-id="' + a.id + '">' + icon(a.icon) + '<span>' + t('app.' + a.id) + '</span></button>';
    }).join('') + '</div>';
  };
  LC.homeStatus = function () {
    var snap = LC.telemetry.snapshot(), al = LC.telemetry.alerts(snap), es = LC.telemetry.engineStatus(snap, al), sim = LC.telemetry.isSimulated(), html = '';
    html += '<button type="button" class="chip glass" data-act="go" data-route="engine" data-state="' + es.state + '">' + icon('engine') +
            '<span><b>' + t('es.' + es.state) + '</b><small>' + t('es.title') + '</small></span>' + (sim ? demoBadge() : '') + '</button>';
    al.slice(0, 2).forEach(function (a) {
      html += '<button type="button" class="chip glass" data-act="select" data-id="' + a.component + '" data-sev="' + a.severity + '">' + icon(a.maintenance ? 'wrench' : 'warn') +
              '<span><b>' + t(a.key + '.title', alertVars(a)) + '</b><small>' + t('c.' + a.component + '.name') + '</small></span>' + (a.simulated ? demoBadge() : '') + '</button>';
    });
    if (snap.speed.availability === 'available' && !snap.speed.stale && snap.speed.value > 0) html += '<div class="chip glass" data-sev="info"><span><b>' + t('home.locked') + '</b></span></div>';
    return html;
  };
  LC.homeViews = function () {
    return '<button type="button" data-act="zoom" data-factor="0.9" aria-label="' + t('view.zoom_in') + '">+</button><button type="button" data-act="zoom" data-factor="1.1" aria-label="' + t('view.zoom_out') + '">−</button>' + ['hero', 'front', 'left', 'rear', 'right'].map(function (v) { return '<button type="button" data-act="view" data-view="' + v + '">' + t('view.' + v) + '</button>'; }).join('');
  };

  LC.componentPanel = function (id) {
    var hs = LC.hotspotById(id), snap = LC.telemetry.snapshot(), al = LC.telemetry.alerts(snap);
    var st = LC.telemetry.componentStatus(id, snap, al), mine = al.filter(function (a) { return a.component === id; });
    var sim = mine.some(function (a) { return a.simulated; }) || hs.measurements.some(function (m) { return snap[m].simulated; });
    var h = '<header class="cp-head"><div><h2>' + t('c.' + id + '.name') + '</h2><div class="cp-tags">' + pill(st) + (sim ? demoBadge() : '') + '</div></div>' +
            '<button type="button" class="round" data-act="close-panel" aria-label="' + t('act.close') + '">' + icon('close') + '</button></header><div class="cp-body">';
    mine.forEach(function (a) {
      h += '<div class="cp-alert" data-sev="' + a.severity + '"><b>' + t(a.key + '.title', alertVars(a)) + '</b><p>' + t(a.key + '.explain', alertVars(a)) + '</p><p class="guide">' + t(a.key + '.guide') + '</p></div>';
    });
    if (hs.measurements.length) h += hs.measurements.map(function (m) { return measRow(snap[m]); }).join('');
    else h += '<p class="na-note">' + t('data.na_long') + '</p>';
    h += '<p class="about">' + t('c.' + id + '.about') + '</p>';
    if (hs.locationApproximate) h += '<p class="about dim">' + t('hs.approx') + '</p>';
    h += '</div><footer class="cp-foot"><button type="button" class="btn primary" data-act="go" data-route="' + hs.route + '" data-arg="' + id + '">' + t(hs.route === 'service' ? 'act.open_service' : 'act.open_health') + '</button>' +
         (hs.maintenance ? '<button type="button" class="btn" data-act="go" data-route="service">' + t('act.history') + '</button>' : '') + '</footer>';
    return h;
  };
  function alertVars(a) {
    var v = {};
    if (a.m) v.value = LC.fmtNum(a.m.value, LC.telemetry.meta[a.m.type].digits || 0) + ' ' + a.m.unit;
    if (a.item) { v.item = t('cat.' + a.item.category); v.remaining = remainingText(a.item); }
    if (a.count != null) v.count = a.count;
    return v;
  }
  function remainingText(it) {
    var parts = [];
    if (it.remainingKm != null) parts.push(it.remainingKm >= 0 ? t('svc.km_left', { n: LC.fmtNum(it.remainingKm) }) : t('svc.km_over', { n: LC.fmtNum(-it.remainingKm) }));
    if (it.remainingDays != null) parts.push(it.remainingDays >= 0 ? t('svc.days_left', { n: it.remainingDays }) : t('svc.days_over', { n: -it.remainingDays }));
    return parts.join(' / ') || '—';
  }

  /* ---- Full screens ------------------------------------------------------ */
  var S = {};
  S.health = function (sel) {
    var snap = LC.telemetry.snapshot(), al = LC.telemetry.alerts(snap), h = '';
    h += '<section class="panel wide"><h3>' + t('health.active') + '</h3>';
    if (!al.length) h += '<p class="dim">' + t(LC.telemetry.isSimulated() ? 'health.none' : 'health.none_nodata') + '</p>';
    al.forEach(function (a) {
      h += '<button type="button" class="row-alert" data-sev="' + a.severity + '" data-act="go" data-route="' + (a.maintenance ? 'service' : 'health') + '" data-arg="' + a.component + '">' + icon(a.maintenance ? 'wrench' : 'warn') +
           '<span><b>' + t(a.key + '.title', alertVars(a)) + '</b><small>' + t(a.key + '.explain', alertVars(a)) + '</small></span>' + pill(a.severity) + (a.simulated ? demoBadge() : '') + '</button>';
    });
    h += '<p class="dim small">' + t('health.history_note') + '</p></section>';
    LC.demo.hotspots.forEach(function (hs) {
      if (hs.id === 'maintenance') return;
      var st = LC.telemetry.componentStatus(hs.id, snap, al);
      h += '<section class="panel' + (sel === hs.id ? ' selected' : '') + '" id="card-' + hs.id + '"><div class="panel-head"><h3>' + t('c.' + hs.id + '.name') + '</h3>' + pill(st) + '</div>';
      if (hs.measurements.length) h += hs.measurements.map(function (m) { return measRow(snap[m]); }).join('');
      else h += '<p class="na-note">' + t('data.na_long') + '</p>';
      h += '<p class="about">' + t('c.' + hs.id + '.about') + '</p></section>';
    });
    return '<div class="grid g3">' + h + '</div>';
  };

  S.engine = function () {
    var snap = LC.telemetry.snapshot(), al = LC.telemetry.alerts(snap), es = LC.telemetry.engineStatus(snap, al), sim = LC.telemetry.isSimulated();
    var h = '<div class="grid g2"><section class="panel es-card" data-state="' + es.state + '"><div class="panel-head"><h3>' + t('es.title') + '</h3>' + (sim ? demoBadge() : '') + '</div>' +
      '<div class="es-state">' + t('es.' + es.state) + '</div><p>' + t('es.' + es.state + '.desc') + '</p>';
    (es.alerts || []).forEach(function (a) { h += '<div class="cp-alert" data-sev="' + a.severity + '"><b>' + t(a.key + '.title', alertVars(a)) + '</b><p>' + t(a.key + '.guide') + '</p></div>'; });
    h += '<p class="authority">' + icon('warn') + '<span>' + t('es.authority') + '</span></p></section>';
    h += '<section class="panel"><h3>' + t('es.readings') + '</h3>' + ['engine_running', 'rpm', 'coolant_temp', 'battery_voltage', 'oil_pressure', 'oil_temp'].map(function (m) { return measRow(snap[m]); }).join('') + '</section>';
    h += '<section class="panel wide"><h3>' + t('es.limits_title') + '</h3><ul class="plain">' + [1, 2, 3, 4, 5].map(function (i) { return '<li>' + t('es.limit' + i) + '</li>'; }).join('') + '</ul></section></div>';
    return h;
  };

  S.service = function () {
    var lang = LC.lang(), odo = LC.maintenance.odometer(), items = LC.maintenance.status(), recs = LC.maintenance.records(), demo = LC.maintenance.hasDemo();
    var today = LC.bahrainDate(), oil = items[0];
    var h = '<div class="grid g3">';
    h += '<section class="panel"><div class="panel-head"><h3>' + t('svc.odometer') + '</h3>' + (odo.source === 'demo' ? demoBadge() : '') + '</div>' +
      '<div class="big">' + (odo.value == null ? '—' : LC.fmtNum(odo.value)) + '<small> km</small></div>' +
      '<p class="dim small">' + t('svc.odo_source_' + odo.source) + (odo.ts && odo.source === 'manual' ? ' ' + LC.fmtDate(odo.ts, lang) : '') + '</p>' +
      '<div class="form-row"><input id="odo-in" type="number" inputmode="numeric" min="0" step="1" placeholder="' + t('svc.odo_placeholder') + '" aria-label="' + t('svc.odo_placeholder') + '"><button type="button" class="btn primary" data-act="save-odo">' + t('svc.save_odo') + '</button></div><p class="form-msg" id="odo-msg" role="status"></p></section>';
    h += '<section class="panel"><div class="panel-head"><h3>' + t('cat.engine_oil') + '</h3>' + pill(svcPill(oil.state)) + '</div>';
    if (oil.last) {
      h += '<dl class="kv"><dt>' + t('svc.last') + '</dt><dd>' + LC.fmtDate(oil.last.date + 'T12:00:00+03:00', lang) + ' — ' + LC.fmtNum(oil.last.odometer) + ' km</dd>' +
        '<dt>' + t('svc.next') + '</dt><dd>' + (oil.interval ? (oil.nextKm != null ? LC.fmtNum(oil.nextKm) + ' km' : '') + (oil.nextDate ? ' / ' + LC.fmtDate(oil.nextDate + 'T12:00:00+03:00', lang) : '') : t('svc.no_interval')) + '</dd>' +
        '<dt>' + t('svc.remaining') + '</dt><dd>' + remainingText(oil) + '</dd><dt>' + t('svc.oil_spec') + '</dt><dd>' + t('svc.not_recorded') + '</dd></dl>';
    } else h += '<p class="na-note">' + t('svc.no_record') + '</p>';
    h += '<p class="dim small">' + t('svc.interval_note') + '</p></section>';
    h += '<section class="panel"><h3>' + t('svc.set_interval') + '</h3><div class="form-col"><select id="iv-cat" aria-label="' + t('svc.category') + '">' + LC.maintenance.categories.map(function (c) { return '<option value="' + c + '">' + t('cat.' + c) + '</option>'; }).join('') + '</select>' +
      '<div class="form-row"><input id="iv-km" type="number" min="1" placeholder="km" aria-label="km"><input id="iv-mo" type="number" min="1" placeholder="' + t('svc.months') + '" aria-label="' + t('svc.months') + '"></div>' +
      '<button type="button" class="btn" data-act="save-interval">' + t('svc.save_interval') + '</button><p class="form-msg" id="iv-msg" role="status"></p></div></section>';
    h += '<section class="panel wide2"><div class="panel-head"><h3>' + t('svc.schedule') + '</h3>' + (demo ? demoBadge() : '') + '</div><div class="table">';
    items.forEach(function (it) {
      h += '<div class="tr"><span class="td-name">' + t('cat.' + it.category) + '</span><span>' + (it.last ? LC.fmtDate(it.last.date + 'T12:00:00+03:00', lang) : '—') + '</span><span>' +
        (it.state === 'no_record' ? t('svc.no_record_short') : it.state === 'no_interval' ? t('svc.no_interval') : remainingText(it)) + '</span>' + pill(svcPill(it.state)) + '</div>';
    });
    h += '</div>' + (demo ? '<button type="button" class="btn" data-act="clear-demo">' + t('svc.clear_demo') + '</button>' : '') + '</section>';
    h += '<section class="panel"><h3>' + t('svc.add') + '</h3><div class="form-col">' +
      '<select id="r-cat" aria-label="' + t('svc.category') + '">' + LC.maintenance.categories.map(function (c) { return '<option value="' + c + '">' + t('cat.' + c) + '</option>'; }).join('') + '</select>' +
      '<div class="form-row"><input id="r-date" type="date" max="' + today + '" value="' + today + '" aria-label="' + t('svc.date') + '"><input id="r-odo" type="number" min="0" placeholder="km" aria-label="' + t('svc.odometer') + '"></div>' +
      '<div class="form-row"><input id="r-prov" type="text" maxlength="80" placeholder="' + t('svc.provider') + '" aria-label="' + t('svc.provider') + '"><input id="r-cost" type="number" min="0" step="0.001" placeholder="BHD" aria-label="' + t('svc.cost') + '"></div>' +
      '<input id="r-notes" type="text" maxlength="300" placeholder="' + t('svc.notes') + '" aria-label="' + t('svc.notes') + '">' +
      '<button type="button" class="btn primary" data-act="add-record">' + t('svc.save_record') + '</button><p class="form-msg" id="r-msg" role="status"></p></div></section>';
    h += '<section class="panel wide"><h3>' + t('svc.history') + '</h3>';
    if (!recs.length) h += '<p class="na-note">' + t('svc.history_empty') + '</p>';
    else {
      h += '<div class="table">';
      recs.forEach(function (r) {
        h += '<div class="tr"><span class="td-name">' + t('cat.' + r.category) + '</span><span>' + LC.fmtDate(r.date + 'T12:00:00+03:00', lang) + '</span><span>' + LC.fmtNum(r.odometer) + ' km</span><span>' + esc(r.provider || '—') + '</span><span>' +
          (r.cost != null ? LC.fmtNum(r.cost, 3) + ' ' + esc(r.currency) : '—') + '</span>' + (r.demo ? demoBadge() : '<button type="button" class="btn" data-act="edit-record" data-id="' + esc(r.id) + '">' + t('svc.edit') + '</button>') + '</div>';
      });
      h += '</div>';
    }
    return h + '</section></div>';
  };
  function svcPill(s) { return s === 'overdue' || s === 'due_soon' ? 'maintenance' : s === 'ok' ? 'ok' : 'unavailable'; }

  S.apps = function (q, cat) {
    q = (q || '').trim().toLowerCase(); cat = cat || 'all';
    var favs = LC.store.get('apps.favs', ['maps', 'music']), rec = LC.store.get('apps.recent', []);
    var list = LC.demo.apps.filter(function (a) { return (cat === 'all' || a.cat === cat) && (!q || t('app.' + a.id).toLowerCase().indexOf(q) >= 0); });
    function tile(a) {
      var f = favs.indexOf(a.id) >= 0;
      return '<div class="app"><button type="button" class="app-open" data-act="app" data-id="' + a.id + '">' + icon(a.icon) + '<span>' + t('app.' + a.id) + '</span></button>' +
        '<button type="button" class="fav' + (f ? ' on' : '') + '" data-act="fav" data-id="' + a.id + '" aria-pressed="' + f + '" aria-label="' + t('apps.fav_toggle', { app: t('app.' + a.id) }) + '">' + icon('star') + '</button></div>';
    }
    var h = '<div class="apps-bar"><label class="search">' + icon('search') + '<input id="app-q" type="search" value="' + esc(q) + '" placeholder="' + t('apps.search') + '" aria-label="' + t('apps.search') + '"></label><div class="chips">' +
      ['all', 'nav', 'media', 'vehicle', 'comm', 'system'].map(function (c) { return '<button type="button" class="cchip' + (c === cat ? ' on' : '') + '" data-act="cat" data-cat="' + c + '">' + t('apps.cat_' + c) + '</button>'; }).join('') + '</div></div>';
    if (!q && cat === 'all') {
      var fa = favs.map(LC.appById).filter(Boolean), ra = rec.map(LC.appById).filter(Boolean);
      if (fa.length) h += '<h3 class="sec">' + t('apps.favourites') + '</h3><div class="app-grid">' + fa.map(tile).join('') + '</div>';
      if (ra.length) h += '<h3 class="sec">' + t('apps.recent') + '</h3><div class="app-grid">' + ra.map(tile).join('') + '</div>';
      h += '<h3 class="sec">' + t('apps.all') + '</h3>';
    }
    h += list.length ? '<div class="app-grid">' + list.map(tile).join('') + '</div>' : '<p class="na-note">' + t('apps.none') + '</p>';
    return h + '<p class="dim small">' + t('apps.note') + '</p>';
  };

  S.diag = function () {
    var sim = LC.telemetry.isSimulated(), d = LC.telemetry.dtcs(), odo = LC.maintenance.odometer();
    var rows = [['diag.p_obd', 'diag.s_not_connected', 'unavailable'], ['diag.p_vendor', 'diag.s_unverified', 'unavailable'], ['diag.p_android', 'diag.s_unverified', 'unavailable'],
                ['diag.p_manual', odo.source === 'manual' ? 'diag.s_active' : 'diag.s_idle', odo.source === 'manual' ? 'ok' : 'unavailable'], ['diag.p_sim', sim ? 'diag.s_active' : 'diag.s_off', sim ? 'info' : 'unavailable']];
    var h = '<div class="grid g2"><section class="panel"><h3>' + t('diag.sources') + '</h3><div class="table">' + rows.map(function (r) {
      return '<div class="tr"><span class="td-name">' + t(r[0]) + '</span><span class="pill" data-status="' + r[2] + '">' + t(r[1]) + '</span></div>'; }).join('') +
      '</div><p class="dim small">' + t('diag.rejected', { n: LC.telemetry.rejectedCount() }) + '</p></section>';
    h += '<section class="panel"><div class="panel-head"><h3>' + t('diag.codes') + '</h3>' + (sim && d.length ? demoBadge() : '') + '</div>';
    if (!sim) h += '<p class="na-note">' + t('data.na_long') + '</p>';
    else if (!d.length) h += '<p class="dim">' + t('diag.no_codes') + '</p>';
    else h += d.map(function (x) { return '<div class="dtc"><b>' + esc(x.code) + '</b><span>' + t(x.key) + '</span><span class="badge demo">' + t('demo.simulated') + '</span></div>'; }).join('');
    h += '<p class="authority">' + icon('warn') + '<span>' + t('diag.readonly') + '</span></p></section></div>';
    return h;
  };

  S.nav = function () {
    return '<div class="grid g2"><section class="panel"><h3>' + t('nav.title') + '</h3><p>' + t('nav.desc') + '</p><button type="button" class="btn primary" data-act="app" data-id="maps">' + t('nav.open') + '</button></section>' +
      '<section class="panel"><h3>' + t('nav.how') + '</h3><ul class="plain"><li>' + t('nav.p1') + '</li><li>' + t('nav.p2') + '</li><li>' + t('nav.p3') + '</li></ul></section></div>';
  };
  S.media = function () {
    var m = LC.demo.media, playing = LC.store.get('media.playing', false);
    function mm(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
    return '<div class="grid g2"><section class="panel media"><div class="panel-head"><h3>' + t('media.now') + '</h3>' + demoBadge() + '</div><div class="media-row"><div class="art">' + icon('music') + '</div><div><div class="big2">' + esc(m.title) + '</div><div class="dim">' + esc(m.artist) + ' — ' + esc(m.album) + '</div>' +
      '<div class="bar"><i style="width:' + Math.round(m.pos / m.dur * 100) + '%"></i></div><div class="dim small">' + mm(m.pos) + ' / ' + mm(m.dur) + '</div></div></div>' +
      '<div class="transport"><button type="button" class="round" aria-label="' + t('media.prev') + '" data-act="toast" data-msg="media.demo_ctl">' + icon('prev') + '</button><button type="button" class="round xl" data-act="playpause" aria-label="' + t(playing ? 'media.pause' : 'media.play') + '">' + icon(playing ? 'pause' : 'play') + '</button><button type="button" class="round" aria-label="' + t('media.next') + '" data-act="toast" data-msg="media.demo_ctl">' + icon('next') + '</button></div></section>' +
      '<section class="panel"><h3>' + t('media.how') + '</h3><ul class="plain"><li>' + t('media.p1') + '</li><li>' + t('media.p2') + '</li><li>' + t('media.p3') + '</li></ul></section></div>';
  };
  S.phone = function () {
    return '<div class="grid g2"><section class="panel"><h3>' + t('phone.title') + '</h3><p class="na-note">' + t('phone.na') + '</p></section><section class="panel"><h3>' + t('phone.how') + '</h3><ul class="plain"><li>' + t('phone.p1') + '</li><li>' + t('phone.p2') + '</li></ul></section></div>';
  };

  S.prefs = function () {
    var p = LC.prefs(), mode = LC.store.get('env.mode', 'auto'), sc = LC.telemetry.scenario(), sh = LC.shortcuts();
    function seg(act, key, opts, curv, labelFn) {
      return '<div class="seg" role="group">' + opts.map(function (o) { return '<button type="button" class="' + (o === curv ? 'on' : '') + '" aria-pressed="' + (o === curv) + '" data-act="' + act + '" data-' + key + '="' + o + '">' + labelFn(o) + '</button>'; }).join('') + '</div>';
    }
    function row(label, ctrl, note) { return '<div class="set-row"><div><div class="set-l">' + label + '</div>' + (note ? '<div class="dim small">' + note + '</div>' : '') + '</div>' + ctrl + '</div>'; }
    var h = '<div class="grid g2"><section class="panel"><h3>' + t('prefs.display') + '</h3>';
    h += row(t('prefs.lang'), seg('lang', 'lang', ['en', 'ar'], LC.lang(), function (o) { return o === 'en' ? 'English' : 'العربية'; }));
    h += row(t('prefs.env'), seg('env', 'mode', ['auto'].concat(LC.env.phases), mode, function (o) { return t('phase.' + o); }), t('prefs.env_note'));
    h += row(t('prefs.motion'), seg('motion', 'v', ['off', 'on'], p.reducedMotion ? 'on' : 'off', function (o) { return t('opt.' + o); }));
    h += '</section><section class="panel"><h3>' + t('prefs.vehicle') + '</h3>';
    h += row(t('prefs.colour'), seg('colour', 'c', ['#f1f0ea', '#c9cbcd', '#2b2d30', '#8a7a5c'], p.colour, function (o) { return '<i class="sw" style="background:' + o + '"></i>' + t('col.' + o.slice(1)); }), t('prefs.colour_note'));
    h += row(t('prefs.plate_pos'), seg('platepos', 'v', ['offset', 'centre'], p.platePos, function (o) { return t('opt.' + o); }), t('prefs.plate_pos_note'));
    h += row(t('prefs.privacy'), seg('privacy', 'v', ['off', 'on'], p.privacy ? 'on' : 'off', function (o) { return t('opt.' + o); }), t('prefs.privacy_note'));
    h += '</section><section class="panel"><div class="panel-head"><h3>' + t('prefs.demo') + '</h3>' + demoBadge() + '</div>';
    h += '<div class="set-col">' + Object.keys(LC.demo.scenarios).map(function (k) { return '<button type="button" class="opt' + (k === sc ? ' on' : '') + '" aria-pressed="' + (k === sc) + '" data-act="scenario" data-sc="' + k + '"><b>' + t('sc.' + k) + '</b><small>' + t('sc.' + k + '.d') + '</small></button>'; }).join('') + '</div>';
    h += '</section><section class="panel"><h3>' + t('prefs.shortcuts') + '</h3><div class="sc-grid">' + sh.map(function (id, i) {
      return '<select data-act="shortcut" data-slot="' + i + '" aria-label="' + t('prefs.slot', { n: i + 1 }) + '">' + LC.demo.apps.map(function (a) { return '<option value="' + a.id + '"' + (a.id === id ? ' selected' : '') + '>' + t('app.' + a.id) + '</option>'; }).join('') + '</select>'; }).join('') +
      '</div><div class="form-row"><button type="button" class="btn" data-act="reset">' + t('prefs.reset') + '</button></div><p class="dim small">' + t('prefs.about') + '</p></section></div>';
    return h;
  };
  LC.screens = S;
})(window.LC = window.LC || {});
