(function () {
  var fontPreload = document.getElementById('google-fonts-preload');
  if (fontPreload && fontPreload.getAttribute('rel') === 'preload') {
    fontPreload.setAttribute('rel', 'stylesheet');
  }

  var thirdPartyLoaded = false;
  var interactionEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart'];

  function cleanupInteractionListeners() {
    for (var i = 0; i < interactionEvents.length; i++) {
      window.removeEventListener(interactionEvents[i], triggerDeferredScripts);
    }
  }

  function loadThirdPartyScripts() {
    if (thirdPartyLoaded) return;
    thirdPartyLoaded = true;
    cleanupInteractionListeners();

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

    if (!document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
      var adsense = document.createElement('script');
      adsense.async = true;
      adsense.src =
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1411723901337472';
      adsense.crossOrigin = 'anonymous';
      document.body.appendChild(adsense);
    }
  }

  function triggerDeferredScripts() {
    if (thirdPartyLoaded) return;
    if ('requestAnimationFrame' in window) {
      window.requestAnimationFrame(function () {
        window.setTimeout(loadThirdPartyScripts, 0);
      });
    } else {
      window.setTimeout(loadThirdPartyScripts, 0);
    }
  }

  for (var i = 0; i < interactionEvents.length; i++) {
    window.addEventListener(interactionEvents[i], triggerDeferredScripts, {
      passive: true,
      once: true,
    });
  }

  window.addEventListener('load', function () {
    window.setTimeout(function () {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(loadThirdPartyScripts, { timeout: 2500 });
      } else {
        loadThirdPartyScripts();
      }
    }, 3500);
  });
})();
