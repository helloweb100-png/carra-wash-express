/* =========================================================
   Carra Wash Express · script.js
   Motor de scroll (un solo rAF), revelados a prueba de fallos,
   cargador, hero, burbujas, lealtad, formulario a WhatsApp.
   ========================================================= */

// Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos).
// Si queda vacío, el botón flotante, los CTA de WhatsApp y el formulario se ocultan.
const WHATSAPP_NUMBER = "522294858422";

(function () {
  "use strict";

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasAnime = () => typeof window.anime === "function";

  /* ---------- WhatsApp ---------- */
  const num = String(WHATSAPP_NUMBER || "").replace(/\D/g, "");
  const waURL = (msg) => "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
  if (!num) root.classList.add("no-wa");
  $$("[data-wa]").forEach((a) => {
    if (!num) return;
    a.href = waURL(a.dataset.msg || "Hola, vi su página y quiero información");
    a.target = "_blank";
    a.rel = "noopener";
  });

  /* ---------- Cargador + entrada del hero ---------- */
  const loader = $("#loader");
  const ldNum = $("#ldNum");
  const hero = $("#inicio");
  let heroStarted = false;

  function startHero() {
    if (heroStarted) return;
    heroStarted = true;
    hero.classList.add("go");
    if (hasAnime()) {
      root.classList.add("anime");
      window.anime({
        targets: ".hero [data-in]",
        opacity: [0, 1],
        translateY: [28, 0],
        duration: 900,
        delay: window.anime.stagger(110, { start: 250 }),
        easing: "easeOutExpo"
      });
    }
    // Respaldo: pase lo que pase, a los 3.5 s todo el hero queda visible.
    setTimeout(() => hero.classList.add("safe"), 3500);
  }

  function finishLoader() {
    if (!loader || loader.dataset.done) { startHero(); return; }
    loader.dataset.done = "1";
    loader.classList.add("out");
    startHero();
    setTimeout(() => loader.remove(), 520);
  }

  if (loader) {
    const T = reduce ? 250 : 1650;
    const t0 = performance.now();
    const tick = (now) => {
      const k = clamp((now - t0) / T);
      if (ldNum) ldNum.textContent = String(Math.round(k * 100)).padStart(3, "0");
      if (k < 1) requestAnimationFrame(tick); else finishLoader();
    };
    requestAnimationFrame(tick);
    setTimeout(finishLoader, 1900); // seguro si rAF se pausa
  } else {
    startHero();
  }

  /* ---------- Palabras del manifiesto ---------- */
  const manP = $("#manP");
  const words = [];
  const wordState = [];
  if (manP) {
    const wrap = (node) => {
      Array.from(node.childNodes).forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(" ")); return; }
            const s = document.createElement("span");
            s.className = "w";
            s.textContent = t;
            frag.appendChild(s);
            words.push(s);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) wrap(ch);
      });
    };
    wrap(manP);
  }

  /* ---------- Pines y motor de scroll ---------- */
  const pinMQ = window.matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)");
  const pinbox = $(".pinbox");
  const baSec = $("#antes-despues");
  const baChips = $("#baChips");
  const steps = $$("#steps .step");
  const stepNow = $("#stepNow");
  const cards = $$(".scard");
  const svcSec = $("#servicios");
  const svcTrack = $("#svcTrack");
  const actoSecs = $$("[data-acto]");
  const hdr = $("#hdr");
  let els = [];
  let ticking = false;
  let lastSy = 0;
  let pM = 0, pBA = 0;

  function cacheEls() {
    els = $$("[data-pin],[data-prog],[data-out],[data-seq]").map((el) => ({
      el,
      mode: el.hasAttribute("data-out") ? "out" : el.hasAttribute("data-seq") ? "seq" : el.hasAttribute("data-pin") ? "pin" : "prog",
      last: -1
    }));
  }

  function sizePins() {
    const pinned = pinMQ.matches;
    root.classList.toggle("pin", pinned);
    if (svcSec && svcTrack) {
      if (pinned) {
        const max = Math.max(0, svcTrack.scrollWidth - window.innerWidth);
        svcSec.style.setProperty("--max", max + "px");
        svcSec.style.height = max + window.innerHeight + "px";
      } else {
        svcSec.style.height = "";
        svcSec.style.removeProperty("--max");
      }
    }
    update();
  }

  function progress(o, vh) {
    const r = o.el.getBoundingClientRect();
    let p = 0;
    if (o.mode === "out") {
      p = r.height ? -r.top / r.height : 0;
    } else if (o.mode === "pin") {
      if (root.classList.contains("pin")) p = r.height - vh > 0 ? -r.top / (r.height - vh) : 0;
      else p = (vh * 0.85 - r.top) / (r.height + vh * 0.2);
    } else if (o.mode === "seq") {
      const s = $("#steps");
      const sr = s.getBoundingClientRect();
      p = (vh * 0.55 - sr.top) / Math.max(1, sr.height - vh * 0.1);
    } else {
      p = (vh - r.top) / (r.height + vh);
    }
    return clamp(p);
  }

  function update() {
    ticking = false;
    const vh = window.innerHeight;
    const sy = window.scrollY;

    els.forEach((o) => {
      const v = Math.round(progress(o, vh) * 1000) / 1000;
      if (o.el === pinbox) pM = v;
      if (o.el === baSec) pBA = v;
      if (v !== o.last) { o.last = v; o.el.style.setProperty("--p", v); }
    });

    // Progreso total (medidor de brillo / barra móvil)
    const maxScroll = root.scrollHeight - vh;
    root.style.setProperty("--tp", (maxScroll > 0 ? clamp(sy / maxScroll) : 0).toFixed(4));

    // Header: sólido tras el hero; se oculta al bajar
    if (hdr && hero) {
      hdr.classList.toggle("solid", sy > hero.offsetHeight - 90);
      const menuOpen = root.classList.contains("menu-open");
      hdr.classList.toggle("hide", !menuOpen && sy > lastSy + 4 && sy > 320);
      if (sy < lastSy - 4 || sy < 320) hdr.classList.remove("hide");
    }
    lastSy = sy;

    // Palabras del manifiesto
    if (words.length) {
      const n = words.length;
      for (let i = 0; i < n; i++) {
        const on = pM * 1.12 > i / n;
        if (wordState[i] !== on) { wordState[i] = on; words[i].classList.toggle("on", on); }
      }
    }

    // Chips de antes y después
    if (baChips) baChips.classList.toggle("show", !root.classList.contains("pin") || pBA > 0.6);

    // Paso activo de vidrios
    if (steps.length) {
      let best = 0, bd = Infinity;
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - vh * 0.5);
        if (d < bd) { bd = d; best = i; }
      });
      steps.forEach((s, i) => s.classList.toggle("act", i === best));
      if (stepNow) stepNow.textContent = String(best + 1).padStart(2, "0");
    }

    // Tarjeta de servicio más cercana al centro
    if (svcSec) {
      const sr = svcSec.getBoundingClientRect();
      const visible = sr.top < vh && sr.bottom > 0;
      let best = -1, bd = Infinity;
      if (visible) {
        cards.forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - window.innerWidth / 2);
          if (d < bd) { bd = d; best = i; }
        });
      }
      cards.forEach((c, i) => c.classList.toggle("on", i === best));
    }

    // Acto actual (medidor)
    let acto = "0";
    actoSecs.forEach((s) => {
      const r = s.getBoundingClientRect();
      if (r.top < vh * 0.5 && r.bottom > vh * 0.5) acto = s.dataset.acto;
    });
    if (root.dataset.acto !== acto) root.dataset.acto = acto;

    geo();
  }

  function req() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  /* ---------- Revelados + contadores (IO + respaldo por geometría) ---------- */
  const revs = $$(".reveal, #shield");
  const show = (el) => el.classList.add("in");

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revs.forEach((el) => io.observe(el));
  }

  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    const target = parseInt(el.dataset.count, 10) || 0;
    const suf = el.dataset.suf || "";
    if (reduce) { el.textContent = target + suf; return; }
    const t0 = performance.now();
    const D = 1400;
    const step = (now) => {
      const k = clamp((now - t0) / D);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(target * e) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const counters = $$("[data-count]");
  if (!reduce) counters.forEach((c) => { c.textContent = "0" + (c.dataset.suf || ""); });

  function geo() {
    const vh = window.innerHeight;
    revs.forEach((el) => {
      if (el.classList.contains("in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) show(el);
    });
    counters.forEach((c) => {
      if (c.dataset.done) return;
      const r = c.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) countUp(c);
    });
  }

  /* ---------- Menú móvil ---------- */
  const burger = $("#burger");
  const menu = $("#menu");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (burger) { burger.setAttribute("aria-expanded", String(open)); burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú"); }
    if (menu) menu.setAttribute("aria-hidden", String(!open));
  }
  if (burger) {
    burger.addEventListener("click", () => setMenu(!root.classList.contains("menu-open")));
    $$("#menu a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  }

  /* ---------- Inclinación 3D por puntero ---------- */
  $$("[data-tilt]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--tx", ((x - 0.5) * 2).toFixed(3));
      el.style.setProperty("--ty", ((y - 0.5) * 2).toFixed(3));
      el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--tx", 0);
      el.style.setProperty("--ty", 0);
    });
  });

  // Parallax del panel del hero con el puntero
  const panel = $("#panel3d");
  if (panel && hero && !reduce) {
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      panel.style.setProperty("--tx", ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
      panel.style.setProperty("--ty", ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
    });
  }

  /* ---------- Gotas del panel del hero ---------- */
  const drops = $("#drops");
  if (drops) {
    for (let i = 0; i < 14; i++) {
      const d = document.createElement("i");
      d.className = "drop";
      const s = 8 + Math.random() * 12;
      d.style.cssText = "left:" + (5 + Math.random() * 90).toFixed(1) + "%;width:" + s.toFixed(1) + "px;height:" + (s * 1.3).toFixed(1) +
        "px;animation-duration:" + (8 + Math.random() * 4).toFixed(1) + "s;animation-delay:-" + (Math.random() * 10).toFixed(1) + "s";
      drops.appendChild(d);
    }
  }

  /* ---------- Burbujas del hero (canvas) ---------- */
  (function bubbles() {
    const c = $("#burbujas");
    if (!c || reduce || !c.getContext) return;
    const ctx = c.getContext("2d");
    let w = 0, h = 0, dpr = 1, list = [], sparks = [], running = true, raf = 0;

    const mk = (init) => ({
      x: Math.random() * w,
      y: init ? Math.random() * h : h + 30,
      r: 3 + Math.random() * 21,
      vy: 0.25 + Math.random() * 0.8,
      ph: Math.random() * 6.28,
      amp: 6 + Math.random() * 18,
      sp: 0.4 + Math.random() * 0.8,
      pop: Math.random() < 0.12,
      popY: h * (0.15 + Math.random() * 0.6)
    });

    function resize() {
      w = c.clientWidth; h = c.clientHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = window.innerWidth < 900 ? 28 : 60;
      list = Array.from({ length: n }, () => mk(true));
    }

    function frame(t) {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      list.forEach((b, i) => {
        b.y -= b.vy * (1 + b.r / 40);
        const x = b.x + Math.sin(t / 1000 * b.sp + b.ph) * b.amp;
        if (b.pop && b.y < b.popY) {
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI * 2 * k) / 6 + Math.random();
            sparks.push({ x, y: b.y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, life: 1 });
          }
          list[i] = mk(false);
          return;
        }
        if (b.y < -30) { list[i] = mk(false); return; }
        const g = ctx.createRadialGradient(x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, x, b.y, b.r);
        g.addColorStop(0, "rgba(255,255,255,.28)");
        g.addColorStop(1, "rgba(92,214,255,.04)");
        ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, 6.2832);
        ctx.fillStyle = g; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(140,210,255,.55)"; ctx.stroke();
        ctx.beginPath(); ctx.arc(x - b.r * 0.35, b.y - b.r * 0.35, Math.max(1, b.r * 0.18), 0, 6.2832);
        ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fill();
      });
      sparks = sparks.filter((s) => s.life > 0);
      sparks.forEach((s) => {
        s.x += s.vx; s.y += s.vy; s.vy += 0.03; s.life -= 0.025;
        ctx.beginPath(); ctx.arc(s.x, s.y, 2.2 * s.life + 0.4, 0, 6.2832);
        ctx.fillStyle = "rgba(255,200,26," + Math.max(0, s.life).toFixed(2) + ")"; ctx.fill();
      });
      raf = requestAnimationFrame(frame);
    }

    resize();
    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 200); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => {
        const vis = es[0].isIntersecting;
        if (vis && !running) { running = true; raf = requestAnimationFrame(frame); }
        else if (!vis) { running = false; cancelAnimationFrame(raf); }
      }).observe(hero);
    }
    raf = requestAnimationFrame(frame);
  })();

  /* ---------- Preguntas frecuentes (acordeón animado) ---------- */
  $$(".qa").forEach((d) => {
    const s = $("summary", d);
    if (d.open) d.classList.add("opening");
    s.addEventListener("click", (e) => {
      e.preventDefault();
      if (d.classList.contains("opening")) {
        d.classList.remove("opening");
        setTimeout(() => { if (!d.classList.contains("opening")) d.open = false; }, 420);
      } else {
        d.open = true;
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("opening")));
      }
    });
  });

  /* ---------- Videos (reproducir al estar visibles) ---------- */
  const phones = $$(".phone");
  phones.forEach((ph) => {
    const v = $("video", ph);
    const btn = $(".vbtn", ph);
    const src = $("source", v);
    const hide = () => {
      ph.hidden = true;
      if (phones.every((p) => p.hidden)) { const s = $("#en-accion"); if (s) s.hidden = true; }
    };
    if (src) src.addEventListener("error", hide);
    v.addEventListener("error", hide);
    v.addEventListener("play", () => { btn.classList.add("playing"); });
    v.addEventListener("pause", () => { btn.classList.remove("playing"); });
    btn.addEventListener("click", () => {
      v.dataset.manual = "1";
      if (v.paused) v.play().catch(() => {}); else v.pause();
    });
    if (reduce) { v.controls = true; return; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio >= 0.4) { if (!v.dataset.manual) v.play().catch(() => {}); }
          else if (!e.isIntersecting) { v.pause(); delete v.dataset.manual; }
        });
      }, { threshold: [0, 0.4] }).observe(v);
    }
  });

  /* ---------- Tarjeta de lealtad: sellos + chispas ---------- */
  const stamps = $$("#stamps .stamp");
  const loyalSec = $("#lealtad");
  const sparkC = $("#sparks");
  let loyalVisible = false;
  let loyalStarted = false;

  function burst() {
    if (!sparkC || reduce || !sparkC.getContext) return;
    const ctx = sparkC.getContext("2d");
    const cr = sparkC.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    sparkC.width = cr.width * dpr; sparkC.height = cr.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const last = stamps[stamps.length - 1].getBoundingClientRect();
    const ox = last.left + last.width / 2 - cr.left;
    const oy = last.top + last.height / 2 - cr.top;
    const ps = Array.from({ length: 30 }, () => {
      const a = Math.random() * 6.2832, sp = 1.5 + Math.random() * 3.5;
      return { x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 1, c: Math.random() < 0.7 ? "255,200,26" : "255,255,255" };
    });
    const t0 = performance.now();
    (function f(now) {
      ctx.clearRect(0, 0, cr.width, cr.height);
      let alive = false;
      ps.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 0.022;
        if (p.life > 0) {
          alive = true;
          ctx.beginPath(); ctx.arc(p.x, p.y, 2.6 * p.life + 0.5, 0, 6.2832);
          ctx.fillStyle = "rgba(" + p.c + "," + p.life.toFixed(2) + ")"; ctx.fill();
        }
      });
      if (alive && now - t0 < 1500) requestAnimationFrame(f); else ctx.clearRect(0, 0, cr.width, cr.height);
    })(t0);
  }

  function stampOn(s, ink) {
    s.classList.remove("off");
    if (hasAnime()) {
      window.anime({ targets: s, scale: [0, 1.25, 1], opacity: [0, 1], duration: 380, easing: "easeOutQuad" });
    }
    if (ink) { void s.offsetWidth; s.classList.add("ink"); }
  }

  function resetStamps() {
    stamps.forEach((s) => {
      s.classList.remove("ink");
      s.style.transform = "";
      s.style.opacity = "";
      s.style.transition = hasAnime() ? "none" : "";
      s.classList.add("off");
    });
  }

  function runLoyal() {
    if (!loyalVisible) { setTimeout(runLoyal, 800); return; }
    resetStamps();
    stamps.forEach((s, i) => {
      setTimeout(() => stampOn(s, i < 5), 450 + i * 380);
    });
    setTimeout(burst, 450 + 5 * 380 + 350);
    setTimeout(runLoyal, 9000);
  }

  if (loyalSec && stamps.length && !reduce && "IntersectionObserver" in window) {
    new IntersectionObserver((es) => {
      loyalVisible = es[0].isIntersecting;
      if (loyalVisible && !loyalStarted) { loyalStarted = true; runLoyal(); }
    }, { threshold: 0.3 }).observe(loyalSec);
  }

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $("#cform");
  if (form) {
    const nombre = $("#f-nombre");
    const err = $("#fErr");
    nombre.addEventListener("input", () => { nombre.classList.remove("bad"); err.textContent = ""; });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const n = nombre.value.trim();
      if (!n) {
        err.textContent = "Escribe tu nombre para poder atenderte.";
        nombre.classList.add("bad");
        nombre.focus();
        return;
      }
      if (!num) { err.textContent = "El envío por WhatsApp no está disponible por ahora."; return; }
      const m = $("#f-msg").value.trim();
      const msg = "Hola, soy " + n + ". Quiero cotizar: " + $("#f-serv").value + ". Vehículo: " + $("#f-veh").value + "." + (m ? " " + m : "");
      err.textContent = "";
      window.open(waURL(msg), "_blank", "noopener");
    });
  }

  /* ---------- Globo del WhatsApp flotante (una sola vez) ---------- */
  const bubble = $("#waBubble");
  if (bubble && num) {
    setTimeout(() => bubble.classList.add("show"), 6000);
    setTimeout(() => bubble.classList.remove("show"), 12500);
  }

  /* ---------- Cursor de gota (solo puntero fino y pantalla grande) ---------- */
  if (!reduce && window.matchMedia("(pointer: fine)").matches && window.innerWidth >= 1200) {
    const cur = document.createElement("div");
    cur.className = "cursor";
    document.body.appendChild(cur);
    let x = -80, y = -80, cx = -80, cy = -80;
    window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    document.addEventListener("pointerover", (e) => {
      cur.classList.toggle("big", !!e.target.closest("a, button, summary, input, select, textarea"));
    });
    (function loop() {
      cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
      cur.style.transform = "translate(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px)";
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Arranque ---------- */
  cacheEls();
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", () => { sizePins(); req(); });
  if (pinMQ.addEventListener) pinMQ.addEventListener("change", sizePins);
  window.addEventListener("load", () => { sizePins(); setTimeout(geo, 300); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { sizePins(); });
  sizePins();
  setTimeout(() => { sizePins(); geo(); }, 2000); // respaldo por geometría tras cargar
  setTimeout(geo, 4500);
})();
