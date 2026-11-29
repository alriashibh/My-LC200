/* Telemetry, alerts, engine startup status and maintenance logic.
 * Hard rules implemented here:
 *  - every measurement carries source, unit, timestamp, availability, quality and staleness;
 *  - malformed or out-of-range readings are rejected, never displayed;
 *  - stale or unavailable readings never raise alerts and never count as "healthy";
 *  - simulated readings are tagged simulated:true end to end. */
(function (LC) {
  'use strict';

  /* Measurement catalogue. "obd" describes what a generic read-only OBD-II adapter could offer in principle;
   * none of it has been verified on this vehicle. */
  var META = {
    engine_running: { unit: '',     min: 0,   max: 1,     staleMs: 15000, obd: 'derived' },
    rpm:            { unit: 'rpm',  min: 0,   max: 16384, staleMs: 15000, obd: 'standard' },
    coolant_temp:   { unit: '°C',   min: -40, max: 215,   staleMs: 15000, obd: 'standard' },
    battery_voltage:{ unit: 'V',    min: 0,   max: 20,    staleMs: 15000, obd: 'standard', digits: 1 },
    fuel_level:     { unit: '%',    min: 0,   max: 100,   staleMs: 60000, obd: 'optional' },
    intake_temp:    { unit: '°C',   min: -40, max: 215,   staleMs: 15000, obd: 'standard' },
    engine_load:    { unit: '%',    min: 0,   max: 100,   staleMs: 15000, obd: 'standard' },
    speed:          { unit: 'km/h', min: 0,   max: 255,   staleMs: 5000,  obd: 'standard' },
    oil_pressure:   { unit: 'kPa',  min: 0,   max: 1000,  staleMs: 15000, obd: 'none' },
    oil_temp:       { unit: '°C',   min: -40, max: 210,   staleMs: 15000, obd: 'optional' },
    trans_temp:     { unit: '°C',   min: -40, max: 215,   staleMs: 15000, obd: 'manufacturer' },
    gear:           { unit: '',     min: 0,   max: 8,     staleMs: 5000,  obd: 'manufacturer' },
    odometer:       { unit: 'km',   min: 0,   max: 2000000, staleMs: Infinity, obd: 'optional' }
  };
  var rejected = 0;

  function unavailable(type) {
    return { type: type, value: null, unit: META[type] ? META[type].unit : '', source: null, timestamp: null,
             availability: 'unavailable', quality: 'none', stale: false, ageMs: null, simulated: false };
  }
  /* Validation gate used by every provider. Returns a measurement or null (rejected). */
  function validate(raw) {
    var m = META[raw && raw.type];
    if (!m || typeof raw.value !== 'number' || !isFinite(raw.value) || raw.value < m.min || raw.value > m.max ||
        raw.unit !== m.unit || !raw.source || typeof raw.timestamp !== 'number' || !Number.isFinite(raw.timestamp) || raw.timestamp <= 0 || raw.timestamp > Date.now() + 5000) { rejected++; return null; }
    var age = Date.now() - raw.timestamp, stale = age > m.staleMs;
    return { type: raw.type, value: raw.value, unit: raw.unit, source: raw.source, timestamp: raw.timestamp,
             availability: 'available', quality: stale ? 'stale' : 'good', stale: stale, ageMs: age, simulated: !!raw.simulated };
  }

  /* ---- Providers -------------------------------------------------------- */
  var SimulationProvider = {
    id: 'simulation', simulated: true,
    read: function () {
      var name = LC.store.get('demo.scenario', 'showcase'), sc = LC.demo.scenarios[name], out = [];
      if (!sc) return out;
      var ts = Date.now() - (sc.ageMs || 900);
      Object.keys(sc.values).forEach(function (k) {
        out.push({ type: k, value: sc.values[k], unit: META[k].unit, source: 'simulation', timestamp: ts, simulated: true });
      });
      return out;
    },
    dtcs: function () { var sc = LC.demo.scenarios[LC.store.get('demo.scenario', 'showcase')]; return sc ? sc.dtcs.slice() : []; }
  };
  var ManualProvider = {
    id: 'manual', simulated: false,
    read: function () {
      var o = LC.maintenance.odometer();
      if (!o || o.source !== 'manual') return [];
      return [{ type: 'odometer', value: o.value, unit: 'km', source: 'manual', timestamp: o.ts, simulated: false }];
    }
  };
  /* Placeholders for real providers. They report nothing until verified on the head unit. */
  var NotConnected = { id: 'obd2', simulated: false, read: function () { return []; } };

  function snapshot() {
    var snap = {};
    Object.keys(META).forEach(function (t) { snap[t] = unavailable(t); });
    [NotConnected, SimulationProvider, ManualProvider].forEach(function (p) {
      p.read().forEach(function (raw) { var m = validate(raw); if (m) snap[m.type] = m; });
    });
    var o = LC.maintenance.odometer();
    if (LC.telemetry.isSimulated() && o && o.source === 'demo' && snap.odometer.availability === 'unavailable') {
      snap.odometer = { type: 'odometer', value: o.value, unit: 'km', source: 'simulation', timestamp: Date.now(), availability: 'available', quality: 'good', stale: false, ageMs: 0, simulated: true };
    }
    return snap;
  }
  function usable(m) { return m && m.availability === 'available' && !m.stale; }

  /* ---- Alert engine ----------------------------------------------------- */
  function alerts(snap) {
    snap = snap || snapshot();
    var th = LC.demo.thresholds, list = [], seen = {};
    function add(a) { if (seen[a.id]) return; seen[a.id] = 1; list.push(a); } /* de-duplicated by id */
    var c = snap.coolant_temp, v = snap.battery_voltage, run = snap.engine_running, f = snap.fuel_level;
    if (usable(c) && c.simulated) {
      if (c.value >= th.coolant_temp.crit) add({ id: 'coolant-crit', component: 'cooling', severity: 'critical', key: 'alert.coolant', m: c });
      else if (c.value >= th.coolant_temp.warn) add({ id: 'coolant-warn', component: 'cooling', severity: 'warning', key: 'alert.coolant', m: c });
    }
    if (usable(v) && usable(run) && v.simulated && run.simulated) {
      if (run.value === 1 && v.value < th.battery_running_low) add({ id: 'charging-low', component: 'charging', severity: 'warning', key: 'alert.charging', m: v });
      if (run.value === 0 && v.value < th.battery_off_low) add({ id: 'battery-low', component: 'battery', severity: 'warning', key: 'alert.battery', m: v });
    }
    if (usable(f) && f.simulated && f.value < th.fuel_low) add({ id: 'fuel-low', component: 'fuel', severity: 'info', key: 'alert.fuel', m: f });
    var d = SimulationProvider.dtcs();
    if (d.length && usable(run)) add({ id: 'dtc', component: 'engine', severity: 'warning', key: 'alert.dtc', count: d.length, simulated: true });
    LC.maintenance.status().forEach(function (it) {
      if (it.state === 'overdue' || it.state === 'due_soon') {
        add({ id: 'svc-' + it.category, component: it.category === 'engine_oil' ? 'oil' : 'maintenance', severity: 'maintenance',
              key: 'alert.service', item: it, simulated: it.demo, maintenance: true });
      }
    });
    list.forEach(function (a) { if (a.m && a.m.simulated) a.simulated = true; });
    var rank = { critical: 0, warning: 1, maintenance: 2, info: 3 };
    return list.sort(function (a, b) { return rank[a.severity] - rank[b.severity]; });
  }
  /* Component status for hotspots: critical | warning | maintenance | info | stale | unavailable | ok */
  function componentStatus(id, snap, al) {
    snap = snap || snapshot(); al = al || alerts(snap);
    var mine = al.filter(function (a) { return a.component === id; });
    if (mine.length) return mine[0].severity;
    var hs = LC.demo.hotspots.filter(function (h) { return h.id === id; })[0];
    if (!hs) return 'unavailable';
    if (id === 'maintenance') return LC.maintenance.records().length ? 'ok' : 'unavailable';
    var ms = hs.measurements.map(function (t) { return snap[t]; });
    var avail = ms.filter(function (m) { return m.availability === 'available'; });
    if (!avail.length) return 'unavailable';
    if (avail.some(function (m) { return m.stale; })) return 'stale';
    return 'ok';
  }

  /* ---- Engine startup status (informational only) ------------------------ */
  function engineStatus(snap, al) {
    snap = snap || snapshot(); al = al || alerts(snap);
    var run = snap.engine_running, watch = ['engine_running', 'rpm', 'coolant_temp', 'battery_voltage'].map(function (t) { return snap[t]; });
    if (watch.every(function (m) { return m.availability === 'unavailable'; })) return { state: 'unavailable' };
    if (watch.some(function (m) { return m.availability === 'available' && m.stale; })) return { state: 'stale' };
    var eng = al.filter(function (a) { return !a.maintenance && a.severity !== 'info'; });
    if (eng.length) return { state: 'attention', alerts: eng };
    if (usable(run) && run.value === 0) return { state: 'engine_off' };
    if (!watch.every(usable) || run.value !== 1) return { state: 'unavailable' };
    if (snap.coolant_temp.simulated && snap.coolant_temp.value < 60) return { state: 'monitoring' };
    return { state: 'no_warning' };
  }

  LC.telemetry = {
    meta: META, snapshot: snapshot, alerts: alerts, componentStatus: componentStatus, engineStatus: engineStatus,
    dtcs: function () { return SimulationProvider.dtcs(); },
    scenario: function () { return LC.store.get('demo.scenario', 'showcase'); },
    setScenario: function (n) { LC.store.set('demo.scenario', n); LC.emit('telemetry'); },
    isSimulated: function () { return !!LC.demo.scenarios[LC.store.get('demo.scenario', 'showcase')]; },
    rejectedCount: function () { return rejected; },
    validate: validate
  };

  /* ---- Maintenance engine ------------------------------------------------ */
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
    var date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  var CATS = ['engine_oil', 'oil_filter', 'air_filter', 'cabin_filter', 'transmission', 'differential', 'transfer_case',
              'coolant', 'brake_fluid', 'brakes', 'tires', 'battery', 'inspection'];
  function load() {
    var s = LC.store.get('maintenance', null);
    if (!s) {
      var seed = LC.demo.maintenanceSeed, now = Date.now();
      s = { odometer: { value: seed.odometer.value, source: 'demo', ts: now }, intervals: JSON.parse(JSON.stringify(seed.intervals)),
            records: seed.records.map(function (r) {
              var c = JSON.parse(JSON.stringify(r)); c.date = new Date(now - r.daysAgo * 864e5).toISOString().slice(0, 10);
              delete c.daysAgo; c.createdAt = now; c.updatedAt = now; c.vehicleId = 'lc200-primary'; return c;
            }) };
      Object.keys(s.intervals).forEach(function (cat) { s.intervals[cat].demo = true; });
      LC.store.set('maintenance', s);
    }
    return s;
  }
  function save(s) { LC.store.set('maintenance', s); LC.emit('maintenance'); LC.emit('telemetry'); }
  LC.maintenance = {
    categories: CATS,
    odometer: function () { return load().odometer; },
    records: function () { return load().records.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }); },
    intervals: function () { return load().intervals; },
    hasDemo: function () { var s = load(); return s.odometer.source === 'demo' || s.records.some(function (r) { return r.demo; }); },
    /* Manual odometer entry. Rejects non-numbers, negatives and values below the last manual reading. */
    setOdometer: function (value) {
      var s = load(), v = Number(value);
      if (!isFinite(v) || v < 0 || v > 2000000 || Math.floor(v) !== v) return { ok: false, error: 'err.odo_invalid' };
      if (s.odometer.source === 'manual' && v < s.odometer.value) return { ok: false, error: 'err.odo_lower' };
      s.odometer = { value: v, source: 'manual', ts: Date.now() }; save(s); return { ok: true };
    },
    setInterval: function (cat, km, months) {
      if (CATS.indexOf(cat) < 0) return { ok: false, error: 'err.interval' };
      var s = load(); km = km === '' || km == null ? null : Number(km); months = months === '' || months == null ? null : Number(months);
      if ((km != null && (!isFinite(km) || km <= 0)) || (months != null && (!isFinite(months) || months <= 0 || !Number.isInteger(months) || months > 1200))) return { ok: false, error: 'err.interval' };
      if (km == null && months == null) delete s.intervals[cat]; else s.intervals[cat] = { km: km, months: months, demo: false };
      save(s); return { ok: true };
    },
    addRecord: function (r) {
      var s = load(), odo = Number(r.odometer), cost = r.cost === '' || r.cost == null ? null : Number(r.cost);
      if (CATS.indexOf(r.category) < 0 || !validDate(r.date) || r.date > LC.bahrainDate()) return { ok: false, error: 'err.record_date' };
      if (r.odometer === '' || r.odometer == null || !Number.isInteger(odo) || odo < 0 || odo > 2000000) return { ok: false, error: 'err.odo_invalid' };
      if (cost != null && (!isFinite(cost) || cost < 0)) return { ok: false, error: 'err.cost' };
      if (r.id && !s.records.some(function(x) { return x.id === r.id && !x.demo; })) return { ok: false, error: 'err.duplicate' };
      if (s.records.some(function (x) { return x.id !== r.id && x.category === r.category && x.date === r.date && x.odometer === odo; })) return { ok: false, error: 'err.duplicate' };
      var now = Date.now();
      var existing = r.id && s.records.filter(function(x) { return x.id === r.id; })[0];
      var record = { id: r.id || 'r-' + now + '-' + Math.random().toString(36).slice(2, 10), vehicleId: 'lc200-primary', category: r.category, date: r.date, odometer: odo,
                       provider: String(r.provider || '').slice(0, 80), details: String(r.details || '').slice(0, 200), parts: '',
                       cost: cost, currency: 'BHD', notes: String(r.notes || '').slice(0, 300), attachments: [], createdAt: existing ? existing.createdAt : now, updatedAt: now };
      if (existing) s.records[s.records.indexOf(existing)] = record; else s.records.push(record);
      save(s); return { ok: true };
    },
    clearDemo: function () {
      var s = load(); s.records = s.records.filter(function (r) { return !r.demo; });
      Object.keys(s.intervals).forEach(function (cat) { if (s.intervals[cat].demo === true) delete s.intervals[cat]; });
      if (s.odometer.source === 'demo') s.odometer = { value: null, source: 'none', ts: null };
      save(s);
    },
    reset: function () { LC.store.remove('maintenance'); LC.emit('maintenance'); LC.emit('telemetry'); },
    /* One status row per category: ok | due_soon | overdue | no_interval | no_record */
    status: function () {
      var s = load(), now = Date.now();
      return CATS.map(function (cat) {
        var last = s.records.filter(function (r) { return r.category === cat; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
        var iv = s.intervals[cat], out = { category: cat, last: last || null, interval: iv || null, remainingKm: null, remainingDays: null, demo: !!(last && last.demo) || !!(iv && iv.demo) || s.odometer.source === 'demo' };
        if (!last) { out.state = 'no_record'; return out; }
        if (!iv) { out.state = 'no_interval'; return out; }
        if (iv.km != null && s.odometer.value != null) out.remainingKm = last.odometer + iv.km - s.odometer.value;
        if (iv.months != null) { var due = new Date(last.date + 'T00:00:00Z'), day = due.getUTCDate(); due.setUTCDate(1); due.setUTCMonth(due.getUTCMonth() + iv.months); var end = new Date(Date.UTC(due.getUTCFullYear(), due.getUTCMonth() + 1, 0)).getUTCDate(); due.setUTCDate(Math.min(day, end)); out.remainingDays = Math.round((due.getTime() - new Date(LC.bahrainDate() + 'T00:00:00Z').getTime()) / 864e5); out.nextDate = due.toISOString().slice(0, 10); }
        if (iv.km != null) out.nextKm = last.odometer + iv.km;
        var over = (out.remainingKm != null && out.remainingKm < 0) || (out.remainingDays != null && out.remainingDays < 0);
        var soon = (out.remainingKm != null && out.remainingKm <= 1000) || (out.remainingDays != null && out.remainingDays <= 30);
        out.state = over ? 'overdue' : soon ? 'due_soon' : 'ok';
        return out;
      });
    }
  };
})(window.LC = window.LC || {});
