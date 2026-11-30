/*
 * Blood Pressure — local storage.
 */
(function () {
  "use strict";

  var KEY_READINGS = "bp.readings";
  var KEY_SETTINGS = "bp.settings";
  var KEY_THEME = "ssc.pref_key_night_mode";
  var KEY_LAST_BACKUP = "seclusa-bp-last-backup";

  var memory = Object.create(null);

  function backing() {
    try {
      var ls = window.localStorage;
      var probe = "__bp_probe__";
      ls.setItem(probe, "1");
      ls.removeItem(probe);
      return ls;
    } catch (err) {
      return null;
    }
  }

  var store = backing();

  function readRaw(key) {
    try {
      if (store) return store.getItem(key);
      return key in memory ? memory[key] : null;
    } catch (err) {
      return key in memory ? memory[key] : null;
    }
  }

  function writeRaw(key, value) {
    if (store) {
      try {
        store.setItem(key, value);
        return true;
      } catch (err) {
        return false;
      }
    }
    memory[key] = value;
    return true;
  }

  function removeRaw(key) {
    try {
      if (store) store.removeItem(key);
    } catch (err) { }
    delete memory[key];
  }

  var notice = "";

  function note(message) {
    if (!notice && message) notice = message;
  }

  function takeNotice() {
    var message = notice;
    notice = "";
    return message;
  }

  function readJSON(key, fallback) {
    var raw = readRaw(key);
    if (raw === null || raw === "") return fallback;
    try {
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (err) {
      if (key === KEY_READINGS && raw) {
        try {
          if (store) store.setItem(KEY_READINGS + ".bad", raw);
        } catch (e) { }
        note("Saved readings could not be read. An unreadable copy is still on this device.");
      }
      removeRaw(key);
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      return writeRaw(key, JSON.stringify(value));
    } catch (err) {
      return false;
    }
  }

  function getSettings() {
    var stored = readJSON(KEY_SETTINGS, {});
    if (!stored || typeof stored !== "object") stored = {};
    return {
      theme: stored.theme === "light" ? "light" : "dark"
    };
  }

  function setSettings(patch) {
    var next = getSettings();
    for (var k in patch) {
      if (Object.prototype.hasOwnProperty.call(patch, k)) next[k] = patch[k];
    }
    writeJSON(KEY_SETTINGS, next);
    return next;
  }

  function getTheme() {
    try {
      var v = window.localStorage.getItem(KEY_THEME);
      if (v === "light" || v === "dark") return v;
    } catch (err) { }
    return getSettings().theme;
  }

  function setTheme(theme) {
    var value = theme === "light" ? "light" : "dark";
    setSettings({ theme: value });
    try {
      window.localStorage.setItem(KEY_THEME, value);
    } catch (err) {
      writeRaw(KEY_THEME, value);
    }
    return value;
  }

  var MAX_READINGS = 5000;
  var MAX_NOTE = 120;
  var MAX_FUTURE_MS = 24 * 60 * 60 * 1000;

  function isFuture(ts) {
    return ts > Date.now() + MAX_FUTURE_MS;
  }

  function cleanNote(value) {
    return String(value == null ? "" : value)
      .replace(/[\r\n\t\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, " ")
      .slice(0, MAX_NOTE);
  }

  function readingSig(r) {
    return r.ts + "|" + r.systolic + "|" + r.diastolic + "|" +
      (r.pulse == null ? "" : r.pulse) + "|" + (r.note || "");
  }

  function mintId(ts) {
    return "r" + ts + "-" + Math.random().toString(36).slice(2, 8);
  }

  function uniqueId(preferred, taken, ts) {
    var id = preferred && !taken[preferred] ? preferred : mintId(ts);
    while (taken[id]) id = mintId(ts);
    taken[id] = true;
    return id;
  }

  function cleanReading(r) {
    if (!r || typeof r !== "object") return null;
    var sys = Number(r.systolic);
    var dia = Number(r.diastolic);
    if (!isFinite(sys) || !isFinite(dia)) return null;
    if (Math.round(sys) !== sys || Math.round(dia) !== dia) return null;
    if (sys < 40 || sys > 300) return null;
    if (dia < 20 || dia > 200) return null;
    if (dia >= sys) return null;
    var pulse = r.pulse == null || r.pulse === "" ? null : Number(r.pulse);
    if (pulse !== null && (!isFinite(pulse) || Math.round(pulse) !== pulse || pulse < 20 || pulse > 250)) return null;
    var ts = Number(r.ts);
    if (!isFinite(ts) || ts <= 0) return null;
    var id = String(r.id || "");
    if (/[^\w-]/.test(id)) id = "";
    id = id.slice(0, 64);
    return {
      id: id,
      systolic: sys,
      diastolic: dia,
      pulse: pulse,
      ts: ts,
      note: cleanNote(r.note)
    };
  }

  function stableId(preferred, taken, ts, index) {
    var id = preferred;
    var n = 0;
    while (!id || taken[id]) {
      id = "r" + ts + "-" + index + "-" + n;
      n++;
    }
    taken[id] = true;
    return id;
  }

  function getReadings() {
    var value = readJSON(KEY_READINGS, []);
    if (!Array.isArray(value)) return [];
    var out = [];
    var taken = Object.create(null);
    var changed = false;
    var droppedAhead = 0;
    for (var i = 0; i < value.length; i++) {
      var c = cleanReading(value[i]);
      if (!c) {
        changed = true;
        continue;
      }
      if (isFuture(c.ts)) {
        changed = true;
        droppedAhead++;
        continue;
      }
      var nextId = stableId(c.id, taken, c.ts, i);
      if (nextId !== c.id) changed = true;
      c.id = nextId;
      out.push(c);
    }
    out.sort(function (a, b) { return b.ts - a.ts; });
    if (out.length > MAX_READINGS) {
      out = out.slice(0, MAX_READINGS);
      changed = true;
    }
    if (droppedAhead) {
      note(droppedAhead === 1
        ? "A reading dated too far ahead was removed."
        : droppedAhead + " readings dated too far ahead were removed.");
    }
    if (changed && !writeJSON(KEY_READINGS, out)) {
      // Disk rejected the repair — show only rows that already match storage shape.
      var safe = [];
      var seen = Object.create(null);
      for (var j = 0; j < value.length; j++) {
        var row = cleanReading(value[j]);
        if (!row || isFuture(row.ts) || !row.id || seen[row.id]) continue;
        seen[row.id] = true;
        safe.push(row);
      }
      safe.sort(function (a, b) { return b.ts - a.ts; });
      return safe.slice(0, MAX_READINGS);
    }
    return out;
  }

  function setReadings(value) {
    var list = Array.isArray(value) ? value : [];
    var cleaned = [];
    var taken = Object.create(null);
    for (var i = 0; i < list.length; i++) {
      var c = cleanReading(list[i]);
      if (!c || isFuture(c.ts)) continue;
      c.id = uniqueId(c.id, taken, c.ts);
      cleaned.push(c);
    }
    cleaned.sort(function (a, b) { return b.ts - a.ts; });
    if (cleaned.length > MAX_READINGS) cleaned = cleaned.slice(0, MAX_READINGS);
    if (!writeJSON(KEY_READINGS, cleaned)) return null;
    return cleaned;
  }

  function addReading(input) {
    var c = cleanReading(input);
    if (!c) return { added: false };
    if (isFuture(c.ts)) return { added: false, future: true };
    var list = getReadings();
    var taken = Object.create(null);
    var sig = readingSig(c);
    for (var i = 0; i < list.length; i++) {
      taken[list[i].id] = true;
      if (readingSig(list[i]) === sig) {
        return { added: false, duplicate: true };
      }
    }
    c.id = uniqueId(c.id, taken, c.ts);
    list.push(c);
    list.sort(function (a, b) { return b.ts - a.ts; });
    if (list.length > MAX_READINGS) {
      var kept = list.slice(0, MAX_READINGS);
      var keptNew = false;
      for (var k = 0; k < kept.length; k++) {
        if (kept[k].id === c.id) keptNew = true;
      }
      if (!keptNew) return { added: false, full: true };
      list = kept;
    }
    if (!writeJSON(KEY_READINGS, list)) return { added: false };
    return { added: true, reading: c };
  }

  function removeReading(id) {
    var list = getReadings();
    var next = list.filter(function (r) { return r.id !== id; });
    if (next.length === list.length) return false;
    if (!writeJSON(KEY_READINGS, next)) return false;
    return true;
  }

  function exportReadings() {
    return getReadings().slice();
  }

  function importReadings(value) {
    var incoming = Array.isArray(value) ? value : (value && Array.isArray(value.readings) ? value.readings : []);
    var list = getReadings();
    var ids = Object.create(null);
    var sigs = Object.create(null);
    for (var i = 0; i < list.length; i++) {
      ids[list[i].id] = true;
      sigs[readingSig(list[i])] = true;
    }
    var fresh = [];
    var skipped = 0;
    for (var j = 0; j < incoming.length; j++) {
      var c = cleanReading(incoming[j]);
      if (!c || isFuture(c.ts)) { skipped++; continue; }
      var sig = readingSig(c);
      if (sigs[sig]) { skipped++; continue; }
      c.id = uniqueId(ids[c.id] ? "" : c.id, ids, c.ts);
      fresh.push(c);
      sigs[sig] = true;
    }
    if (!fresh.length) return { added: 0, skipped: skipped, full: false };
    var room = MAX_READINGS - list.length;
    if (room <= 0) return { added: 0, skipped: skipped + fresh.length, full: true };
    fresh.sort(function (a, b) { return b.ts - a.ts; });
    var overflow = 0;
    if (fresh.length > room) {
      overflow = fresh.length - room;
      fresh = fresh.slice(0, room);
    }
    var next = list.concat(fresh).sort(function (a, b) { return b.ts - a.ts; });
    if (!writeJSON(KEY_READINGS, next)) {
      return { added: 0, skipped: skipped + fresh.length + overflow, full: overflow > 0, saved: false };
    }
    return { added: fresh.length, skipped: skipped + overflow, full: overflow > 0 };
  }

  function clearAll() {
    removeRaw(KEY_READINGS);
    removeRaw(KEY_SETTINGS);
    removeRaw(KEY_LAST_BACKUP);
  }

  window.Store = {
    getReadings: getReadings,
    setReadings: setReadings,
    isFuture: isFuture,
    addReading: addReading,
    removeReading: removeReading,
    exportReadings: exportReadings,
    importReadings: importReadings,
    getSettings: getSettings,
    setSettings: setSettings,
    getTheme: getTheme,
    setTheme: setTheme,
    takeNotice: takeNotice,
    clearAll: clearAll,
    isPersistent: function () { return !!store; }
  };
})();