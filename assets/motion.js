/* Scroll motion for Manjushree Biotech (same approach as Apexbionet: Lenis + GSAP ScrollTrigger + SplitText).
   Plays each reveal once; skips anything already on screen; does nothing under prefers-reduced-motion. */
window.Motion = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "expo.out", CLEAR = "transform,opacity,transition";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  let lenis = null;

  function smooth() {
    if (lenis || reduce || !window.Lenis || !window.gsap) return;
    $$(".nav__links,.mega,.overlay").forEach(e => e.setAttribute("data-lenis-prevent", ""));
    lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href*="#"]'); if (!a) return;
      const u = new URL(a.href, location.href);
      if (u.pathname !== location.pathname || !u.hash) return;
      const el = $(u.hash); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: -100 });
    });
  }
  const onScreen = el => el.getBoundingClientRect().top < innerHeight * .88;
  const first = (trigger, fn) => { const go = s => { s.kill(); fn(); }; ScrollTrigger.create({ trigger, start: "top 88%", onEnter: go, onLeave: go }); };
  const rise = (trigger, items, { y = 14, duration = .6, delays = [0, .07, .12, .16] } = {}) => {
    items = items.filter(Boolean);
    if (!trigger || !items.length || onScreen(trigger)) return;
    gsap.set(items, { opacity: 0, y, transition: "none" });
    first(trigger, () => items.forEach((el, i) => gsap.to(el, { opacity: 1, y: 0, duration, ease: EASE, delay: delays[Math.min(i, delays.length - 1)], clearProps: CLEAR })));
  };
  // line-by-line mask reveal; the paragraph after follows
  const heading = h => {
    if (!h || onScreen(h)) return;
    const p = h.nextElementSibling?.tagName === "P" ? h.nextElementSibling : null;
    if (p) gsap.set(p, { opacity: 0, y: 6 });
    let anim = null, started = false, split = null;
    split = SplitText.create(h, { type: "lines", mask: "lines", aria: "auto", autoSplit: true,
      onSplit(self) { anim = gsap.from(self.lines, { yPercent: 105, duration: .7, ease: EASE, stagger: .09, paused: !started, onComplete: () => { split.revert(); } }); return anim; } });
    first(h, () => { started = true; anim && anim.play(); if (p) gsap.to(p, { opacity: 1, y: 0, duration: .5, ease: EASE, delay: .08, clearProps: CLEAR }); });
  };

  function hero() {
    const h = $(".hero"); if (!h) return;
    const tl = gsap.timeline({ defaults: { ease: EASE } });
    const eyebrow = $(".eyebrow", h), h1 = $("h1", h), lede = $(".lede", h), acts = $$(".actions .btn", h), chips = $$(".chip", h), il = $(".illus", h);
    if (eyebrow) tl.from(eyebrow, { opacity: 0, y: 10, duration: .5 }, 0);
    if (h1) { const sp = SplitText.create(h1, { type: "lines", mask: "lines", aria: "auto" }); tl.from(sp.lines, { yPercent: 105, duration: .9, stagger: .1, onComplete: () => sp.revert() }, .05); }
    if (lede) tl.from(lede, { opacity: 0, y: 14, duration: .6 }, .35);
    if (acts.length) tl.from(acts, { opacity: 0, y: 14, duration: .5, stagger: .08, clearProps: CLEAR }, .5);
    if (chips.length) tl.from(chips, { opacity: 0, y: 10, scale: .96, duration: .45, stagger: .05, clearProps: CLEAR }, .65);
    if (il) { tl.from(il, { opacity: 0, x: 30, scale: .97, duration: .9, clearProps: CLEAR }, .3); gsap.to(il, { y: -26, ease: "none", scrollTrigger: { trigger: h, start: "top top", end: "bottom top", scrub: true } }); }
    const art = $(".hero__art", h);
    if (art && matchMedia("(hover: hover)").matches) {
      const rx = gsap.quickTo(art, "rotationX", { duration: .6, ease: "power3.out" }), ry = gsap.quickTo(art, "rotationY", { duration: .6, ease: "power3.out" });
      gsap.set(art, { transformPerspective: 900 });
      h.addEventListener("pointermove", e => { const b = art.getBoundingClientRect(); ry(((e.clientX - b.left) / b.width - .5) * 7); rx(-((e.clientY - b.top) / b.height - .5) * 7); });
      h.addEventListener("pointerleave", () => { rx(0); ry(0); });
    }
    gsap.to(h, { "--hy": "-60px", ease: "none", scrollTrigger: { trigger: h, start: "top top", end: "bottom top", scrub: true } });
  }

  function init() {
    if (reduce || !window.gsap || !window.ScrollTrigger || !window.SplitText) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    ScrollTrigger.getAll().forEach(t => t.kill());
    smooth();
    hero();
    $$(".section__head h2,.split h2,.cta h2").forEach(heading);
    $$(".section .grid").forEach(g => rise(g, $$(":scope > .card", g)));
    $$(".steps").forEach(s => {
      const st = $$(".step", s); rise(s, st, { y: 16, delays: [0, .12, .22, .3] });
      if (!onScreen(s)) { gsap.set(st, { "--d": 0 }); first(s, () => gsap.to(st, { "--d": 1, duration: .8, ease: EASE, stagger: .14, delay: .2 })); }
    });
    $$(".pkg").forEach(p => rise(p, [p], { y: 20, duration: .65, delays: [0] }));
    $$(".split").forEach(s => rise(s, [$(".panel", s)], { y: 24, duration: .7, delays: [.1] }));
    $$(".cta").forEach(c => rise(c, [c], { y: 20, duration: .65, delays: [0] }));
    $$(".contact").forEach(c => rise(c, $$(":scope > *", c), { y: 16, duration: .6, delays: [0, .1] }));
    $$(".footer .footer__grid > div").forEach((d, i, a) => rise(d.parentElement, a, { y: 10, duration: .5, delays: [0, .06, .1, .14] }));
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(() => setTimeout(refresh, 100));
  }
  return { init, get lenis() { return lenis; } };
})();
