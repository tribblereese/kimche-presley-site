(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Sticky header shadow */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 20);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Reveal on scroll */
  var revealItems = document.querySelectorAll(".rv");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealItems.forEach(function (el) { io.observe(el); });
  }

  /* Mobile menu */
  var burger = document.querySelector(".burger");
  var panel = document.getElementById("menu");
  function setMenu(open) {
    document.body.classList.toggle("menu", open);
    if (panel) panel.hidden = !open;
    if (burger) {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }
  if (burger && panel) {
    burger.addEventListener("click", function () {
      setMenu(!document.body.classList.contains("menu"));
    });
    panel.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu")) {
        setMenu(false);
        burger.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1180 && document.body.classList.contains("menu")) setMenu(false);
    });
  }

  /* Hero background video: the poster paints first, and the video starts after the page loads. */
  var hero = document.querySelector(".hero");
  var play = document.querySelector(".play");
  if (hero && play) {
    var video = hero.querySelector("video");
    var motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var connection = navigator.connection;
    var saveData = !!(connection && connection.saveData);
    var userPaused = false;
    var ready = false;
    var visible = true;
    var loaded = false;

    function setPausedUi(paused) {
      hero.classList.toggle("paused", paused);
      play.setAttribute("aria-pressed", String(paused));
      play.setAttribute("aria-label", paused ? "Play background motion" : "Pause background motion");
    }

    if (!video) {
      play.addEventListener("click", function () {
        setPausedUi(!hero.classList.contains("paused"));
      });
    } else {
      var sources = video.querySelectorAll("source[data-src]");

      function startVideo() {
        if (!ready || motionMq.matches || saveData || userPaused || !visible || document.hidden) return;
        if (!loaded) {
          sources.forEach(function (source) {
            source.src = source.getAttribute("data-src");
          });
          video.muted = true;
          video.defaultMuted = true;
          loaded = true;
          video.load();
        }
        var attempt = video.play();
        if (attempt && attempt.catch) {
          attempt.catch(function (err) {
            if (err && err.name === "AbortError") return;
            /* Autoplay may be blocked, for example in low power mode. Let the visitor start it. */
            if (!motionMq.matches && video.paused && !userPaused && visible && !document.hidden) {
              userPaused = true;
              setPausedUi(true);
            }
          });
        }
      }

      function showStatic() {
        video.removeAttribute("autoplay");
        video.pause();
        video.classList.remove("is-playing");
        if (loaded) {
          sources.forEach(function (source) { source.removeAttribute("src"); });
          video.preload = "none";
          loaded = false;
          video.load();
        }
      }

      video.addEventListener("playing", function () {
        if (motionMq.matches || saveData || userPaused) {
          video.pause();
          return;
        }
        video.classList.add("is-playing");
      });

      if (saveData) {
        /* Keep the poster for Save-Data visitors, and let them start the video themselves. */
        userPaused = true;
        setPausedUi(true);
      }

      play.addEventListener("click", function () {
        if (motionMq.matches) return;
        if (saveData) saveData = false;
        userPaused = !userPaused;
        setPausedUi(userPaused);
        if (userPaused) {
          video.removeAttribute("autoplay");
          video.pause();
        } else {
          video.setAttribute("autoplay", "");
          startVideo();
        }
      });

      function onMotionChange() {
        if (motionMq.matches) {
          showStatic();
        } else if (!userPaused && !saveData) {
          video.setAttribute("autoplay", "");
          startVideo();
        }
      }
      if (motionMq.addEventListener) motionMq.addEventListener("change", onMotionChange);
      else if (motionMq.addListener) motionMq.addListener(onMotionChange);

      if ("IntersectionObserver" in window) {
        var heroRect = hero.getBoundingClientRect();
        visible = heroRect.bottom > 0 && heroRect.top < window.innerHeight;
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) startVideo();
          else if (loaded && !video.paused) video.pause();
        }).observe(hero);
      }

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          if (loaded && !video.paused) video.pause();
        } else {
          startVideo();
        }
      });

      function begin() {
        var run = function () { ready = true; startVideo(); };
        if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 1200 });
        else window.setTimeout(run, 150);
      }
      if (document.readyState === "complete") begin();
      else window.addEventListener("load", begin, { once: true });
    }
  }

  /* Subtle mouse effects: hero glow and photo parallax.
     Fine pointers only (no touch), and never with reduced motion. */
  var fineMq = window.matchMedia("(hover: hover) and (pointer: fine)");
  var reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  function fxOk() { return fineMq.matches && !reduceMq.matches; }

  if (fxOk()) {

    /* Teal glow that eases toward the cursor, homepage hero only */
    if (hero && hero.querySelector(".hero-poster")) {
      var glow = document.createElement("div");
      glow.className = "hero-glow";
      glow.setAttribute("aria-hidden", "true");
      (hero.querySelector(".hero-media") || hero).appendChild(glow);
      var gx = 0, gy = 0, gtx = 0, gty = 0, glowRaf = 0, glowSeen = false, half = 260;
      var glowTick = function () {
        gx += (gtx - gx) * 0.08;
        gy += (gty - gy) * 0.08;
        glow.style.transform = "translate3d(" + (gx - half).toFixed(1) + "px," + (gy - half).toFixed(1) + "px,0)";
        if (glow.classList.contains("on") || Math.abs(gtx - gx) > 0.5 || Math.abs(gty - gy) > 0.5) {
          glowRaf = requestAnimationFrame(glowTick);
        } else {
          glowRaf = 0;
        }
      };
      var glowMove = function (e) {
        var r = hero.getBoundingClientRect();
        gtx = e.clientX - r.left;
        gty = e.clientY - r.top;
        if (!glowSeen) { gx = gtx; gy = gty; glowSeen = true; }
        if (!glowRaf) glowRaf = requestAnimationFrame(glowTick);
      };
      hero.addEventListener("mouseenter", function (e) {
        if (!fxOk()) return;
        glowSeen = false;
        glowMove(e);
        glow.classList.add("on");
      }, { passive: true });
      hero.addEventListener("mousemove", function (e) {
        if (fxOk()) glowMove(e);
      }, { passive: true });
      hero.addEventListener("mouseleave", function () {
        glow.classList.remove("on");
      }, { passive: true });
    }

    /* Photo parallax: the image drifts a few px opposite the mouse inside its container */
    var plxSets = [
      { box: ".arch, .split .pic, .bio .portrait, .doccard .ph2, .sport figure picture", scale: 1.08, max: 8 },
      { box: ".docpanel, .cut", scale: 1, max: 6 }
    ];
    var plx = [];
    var plxRaf = 0;
    plxSets.forEach(function (set) {
      document.querySelectorAll(set.box).forEach(function (box) {
        var img = box.querySelector("img");
        if (!img) return;
        plx.push({ box: box, img: img, scale: set.scale, max: set.max,
                   x: 0, y: 0, s: 1, tx: 0, ty: 0, ts: 1, live: false, hover: false });
      });
    });
    var plxTick = function () {
      var busy = false;
      plx.forEach(function (p) {
        if (!p.live) return;
        p.x += (p.tx - p.x) * 0.1;
        p.y += (p.ty - p.y) * 0.1;
        p.s += (p.ts - p.s) * 0.1;
        var settled = Math.abs(p.tx - p.x) < 0.05 && Math.abs(p.ty - p.y) < 0.05 && Math.abs(p.ts - p.s) < 0.0005;
        if (settled && !p.hover) {
          p.live = false;
          p.img.style.transform = "";
          p.img.style.willChange = "";
          return;
        }
        if (!settled) busy = true;
        p.img.style.transform = "translate3d(" + p.x.toFixed(2) + "px," + p.y.toFixed(2) + "px,0)" + (p.scale > 1 ? " scale(" + p.s.toFixed(4) + ")" : "");
      });
      plxRaf = busy ? requestAnimationFrame(plxTick) : 0;
    };
    var plxKick = function () { if (!plxRaf) plxRaf = requestAnimationFrame(plxTick); };
    plx.forEach(function (p) {
      p.box.addEventListener("mouseenter", function () {
        if (!fxOk()) return;
        p.live = true;
        p.hover = true;
        p.ts = p.scale;
        p.img.style.willChange = "transform";
        plxKick();
      }, { passive: true });
      p.box.addEventListener("mousemove", function (e) {
        if (!p.live || !fxOk()) return;
        var r = p.box.getBoundingClientRect();
        var nx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2)));
        var ny = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2)));
        /* never shift more than the scaled-up margin, so no gaps show */
        var cap = p.scale > 1 ? Math.min(p.max, (p.scale - 1) / 2 * Math.min(r.width, r.height)) : p.max;
        p.tx = -nx * cap;
        p.ty = -ny * cap;
        plxKick();
      }, { passive: true });
      p.box.addEventListener("mouseleave", function () {
        p.hover = false;
        p.tx = 0; p.ty = 0; p.ts = 1;
        plxKick();
      }, { passive: true });
    });
  }

  /* Smile gallery: after photo by default; click, tap or keyboard toggles the before photo.
     On fine pointers, hovering shows the before photo; a click while hovering pins the
     opposite state until the pointer leaves, so a click always changes what is shown. */
  var baFine = window.matchMedia("(hover: hover) and (pointer: fine)");
  document.querySelectorAll(".ba-btn").forEach(function (btn) {
    var fig = btn.closest(".ba");
    if (!fig) return;
    var n = fig.getAttribute("data-case") || "";
    var pinned = false;   /* set by click, tap or keyboard */
    var hovering = false; /* mouse hover on fine pointers */
    var override = null;  /* click result that wins over hover until the pointer leaves */
    function render() {
      var before = override !== null ? override : (pinned || hovering);
      fig.classList.toggle("show-before", before);
      btn.setAttribute("aria-pressed", String(pinned));
      btn.setAttribute("aria-label", before
        ? "Patient case " + n + ": showing the before photo. Show the after photo."
        : "Patient case " + n + ": showing the after photo. Show the before photo.");
    }
    btn.addEventListener("click", function () {
      var before = fig.classList.contains("show-before");
      pinned = !before;
      override = hovering ? pinned : null;
      render();
    });
    btn.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !baFine.matches) return;
      hovering = true;
      render();
    });
    btn.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      hovering = false;
      override = null;
      render();
    });
  });

})();
