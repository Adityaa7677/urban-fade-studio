/* ============================================================
   URBAN FADE STUDIO — main.js
   F1-themed interactions: preloader start lights, hero entrance,
   custom cursor, nav, speedometer, split titles, scroll reveals,
   horizontal gallery, marquee, counters, tilt.
   Requires: gsap 3.12 + ScrollTrigger (loaded globally via CDN).
   ============================================================ */
(function () {
  'use strict';

  // ---- Guards / environment ---------------------------------
  var hasGsap = typeof window.gsap !== 'undefined';
  var hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  if (hasST) gsap.registerPlugin(ScrollTrigger);

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia('(hover: none)').matches;

  // Heuristic for weaker hardware: few cores or little RAM.
  // On these devices we trim per-frame work rather than kill effects.
  var isLowEnd =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4);
  if (isLowEnd) document.documentElement.classList.add('low-end');

  // ---- Small helpers ----------------------------------------
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  /* ============================================================
     1. PRELOADER — F1 start-lights sequence
     ============================================================ */
  function runPreloader(onDone) {
    var preloader = $('#preloader');
    if (!preloader) { onDone(); return; }

    var lights = $$('.preloader__lights span', preloader);
    var bar = $('#preloaderBar');

    // Reduced motion (or no gsap): skip straight to hiding it.
    if (reducedMotion || !hasGsap) {
      preloader.style.display = 'none';
      onDone();
      return;
    }

    var progress = { value: 0 };
    var litCount = 0;
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      // Make sure all five are lit, then... lights out!
      lights.forEach(function (l) { l.classList.add('on'); });
      setTimeout(function () {
        lights.forEach(function (l) { l.classList.add('out'); });
        setTimeout(function () {
          gsap.to(preloader, {
            yPercent: -100,
            duration: 0.9,
            ease: 'power4.inOut',
            onComplete: function () {
              preloader.style.display = 'none';
              onDone();
            }
          });
        }, 400);
      }, 250);
    }

    gsap.to(progress, {
      value: 100,
      duration: 2,
      ease: 'none',
      onUpdate: function () {
        if (bar) bar.style.width = progress.value + '%';
        // Light up the 5 red lights one by one as the bar fills.
        var shouldBeLit = Math.floor((progress.value / 100) * lights.length);
        while (litCount < shouldBeLit && litCount < lights.length) {
          lights[litCount].classList.add('on');
          litCount++;
        }
      },
      onComplete: finish
    });

    // Safety net: rAF (and gsap's ticker) can stall in background tabs.
    // Never leave a visitor stuck behind the preloader.
    setTimeout(finish, 3500);
  }

  /* ============================================================
     2. HERO ENTRANCE
     ============================================================ */
  var heroWords = $$('.hero__line .word');
  var revealLines = $$('.reveal-line');

  // Pre-hide hero words so they don't flash before the entrance.
  if (hasGsap && !reducedMotion && heroWords.length) {
    gsap.set(heroWords, { yPercent: 110 });
  }

  function playHeroEntrance() {
    if (!hasGsap || reducedMotion) {
      // Just make everything visible.
      revealLines.forEach(function (el) {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }
    if (heroWords.length) {
      gsap.to(heroWords, {
        yPercent: 0,
        duration: 1.2,
        ease: 'power4.out',
        stagger: 0.12
      });
    }
    if (revealLines.length) {
      gsap.to(revealLines, {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.15,
        delay: 0.35
      });
    }
  }

  /* ============================================================
     3. CUSTOM CURSOR
     ============================================================ */
  function initCursor() {
    if (isTouch) return;
    var ring = $('#cursor');
    var dot = $('#cursorDot');
    if (!ring || !dot) return;

    var mouseX = -100, mouseY = -100;
    var ringX = -100, ringY = -100;

    document.addEventListener('mousemove', function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      // Dot is instant.
      dot.style.left = mouseX + 'px';
      dot.style.top = mouseY + 'px';
    });

    // Ring lerps behind for a smooth trailing feel.
    (function tick() {
      ringX = lerp(ringX, mouseX, 0.15);
      ringY = lerp(ringY, mouseY, 0.15);
      ring.style.left = ringX + 'px';
      ring.style.top = ringY + 'px';
      requestAnimationFrame(tick);
    })();

    // Grow the ring over interactive elements.
    $$('[data-hover]').forEach(function (el) {
      el.addEventListener('mouseenter', function () { ring.classList.add('is-hover'); });
      el.addEventListener('mouseleave', function () { ring.classList.remove('is-hover'); });
    });
  }

  /* ============================================================
     4. NAV — scrolled state + burger / mobile menu
     ============================================================ */
  function initNav() {
    var nav = $('#nav');
    var burger = $('#burger');
    var mobileMenu = $('#mobileMenu');

    if (nav) {
      var onScroll = function () {
        nav.classList.toggle('is-scrolled', window.scrollY > 40);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    if (burger && mobileMenu) {
      burger.addEventListener('click', function () {
        burger.classList.toggle('is-open');
        mobileMenu.classList.toggle('is-open');
      });
      // Any link inside the menu closes it.
      $$('a', mobileMenu).forEach(function (link) {
        link.addEventListener('click', function () {
          burger.classList.remove('is-open');
          mobileMenu.classList.remove('is-open');
        });
      });
    }
  }

  /* ============================================================
     5. SPEEDOMETER — 0–320 km/h mapped to page scroll
     ============================================================ */
  function initSpeedometer() {
    var speedNum = $('#speedNum');
    if (!speedNum) return;

    var MAX_SPEED = 320;
    var target = 0;
    var current = 0;
    var rendered = -1;

    function computeTarget() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var progress = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      target = progress * MAX_SPEED;
    }

    window.addEventListener('scroll', computeTarget, { passive: true });
    window.addEventListener('resize', computeTarget);
    computeTarget();

    if (reducedMotion) {
      // No easing — set directly on scroll.
      var direct = function () {
        computeTarget();
        speedNum.textContent = Math.round(target);
      };
      window.addEventListener('scroll', direct, { passive: true });
      direct();
      return;
    }

    // Lerp toward the target so the needle feels analog.
    (function tick() {
      current = lerp(current, target, 0.08);
      var shown = Math.round(current);
      if (shown !== rendered) {
        rendered = shown;
        speedNum.textContent = shown;
      }
      requestAnimationFrame(tick);
    })();
  }

  /* ============================================================
     6. SECTION TITLE SPLIT REVEALS — per-character spans
     ============================================================ */
  function splitTextNodes(el) {
    // Wrap each character of every descendant text node in a
    // <span class="char">, preserving element structure (<em> etc).
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.textContent.split('').forEach(function (ch) {
        if (ch === ' ') {
          frag.appendChild(document.createTextNode(' '));
        } else {
          var span = document.createElement('span');
          span.className = 'char';
          span.textContent = ch;
          frag.appendChild(span);
        }
      });
      node.parentNode.replaceChild(frag, node);
    });

    return $$('.char', el);
  }

  function initTitleReveals() {
    var titles = $$('.section__title.split');
    if (!titles.length) return;

    titles.forEach(function (title) {
      var chars = splitTextNodes(title);
      if (!chars.length) return;

      if (!hasST || reducedMotion) return; // chars stay visible as-is

      gsap.from(chars, {
        yPercent: 120,
        opacity: 0,
        duration: 0.9,
        ease: 'power4.out',
        stagger: 0.02,
        scrollTrigger: {
          trigger: title,
          start: 'top 85%',
          once: true
        }
      });
    });
  }

  /* ============================================================
     7. SCROLL REVEALS — cards, packages, insta cells, crew list
     ============================================================ */
  function initScrollReveals() {
    if (!hasST || reducedMotion) return;

    var groups = ['.service-card', '.pkg', '.insta__cell', '.crew__list li'];

    groups.forEach(function (sel) {
      var items = gsap.utils.toArray(sel);
      if (!items.length) return;

      gsap.set(items, { y: 60, opacity: 0 });

      ScrollTrigger.batch(items, {
        start: 'top 88%',
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            y: 0,
            opacity: 1,
            duration: 1,
            ease: 'power3.out',
            stagger: 0.12,
            overwrite: true
          });
        }
      });
    });
  }

  /* ============================================================
     8. GALLERY — horizontal scrub, pinned section
     ============================================================ */
  function initGallery() {
    if (!hasST || reducedMotion) return;

    var track = $('#galleryTrack');
    var section = $('.gallery');
    if (!track || !section) return;

    function getDistance() {
      return Math.max(0, track.scrollWidth - window.innerWidth);
    }
    if (getDistance() <= 0) return; // track fits — nothing to scrub

    gsap.to(track, {
      x: function () { return -getDistance(); },
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: function () { return '+=' + getDistance(); },
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true
      }
    });
  }

  /* ============================================================
     9. MARQUEE — infinite loop, scroll-reactive speed
     ============================================================ */
  function initMarquee() {
    if (!hasGsap || reducedMotion) return;

    var track = $('#marqueeTrack');
    if (!track) return;

    // Two identical <span>s → -50% loops seamlessly.
    var tween = gsap.to(track, {
      xPercent: -50,
      repeat: -1,
      duration: 20,
      ease: 'none'
    });

    // Nudge the speed with scroll velocity for a bit of life.
    if (hasST) {
      var proxy = { skew: 0 };
      ScrollTrigger.create({
        onUpdate: function (self) {
          var v = clamp(self.getVelocity() / 1000, -3, 3);
          if (Math.abs(v) > 0.2) {
            gsap.to(tween, {
              timeScale: 1 + v,
              duration: 0.3,
              overwrite: true,
              onComplete: function () {
                gsap.to(tween, { timeScale: 1, duration: 1 });
              }
            });
          }
        }
      });
    }
  }

  /* ============================================================
     10. COUNTER STATS — animate data-count once in view
     ============================================================ */
  function initCounters() {
    var stats = $$('.crew__stat');
    if (!stats.length) return;

    stats.forEach(function (stat) {
      var numEl = $('b', stat);
      var targetVal = parseInt(stat.getAttribute('data-count'), 10);
      if (!numEl || isNaN(targetVal)) return;

      if (!hasST || reducedMotion) {
        numEl.textContent = targetVal;
        return;
      }

      var obj = { value: 0 };
      gsap.to(obj, {
        value: targetVal,
        duration: 2,
        ease: 'power2.out',
        snap: { value: 1 },
        scrollTrigger: {
          trigger: stat,
          start: 'top 85%',
          once: true
        },
        onUpdate: function () {
          numEl.textContent = Math.round(obj.value).toLocaleString();
        }
      });
    });
  }

  /* ============================================================
     11. TILT — subtle 3D tilt on [data-tilt] cards
     ============================================================ */
  function initTilt() {
    if (isTouch || reducedMotion || !hasGsap || isLowEnd) return;

    var MAX_DEG = 6;

    $$('[data-tilt]').forEach(function (card) {
      card.style.transformPerspective = '800px';

      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var px = (e.clientX - rect.left) / rect.width - 0.5;  // -0.5..0.5
        var py = (e.clientY - rect.top) / rect.height - 0.5;

        gsap.to(card, {
          rotateX: -py * MAX_DEG * 2,
          rotateY: px * MAX_DEG * 2,
          transformPerspective: 800,
          duration: 0.4,
          ease: 'power2.out'
        });
      });

      card.addEventListener('mouseleave', function () {
        gsap.to(card, {
          rotateX: 0,
          rotateY: 0,
          duration: 0.7,
          ease: 'power3.out'
        });
      });
    });
  }

  /* ============================================================
     BOOT — non-scroll features immediately; scroll-dependent
     features after the preloader so trigger positions are right.
     ============================================================ */
  /* ------------------------------------------------------------
     Hero video — SCROLL-SCRUBBED: the hero pins and scroll drives
     video.currentTime, so the car rotates as the user scrolls.
     Falls back to a simple autoplay loop when ScrollTrigger is
     unavailable or reduced motion is requested.
     ------------------------------------------------------------ */
  function initHeroVideo() {
    var video = document.getElementById('heroVideo');
    if (!video) return;

    // ---- Fallback: ambient autoplay loop ----
    if (!hasST || reducedMotion) {
      video.loop = true;
      var tryPlay = function () {
        var p = video.play();
        if (p && p.catch) p.catch(function () { /* wait for gesture */ });
      };
      tryPlay();
      ['pointerdown', 'touchstart', 'keydown'].forEach(function (evt) {
        window.addEventListener(evt, tryPlay, { once: true, passive: true });
      });
      return;
    }

    // ---- Scroll-scrub mode ----
    video.loop = false;
    video.autoplay = false;
    video.pause();

    var targetTime = 0;
    var scrubReady = false;
    var pinActive = true;
    var content = $('.hero__content');
    var badge = $('.hero__badge');
    var hint = $('.hero__scroll-hint');
    var speed = $('.hero__speed');

    function setupScrub() {
      if (scrubReady) return;
      scrubReady = true;

      var dur = Math.max(video.duration - 0.08, 0.1); // avoid seeking to exact end

      // Pin the hero; ~2.5 viewport-heights of scroll = full rotation.
      // refreshPriority ensures this pin is measured BEFORE triggers
      // further down the page (gallery pin), so their start positions
      // account for this pin's spacer.
      ScrollTrigger.create({
        trigger: '#hero',
        start: 'top top',
        end: '+=250%',
        pin: true,
        scrub: true,
        anticipatePin: 1,
        refreshPriority: 100,
        onToggle: function (self) { pinActive = self.isActive; },
        onUpdate: function (self) {
          targetTime = self.progress * dur;
          // Fade/lift the headline away over the last third of the pin
          // and rotate the badge — driven off the same progress value,
          // no extra ScrollTriggers needed (cheaper on low-end devices).
          var f = clamp((self.progress - 0.62) / 0.3, 0, 1);
          if (content) gsap.set(content, { opacity: 1 - f, y: -60 * f });
          if (badge) gsap.set(badge, { rotation: self.progress * 40, opacity: 0.13 * (1 - f) });
          // Scroll hint + speedometer fade out with the headline too
          if (hint) gsap.set(hint, { opacity: 1 - f });
          if (speed) gsap.set(speed, { opacity: 1 - f });
        }
      });

      // Smooth the seeks: lerp currentTime toward target every frame.
      // Direct assignment every scroll event stutters; this keeps it fluid.
      // On low-end devices, seek at most every other frame — half the
      // decode work, visually near-identical.
      var frameToggle = false;
      (function scrubLoop() {
        requestAnimationFrame(scrubLoop);
        if (!pinActive || document.hidden) return; // idle when hero is off-screen
        if (isLowEnd && (frameToggle = !frameToggle)) return;
        var diff = targetTime - video.currentTime;
        if (Math.abs(diff) < 0.001) return;
        // Bigger jumps seek faster; small ones glide
        var step = Math.abs(diff) > 1.5 ? diff : diff * 0.22;
        try { video.currentTime = video.currentTime + step; } catch (e) { /* not seekable yet */ }
      })();

      // Re-measure everything now that the pin spacer exists.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    }

    if (video.readyState >= 1) {
      setupScrub();
    } else {
      video.addEventListener('loadedmetadata', setupScrub, { once: true });
      // Safety: if metadata stalls (slow disk/network), retry play-style preload
      setTimeout(function () { if (!scrubReady && video.readyState >= 1) setupScrub(); }, 2500);
    }
  }

  /* ------------------------------------------------------------
     (Hero badge rotation is driven inside the hero pin's onUpdate —
     one ScrollTrigger fewer, kinder to low-end devices.)
     ------------------------------------------------------------ */

  function initScrollFeatures() {
    initTitleReveals();
    initScrollReveals();
    initGallery();
    initCounters();
    initHeroVideo();
    if (hasST) ScrollTrigger.refresh();
  }

  function boot() {
    initCursor();
    initNav();
    initSpeedometer();
    initMarquee();
    initTilt();

    runPreloader(function () {
      playHeroEntrance();
      initScrollFeatures();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
