/* Local persistence with an in-memory fallback, a tiny event bus, and shared helpers. */
(function (LC) {
  'use strict';
  var mem = {}, subs = {};
  LC.store = {
    get: function (k, d) {
      try { var v = localStorage.getItem('lcos.' + k); if (v != null) return JSON.parse(v); } catch (e) {}
      return k in mem ? mem[k] : d;
    },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem('lcos.' + k, JSON.stringify(v)); } catch (e) {} },
    remove: function (k) { delete mem[k]; try { localStorage.removeItem('lcos.' + k); } catch (e) {} }
  };
  LC.on = function (ev, fn) { (subs[ev] = subs[ev] || []).push(fn); };
  LC.emit = function (ev, data) { (subs[ev] || []).forEach(function (fn) { try { fn(data); } catch (e) { console.error(e); } }); };

  /* Wall-clock parts in Asia/Bahrain regardless of the device time zone. */
  LC.bahrainNow = function (date) {
    var d = date || new Date(), out = {};
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bahrain', hour: '2-digit', minute: '2-digit', hour12: false })
        .formatToParts(d).forEach(function (p) { out[p.type] = p.value; });
    } catch (e) { out = { hour: String(d.getHours()), minute: String(d.getMinutes()) }; }
    out.h = parseInt(out.hour, 10) % 24; out.m = parseInt(out.minute, 10);
    out.minutes = out.h * 60 + out.m;
    return out;
  };
  LC.bahrainDate = function (date) {
    return new Date((date ? new Date(date).getTime() : Date.now()) + 3 * 3600000).toISOString().slice(0, 10);
  };
  function loc(lang) { return lang === 'ar' ? 'ar-BH-u-nu-latn' : 'en-GB'; }
  LC.fmtClock = function (ts, lang, withSeconds) {
    if (!ts) return '—';
    var o = { timeZone: 'Asia/Bahrain', hour: '2-digit', minute: '2-digit', hour12: false };
    if (withSeconds) o.second = '2-digit';
    try { return new Intl.DateTimeFormat(loc(lang), o).format(new Date(ts)); } catch (e) { return new Date(ts).toLocaleTimeString(); }
  };
  LC.fmtDate = function (ts, lang, long) {
    try {
      return new Intl.DateTimeFormat(loc(lang), long
        ? { timeZone: 'Asia/Bahrain', weekday: 'long', day: 'numeric', month: 'long' }
        : { timeZone: 'Asia/Bahrain', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ts));
    } catch (e) { return new Date(ts).toDateString(); }
  };
  LC.fmtWeekday = function (ts, lang) {
    try { return new Intl.DateTimeFormat(loc(lang), { timeZone: 'Asia/Bahrain', weekday: 'short' }).format(new Date(ts)); } catch (e) { return ''; }
  };
  LC.fmtNum = function (n, digits) {
    if (n == null || !isFinite(n)) return '—';
    return Number(n).toLocaleString('en-GB', { maximumFractionDigits: digits == null ? 0 : digits, minimumFractionDigits: digits || 0 });
  };
  LC.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
})(window.LC = window.LC || {});
