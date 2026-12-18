/* Applies the Life OS theme before paint. Workouts stays dark. */
(function () {
  var KEY = 'family-os-theme';
  var root = document.documentElement;

  function bar(theme) {
    return theme === 'light' ? '#F3F6F4' : '#0B0E11';
  }

  function apply(theme, persist) {
    var next = theme === 'light' ? 'light' : 'dark';
    if (root.dataset.app === 'workouts') next = 'dark';
    root.dataset.theme = next;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bar(next));
    var button = document.getElementById('theme-toggle');
    if (button) {
      var light = next === 'light';
      button.setAttribute('aria-pressed', light ? 'true' : 'false');
      button.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    }
    if (persist && root.dataset.app !== 'workouts') {
      try { localStorage.setItem(KEY, next); } catch (error) { /* storage unavailable */ }
    }
    return next;
  }

  var saved = 'dark';
  try { saved = localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (error) { /* storage unavailable */ }
  apply(saved, false);

  document.addEventListener('DOMContentLoaded', function () {
    apply(root.dataset.theme, false);
    var button = document.getElementById('theme-toggle');
    if (!button) return;
    button.addEventListener('click', function () {
      apply(root.dataset.theme === 'light' ? 'dark' : 'light', true);
    });
  });

  window.FamilyOSTheme = {
    apply: function (theme) { return apply(theme, true); }
  };
})();
