(function () {
  var fontPreload = document.getElementById('google-fonts-preload');
  if (fontPreload && fontPreload.getAttribute('rel') === 'preload') {
    fontPreload.setAttribute('rel', 'stylesheet');
  }

  function loadDeferredScripts() {
    window.dataLayer = window.dataLayer || [];
    window.gtag =
      window.gtag ||
      function () {
        window.dataLayer.push(arguments);
      };
    window.gtag('js', new Date());

    var gtm = document.createElement('script');
    gtm.async = true;
    gtm.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-WKK282MZ';
    document.body.appendChild(gtm);

    (function (c, l, a, r, i, t, y) {
      c[a] =
        c[a] ||
        function () {
          (c[a].q = c[a].q || []).push(arguments);
        };
      t = l.createElement(r);
      t.async = true;
      t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0];
      if (y && y.parentNode) {
        y.parentNode.insertBefore(t, y);
      } else {
        document.body.appendChild(t);
      }
    })(window, document, 'clarity', 'script', 'zprbeldhrt');
  }

  if ('requestIdleCallback' in window) {
    window.addEventListener('load', function () {
      window.requestIdleCallback(loadDeferredScripts, { timeout: 2500 });
    });
  } else {
    window.addEventListener('load', function () {
      window.setTimeout(loadDeferredScripts, 1200);
    });
  }
})();
