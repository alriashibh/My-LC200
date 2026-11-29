/* LandCruiser Automotive OS — DEMONSTRATION DATA ONLY.
 * Every value in this file is synthetic. Nothing here was measured on the vehicle.
 * The production build must never ship or read this file (see 04_System_Architecture). */
(function (LC) {
  'use strict';
  LC.demo = {
    /* Illustrative alert thresholds for the prototype. NOT Toyota specifications. */
    thresholds: {
      coolant_temp: { warn: 105, crit: 118 },
      battery_running_low: 13.0,
      battery_off_low: 11.9,
      fuel_low: 15
    },
    scenarios: {
      showcase: { values: { engine_running: 1, rpm: 690, coolant_temp: 108, battery_voltage: 13.9, fuel_level: 46, intake_temp: 41, engine_load: 22, speed: 0 },
                  dtcs: [{ code: 'P0128', key: 'dtc.p0128' }] },
      nominal:  { values: { engine_running: 1, rpm: 670, coolant_temp: 88, battery_voltage: 14.1, fuel_level: 62, intake_temp: 36, engine_load: 19, speed: 0 }, dtcs: [] },
      battery:  { values: { engine_running: 0, rpm: 0, coolant_temp: 31, battery_voltage: 11.7, fuel_level: 62, intake_temp: 30, engine_load: 0, speed: 0 }, dtcs: [] },
      driving:  { values: { engine_running: 1, rpm: 1650, coolant_temp: 90, battery_voltage: 14.0, fuel_level: 58, intake_temp: 39, engine_load: 34, speed: 72 }, dtcs: [] },
      stale:    { values: { engine_running: 1, rpm: 670, coolant_temp: 88, battery_voltage: 14.1, fuel_level: 62, intake_temp: 36, engine_load: 19, speed: 0 }, dtcs: [], ageMs: 240000 },
      none:     null /* the honest current state of the real vehicle: no telemetry connection */
    },
    /* Data-driven hotspots. Vehicle axes: +X front, +Y up, +Z vehicle right (left/driver side is -Z). Metres. */
    hotspots: [
      { id: 'engine',       region: 'engine_bay', anchor: [1.75, 1.20, 0.00],    normal: [0, 1, 0],  measurements: ['engine_running', 'rpm', 'engine_load', 'intake_temp'], route: 'health' },
      { id: 'cooling',      region: 'front',      anchor: [2.53, 0.89, 0.30],    normal: [1, 0, 0],  measurements: ['coolant_temp'], route: 'health' },
      { id: 'oil',          region: 'engine_bay', anchor: [1.35, 1.24, -0.38],   normal: [0, 1, 0],  measurements: ['oil_pressure', 'oil_temp'], route: 'health', maintenance: 'engine_oil' },
      { id: 'battery',      region: 'engine_bay', anchor: [2.05, 1.16, -0.58],   normal: [0, 1, 0],  measurements: ['battery_voltage'], route: 'health', locationApproximate: true },
      { id: 'charging',     region: 'engine_bay', anchor: [1.95, 1.17, 0.50],    normal: [0, 1, 0],  measurements: ['battery_voltage'], route: 'health', locationApproximate: true },
      { id: 'transmission', region: 'underbody',  anchor: [0.35, 0.52, -0.99],   normal: [0, 0, -1], measurements: ['trans_temp', 'gear'], route: 'health' },
      { id: 'fuel',         region: 'rear_left',  anchor: [-1.95, 1.02, -0.985], normal: [0, 0, -1], measurements: ['fuel_level'], route: 'health', locationApproximate: true },
      { id: 'brakes',       region: 'front_left', anchor: [1.425, 0.40, -0.99],  normal: [0, 0, -1], measurements: [], route: 'health', maintenance: 'brakes' },
      { id: 'tires',        region: 'rear_left',  anchor: [-1.425, 0.40, -0.99], normal: [0, 0, -1], measurements: [], route: 'health', maintenance: 'tires' },
      { id: 'maintenance',  region: 'roof',       anchor: [0.25, 1.90, 0.00],    normal: [0.55, 0.83, 0],  measurements: ['odometer'], route: 'service' }
    ],
    apps: [
      { id: 'maps', icon: 'maps', cat: 'nav', pkg: 'com.google.android.apps.maps', route: 'nav' },
      { id: 'youtube', icon: 'video', cat: 'media', pkg: 'com.google.android.youtube', video: true },
      { id: 'music', icon: 'music', cat: 'media', route: 'media' },
      { id: 'health', icon: 'health', cat: 'vehicle', route: 'health' },
      { id: 'phone', icon: 'phone', cat: 'comm', route: 'phone' },
      { id: 'prefs', icon: 'gear', cat: 'system', route: 'prefs' },
      { id: 'engine', icon: 'engine', cat: 'vehicle', route: 'engine' },
      { id: 'service', icon: 'wrench', cat: 'vehicle', route: 'service' },
      { id: 'diag', icon: 'diag', cat: 'vehicle', route: 'diag' },
      { id: 'radio', icon: 'radio', cat: 'media', pkg: 'vendor radio app (package not yet known)' },
      { id: 'files', icon: 'folder', cat: 'system', pkg: 'vendor file manager (package not yet known)' },
      { id: 'browser', icon: 'globe', cat: 'system', pkg: 'com.android.chrome' },
      { id: 'camera', icon: 'camera', cat: 'vehicle', pkg: 'vendor camera app (package not yet known)' },
      { id: 'store', icon: 'bag', cat: 'system', pkg: 'com.android.vending' }
    ],
    media: { title: 'Demo track', artist: 'Demo artist', album: 'Demo album', pos: 74, dur: 212 },
    /* Shown only when neither live nor cached weather exists; always labelled DEMO. */
    weather: {
      temp: 27, code: 1, humidity: 58, wind: 14, sunrise: '06:00', sunset: '17:30',
      daily: [{ code: 1, max: 28, min: 21 }, { code: 2, max: 27, min: 21 }, { code: 0, max: 27, min: 20 }]
    },
    maintenanceSeed: {
      odometer: { value: 148200, source: 'demo', ts: null },
      records: [
        { id: 'demo-1', demo: true, category: 'engine_oil', daysAgo: 150, odometer: 138900, provider: 'Demo workshop', details: 'Engine oil and filter', cost: 22.5, currency: 'BHD', notes: 'Synthetic example record' },
        { id: 'demo-2', demo: true, category: 'air_filter', daysAgo: 320, odometer: 131000, provider: 'Demo workshop', details: 'Air filter element', cost: 9, currency: 'BHD', notes: 'Synthetic example record' }
      ],
      /* Placeholder interval so the reminder logic can be demonstrated. Not a Toyota figure. */
      intervals: { engine_oil: { km: 10000, months: 6 } }
    }
  };
})(window.LC = window.LC || {});
