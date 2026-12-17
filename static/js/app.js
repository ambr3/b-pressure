(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  function toast(message) {
    var node = $("toast");
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(function () { node.hidden = true; }, 2400);
  }

  var openSheetId = null;
  var SHEET_FOCUS = {
    "sheet-menu": "btn-menu",
    "sheet-theme": "btn-menu",
    "sheet-backup": "btn-menu",
    "sheet-about": "btn-menu"
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function sheetControls(sheet) {
    var nodes = sheet.querySelectorAll("button, input, select, textarea, a[href], label");
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].disabled || nodes[i].hidden) continue;
      list.push(nodes[i]);
    }
    return list;
  }

  function syncThemeChrome() {
    if (window.Theme && window.Theme.paintModeChrome) window.Theme.paintModeChrome();
    if (window.Theme && window.Theme.paintBackground) window.Theme.paintBackground();
  }

  function modalOpen() {
    var dlg = $("dlg-password");
    var ready = $("dlg-ready");
    return !!((dlg && dlg.open) || (ready && ready.open));
  }

  function parkSheet(park) {
    if (!openSheetId) return;
    var sheet = $(openSheetId);
    if (!sheet) return;
    sheet.inert = !!park;
    sheet.setAttribute("aria-modal", park ? "false" : "true");
  }

  function showSheet(id) {
    closeSheet({ returnFocus: false });
    openSheetId = id;
    var scrim = $("scrim");
    var sheet = $(id);
    if (scrim) scrim.classList.add("open");
    if (sheet) {
      sheet.inert = false;
      sheet.classList.add("open");
      sheet.setAttribute("aria-hidden", "false");
      sheet.setAttribute("aria-modal", "true");
      if (id === "sheet-theme") syncThemeChrome();
      var focus = sheet.querySelector("button, input, select, textarea, a[href]");
      if (focus) focus.focus();
    }
    var menuBtn = $("btn-menu");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", id === "sheet-menu" ? "true" : "false");
  }

  function closeSheet(opts) {
    var was = openSheetId;
    if (openSheetId) {
      var sheet = $(openSheetId);
      if (sheet) {
        sheet.classList.remove("open");
        sheet.inert = true;
        sheet.setAttribute("aria-hidden", "true");
        sheet.setAttribute("aria-modal", "false");
      }
    }
    openSheetId = null;
    var scrim = $("scrim");
    if (scrim) scrim.classList.remove("open");
    var menuBtn = $("btn-menu");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
    if (was && (!opts || opts.returnFocus !== false)) {
      var button = $(SHEET_FOCUS[was] || "");
      if (button) button.focus();
    }
  }

  function fmtNum(n) {
    if (n === null || n === undefined) return "—";
    return String(n);
  }

  function avgRow(label, value, sub) {
    var row = el("div", "avg-row");
    row.appendChild(el("span", "avg-label", label));
    row.appendChild(el("span", "avg-value", value));
    if (sub) row.appendChild(el("span", "avg-sub", sub));
    return row;
  }

  function renderAverage() {
    var mount = $("average");
    if (!mount) return;
    var readings = window.Store.getReadings();
    var avg = window.BP.average(readings);
    mount.replaceChildren();
    if (!avg) {
      mount.appendChild(el("p", "muted nomargin", "No readings yet."));
      return;
    }
    mount.appendChild(avgRow("Systolic", fmtNum(avg.systolic) + " mmHg", avg.minSystolic + "–" + avg.maxSystolic));
    mount.appendChild(avgRow("Diastolic", fmtNum(avg.diastolic) + " mmHg", avg.minDiastolic + "–" + avg.maxDiastolic));
    if (avg.pulse !== null) {
      mount.appendChild(avgRow("Pulse", fmtNum(avg.pulse) + " bpm", "(" + avg.pulseCount + " of " + avg.count + ")"));
    }
    mount.appendChild(el("div", "avg-foot", "Across " + avg.count + " reading" + (avg.count === 1 ? "" : "s")));
  }

  function renderList() {
    var list = $("reading-list");
    var empty = $("empty");
    if (!list) return;
    var readings = window.Store.getReadings();
    list.replaceChildren();
    if (readings.length === 0) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    readings.forEach(function (r) {
      var li = el("li", "reading");
      var main = el("div", "reading-main");
      main.appendChild(el("span", "reading-values", r.systolic + "/" + r.diastolic));
      main.appendChild(el("span", "reading-pulse", r.pulse != null ? " · " + r.pulse + " bpm" : ""));
      li.appendChild(main);
      li.appendChild(el("div", "reading-meta", window.BP.formatWhen(r.ts)));
      if (r.note) li.appendChild(el("div", "reading-note", r.note));
      var btn = el("button", "reading-delete", "×");
      btn.type = "button";
      btn.setAttribute("data-id", r.id);
      btn.setAttribute("aria-label", "Delete reading");
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function renderAll() {
    renderAverage();
    renderList();
    var status = $("status");
    var message = window.Store.takeNotice && window.Store.takeNotice();
    if (status && message && window.Store.isPersistent()) {
      status.textContent = message;
      status.classList.add("warn");
    }
  }

  var SPLASH_MIN_MS = 1800;

  // Keeps the start-up screen up for SPLASH_MIN_MS from page start so the
  // animation can play, then eases it away. Reduced motion skips both.
  function hideSplash() {
    var splash = $("splash");
    if (!splash) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var wait = reduce ? 0 : Math.max(0, SPLASH_MIN_MS - Math.round(performance.now()));
    window.setTimeout(function () {
      var gone = function () { splash.hidden = true; };
      if (reduce) { gone(); return; }
      splash.classList.add("leaving");
      splash.addEventListener("animationend", function (e) { if (e.target === splash) gone(); });
      window.setTimeout(gone, 700);
    }, wait);
  }

  function boot() {
    window.Theme.apply(window.Theme.current());
    syncThemeChrome();

    var status = $("status");
    if (status && !window.Store.isPersistent()) {
      status.textContent = "Storage is blocked, so this session will not be remembered.";
    }

    var scrim = $("scrim");
    if (scrim) scrim.addEventListener("click", closeSheet);
    var menuBtn = $("btn-menu");
    if (menuBtn) menuBtn.addEventListener("click", function () { showSheet("sheet-menu"); });
    var aboutBtn = $("nav-about");
    if (aboutBtn) aboutBtn.addEventListener("click", function () { showSheet("sheet-about"); });
    var themeBtn = $("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () { showSheet("sheet-theme"); });
    }
    var themeChips = document.querySelectorAll("[data-theme-opt]");
    themeChips.forEach(function (chip, index) {
      chip.addEventListener("click", function () {
        var mode = chip.getAttribute("data-theme-opt");
        if (mode !== "light" && mode !== "dark") return;
        window.Theme.set(mode);
        syncThemeChrome();
      });
      chip.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
        e.preventDefault();
        var next = index;
        if (e.key === "ArrowLeft") next = (index - 1 + themeChips.length) % themeChips.length;
        else if (e.key === "ArrowRight") next = (index + 1) % themeChips.length;
        else if (e.key === "Home") next = 0;
        else next = themeChips.length - 1;
        themeChips[next].focus();
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (modalOpen()) return;
        closeSheet();
        return;
      }
      if (e.key !== "Tab" || !openSheetId || modalOpen()) return;
      var sheet = $(openSheetId);
      if (!sheet) return;
      var list = sheetControls(sheet);
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      var active = document.activeElement;
      if (e.shiftKey && (active === first || !sheet.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !sheet.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    });
    window.addEventListener("storage", function (e) {
      if (!e.key || e.key === "bp.readings" || e.key === "bp.settings") {
        renderAll();
        if (e.key === "bp.readings") toast("Readings were updated in another tab.");
      }
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") renderAll();
    });

    // default "when" to now
    var whenInput = $("f-when");
    if (whenInput && !whenInput.value) {
      whenInput.value = window.BP.toLocalInput(Date.now());
    }

    var form = $("reading-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var sys = $("f-sys").value;
        var dia = $("f-dia").value;
        var pulse = $("f-pulse").value;
        var when = window.BP.fromLocalInput($("f-when").value);
        var note = $("f-note").value;
        var v = window.BP.validate({ systolic: sys, diastolic: dia, pulse: pulse });
        if (!v.ok) {
          toast("Check: " + v.errors.join(", "));
          return;
        }
        if (when != null && window.Store.isFuture(when)) {
          toast("Check: when");
          return;
        }
        var result = window.Store.addReading({
          systolic: v.systolic,
          diastolic: v.diastolic,
          pulse: v.pulse,
          ts: when != null ? when : Date.now(),
          note: note
        });
        if (!result.added) {
          if (result.full) toast("The log is full. This reading is older than the ones already kept.");
          else toast(result.duplicate ? "Already recorded." : "Could not save.");
          return;
        }
        toast("Reading added.");
        form.reset();
        if (whenInput) whenInput.value = window.BP.toLocalInput(Date.now());
        renderAll();
      });
    }

    var list = $("reading-list");
    if (list) {
      list.addEventListener("click", function (e) {
        var target = e.target;
        if (!target || !target.classList || !target.classList.contains("reading-delete")) return;
        var id = target.getAttribute("data-id");
        if (!id) return;
        if (window.Store.removeReading(id)) {
          toast("Deleted.");
          renderAll();
        } else {
          toast("Could not delete.");
        }
      });
    }

    var clearBtn = $("btn-clear");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (!window.confirm("Delete all readings? This cannot be undone.")) return;
        window.Store.clearAll();
        refreshBackupMeta();
        if (form) form.reset();
        if (whenInput) whenInput.value = window.BP.toLocalInput(Date.now());
        toast("All data cleared.");
        closeSheet();
        renderAll();
      });
    }

    var LAST_KEY = "seclusa-bp-last-backup";
    var SB = window.SeclusaBackup;

    function refreshBackupMeta() {
      var label = $("bu-last");
      var nag = $("bu-nag");
      if (!SB) return;
      if (label) label.textContent = SB.lastBackupLabel(LAST_KEY);
      if (nag) {
        var text = SB.lastBackupNagText(LAST_KEY);
        nag.textContent = text;
        nag.hidden = !text;
      }
    }

    function markBackupDone() {
      if (SB) SB.lastBackupMark(LAST_KEY);
      refreshBackupMeta();
    }

    var backupBtn = $("nav-backup");
    if (backupBtn) {
      backupBtn.addEventListener("click", function () {
        refreshBackupMeta();
        showSheet("sheet-backup");
      });
    }

    function promptPassword(title, body, okLabel) {
      return new Promise(function (resolve) {
        var dlg = $("dlg-password");
        if (!dlg) {
          resolve(window.prompt(title + "\n\n" + body) || null);
          return;
        }
        $("pw-title").textContent = title;
        $("pw-text").textContent = body;
        var input = $("pw-input");
        input.value = "";
        $("pw-ok").textContent = okLabel;
        var settled = false;
        function cleanup() {
          dlg.removeEventListener("cancel", onCancel);
          dlg.removeEventListener("close", onClose);
          $("pw-ok").onclick = null;
          $("pw-cancel").onclick = null;
          input.onkeydown = null;
        }
        function done(v) {
          if (settled) return;
          settled = true;
          input.value = "";
          cleanup();
          parkSheet(false);
          if (dlg.open) dlg.close();
          resolve(v);
        }
        function onCancel() { done(null); }
        function onClose() { if (!dlg.open) done(null); }
        dlg.addEventListener("cancel", onCancel);
        dlg.addEventListener("close", onClose);
        $("pw-ok").onclick = function () { done(input.value); };
        $("pw-cancel").onclick = function () { done(null); };
        input.onkeydown = function (e) {
          if (e.key === "Enter") {
            e.preventDefault();
            done(input.value);
          }
        };
        if (dlg.open) dlg.close();
        parkSheet(true);
        dlg.showModal();
        setTimeout(function () { input.focus(); }, 50);
      });
    }

    async function promptNewPassword() {
      var first = await promptPassword(
        "Set a password",
        "The export is encrypted with this password. There is no way to recover the readings without it.",
        "Encrypt and export"
      );
      if (!first) return null;
      var second = await promptPassword(
        "Confirm password",
        "The export is encrypted with this password. There is no way to recover the readings without it.",
        "Encrypt and export"
      );
      if (second === null) return null;
      if (first !== second) {
        toast("Passwords do not match");
        return null;
      }
      var minLen = (SB && SB.MIN_PASSWORD_LENGTH) || 8;
      if (first.length < minLen) {
        toast("Use at least " + minLen + " characters.");
        return null;
      }
      return first;
    }

    function buildBackup() {
      var readings = window.Store.exportReadings();
      return {
        format: "bp-backup",
        version: 1,
        exported: new Date().toISOString(),
        readings: readings
      };
    }

    async function preparePayload(encrypted) {
      var data = buildBackup();
      var text = JSON.stringify(data, null, 2);
      var stamp = SB && SB.backupDateStamp ? SB.backupDateStamp() : new Date().toISOString().slice(0, 10);
      var name = "bp-backup-" + stamp + ".json";
      var type = "application/json";
      if (encrypted) {
        if (!SB || !SB.cryptoBox || !SB.cryptoBox.supported) {
          toast("Encryption is unavailable in this browser.");
          return null;
        }
        var password = await promptNewPassword();
        if (!password) return null;
        try {
          toast("Encrypting…");
          var box = await SB.cryptoBox.encrypt(text, password);
          text = JSON.stringify(box, null, 2);
          name = "bp-backup-" + stamp + ".enc.json";
          type = "application/octet-stream";
        } catch (err) {
          toast(err && err.message ? err.message : "Backup failed.");
          return null;
        }
      }
      return { text: text, name: name, type: type, encrypted: !!encrypted, count: data.readings.length };
    }

    var backupBusy = false;

    function promptReady(prepared, prefer) {
      return new Promise(function (resolve) {
        var dlg = $("dlg-ready");
        if (!dlg || !SB) {
          resolve(prefer === "save" ? "save" : "share");
          return;
        }
        $("ready-text").textContent = "This backup is encrypted. Share or save it now. Closing this throws the file away.";
        var shareBtn = $("ready-share");
        var saveBtn = $("ready-save");
        var canShare = typeof navigator.share === "function";
        if (shareBtn) shareBtn.hidden = !canShare;
        var settled = false;
        function cleanup() {
          dlg.removeEventListener("cancel", onCancel);
          dlg.removeEventListener("close", onClose);
          if (shareBtn) shareBtn.onclick = null;
          if (saveBtn) saveBtn.onclick = null;
          $("ready-cancel").onclick = null;
        }
        function finish(value) {
          if (settled) return;
          settled = true;
          cleanup();
          parkSheet(false);
          if (dlg.open) dlg.close();
          resolve(value);
        }
        function onCancel() { finish(null); }
        function onClose() { if (!dlg.open) finish(null); }
        dlg.addEventListener("cancel", onCancel);
        dlg.addEventListener("close", onClose);
        if (shareBtn) {
          shareBtn.onclick = async function () {
            var file = new File([prepared.text], prepared.name, { type: prepared.type });
            var result = await SB.shareFile(file);
            if (result === "shared") finish("shared");
            else if (result !== "abort") toast("Sharing isn’t available. Tap Save.");
          };
        }
        if (saveBtn) {
          saveBtn.onclick = async function () {
            var blob = new Blob([prepared.text], { type: prepared.type || "application/json" });
            var how = await SB.saveBlob(blob, prepared.name);
            if (how) finish(how);
          };
        }
        $("ready-cancel").onclick = function () { finish(null); };
        parkSheet(true);
        dlg.showModal();
        var focus = prefer === "save" || !canShare ? saveBtn : shareBtn;
        if (focus) focus.focus();
      });
    }

    function toastSaved(prepared, how) {
      markBackupDone();
      var encrypted = prepared.encrypted;
      if (how === "shared") {
        toast(encrypted ? "Encrypted backup shared." : "Backup shared (" + prepared.count + ").");
      } else if (how === "picker") {
        toast(encrypted ? "Encrypted backup saved." : "Backup saved (" + prepared.count + ").");
      } else {
        toast(encrypted ? "Encrypted backup downloaded." : "Backup downloaded (" + prepared.count + ").");
      }
    }

    async function shareBackup(encrypted) {
      if (backupBusy) return;
      if (!SB) {
        toast("Sharing isn’t available here. Use Save / Download instead.");
        return;
      }
      backupBusy = true;
      try {
        var prepared = await preparePayload(encrypted);
        if (!prepared) return;
        if (prepared.encrypted) {
          var outcome = await promptReady(prepared, "share");
          if (outcome) toastSaved(prepared, outcome);
          return;
        }
        var file = new File([prepared.text], prepared.name, { type: prepared.type });
        var result = await SB.shareFile(file);
        if (result === "shared") {
          toastSaved(prepared, "shared");
          return;
        }
        if (result === "abort") return;
        toast("Sharing isn’t available here. Use Save / Download instead.");
      } finally {
        backupBusy = false;
      }
    }

    async function saveBackup(encrypted) {
      if (backupBusy) return;
      if (!SB) {
        toast("Backup helpers failed to load.");
        return;
      }
      backupBusy = true;
      try {
        var prepared = await preparePayload(encrypted);
        if (!prepared) return;
        if (prepared.encrypted) {
          var outcome = await promptReady(prepared, "save");
          if (outcome) toastSaved(prepared, outcome);
          return;
        }
        var blob = new Blob([prepared.text], { type: prepared.type || "application/json" });
        var how = await SB.saveBlob(blob, prepared.name);
        if (how === null) return;
        toastSaved(prepared, how);
      } finally {
        backupBusy = false;
      }
    }

    function printStamp() {
      return SB && SB.backupDateStamp ? SB.backupDateStamp() : new Date().toISOString().slice(0, 10);
    }

    async function savePrintBlob(blob, name, types) {
      if (!SB) {
        toast("Backup helpers failed to load.");
        return null;
      }
      return SB.saveBlob(blob, name, types);
    }

    async function downloadPrintText() {
      if (backupBusy) return;
      backupBusy = true;
      try {
        var readings = window.Store.exportReadings();
        if (!readings.length) {
          toast("No readings to print.");
          return;
        }
        var text = window.BP.formatPrintText(readings);
        var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        var name = "bp-readings-" + printStamp() + ".txt";
        var how = await savePrintBlob(blob, name, [{
          description: "Text",
          accept: { "text/plain": [".txt"] }
        }]);
        if (how === null) return;
        toast(how === "picker" ? "Printable text saved." : "Printable text downloaded.");
      } finally {
        backupBusy = false;
      }
    }

    function canvasToBlob(canvas) {
      return new Promise(function (resolve) {
        if (canvas.toBlob) {
          canvas.toBlob(function (blob) { resolve(blob || null); }, "image/png");
          return;
        }
        try {
          var data = canvas.toDataURL("image/png");
          var parts = data.split(",");
          var bin = atob(parts[1] || "");
          var bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          resolve(new Blob([bytes], { type: "image/png" }));
        } catch (err) {
          resolve(null);
        }
      });
    }

    function renderPrintPage(lines, pageIndex, pageCount) {
      var padX = 36;
      var padY = 40;
      var lineH = 22;
      var width = 900;
      var height = Math.min(4000, padY * 2 + lineH * lines.length + (pageCount > 1 ? lineH : 0));
      var canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      var ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#111111";
      ctx.font = "15px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      ctx.textBaseline = "top";
      var y = padY;
      if (pageCount > 1) {
        ctx.fillText("Page " + (pageIndex + 1) + " of " + pageCount, padX, y);
        y += lineH;
      }
      var maxW = width - padX * 2;
      for (var i = 0; i < lines.length; i++) {
        var text = String(lines[i] == null ? "" : lines[i]);
        if (ctx.measureText(text).width > maxW) {
          while (text.length > 1 && ctx.measureText(text + "…").width > maxW) {
            text = text.slice(0, -1);
          }
          text = text + "…";
        }
        ctx.fillText(text, padX, y);
        y += lineH;
      }
      return canvas;
    }

    async function downloadPrintImage() {
      if (backupBusy) return;
      backupBusy = true;
      try {
        var readings = window.Store.exportReadings();
        if (!readings.length) {
          toast("No readings to print.");
          return;
        }
        var allLines = window.BP.formatPrintLines(readings);
        var header = allLines.slice(0, 6);
        var body = allLines.slice(6);
        var maxBody = 160;
        var pages = [];
        if (!body.length) {
          pages.push(header);
        } else {
          for (var start = 0; start < body.length; start += maxBody) {
            pages.push(header.concat(body.slice(start, start + maxBody)));
          }
        }
        var stamp = printStamp();
        var saved = 0;
        var viaPicker = false;
        for (var p = 0; p < pages.length; p++) {
          var canvas = renderPrintPage(pages[p], p, pages.length);
          if (!canvas) {
            toast(saved
              ? saved + (saved === 1 ? " page saved. " : " pages saved. ") + "Could not draw the next one."
              : "Could not draw the image.");
            return;
          }
          var blob = await canvasToBlob(canvas);
          if (!blob) {
            toast(saved
              ? saved + (saved === 1 ? " page saved. " : " pages saved. ") + "Could not create the next one."
              : "Could not create the image.");
            return;
          }
          var name = pages.length === 1
            ? "bp-readings-" + stamp + ".png"
            : "bp-readings-" + stamp + "-p" + (p + 1) + ".png";
          var how = await savePrintBlob(blob, name, [{
            description: "PNG image",
            accept: { "image/png": [".png"] }
          }]);
          if (how === null) {
            if (saved) toast(saved + (saved === 1 ? " page saved. The rest was cancelled." : " pages saved. The rest was cancelled."));
            return;
          }
          saved++;
          if (how === "picker") viaPicker = true;
        }
        toast(viaPicker
          ? (saved === 1 ? "Printable image saved." : "Printable images saved (" + saved + " pages).")
          : (saved === 1 ? "Printable image downloaded." : "Printable images downloaded (" + saved + " pages)."));
      } finally {
        backupBusy = false;
      }
    }

    refreshBackupMeta();
    var encOk = !!(SB && SB.cryptoBox && SB.cryptoBox.supported);
    var shareBtn = $("btn-share");
    var exportBtn = $("btn-export");
    var shareEncBtn = $("btn-share-enc");
    var exportEncBtn = $("btn-export-enc");
    var printTxtBtn = $("btn-print-txt");
    var printImgBtn = $("btn-print-img");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        shareBackup(false).catch(function () { toast("Backup failed."); });
      });
    }
    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        saveBackup(false).catch(function () { toast("Backup failed."); });
      });
    }
    if (shareEncBtn) {
      shareEncBtn.hidden = !encOk;
      shareEncBtn.addEventListener("click", function () {
        shareBackup(true).catch(function () { toast("Backup failed."); });
      });
    }
    if (exportEncBtn) {
      exportEncBtn.hidden = !encOk;
      exportEncBtn.addEventListener("click", function () {
        saveBackup(true).catch(function () { toast("Backup failed."); });
      });
    }
    if (printTxtBtn) {
      printTxtBtn.addEventListener("click", function () {
        downloadPrintText().catch(function () { toast("Could not save the printable text."); });
      });
    }
    if (printImgBtn) {
      printImgBtn.addEventListener("click", function () {
        downloadPrintImage().catch(function () { toast("Could not save the printable image."); });
      });
    }

    var importInput = $("f-import");
    var importSerial = 0;
    if (importInput) {
      importInput.addEventListener("change", function () {
        var file = importInput.files && importInput.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
          toast("File too large.");
          importInput.value = "";
          return;
        }
        var serial = ++importSerial;
        var reader = new FileReader();
        reader.onload = async function () {
          if (serial !== importSerial) return;
          var result = { added: 0, skipped: 0 };
          if (typeof reader.result === "string" && reader.result.length > 5 * 1024 * 1024) {
            toast("File too large.");
            importInput.value = "";
            return;
          }
          try {
            var parsed = JSON.parse(reader.result);
            if (SB && SB.isEncryptedContainer(parsed)) {
              var password = await promptPassword(
                "Password required",
                "This file is encrypted. Enter the password it was exported with.",
                "Decrypt and import"
              );
              if (serial !== importSerial) return;
              if (password === null) {
                importInput.value = "";
                return;
              }
              try {
                parsed = JSON.parse(await SB.cryptoBox.decrypt(parsed, password));
              } catch (err) {
                toast(err && err.message ? err.message : "Wrong password, or the file is damaged.");
                importInput.value = "";
                return;
              }
              if (serial !== importSerial) return;
            }
            if (!Array.isArray(parsed) && !(parsed && typeof parsed === "object" && Array.isArray(parsed.readings))) {
              toast("Could not read file.");
              importInput.value = "";
              return;
            }
            result = window.Store.importReadings(parsed);
          } catch (err) {
            toast("Could not read file.");
            importInput.value = "";
            return;
          }
          if (serial !== importSerial) return;
          if (result.saved === false) {
            toast("Could not save.");
          } else if (result.full && result.added === 0) {
            toast("Not imported: already at the 5000-reading limit.");
          } else if (result.full) {
            toast("Imported " + result.added + " (limit reached), skipped " + result.skipped + ".");
          } else {
            toast("Imported " + result.added + ", skipped " + result.skipped + ".");
          }
          renderAll();
          importInput.value = "";
        };
        reader.onerror = function () {
          toast("Could not read file.");
          importInput.value = "";
        };
        reader.readAsText(file);
      });
    }

    renderAll();
    hideSplash();

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      try {
        var swUrl = "./sw.js";
        if (window.trustedTypes && window.trustedTypes.createPolicy) {
          var policy = window.trustedTypes.createPolicy("bp", {
            createScriptURL: function (value) {
              if (value !== "./sw.js") throw new TypeError("refused");
              return value;
            }
          });
          swUrl = policy.createScriptURL("./sw.js");
        }
        navigator.serviceWorker.register(swUrl, { updateViaCache: "none" }).catch(function () {});
      } catch (err) { }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();