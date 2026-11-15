/*
 * Seclusa Instrument template — theme boot before first paint.
 *
 * Dark = Instrument + orange ruled lines. Light = Dual + white sheet.
 * Default is dark when nothing is stored. Never throw.
 */

(function () {
  var KEY_THEME = "ssc.pref_key_night_mode";

  function readPref() {
    try {
      var v = localStorage.getItem(KEY_THEME);
      return v === "light" || v === "dark" ? v : null;
    } catch (err) {
      return null;
    }
  }

  try {
    var html = document.documentElement;
    var saved = readPref();
    var theme = saved || "dark";
    html.setAttribute("data-theme", theme);
    if (theme === "dark") {
      html.setAttribute("data-bg", "grid");
      html.removeAttribute("data-bg-tone");
    } else {
      html.setAttribute("data-bg", "white");
      html.setAttribute("data-bg-tone", "light");
    }
    try { html.removeAttribute("style"); } catch (err) { /* ignore */ }
  } catch (err) {
    /* Storage blocked. Markup defaults stand. */
  }
})();
