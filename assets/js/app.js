/* =========================================================
   هەولێر — Cinematic presentation engine (v2)
   Keys: ← / Space / PageDown = next · → / PageUp = previous
         Home / End · F fullscreen · O overview · S sources · M sound
   ========================================================= */
(function () {
  "use strict";
  gsap.registerPlugin(DrawSVGPlugin, CustomEase, ScrambleTextPlugin, Physics2DPlugin);
  CustomEase.create("cine", "0.77,0,0.18,1");

  const deck = document.getElementById("deck");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const N = slides.length;
  let cur = -1, busy = false, ctxs = [], scale = 1, introOn = false;
  const ptr = { x: 960, y: 540 };          // last pointer position in deck coordinates

  /* ---------- fit 1920×1080 stage to any screen ---------- */
  const TOUCH = window.matchMedia("(hover:none),(pointer:coarse)").matches;
  function fit() {
    if (document.body.classList.contains("printing")) return;
    const vv = window.visualViewport;
    const W = vv ? vv.width : window.innerWidth, H = vv ? vv.height : window.innerHeight;
    scale = Math.min(W / 1920, H / 1080);
    const x = Math.round((W - 1920 * scale) / 2), y = Math.round((H - 1080 * scale) / 2);
    deck.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")";
  }
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", () => setTimeout(fit, 250));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", fit);
  document.addEventListener("fullscreenchange", () => setTimeout(fit, 100));
  fit();
  function toDeck(cx, cy) {
    const r = deck.getBoundingClientRect();
    return { x: (cx - r.left) / scale, y: (cy - r.top) / scale };
  }

  /* ---------- Kurdish digits ---------- */
  const KD = "٠١٢٣٤٥٦٧٨٩";
  function ku(s) {
    return String(s).replace(/(\d),(?=\d{3})/g, "$1٬").replace(/(\d)\.(?=\d)/g, "$1٫").replace(/\d/g, d => KD[d]);
  }
  window.ku = ku;
  function kurdishDigits(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentElement;
        if (!p || p.closest(".latin,.keep,script,style")) return NodeFilter.FILTER_REJECT;
        return /\d/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(n => n.nodeValue = ku(n.nodeValue));
  }

  /* ---------- sound design (synthesised, no files) ---------- */
  const SND = { on: true, ctx: null, master: null, noise: null };
  function ac() {
    if (!SND.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      SND.ctx = new C(); SND.master = SND.ctx.createGain(); SND.master.gain.value = 0.55; SND.master.connect(SND.ctx.destination);
      const len = SND.ctx.sampleRate * 2, buf = SND.ctx.createBuffer(1, len, SND.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      SND.noise = buf;
    }
    if (SND.ctx.state === "suspended") SND.ctx.resume();
    return SND.ctx;
  }
  function whoosh(dur, up, vol) {
    if (!SND.on) return; const c = ac(); if (!c) return;
    dur = dur || 1.1; vol = vol || 0.2;
    const t = c.currentTime, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = SND.noise; f.type = "bandpass"; f.Q.value = 1.1;
    f.frequency.setValueAtTime(up === false ? 2600 : 260, t);
    f.frequency.exponentialRampToValueAtTime(up === false ? 260 : 2800, t + dur * 0.85);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(SND.master); n.start(t); n.stop(t + dur + 0.05);
  }
  function tone(freq, dur, vol, type, glide) {
    if (!SND.on) return; const c = ac(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(SND.master); o.start(t); o.stop(t + dur + 0.05);
  }
  const thump = (f) => tone(f || 70, 0.7, 0.45, "sine", 0.5);
  const tick = () => tone(1400, 0.06, 0.05, "triangle");
  const chime = () => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => tone(f, 1.6, 0.08, "sine"), i * 110)); };
  const boom = () => { thump(55); whoosh(1.6, false, 0.12); };

  /* ---------- split text into masked words ---------- */
  function splitWords(el) {
    if (el.dataset.split) return;
    el.dataset.split = 1;
    const walk = node => {
      Array.from(node.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const parts = ch.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            const i = document.createElement("span"); i.textContent = p;
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && !ch.classList.contains("w") && ch.tagName !== "BR") walk(ch);
      });
    };
    walk(el);
  }

  /* ---------- images: local copy first, then Wikimedia Commons ---------- */
  let imgTotal = 0, imgDone = 0;
  function mountImages() {
    document.querySelectorAll("[data-img]").forEach(box => {
      const key = box.dataset.img, rec = window.IMAGES[key];
      if (!rec) return;
      const img = new Image();
      img.alt = box.dataset.cap || ""; img.decoding = "async";
      if (box.dataset.pos) img.style.objectPosition = box.dataset.pos;
      if (box.dataset.fit) img.style.objectFit = box.dataset.fit;
      let tried = 0; imgTotal++;
      const done = () => { imgDone++; onImgProgress(); };
      img.onload = done;
      img.onerror = () => { tried++; if (tried === 1) img.src = window.commonsURL(rec[0], rec[2]); else { box.classList.add("noimg"); img.remove(); done(); } };
      img.src = "assets/img/" + key + ".jpg";
      box.insertBefore(img, box.firstChild);
      if (box.dataset.cap) {
        const c = document.createElement("div"); c.className = "cap";
        c.innerHTML = box.dataset.cap + (box.dataset.capsub ? "<small>" + box.dataset.capsub + "</small>" : "");
        box.appendChild(c);
      }
    });
  }

  /* ---------- decorative giant chapter numerals ---------- */
  slides.forEach((s, i) => {
    if (s.dataset.hud === "off") return;
    const b = document.createElement("div");
    b.className = "bignum"; b.textContent = ku(i + 1); b.dataset.par = "26";
    const after = Array.from(s.children).filter(c => c.matches(".bg,.shade,.hero")).pop();
    if (after) after.after(b); else s.prepend(b);
  });

  /* ---------- per-slide enter animation ---------- */
  function buildEnter(slide) {
    const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out", duration: 1.1 } });
    let t = 0.1;
    slide.querySelectorAll("[data-a]").forEach(el => {
      const at = el.dataset.d != null ? parseFloat(el.dataset.d) : t;
      t = at + (el.dataset.gap != null ? parseFloat(el.dataset.gap) : 0.12);
      const type = el.dataset.a;
      const o = el.dataset.dur ? { duration: parseFloat(el.dataset.dur) } : {};
      switch (type) {
        case "words":
          splitWords(el);
          tl.from(el.querySelectorAll(".w>span"), Object.assign({ yPercent: 120, rotate: -6, filter: "blur(6px)", duration: 1.05, ease: "power4.out", stagger: 0.05 }, o), at);
          break;
        case "up": tl.from(el, Object.assign({ y: 70, autoAlpha: 0 }, o), at); break;
        case "fade": tl.from(el, Object.assign({ autoAlpha: 0, duration: 1.4, ease: "power1.out" }, o), at); break;
        case "scale": tl.from(el, Object.assign({ scale: 0.4, autoAlpha: 0, ease: "back.out(2)", transformOrigin: "50% 50%" }, o), at); break;
        case "blur": tl.from(el, Object.assign({ autoAlpha: 0, filter: "blur(24px)", scale: 1.15, duration: 1.6 }, o), at); break;
        case "stagger": {
          const fromLeft = el.dataset.from === "left";
          tl.from(el.children, Object.assign(fromLeft ? { x: -90, autoAlpha: 0, stagger: 0.12 } : { y: 60, autoAlpha: 0, stagger: 0.1 }, o), at);
          break;
        }
        case "pop": tl.from(el.children, Object.assign({ scale: 0.4, autoAlpha: 0, stagger: 0.07, ease: "back.out(2.4)" }, o), at); break;
        case "flip":
          tl.from(el.children, Object.assign({ rotationY: -95, transformPerspective: 1100, transformOrigin: "100% 50%", autoAlpha: 0, stagger: 0.11, duration: 1.2, ease: "back.out(1.3)" }, o), at);
          break;
        case "reveal": {
          tl.fromTo(el, { clipPath: "inset(-30% 0% -30% 100%)" }, Object.assign({ clipPath: "inset(-30% 0% -30% 0%)", duration: 1.7, ease: "cine" }, o), at);
          const sl = el.parentElement.querySelector(".sweepline");
          if (sl) tl.fromTo(sl, { left: "100%", autoAlpha: 1 }, { left: "0%", duration: 1.7, ease: "cine" }, at).to(sl, { autoAlpha: 0, duration: 0.5 }, at + 1.6);
          tl.add(() => thump(62), at + 0.2);
          break;
        }
        case "scramble": {
          const txt = el.dataset.txt || (el.dataset.txt = el.textContent);
          tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, at)
            .to(el, { scrambleText: { text: txt, chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ·", revealDelay: 0.3, speed: 0.5 }, duration: 1.8, ease: "none" }, at);
          break;
        }
        case "mask": {
          const img = el.querySelector("img");
          const clip = { r: "inset(0 0 0 100%)", l: "inset(0 100% 0 0)", t: "inset(0 0 100% 0)", b: "inset(100% 0 0 0)" }[el.dataset.dir || "r"];
          tl.from(el, Object.assign({ clipPath: clip, duration: 1.5, ease: "cine" }, o), at);
          if (img) tl.from(img, { scale: 1.45, duration: 2.2, ease: "power2.out" }, at);
          break;
        }
        case "strips": {
          let cur = el.querySelector(".curtain");
          if (!cur) { cur = document.createElement("div"); cur.className = "curtain"; for (let k = 0; k < 7; k++) cur.appendChild(document.createElement("i")); el.appendChild(cur); }
          tl.to(cur.children, { yPercent: i => i % 2 ? 102 : -102, duration: 1.15, ease: "power3.inOut", stagger: { each: 0.07, from: "end" } }, at);
          const img = el.querySelector("img");
          if (img) tl.from(img, { scale: 1.4, filter: "grayscale(1) sepia(.5) brightness(.7)", duration: 2.4, ease: "power2.out" }, at);
          break;
        }
        case "draw": tl.from(el.matches("path,line,circle,ellipse,polyline,polygon,rect") ? el : el.querySelectorAll("path,line,circle,ellipse,polyline,polygon,rect"), Object.assign({ drawSVG: 0, duration: 1.8, ease: "power2.inOut", stagger: 0.06 }, o), at); break;
        case "growY": tl.from(el.children.length ? el.children : el, Object.assign({ scaleY: 0, transformOrigin: "50% 100%", stagger: 0.06, duration: 1.1, ease: "power3.out" }, o), at); break;
        case "growX": tl.from(el, Object.assign({ scaleX: 0, transformOrigin: el.dataset.origin || "100% 50%", duration: 1.6, ease: "cine" }, o), at); break;
        case "count": {
          const to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec || "0", 10);
          const obj = { v: parseFloat(el.dataset.from || 0) };
          const fmt = v => ku(v.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ","));
          el.textContent = fmt(obj.v);
          tl.to(obj, Object.assign({ v: to, duration: 2.2, ease: "expo.out", onUpdate: () => el.textContent = fmt(obj.v) }, o), at);
          tl.fromTo(el, { filter: "blur(6px)" }, { filter: "blur(0px)", duration: 1.2 }, at);
          break;
        }
      }
    });
    slide.querySelectorAll(".kb img").forEach((img, i) => {
      gsap.fromTo(img, { scale: 1.2, xPercent: i % 2 ? 2 : -2 }, { scale: 1.02, xPercent: 0, duration: 18, ease: "none" });
    });
    const fx = FX[slide.id]; if (fx) fx(tl, slide);
    return tl;
  }

  /* ---------- custom figure animations ---------- */
  const FX = {
    s1(tl, s) {
      gsap.to(s.querySelector(".sun .ring"), { rotation: -360, svgOrigin: "0 0", duration: 90, repeat: -1, ease: "none" });
      gsap.to(s.querySelector(".sun g"), { rotation: 360, svgOrigin: "0 0", duration: 140, repeat: -1, ease: "none" });
      tl.add(() => Dust.burst(1280, 420, 60), 1.4);
    },
    s2(tl, s) {
      if (!s.dataset.wired) {
        s.dataset.wired = 1;
        s.querySelectorAll("[data-go]").forEach(c => c.addEventListener("click", () => go(parseInt(c.dataset.go, 10), "portal")));
      }
    },
    s3(tl, s) {
      s.querySelectorAll(".pulse").forEach((p, i) => gsap.fromTo(p, { attr: { r: 14 }, opacity: 0.9 }, { attr: { r: 190 }, opacity: 0, duration: 3, repeat: -1, delay: i * 1.5, ease: "power1.out" }));
      gsap.to(s.querySelector(".sweep"), { rotation: 360, svgOrigin: "380 420", duration: 6, repeat: -1, ease: "none" });
    },
    s4(tl, s) {
      const morph = s.querySelector(".morph");
      const names = ["Urbilum", "Irbilum", "Arbaʾilu", "Arbairā", "Arbela", "Hewlêr"];
      const loop = gsap.timeline({ repeat: -1, delay: 2.6 });
      names.forEach((n, i) => {
        loop.to(morph, { scrambleText: { text: names[(i + 1) % names.length], chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", speed: 0.6 }, duration: 1.1, ease: "none" }).to({}, { duration: 1.6 });
      });
    },
    s5(tl, s) {
      const evs = Array.from(s.querySelectorAll(".ev")), comet = s.querySelector(".comet");
      evs.forEach(e => e.classList.remove("lit"));
      const start = 0.9, dur = 4.2, W = 1700;
      tl.set(comet, { autoAlpha: 1 }, start).fromTo(comet, { right: 0 }, { right: W, duration: dur, ease: "none" }, start).to(comet, { autoAlpha: 0, duration: 0.4 }, start + dur - 0.2);
      evs.forEach(ev => {
        const c = parseFloat(ev.style.right) + 88, at = start + dur * (c / W);
        const up = ev.classList.contains("up");
        tl.from(ev, { autoAlpha: 0, y: up ? -40 : 40, duration: 0.8 }, at)
          .from(ev.querySelector(".dot"), { scale: 0, ease: "back.out(3)", duration: 0.6 }, at)
          .add(() => { ev.classList.add("lit"); tick(); }, at);
      });
    },
    s6(tl, s) { gsap.to(s.querySelector(".istar g"), { rotation: 360, svgOrigin: "0 0", duration: 80, repeat: -1, ease: "none" }); },
    s8(tl, s) {
      const rig = s.querySelector(".rig"), lys = s.querySelectorAll(".ly"), note = s.querySelector(".p3note");
      tl.to(lys, { opacity: 1, duration: 0.5, stagger: 0.07 }, 3.0)
        .to(rig, { rotationX: 56, rotationZ: -24, y: 40, scale: 0.9, duration: 2.4, ease: "cine" }, 3.0)
        .to(note, { opacity: 1, duration: 0.8 }, 4.8)
        .add(() => whoosh(1.4, true, 0.08), 3.0);
      gsap.to(rig, { rotationZ: -10, duration: 6, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 6.6 });
    },
    s11(tl, s) {
      const line = s.querySelector(".mline"), num = s.querySelector(".mnum"), o = { v: 0 };
      tl.set(line, { opacity: 1 }, 2.0)
        .fromTo(line, { attr: { y1: 840, y2: 840 } }, { attr: { y1: 120, y2: 120 }, duration: 2.6, ease: "power2.inOut" }, 2.0)
        .to(o, { v: 36, duration: 2.6, ease: "power2.inOut", onUpdate: () => num.textContent = ku(Math.round(o.v)) + " م" }, 2.0)
        .to(line, { opacity: 0, duration: 0.5 }, 4.7)
        .from(s.querySelector(".person"), { autoAlpha: 0, y: 20, duration: 0.8 }, 2.6);
    },
    s13(tl, s) {
      tl.from(s.querySelectorAll(".girih polygon"), { drawSVG: 0, duration: 1.6, ease: "power2.inOut", stagger: { each: 0.015, from: "random" } }, 0.3);
      gsap.to(s.querySelector(".girihbg"), { rotation: 3, duration: 14, yoyo: true, repeat: -1, ease: "sine.inOut" });
    },
    s15(tl, s) {
      if (s.dataset.wired) return; s.dataset.wired = 1;
      const tip = s.querySelector("#ctip"), line = s.querySelector("#ctl"), box = s.querySelector("#ctb");
      s.querySelectorAll(".hit").forEach(h => {
        h.addEventListener("mouseenter", () => {
          const x = parseFloat(h.dataset.x), y = parseFloat(h.dataset.y);
          s.querySelector("#ctm").textContent = h.dataset.m;
          s.querySelector("#ct1").textContent = "زۆرترین: " + ku(h.dataset.max) + "°";
          s.querySelector("#ct2").textContent = "کەمترین: " + ku(h.dataset.min) + "°";
          s.querySelector("#ct3").textContent = "باران: " + ku(h.dataset.r) + " ملم";
          line.setAttribute("x1", x); line.setAttribute("x2", x);
          gsap.to(box, { x: Math.min(Math.max(x, 120), 1120), y: Math.max(y - 14, 140), duration: 0.35, ease: "power3.out" });
          gsap.to(tip, { opacity: 1, duration: 0.25 });
          tick();
        });
        h.addEventListener("mouseleave", () => gsap.to(tip, { opacity: 0, duration: 0.3 }));
      });
    },
    s16(tl, s) {
      tl.from(s.querySelectorAll(".pp"), { scale: 0, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(3)", stagger: { each: 0.016, grid: [10, 10], from: [1, 0] } }, 0.8);
    },
    s17(tl, s) {
      s.querySelectorAll(".car").forEach((g, i) => gsap.to(g, { rotation: i % 2 ? -360 : 360, svgOrigin: "450 450", duration: 24 + i * 7, repeat: -1, ease: "none" }));
      s.querySelectorAll(".ringpulse").forEach((p, i) => gsap.fromTo(p, { attr: { r: 40 }, opacity: 0.6 }, { attr: { r: 430 }, opacity: 0, duration: 5, delay: i * 2.5, repeat: -1, ease: "power1.out" }));
    },
    s20(tl, s) {
      tl.add(() => { Dust.burst(960, 330, 140); chime(); }, 0.8);
      gsap.to(s.querySelectorAll(".mem"), { y: -10, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.3, from: "center" }, delay: 3.5 });
    }
  };

  /* ---------- transition overlays ---------- */
  const shutter = document.getElementById("shutter"), strips = shutter.children;
  const sliceBox = document.getElementById("slices"), slices = sliceBox.children;
  const flash = document.getElementById("flash"), ringEl = document.getElementById("ring");
  const kgrid = document.getElementById("kgrid");
  (function buildKilim() {
    const cols = 16, rows = 9, c = 120;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const d = document.createElement("i");
      const accent = (r * 3 + q) % 7 === 0 ? "g" : (r + q * 2) % 9 === 0 ? "c" : (r + q) % 2 ? "a" : "b";
      d.className = "kd " + accent;
      d.style.left = (q * c + c / 2 - 86) + "px"; d.style.top = (r * c + c / 2 - 86) + "px";
      kgrid.appendChild(d);
    }
    gsap.set(kgrid.children, { scale: 0, rotation: 45 });
  })();
  const kds = kgrid.children;

  const TR = {
    fade(a, b) { return gsap.timeline().set(b, { zIndex: 3, autoAlpha: 0 }).to(b, { autoAlpha: 1, duration: 0.9 }).to(a, { autoAlpha: 0, duration: 0.9 }, 0); },
    portal(a, b) {
      const ox = ptr.x, oy = ptr.y;
      return gsap.timeline()
        .set(b, { zIndex: 3, clipPath: `circle(0px at ${ox}px ${oy}px)` })
        .set(ringEl, { left: ox, top: oy, scale: 0, autoAlpha: 1 })
        .to(b, { clipPath: `circle(2300px at ${ox}px ${oy}px)`, duration: 1.5, ease: "cine" })
        .to(ringEl, { scale: 24, autoAlpha: 0, duration: 1.5, ease: "cine" }, 0)
        .to(a, { scale: 1.16, filter: "blur(10px) brightness(.4)", duration: 1.5, ease: "cine" }, 0);
    },
    iris(a, b) { ptr.x = 960; ptr.y = 540; return TR.portal(a, b); },
    wipe(a, b, dir) {
      const from = dir > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
      return gsap.timeline()
        .set(b, { zIndex: 3, clipPath: from }).set(flash, { opacity: 1, left: dir > 0 ? "100%" : "-30%" })
        .to(b, { clipPath: "inset(0 0 0 0%)", duration: 1.25, ease: "cine" })
        .to(flash, { left: dir > 0 ? "-30%" : "100%", duration: 1.25, ease: "cine" }, 0)
        .to(a, { x: dir > 0 ? -260 : 260, filter: "brightness(.4)", duration: 1.25, ease: "cine" }, 0)
        .set(flash, { opacity: 0 });
    },
    blinds(a, b) {
      return gsap.timeline().set(b, { autoAlpha: 0 })
        .to(strips, { scaleX: 1, transformOrigin: "100% 50%", duration: 0.5, stagger: 0.045, ease: "power2.in" })
        .add(() => { gsap.set(b, { autoAlpha: 1, zIndex: 3 }); gsap.set(a, { autoAlpha: 0 }); })
        .to(strips, { scaleX: 0, transformOrigin: "0% 50%", duration: 0.55, stagger: 0.045, ease: "power2.out" });
    },
    slices(a, b, dir) {
      const o = i => (i % 2 ? "0% 50%" : "100% 50%"), o2 = i => (i % 2 ? "100% 50%" : "0% 50%");
      return gsap.timeline().set(b, { autoAlpha: 0 })
        .to(a, { x: dir > 0 ? -120 : 120, duration: 1.0, ease: "power2.in" }, 0)
        .fromTo(slices, { scaleX: 0, transformOrigin: o }, { scaleX: 1, duration: 0.55, stagger: 0.05, ease: "power3.in" }, 0)
        .add(() => { gsap.set(b, { autoAlpha: 1, zIndex: 3 }); gsap.set(a, { autoAlpha: 0 }); })
        .set(slices, { transformOrigin: o2 })
        .to(slices, { scaleX: 0, duration: 0.6, stagger: 0.05, ease: "power3.out" })
        .from(b, { x: dir > 0 ? 120 : -120, duration: 0.9, ease: "power3.out" }, "<");
    },
    kilim(a, b, dir) {
      const from = dir > 0 ? [1, 0.5] : [0, 0.5];
      return gsap.timeline().set(b, { autoAlpha: 0 })
        .to(kds, { scale: 1, duration: 0.45, ease: "power2.in", stagger: { grid: [9, 16], from, amount: 0.7 } })
        .to(a, { scale: 0.92, filter: "brightness(.5)", duration: 1.1 }, 0)
        .add(() => { gsap.set(b, { autoAlpha: 1, zIndex: 3 }); gsap.set(a, { autoAlpha: 0 }); })
        .to(kds, { scale: 0, duration: 0.5, ease: "power2.out", stagger: { grid: [9, 16], from, amount: 0.7 } })
        .from(b, { scale: 1.08, duration: 1.2, ease: "power3.out" }, "<");
    },
    zoom(a, b) {
      return gsap.timeline()
        .set(b, { zIndex: 3, autoAlpha: 0, scale: 0.78, filter: "blur(16px)" })
        .to(a, { scale: 1.4, autoAlpha: 0, filter: "blur(16px)", duration: 1.1, ease: "power2.in" })
        .to(b, { scale: 1, autoAlpha: 1, filter: "blur(0px)", duration: 1.3, ease: "power3.out" }, 0.5);
    },
    diag(a, b, dir) {
      const o = { p: 135 };
      const set = () => {
        const p = o.p;
        b.style.clipPath = dir > 0 ? `polygon(${p}% 0%, 135% 0%, 135% 100%, ${p - 35}% 100%)` : `polygon(${100 - p}% 0%, -35% 0%, -35% 100%, ${135 - p}% 100%)`;
      };
      return gsap.timeline().set(b, { zIndex: 3 }).add(set)
        .to(o, { p: 0, duration: 1.35, ease: "cine", onUpdate: set })
        .to(a, { scale: 0.9, filter: "brightness(.35)", duration: 1.35, ease: "cine" }, 0);
    },
    push(a, b, dir) {
      return gsap.timeline()
        .set(b, { zIndex: 3, xPercent: dir > 0 ? -100 : 100, rotationY: dir > 0 ? 28 : -28, transformOrigin: dir > 0 ? "100% 50%" : "0% 50%" })
        .set(a, { transformOrigin: dir > 0 ? "0% 50%" : "100% 50%" })
        .to(a, { xPercent: dir > 0 ? 100 : -100, rotationY: dir > 0 ? -28 : 28, filter: "brightness(.3)", duration: 1.3, ease: "cine" })
        .to(b, { xPercent: 0, rotationY: 0, duration: 1.3, ease: "cine" }, 0);
    },
    rise(a, b, dir) {
      return gsap.timeline()
        .set(b, { zIndex: 3, yPercent: dir > 0 ? 100 : -100 })
        .to(b, { yPercent: 0, duration: 1.25, ease: "cine" })
        .to(a, { yPercent: dir > 0 ? -30 : 30, filter: "brightness(.3)", scale: 0.94, duration: 1.25, ease: "cine" }, 0);
    }
  };

  /* ---------- HUD ---------- */
  const segs = document.getElementById("segs");
  slides.forEach((s, i) => { const e = document.createElement("i"); e.title = s.dataset.title || ""; e.onclick = () => go(i, "portal"); segs.appendChild(e); });
  const counter = document.getElementById("counter"), section = document.getElementById("section"), hud = document.getElementById("ui");
  function updateHUD(i, dir) {
    Array.from(segs.children).forEach((e, k) => { e.classList.toggle("on", k <= i); e.classList.toggle("cur", k === i); });
    counter.innerHTML = "<span class='cw'><b>" + ku(String(i + 1).padStart(2, "0")) + "</b></span> / " + ku(N);
    gsap.from(counter.querySelector("b"), { yPercent: dir > 0 ? 100 : -100, duration: 0.7, ease: "power3.out" });
    gsap.fromTo(section, { autoAlpha: 0, x: -20 }, { autoAlpha: 1, x: 0, duration: 0.6 });
    section.textContent = slides[i].dataset.title || "";
    gsap.to(hud, { autoAlpha: slides[i].dataset.hud === "off" ? 0 : 1, duration: 0.6 });
    document.getElementById("hint").style.opacity = i <= 2 ? 1 : 0;
    document.querySelectorAll("#overview .o").forEach((o, k) => o.classList.toggle("cur", k === i));
  }

  /* ---------- navigation ---------- */
  function enter(i) {
    let tl;
    ctxs[i] = gsap.context(() => { tl = buildEnter(slides[i]); }, slides[i]);
    return tl;
  }
  function go(i, forceTr) {
    if (busy || introOn || i === cur || i < 0 || i >= N) return;
    busy = true;
    const prev = cur, dir = i > prev ? 1 : -1, b = slides[i];
    const enterTL = enter(i);
    b.classList.add("is-active");
    updateHUD(i, dir);
    if (prev < 0) { gsap.set(b, { autoAlpha: 1 }); enterTL.play(0); cur = i; busy = false; return; }
    const a = slides[prev];
    const name = forceTr || (dir > 0 ? (b.dataset.tr || "fade") : (a.dataset.tr || "fade"));
    const tr = (TR[name] || TR.fade)(a, b, dir);
    whoosh(Math.min(1.5, tr.duration() * 0.9), dir > 0, 0.2);
    tr.add(() => enterTL.play(0), Math.max(0, tr.duration() * 0.55));
    tr.eventCallback("onComplete", () => {
      a.classList.remove("is-active");
      if (ctxs[prev]) { ctxs[prev].revert(); ctxs[prev] = null; }
      gsap.set(a, { clearProps: "all" });
      gsap.set(b, { clearProps: "zIndex,clipPath,transform,filter,transformOrigin" });
      b.style.clipPath = "";
      cur = i; busy = false;
    });
  }
  const next = () => go(cur + 1), prev = () => go(cur - 1);

  document.addEventListener("keydown", e => {
    if (document.getElementById("loader")) { if (e.key === "Enter" || e.key === " ") start(); return; }
    if (introOn) { skipIntro(); return; }
    const k = e.key;
    if (k === "ArrowLeft" || k === " " || k === "PageDown" || k === "ArrowDown") { e.preventDefault(); next(); }
    else if (k === "ArrowRight" || k === "PageUp" || k === "ArrowUp") { e.preventDefault(); prev(); }
    else if (k === "Home") go(0, "portal");
    else if (k === "End") go(N - 1, "portal");
    else if (k === "f" || k === "F") toggleFS();
    else if (k === "o" || k === "O") toggleOverview();
    else if (k === "s" || k === "S") toggleSources();
    else if (k === "m" || k === "M") toggleSound();
    else if (k === "Escape") { document.getElementById("overview").classList.remove("open"); document.getElementById("sources").classList.remove("open"); }
  });
  // tap / click anywhere on the stage: left half = next, right half = previous (RTL)
  document.getElementById("viewport").addEventListener("click", e => {
    if (introOn || cur < 0) return;
    if (e.target.closest("[data-go],button,a,.srcbtn,#segs,#sources,.hit,#overview")) return;
    const p = toDeck(e.clientX, e.clientY);
    if (p.x < 0 || p.x > 1920) return;
    p.x < 960 ? next() : prev();
  });
  document.getElementById("rot-ok").addEventListener("click", () => { document.body.classList.add("portrait-ok"); });
  document.getElementById("intro").addEventListener("click", () => introOn && skipIntro());
  let tx = null;
  window.addEventListener("touchstart", e => tx = e.touches[0].clientX, { passive: true });
  window.addEventListener("touchend", e => {
    if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) dx > 0 ? next() : prev();
  });
  let wheelLock = 0;
  window.addEventListener("wheel", e => {
    const now = Date.now(); if (now - wheelLock < 1400 || Math.abs(e.deltaY) < 30) return;
    wheelLock = now; e.deltaY > 0 ? next() : prev();
  }, { passive: true });

  function toggleFS() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen && document.exitFullscreen();
  }
  function toggleOverview() { document.getElementById("overview").classList.toggle("open"); }
  function toggleSources() { if (cur === N - 1) document.getElementById("sources").classList.toggle("open"); }
  function toggleSound() { SND.on = !SND.on; document.getElementById("btn-snd").classList.toggle("off", !SND.on); if (SND.on) tick(); }
  window.toggleSources = toggleSources;
  document.getElementById("btn-fs").onclick = toggleFS;
  document.getElementById("btn-ov").onclick = toggleOverview;
  document.getElementById("btn-next").onclick = next;
  document.getElementById("btn-prev").onclick = prev;
  document.getElementById("btn-snd").onclick = toggleSound;

  const og = document.querySelector("#overview .g");
  slides.forEach((s, i) => {
    const d = document.createElement("div"); d.className = "o";
    d.innerHTML = "<b>" + ku(String(i + 1).padStart(2, "0")) + "</b><span>" + (s.dataset.title || "") + "</span>";
    d.onclick = () => { toggleOverview(); go(i, "zoom"); };
    og.appendChild(d);
  });

  const credits = document.getElementById("credits");
  Object.keys(window.IMAGES).forEach(k => {
    const r = window.IMAGES[k], li = document.createElement("li");
    li.innerHTML = '<a class="latin" target="_blank" rel="noopener" href="' + window.commonsPage(r[0]) + '">' + r[0] + "</a> — <span class='latin'>" + r[1] + "</span>";
    credits.appendChild(li);
  });

  /* ---------- ambient gold dust (reacts to the cursor, can burst) ---------- */
  const Dust = (function () {
    const c = document.getElementById("fx"), x = c.getContext("2d");
    c.width = 1920; c.height = 1080;
    const P = Array.from({ length: TOUCH ? 36 : 90 }, () => mk(Math.random() * 1920, Math.random() * 1080));
    function mk(px, py, vx, vy, life) {
      return { x: px, y: py, r: Math.random() * 2.2 + 0.4, vx: vx != null ? vx : (Math.random() - 0.5) * 0.25, vy: vy != null ? vy : -Math.random() * 0.35 - 0.05, a: Math.random() * 0.5 + 0.2, t: Math.random() * 6.28, life: life || 0 };
    }
    (function frame() {
      x.clearRect(0, 0, 1920, 1080);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 22000) { const f = (22000 - d2) / 22000 * 0.9; p.x += dx / Math.sqrt(d2 + 1) * f; p.y += dy / Math.sqrt(d2 + 1) * f; }
        p.x += p.vx; p.y += p.vy; p.t += 0.02;
        if (p.life) { p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.02; p.life--; if (p.life <= 0) { P.splice(i, 1); continue; } }
        else if (p.y < -10) { p.y = 1090; p.x = Math.random() * 1920; }
        const al = p.a * (0.6 + 0.4 * Math.sin(p.t)) * (p.life ? Math.min(1, p.life / 60) : 1);
        x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283);
        x.fillStyle = "rgba(243,205,124," + al + ")"; x.shadowBlur = TOUCH ? 0 : 10; x.shadowColor = "rgba(224,166,62,.9)"; x.fill();
      }
      requestAnimationFrame(frame);
    })();
    return {
      burst(bx, by, n) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * 6.283, s = Math.random() * 7 + 1.5;
          const p = mk(bx, by, Math.cos(a) * s, Math.sin(a) * s - 1.5, 90 + Math.random() * 90);
          p.r = Math.random() * 3 + 0.8; p.a = 0.9; P.push(p);
        }
      }
    };
  })();

  /* ---------- custom cursor, spotlight, tilt, parallax ---------- */
  const cursor = document.getElementById("cursor"), cdot = document.getElementById("cdot"), spot = document.getElementById("spot");
  const cx = gsap.quickTo(cursor, "x", { duration: 0.45, ease: "power3" }), cy = gsap.quickTo(cursor, "y", { duration: 0.45, ease: "power3" });
  const dx = gsap.quickTo(cdot, "x", { duration: 0.08 }), dy = gsap.quickTo(cdot, "y", { duration: 0.08 });
  let idleT, tiltEl = null;
  window.addEventListener("mousemove", e => {
    cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY);
    document.body.classList.remove("idle"); clearTimeout(idleT);
    idleT = setTimeout(() => document.body.classList.add("idle"), 2600);
    const p = toDeck(e.clientX, e.clientY); ptr.x = p.x; ptr.y = p.y;
    spot.style.setProperty("--x", p.x + "px"); spot.style.setProperty("--y", p.y + "px");
    const hov = e.target.closest && e.target.closest("[data-go],[data-tilt],button,.srcbtn,.hit,#segs i,#overview .o,a");
    cursor.classList.toggle("big", !!hov);
    // tilt
    const te = e.target.closest && e.target.closest("[data-tilt]");
    if (tiltEl && tiltEl !== te) { gsap.to(tiltEl, { rotationX: 0, rotationY: 0, y: 0, duration: 0.6, ease: "power3.out" }); tiltEl = null; }
    if (te) {
      tiltEl = te; const r = te.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(te, { rotationY: px * 16, rotationX: -py * 12, y: -6, transformPerspective: 900, duration: 0.5, ease: "power2.out" });
    }
    if (cur < 0) return;
    const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
    slides[cur].querySelectorAll("[data-par]").forEach(el => {
      const k = parseFloat(el.dataset.par);
      gsap.to(el, { x: nx * k, y: ny * k, duration: 1.2, ease: "power2.out", overwrite: "auto" });
    });
  });
  window.addEventListener("mousedown", e => { const p = toDeck(e.clientX, e.clientY); ptr.x = p.x; ptr.y = p.y; gsap.fromTo(cursor, { scale: 0.7 }, { scale: 1, duration: 0.4, ease: "back.out(3)" }); });

  /* ---------- cinematic intro: the tell rises layer by layer ---------- */
  const ERAS = [[-5000, "یەکەم نیشتەجێبوون"], [-2300, "ئیربیلوم"], [-1000, "ئەربائیلوی ئاشووری"], [-331, "ئەربیلا و ئەسکەندەر"], [1190, "سەردەمی کۆکبۆری"], [1851, "عوسمانی"], [2026, "هەولێری ئەمڕۆ"]];
  let introTL = null;
  function yearText(v) { v = Math.round(v); return v < 0 ? ku(Math.abs(v)) + " پ.ز" : ku(v) + " ز"; }
  function playIntro() {
    const I = document.getElementById("intro"); introOn = true; I.classList.add("on");
    const Y = I.querySelector(".iyear"), E = I.querySelector(".iera"), T = I.querySelector(".ititle");
    const layers = I.querySelectorAll(".il"), houses = I.querySelectorAll(".itown > *"), sun = I.querySelector(".isun");
    const o = { v: -5000 };
    const tl = introTL = gsap.timeline({ onComplete: endIntro });
    gsap.set(layers, { scaleY: 0, transformOrigin: "50% 100%", autoAlpha: 0 });
    tl.from(I.querySelector(".ihz"), { drawSVG: "50% 50%", duration: 1.2, ease: "power3.inOut" }, 0.2)
      .from(Y, { autoAlpha: 0, y: 30, duration: 0.8 }, 0.4)
      .from(E, { autoAlpha: 0, duration: 0.8 }, 0.6)
      .from(I.querySelector(".iskip"), { autoAlpha: 0, duration: 1 }, 1.0);
    layers.forEach((L, k) => {
      const at = 1.2 + k * 0.62;
      tl.to(L, { scaleY: 1, autoAlpha: 1, duration: 0.55, ease: "power3.out" }, at)
        .to(o, { v: ERAS[k][0], duration: 0.55, ease: "power2.out", onUpdate: () => Y.textContent = yearText(o.v) }, at)
        .add(() => { E.textContent = "چینی " + ku(k + 1) + " — " + ERAS[k][1]; thump(60 + k * 14); }, at);
    });
    const tEnd = 1.2 + 7 * 0.62;
    tl.from(houses, { y: 40, autoAlpha: 0, duration: 0.5, stagger: 0.02, ease: "power3.out" }, tEnd)
      .from(sun, { y: 360, autoAlpha: 0, duration: 2.2, ease: "power2.out" }, tEnd + 0.2)
      .to(I.querySelector(".irays"), { rotation: 30, svgOrigin: "0 0", duration: 4, ease: "none" }, tEnd + 0.2)
      .to([Y, E], { autoAlpha: 0, y: -30, duration: 0.6 }, tEnd + 0.9)
      .fromTo(T, { autoAlpha: 0, scale: 0.7, filter: "blur(20px)" }, { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1.4, ease: "power3.out" }, tEnd + 1.1)
      .add(() => { chime(); Dust.burst(960, 300, 80); }, tEnd + 1.2)
      .addLabel("out", tEnd + 2.9)
      .add(() => { boom(); go0(); }, "out")
      .to(I, { scale: 1.8, autoAlpha: 0, filter: "blur(10px)", duration: 1.3, ease: "power2.in" }, "out");
  }
  function go0() { introOn = false; go(0); introOn = true; }
  function skipIntro() { if (introTL) introTL.timeScale(7); }
  function endIntro() { introOn = false; document.getElementById("intro").remove(); }

  /* ---------- loader / start ---------- */
  const lbar = document.querySelector("#loader .bar i"), lbtn = document.querySelector("#loader button");
  let ready = false;
  function onImgProgress() {
    if (!lbar) return;
    gsap.to(lbar, { width: Math.min(100, imgDone / imgTotal * 100) + "%", duration: 0.4 });
    if (imgDone >= imgTotal) showStart();
  }
  function showStart() { if (ready) return; ready = true; gsap.to(lbtn, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }); }
  function start() {
    const L = document.getElementById("loader"); if (!L || !ready) return;
    ac(); whoosh(1.2, true, 0.12);
    document.body.classList.add("started");
    if (TOUCH) {
      const de = document.documentElement;
      const rq = de.requestFullscreen || de.webkitRequestFullscreen;
      try { const pr = rq && rq.call(de, { navigationUI: "hide" }); if (pr && pr.then) pr.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); setTimeout(fit, 300); }).catch(() => {}); } catch (err) {}
    }
    gsap.to(L, { autoAlpha: 0, duration: 0.8, ease: "power2.inOut", onComplete: () => { L.remove(); playIntro(); } });
  }
  lbtn.addEventListener("click", start);

  mountImages();
  kurdishDigits(document.body);

  /* ---------- PDF / print mode (#print = auto-print, #printview = layout only) ---------- */
  function setupPrint(auto) {
    document.body.classList.add("printing");
    ["loader", "intro"].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); });
    const src = document.getElementById("sources");
    const sp = document.createElement("section"); sp.className = "slide srcpage"; sp.id = "s21"; sp.dataset.title = "سەرچاوەکان";
    sp.appendChild(src); src.classList.add("open");
    slides[N - 1].after(sp);
    const all = slides.concat([sp]);
    all.forEach((sl, i) => {
      sl.classList.add("is-active");
      const f = document.createElement("div"); f.className = "pfoot";
      f.innerHTML = '<span class="pn"><b>' + ku(String(i + 1).padStart(2, "0")) + "</b> / " + ku(all.length) + '</span><span class="pb"><b>هەولێر</b> · ' + (sl.dataset.title || "") + "</span>";
      sl.appendChild(f);
    });
    if (auto) {
      const t0 = Date.now();
      (function wait() {
        if (imgDone >= imgTotal || Date.now() - t0 > 25000) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => window.print(), 900));
        else setTimeout(wait, 300);
      })();
    }
  }
  function openPDF() { window.open(location.href.split("#")[0] + "#print", "_blank"); }
  document.getElementById("btn-pdf").onclick = openPDF;
  document.addEventListener("keydown", e => { if ((e.key === "p" || e.key === "P") && !e.ctrlKey && !e.metaKey && !document.body.classList.contains("printing")) openPDF(); });
  if (location.hash === "#print" || location.hash === "#printview") { setupPrint(location.hash === "#print"); return; }

  gsap.set(lbtn, { y: 20 });
  gsap.from("#loader .lt", { yPercent: 40, autoAlpha: 0, duration: 1.4, ease: "power4.out" });
  gsap.from("#loader .ls", { autoAlpha: 0, letterSpacing: "1.4em", duration: 2, ease: "power3.out" });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(showStart, 5500));
  if (location.hash === "#auto") { SND.on = false; ready = true; document.body.classList.add("started"); setTimeout(() => { document.getElementById("loader").remove(); document.getElementById("intro").remove(); go(0); }, 300); }
  window.__go = (i, t) => go(i, t);
  window.__state = () => ({ cur, busy, introOn });
})();
