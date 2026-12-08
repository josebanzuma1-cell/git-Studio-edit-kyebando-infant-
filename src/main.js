import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
root.classList.add("js");
if (reduced) root.classList.add("reduced");

const WHATSAPP_NUMBER = "256752521423";

/* ============ critters: letters with eyes ============ */
function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function buildCritter(critter) {
  const body = el("span", "critter-body");
  const glyph = el("span", "critter-glyph");
  glyph.textContent = critter.dataset.letter || "A";
  const eyes = el("span", "critter-eyes");
  for (let i = 0; i < 2; i++) {
    const eye = el("span", "eye");
    eye.append(el("span", "pupil"));
    eyes.append(eye);
  }
  const cheeks = el("span", "critter-cheeks");
  cheeks.append(el("i"), el("i"));
  body.append(glyph, eyes, cheeks);
  const legs = el("span", "critter-legs");
  legs.append(el("i"), el("i"));
  critter.replaceChildren(body, legs);
}

const critters = [...document.querySelectorAll(".critter")];
critters.forEach(buildCritter);

/* pupils follow the pointer; on touch screens they wander on their own */
const eyes = [...document.querySelectorAll(".eye, .wm-eyeball")];
const look = { x: innerWidth / 2, y: innerHeight * 0.35 };
const gaze = { ...look };
let lastPointer = 0;

window.addEventListener(
  "pointermove",
  (e) => {
    look.x = e.clientX;
    look.y = e.clientY;
    lastPointer = performance.now();
  },
  { passive: true },
);

if (!finePointer) {
  setInterval(() => {
    if (performance.now() - lastPointer < 4000) return;
    look.x = gsap.utils.random(0, innerWidth);
    look.y = gsap.utils.random(0, innerHeight);
  }, 1800);
}

function trackEyes() {
  gaze.x += (look.x - gaze.x) * 0.16;
  gaze.y += (look.y - gaze.y) * 0.16;
  for (const eye of eyes) {
    const r = eye.getBoundingClientRect();
    if (r.bottom < -40 || r.top > innerHeight + 40 || r.width === 0) continue;
    const dx = gaze.x - (r.left + r.width / 2);
    const dy = gaze.y - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy) || 1;
    const reach = r.width * (eye.classList.contains("wm-eyeball") ? 0.24 : 0.22);
    const k = Math.min(1, dist / 260) * reach;
    eye.firstElementChild.style.transform = `translate(${(dx / dist) * k}px, ${(dy / dist) * k}px)`;
  }
  requestAnimationFrame(trackEyes);
}
requestAnimationFrame(trackEyes);

function blink(target, twice = false) {
  return gsap.to(target, {
    scaleY: 0.08,
    duration: 0.07,
    yoyo: true,
    repeat: twice ? 3 : 1,
    ease: "power1.inOut",
  });
}

function scheduleBlinks(critter) {
  const eyePair = critter.querySelectorAll(".eye");
  const next = () => {
    window.setTimeout(() => {
      blink(eyePair, Math.random() < 0.25).then(next);
    }, gsap.utils.random(2000, 6500));
  };
  next();
}

function hop(critter) {
  if (critter.dataset.busy) return;
  critter.dataset.busy = "1";
  const body = critter.querySelector(".critter-body");
  const eyePair = critter.querySelectorAll(".eye");
  const lift = critter.offsetHeight * 0.32;
  gsap
    .timeline({ onComplete: () => delete critter.dataset.busy })
    .to(body, { scaleY: 0.78, scaleX: 1.16, duration: 0.12, ease: "power2.out" })
    .to(eyePair, { scale: 1.25, duration: 0.15 }, "<")
    .to(body, { y: -lift, scaleY: 1.12, scaleX: 0.92, rotation: gsap.utils.random([-14, 14]), duration: 0.3, ease: "power2.out" })
    .to(body, { y: 0, rotation: 0, scaleY: 1, scaleX: 1, duration: 0.65, ease: "bounce.out" })
    .to(eyePair, { scale: 1, duration: 0.3 }, "-=0.4");
}

critters.forEach((critter) => {
  if (!reduced) scheduleBlinks(critter);
  if (critter.closest(".preloader")) return;
  if (!reduced && !critter.closest(".preloader")) {
    critter.classList.add("critter-float");
    critter.style.setProperty("--delay", `${gsap.utils.random(-3, 0).toFixed(2)}s`);
  }
  critter.addEventListener("pointerenter", () => !reduced && hop(critter));
  critter.addEventListener("click", () => !reduced && hop(critter));
});

/* ============ smooth scroll ============ */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

function scrollToTarget(hash) {
  const target = hash === "#top" ? 0 : document.querySelector(hash);
  if (target === null) return;
  if (lenis) lenis.scrollTo(target, { offset: hash === "#top" ? 0 : -76, duration: 1.4 });
  else if (target === 0) window.scrollTo({ top: 0 });
  else target.scrollIntoView();
}

/* ============ nav ============ */
const nav = document.getElementById("nav");
const toggle = document.getElementById("navToggle");
const menu = document.getElementById("mobileMenu");
let lastY = 0;

function onScroll() {
  const y = window.scrollY;
  nav.classList.toggle("scrolled", y > 40);
  if (!document.body.classList.contains("menu-open")) {
    nav.classList.toggle("hidden", y > 640 && y > lastY + 2);
    if (y < lastY - 2) nav.classList.remove("hidden");
  }
  lastY = y;
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("menu-open", open);
  if (open) {
    menu.hidden = false;
    lenis?.stop();
    if (!reduced) {
      gsap.fromTo(menu, { clipPath: "circle(0% at 92% 4%)" }, { clipPath: "circle(150% at 92% 4%)", duration: 0.7, ease: "power3.inOut" });
      gsap.fromTo(menu.querySelectorAll("nav a, .btn, .mobile-menu-phone"), { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, delay: 0.2, duration: 0.6, ease: "power3.out" });
    }
  } else {
    lenis?.start();
    menu.hidden = true;
  }
}
toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden) setMenu(false);
});

document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  const hash = link.getAttribute("href");
  if (hash.length < 2) return;
  e.preventDefault();
  if (!menu.hidden) setMenu(false);
  scrollToTarget(hash);
  if (hash !== "#top") history.replaceState(null, "", hash);
});

const navLinks = [...document.querySelectorAll(".nav-links a")];
navLinks.forEach((link) => {
  const section = document.querySelector(link.getAttribute("href"));
  if (!section) return;
  ScrollTrigger.create({
    trigger: section,
    start: "top 45%",
    end: "bottom 45%",
    onToggle: (self) => link.classList.toggle("active", self.isActive),
  });
});

/* ============ magnetic buttons ============ */
if (finePointer && !reduced) {
  document.querySelectorAll(".magnetic").forEach((btn) => {
    const xTo = gsap.quickTo(btn, "x", { duration: 0.5, ease: "power3.out" });
    const yTo = gsap.quickTo(btn, "y", { duration: 0.5, ease: "power3.out" });
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
    });
    btn.addEventListener("pointerleave", () => {
      xTo(0);
      yTo(0);
    });
  });
}

/* ============ squiggles ============ */
document.querySelectorAll(".squiggle path").forEach((p) => p.setAttribute("pathLength", "1"));
root.classList.add("squiggles-ready");

function drawSquiggle(svg) {
  svg.classList.add("drawn");
}

/* ============ hero intro ============ */
function startHero() {
  if (reduced) {
    document.querySelectorAll(".squiggle").forEach(drawSquiggle);
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
  tl.fromTo(".hero-title .mask > span", { yPercent: 110 }, { yPercent: 0, y: 0, duration: 1.1, stagger: 0.12 })
    .to(".reveal-hero", { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: "power3.out" }, 0.25)
    .add(() => drawSquiggle(document.querySelector(".hero-title .squiggle")), 0.7)
    .from(".hero-card-main", { yPercent: 40, opacity: 0, duration: 1.2, ease: "expo.out" }, 0.35)
    .from(".hero-card-left", { yPercent: 50, rotation: -14, opacity: 0, duration: 1.2, ease: "expo.out" }, 0.5)
    .from(".hero-card-right", { yPercent: 50, rotation: 14, opacity: 0, duration: 1.2, ease: "expo.out" }, 0.55)
    .from(".hero-critter", { scale: 0, rotation: -40, duration: 0.9, stagger: 0.12, ease: "back.out(2.4)" }, 0.9)
    .from(".hero-clouds", { yPercent: 60, duration: 1.1 }, 0.4);

  if (finePointer) {
    const stage = document.querySelector(".hero-stage");
    const layers = [
      [".hero-card-left", 14],
      [".hero-card-right", 14],
      [".hero-card-main", 6],
      [".hc-a", 26],
      [".hc-b", 30],
      [".hc-c", 22],
    ].map(([sel, depth]) => {
      const node = stage.querySelector(sel);
      return node && { depth, x: gsap.quickTo(node, "x", { duration: 1, ease: "power3.out" }), y: gsap.quickTo(node, "y", { duration: 1, ease: "power3.out" }) };
    }).filter(Boolean);
    document.querySelector(".hero").addEventListener("pointermove", (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      layers.forEach((l) => {
        l.x(nx * l.depth);
        l.y(ny * l.depth * 0.6);
      });
    });
  }

  gsap.to(".hero-stage", {
    yPercent: 12,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });
}

/* ============ preloader ============ */
function runPreloader() {
  const pre = document.getElementById("preloader");
  if (!pre) return startHero();
  if (reduced) {
    pre.remove();
    return startHero();
  }
  document.body.classList.add("is-loading");
  lenis?.stop();
  const crits = pre.querySelectorAll(".critter");
  const fontsReady = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]);

  fontsReady.then(() => {
    gsap
      .timeline()
      .from(crits, { y: 90, opacity: 0, scale: 0.3, stagger: 0.12, duration: 0.75, ease: "back.out(2)" })
      .from(".preloader-text", { opacity: 0, y: 12, duration: 0.5 }, "-=0.35")
      .add(() => crits.forEach((c) => blink(c.querySelectorAll(".eye"), true)), "+=0.05")
      .to(crits, { y: -34, duration: 0.24, stagger: 0.08, yoyo: true, repeat: 1, ease: "power2.out" }, "+=0.25")
      .to(pre, {
        yPercent: -100,
        duration: 0.95,
        ease: "power4.inOut",
        delay: 0.15,
        onStart: () => {
          document.body.classList.remove("is-loading");
          lenis?.start();
          startHero();
        },
      })
      .add(() => pre.remove());
  });
}

/* ============ scroll reveals ============ */
function setupReveals() {
  if (reduced) {
    document.querySelectorAll(".squiggle").forEach(drawSquiggle);
    return;
  }

  gsap.set(".reveal", { "--o": 0, "--ty": "34px" });
  ScrollTrigger.batch(".reveal", {
    start: "top 88%",
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { "--o": 1, "--ty": "0px", duration: 1, stagger: 0.09, ease: "power3.out", overwrite: true }),
  });

  document.querySelectorAll(".section .squiggle").forEach((svg) => {
    ScrollTrigger.create({ trigger: svg, start: "top 82%", once: true, onEnter: () => drawSquiggle(svg) });
  });

  document.querySelectorAll(".parallax").forEach((node) => {
    const speed = parseFloat(node.dataset.speed || "0.05");
    gsap.fromTo(
      node,
      { y: -speed * 320 },
      { y: speed * 320, ease: "none", scrollTrigger: { trigger: node, start: "top bottom", end: "bottom top", scrub: true } },
    );
  });

  gsap.from(".edge-left", {
    xPercent: -110,
    rotation: -30,
    duration: 1.2,
    ease: "back.out(1.6)",
    scrollTrigger: { trigger: ".facilities", start: "top 60%", once: true },
  });
  gsap.from(".edge-right", {
    xPercent: 110,
    rotation: 30,
    duration: 1.2,
    ease: "back.out(1.6)",
    scrollTrigger: { trigger: ".facilities", start: "top 60%", once: true },
  });

  gsap.from(".fac-photo-back", {
    rotation: -18,
    x: -60,
    opacity: 0,
    duration: 1.2,
    ease: "expo.out",
    scrollTrigger: { trigger: ".fac-center", start: "top 80%", once: true },
  });
  gsap.from(".fac-photo-front", {
    rotation: 16,
    x: 60,
    opacity: 0,
    duration: 1.2,
    delay: 0.1,
    ease: "expo.out",
    scrollTrigger: { trigger: ".fac-center", start: "top 80%", once: true },
  });
  gsap.from(".fac-shield", {
    scale: 0.6,
    opacity: 0,
    duration: 0.9,
    delay: 0.35,
    ease: "back.out(2)",
    scrollTrigger: { trigger: ".fac-center", start: "top 80%", once: true },
  });

  gsap.from(".cta-critter", {
    y: 80,
    rotation: -60,
    scale: 0.4,
    duration: 1,
    ease: "back.out(2)",
    scrollTrigger: { trigger: ".cta-card", start: "top 75%", once: true },
  });

  gsap.from(".wm-l", {
    yPercent: 70,
    opacity: 0,
    stagger: 0.05,
    duration: 0.9,
    ease: "back.out(1.8)",
    scrollTrigger: { trigger: ".wordmark", start: "top 90%", once: true },
  });
  gsap.from(".wm-critter", {
    scale: 0,
    rotation: 40,
    stagger: 0.15,
    duration: 0.9,
    delay: 0.4,
    ease: "back.out(2.4)",
    scrollTrigger: { trigger: ".wordmark", start: "top 90%", once: true },
  });
}

/* footer letters spring when touched */
document.querySelectorAll(".wm-l").forEach((letter) => {
  letter.addEventListener("pointerenter", () => {
    if (reduced || gsap.isTweening(letter)) return;
    gsap
      .timeline()
      .to(letter, { y: -letter.offsetHeight * 0.14, scaleY: 1.08, duration: 0.18, ease: "power2.out" })
      .to(letter, { y: 0, scaleY: 1, duration: 0.7, ease: "elastic.out(1, 0.35)" });
  });
});

/* ============ stats ============ */
function yearsSince(year, monthIndex) {
  const now = new Date();
  let years = now.getFullYear() - year;
  if (now.getMonth() < monthIndex) years -= 1;
  return Math.max(1, years);
}

document.querySelectorAll(".count").forEach((node) => {
  const to = node.dataset.yearsSince ? yearsSince(Number(node.dataset.yearsSince), 1) : Number(node.dataset.to);
  node.textContent = String(to);
  if (reduced) return;
  const counter = { v: 0 };
  ScrollTrigger.create({
    trigger: node,
    start: "top 92%",
    once: true,
    onEnter: () =>
      gsap.to(counter, {
        v: to,
        duration: 1.6,
        ease: "power2.out",
        onUpdate: () => (node.textContent = String(Math.round(counter.v))),
      }),
  });
});

/* ============ enquiry → WhatsApp ============ */
const form = document.getElementById("enquiryForm");
const formError = document.getElementById("formError");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(form);
  const required = ["parent", "phone", "child"];
  let ok = true;
  required.forEach((name) => {
    const input = form.elements[name];
    const empty = !String(data.get(name) || "").trim();
    input.classList.toggle("invalid", empty);
    input.setAttribute("aria-invalid", String(empty));
    if (empty) ok = false;
  });
  formError.hidden = ok;
  if (!ok) {
    form.querySelector(".invalid")?.focus();
    return;
  }

  const lines = [
    "Hello Kyebando Infant School, I would like to enquire about admission.",
    "",
    `Parent/Guardian: ${data.get("parent").trim()}`,
    `Phone: ${data.get("phone").trim()}`,
    `Child's name: ${data.get("child").trim()}`,
  ];
  const age = String(data.get("age") || "").trim();
  if (age) lines.push(`Child's age: ${age}`);
  lines.push(`Programme: ${data.get("programme")}`);
  lines.push(`Interested in transport: ${data.get("transport") ? "Yes" : "No"}`);
  const message = String(data.get("message") || "").trim();
  if (message) lines.push("", message);

  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
});

form.addEventListener("input", (e) => {
  if (e.target.classList.contains("invalid") && e.target.value.trim()) {
    e.target.classList.remove("invalid");
    e.target.removeAttribute("aria-invalid");
  }
});

/* ============ boot ============ */
document.getElementById("year").textContent = String(new Date().getFullYear());
setupReveals();
runPreloader();
window.addEventListener("load", () => ScrollTrigger.refresh());
