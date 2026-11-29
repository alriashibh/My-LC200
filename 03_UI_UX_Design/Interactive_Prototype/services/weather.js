/* Weather for Bahrain / Manama (city-level coordinates, no GPS) and the time-of-day environment phase.
 * Source order: live Open-Meteo -> cached copy with timestamp -> clearly labelled DEMO sample.
 * Production rule: the DEMO step does not exist there; show "unavailable" instead. */
(function (LC) {
  'use strict';
  var URL_ = 'https://api.open-meteo.com/v1/forecast?latitude=26.2285&longitude=50.586' +
    '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset' +
    '&timezone=Asia%2FBahrain&forecast_days=4';
  var REFRESH_MS = 20 * 60 * 1000, TIMEOUT_MS = 6000, BACKOFF = [2000, 6000];
  var state = { status: 'loading', data: null, fetchedAt: null, error: null };
  var timer = null;

  function hhmm(iso) { var m = /T(\d\d):(\d\d)/.exec(iso || ''); return m ? m[1] + ':' + m[2] : null; }
  function valid(j) {
    return j && j.current && typeof j.current.temperature_2m === 'number' && Number.isFinite(j.current.temperature_2m) && j.daily && ['time','weather_code','temperature_2m_max','temperature_2m_min','sunrise','sunset'].every(function(k) { return Array.isArray(j.daily[k]) && j.daily[k].length > 0; });
  }
  function normalise(j) {
    var d = j.daily, daily = [];
    for (var i = 1; i < d.time.length && daily.length < 3; i++) {
      daily.push({ date: d.time[i], code: d.weather_code[i], max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]) });
    }
    return {
      temp: Math.round(j.current.temperature_2m), code: j.current.weather_code,
      humidity: Math.round(j.current.relative_humidity_2m), wind: Math.round(j.current.wind_speed_10m),
      sunrise: hhmm(d.sunrise && d.sunrise[0]), sunset: hhmm(d.sunset && d.sunset[0]), daily: daily
    };
  }
  function attempt(n) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, TIMEOUT_MS);
    return fetch(URL_, ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { clearTimeout(to); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { if (!valid(j)) throw new Error('Malformed weather response'); return normalise(j); })
      .catch(function (e) {
        clearTimeout(to);
        if (n < BACKOFF.length) return new Promise(function (res) { setTimeout(res, BACKOFF[n]); }).then(function () { return attempt(n + 1); });
        throw e;
      });
  }
  function fallback(err) {
    var c = LC.store.get('weather.cache', null);
    if (c && c.data) state = { status: 'cached', data: c.data, fetchedAt: c.fetchedAt, error: String(err && err.message || err) };
    else state = { status: 'unavailable', data: null, fetchedAt: null, error: String(err && err.message || err) };
    LC.emit('weather', state);
  }
  function refresh() {
    if (typeof fetch !== 'function') { fallback('fetch unavailable'); return; }
    attempt(0).then(function (data) {
      state = { status: 'live', data: data, fetchedAt: Date.now(), error: null };
      LC.store.set('weather.cache', { data: data, fetchedAt: state.fetchedAt });
      LC.emit('weather', state);
    }, fallback);
  }
  /* WMO weather interpretation codes -> condition key + icon. */
  function condition(code) {
    if (code === 0) return { key: 'wx.clear', icon: 'sun' };
    if (code === 1) return { key: 'wx.mostly_clear', icon: 'sun' };
    if (code === 2) return { key: 'wx.partly_cloudy', icon: 'partly' };
    if (code === 3) return { key: 'wx.overcast', icon: 'cloud' };
    if (code === 45 || code === 48) return { key: 'wx.fog', icon: 'haze' };
    if (code >= 51 && code <= 67) return { key: 'wx.rain', icon: 'rain' };
    if (code >= 80 && code <= 82) return { key: 'wx.showers', icon: 'rain' };
    if (code >= 95) return { key: 'wx.thunder', icon: 'storm' };
    if (code >= 71 && code <= 77) return { key: 'wx.other', icon: 'cloud' };
    return { key: 'wx.other', icon: 'cloud' };
  }
  LC.weather = {
    start: function () { refresh(); clearInterval(timer); timer = setInterval(refresh, REFRESH_MS); },
    refresh: refresh,
    get: function () { return state; },
    condition: condition
  };

  /* ---- Environment phase ------------------------------------------------ */
  var PHASES = ['dawn', 'day', 'sunset', 'evening', 'night'];
  function toMin(s) { var m = /^(\d\d):(\d\d)$/.exec(s || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  LC.env = {
    phases: PHASES,
    /* Returns { phase, sunSource } where sunSource is 'live', 'cached' or 'clock-fallback'. */
    compute: function () {
      var w = state, sr = null, ss = null, src = 'clock-fallback';
      if (w.data && (w.status === 'live' || w.status === 'cached')) { sr = toMin(w.data.sunrise); ss = toMin(w.data.sunset); if (sr != null && ss != null) src = w.status; }
      if (sr == null || ss == null) { sr = 6 * 60; ss = 17 * 60 + 30; src = 'clock-fallback'; } /* fixed clock assumption, not real sun times */
      var now = LC.bahrainNow().minutes, phase;
      if (now >= sr - 45 && now < sr + 75) phase = 'dawn';
      else if (now >= sr + 75 && now < ss - 60) phase = 'day';
      else if (now >= ss - 60 && now < ss + 20) phase = 'sunset';
      else if (now >= ss + 20 && now < ss + 100) phase = 'evening';
      else phase = 'night';
      return { phase: phase, sunSource: src };
    },
    current: function () {
      var mode = LC.store.get('env.mode', 'auto');
      if (PHASES.indexOf(mode) >= 0) return { phase: mode, sunSource: 'manual', manual: true };
      return LC.env.compute();
    },
    setMode: function (m) { LC.store.set('env.mode', m); LC.emit('env', LC.env.current()); }
  };
})(window.LC = window.LC || {});
