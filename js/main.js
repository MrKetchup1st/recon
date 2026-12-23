/* RECON — boot. */
(function (global) {
  'use strict';
  const R = global.Recon;
  if (!R || !R.ui) {
    console.error('RECON failed to load its modules.');
    return;
  }
  function boot() {
    try {
      R.ui.init();
    } catch (err) {
      console.error('RECON failed to start:', err);
      const app = document.getElementById('app');
      if (app) {
        app.innerHTML = '<div class="run-body"><section class="panel" style="padding:24px;margin-top:40px"><h2>RECON could not start</h2><p class="fineprint" style="margin-top:10px">Reload the page. If it keeps happening, clear this site&rsquo;s local storage and try again.</p></section></div>';
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : globalThis);
