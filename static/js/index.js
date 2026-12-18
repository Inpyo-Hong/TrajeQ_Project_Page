window.HELP_IMPROVE_VIDEOJS = false;

(function () {
  'use strict';

  function initNavbar() {
    var burger = document.querySelector('.project-navbar .navbar-burger');
    if (!burger) return;

    var menuId = burger.getAttribute('aria-controls');
    var menu = menuId ? document.getElementById(menuId) : null;
    var nav = burger.closest('.project-navbar');
    if (!menu || !nav) return;

    function setOpen(isOpen) {
      burger.classList.toggle('is-active', isOpen);
      menu.classList.toggle('is-active', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
      burger.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    }

    burger.addEventListener('click', function () {
      setOpen(burger.getAttribute('aria-expanded') !== 'true');
    });

    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('click', function (event) {
      if (!nav.contains(event.target)) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        burger.focus();
      }
    });

    var desktop = window.matchMedia('(min-width: 1024px)');
    function closeAtDesktop(event) {
      if (event.matches) setOpen(false);
    }

    if (typeof desktop.addEventListener === 'function') {
      desktop.addEventListener('change', closeAtDesktop);
    } else if (typeof desktop.addListener === 'function') {
      desktop.addListener(closeAtDesktop);
    }

    setOpen(false);
  }

  function initViewportVideos() {
    var videos = Array.prototype.slice.call(document.querySelectorAll('video[data-autoplay]'));
    if (!videos.length) return;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var inView = new Set();

    function pauseVideo(video) {
      if (!video.paused) video.pause();
    }

    function makeVideoLabel(sourcePath) {
      return sourcePath
        .split('/')
        .pop()
        .replace(/\.[^.]+$/, '')
        .replace(/comparision/gi, 'comparison')
        .replace(/trajeq/gi, 'TrajeQ')
        .replace(/viditq/gi, 'ViDiT-Q')
        .replace(/smoothq/gi, 'SmoothQuant')
        .replace(/quarot/gi, 'QuaRot')
        .replace(/qdit/gi, 'Q-DiT')
        .replace(/minmax/gi, 'MinMax')
        .replace(/fp16/gi, 'FP16')
        .replace(/w(\d+)a(\d+)/gi, 'W$1A$2')
        .replace(/_+/g, ' ')
        .replace(/^comparison\s+/i, '')
        .trim() + ' video';
    }

    function playVideo(video) {
      if (
        reduceMotion.matches ||
        document.visibilityState !== 'visible' ||
        !inView.has(video) ||
        video.dataset.userPaused === 'true' ||
        video.closest('details:not([open])')
      ) return;

      if (video.dataset.loaded !== 'true') {
        video.load();
        video.dataset.loaded = 'true';
      }

      video.muted = true;
      var attempt = video.play();
      if (attempt && typeof attempt['catch'] === 'function') {
        attempt['catch'](function () {
          // Controls remain available when autoplay is blocked by the browser.
        });
      }
    }

    videos.forEach(function (video) {
      var source = video.querySelector('source');
      video.removeAttribute('autoplay');
      video.autoplay = false;
      video.muted = true;
      pauseVideo(video);

      video.addEventListener('pause', function () {
        var pausedByController =
          !inView.has(video) ||
          document.visibilityState !== 'visible' ||
          reduceMotion.matches ||
          video.closest('details:not([open])');

        if (!pausedByController) video.dataset.userPaused = 'true';
      });

      video.addEventListener('play', function () {
        video.dataset.userPaused = 'false';
      });

      if (!video.hasAttribute('aria-label') && source) {
        video.setAttribute('aria-label', makeVideoLabel(source.getAttribute('src')));
      }
    });

    if (!('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target;
        var shouldPlay = entry.isIntersecting && entry.intersectionRatio >= 0.45;

        if (shouldPlay) {
          inView.add(video);
          playVideo(video);
        } else {
          inView['delete'](video);
          pauseVideo(video);
        }
      });
    }, {
      root: null,
      rootMargin: '0px',
      threshold: [0, 0.45]
    });

    videos.forEach(function (video) {
      observer.observe(video);
    });

    document.querySelectorAll('details').forEach(function (details) {
      details.addEventListener('toggle', function () {
        details.querySelectorAll('video').forEach(function (video) {
          if (!details.open) {
            inView['delete'](video);
            pauseVideo(video);
          } else {
            observer.unobserve(video);
            observer.observe(video);
          }
        });
      });
    });

    function syncPlayback() {
      if (reduceMotion.matches || document.visibilityState !== 'visible') {
        videos.forEach(pauseVideo);
      } else {
        inView.forEach(playVideo);
      }
    }

    document.addEventListener('visibilitychange', syncPlayback);
    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', syncPlayback);
    } else if (typeof reduceMotion.addListener === 'function') {
      reduceMotion.addListener(syncPlayback);
    }
  }

  function init() {
    initNavbar();
    initViewportVideos();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
