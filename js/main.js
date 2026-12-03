(function () {
  "use strict";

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

  /* Hero motion pause control (works now for the poster, and later for the video) */
  var hero = document.querySelector(".hero");
  var play = document.querySelector(".play");
  if (hero && play) {
    play.addEventListener("click", function () {
      var paused = !hero.classList.contains("paused");
      hero.classList.toggle("paused", paused);
      play.setAttribute("aria-pressed", String(paused));
      play.setAttribute("aria-label", paused ? "Play background motion" : "Pause background motion");
      var video = hero.querySelector("video");
      if (video) {
        if (paused) { video.pause(); } else { video.play().catch(function () {}); }
      }
    });
  }

})();
