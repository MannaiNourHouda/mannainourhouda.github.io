// ===== EDIT YOUR CONTACT LINKS HERE =====
// Leave a value empty ("") to hide that button.
const CONTACT = {
  email: "mannainourhouda@gmail.com",
  phone: "+216 21 708 713",
  linkedin: "",   // e.g. "https://www.linkedin.com/in/your-name"
  instagram: "",  // e.g. "https://instagram.com/your-name"
  behance: "",    // e.g. "https://www.behance.net/your-name"
  github: ""      // e.g. "https://github.com/your-username"
};
// =========================================

(function contact() {
  const box = document.getElementById("contactLinks");
  const items = [
    ["email", "mannainourhouda@gmail.com", v => "mailto:" + v],
    ["phone", "+216 21 708 713", v => "tel:" + v.replace(/\s/g, "")],
    ["linkedin", "LinkedIn", v => v],
    ["instagram", "Instagram", v => v],
    ["behance", "Behance", v => v],
    ["github", "GitHub", v => v]
  ];
  items.forEach(([key, label, href], i) => {
    if (!CONTACT[key]) return;
    const a = document.createElement("a");
    a.className = "btn" + (i === 0 ? " primary" : "");
    a.href = href(CONTACT[key]);
    a.textContent = label;
    if (key !== "email" && key !== "phone") { a.target = "_blank"; a.rel = "noopener"; }
    box.appendChild(a);
  });
})();

// Game video: plays the parts one after another
(function gameVideo() {
  const v = document.getElementById("gameVideo");
  if (!v) return;
  const parts = v.dataset.parts.split(",");
  const btns = document.querySelectorAll("#videoParts .chip");
  let i = 0;
  function go(n, play) {
    i = n;
    v.src = parts[i];
    btns.forEach((b, k) => b.classList.toggle("active", k === i));
    if (play) v.play().catch(() => {});
  }
  v.addEventListener("ended", () => { if (i < parts.length - 1) go(i + 1, true); });
  btns.forEach(b => b.addEventListener("click", () => go(+b.dataset.i, true)));
})();

// Poster filters
document.querySelectorAll(".filters .chip").forEach(chip => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".filters .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    const f = chip.dataset.filter;
    document.querySelectorAll("#posters figure").forEach(fig => {
      fig.classList.toggle("hide", f !== "all" && fig.dataset.cat !== f);
    });
  });
});

// Lightbox
const lb = document.getElementById("lightbox");
const lbImg = lb.querySelector("img");
document.addEventListener("click", e => {
  const img = e.target.closest("img[data-zoom]");
  if (img) {
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  } else if (e.target.closest("#lightbox")) {
    closeLb();
  }
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !lb.hidden) closeLb(); });
function closeLb() { lb.hidden = true; lbImg.src = ""; document.body.style.overflow = ""; }

// Reveal on scroll
const els = document.querySelectorAll(".block-head, .case, .shot, .wide, .strip, .masonry figure, .fig-card, .utopia-intro, .stats li");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  els.forEach(el => { el.classList.add("reveal"); io.observe(el); });
}

// the character keeps typing while her head follows the cursor
(() => {
  const canvas = document.querySelector('canvas.gaze');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const images = [];
  const load = (name, n) => Array.from({ length: n }, (_, i) => {
    const img = new Image();
    img.src = `assets/gaze/${name}${i}.webp?v=8`;
    images.push(img);
    return img;
  });
  const body = load('body', 24);
  // real video frames only: nothing is stretched or bent
  const head = { left: load('left', 31), right: load('right', 43), up: load('up', 37) };
  // in the top right corner she tilts her head, using the video's own tilt
  head.tiltR = head.right.slice(0, 13);
  // frames where her eyes are open, the only ones she is allowed to rest on
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const stops = {
    left: [...range(0, 10), ...range(22, 30)],
    right: [...range(0, 5), ...range(9, 13), ...range(28, 42)],
    up: [...range(0, 12), ...range(15, 36)],
    tiltR: [...range(0, 5), ...range(9, 12)]
  };
  const HEAD_X = 720;          // middle of her head
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let pointer = null;
  if (!still) {
    const move = e => { pointer = { x: e.clientX, y: e.clientY }; };
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', move, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { pointer = null; });
  }

  let want = 'left', level = 0;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const aim = () => {
    if (!pointer) { level = 0; return; }
    const r = canvas.getBoundingClientRect();
    const dx = pointer.x - (r.left + r.width * HEAD_X / canvas.width);
    const dy = pointer.y - (r.top + r.height * 0.25);
    // the margins keep her from flickering between two directions
    const above = -dy > Math.abs(dx) * (want === 'up' ? 2 : 2.5);
    // top corners: the cursor is well above her head but off to one side
    const headY = r.top + r.height * 0.25;
    const corner = !above && pointer.y < headY * (want.startsWith('tilt') ? 0.75 : 0.6) && Math.abs(dx) > 40;
    const side = dx < 0 ? 'left' : 'right';
    const dir = above ? 'up' : corner && dx > 0 ? 'tiltR' : side;
    if (dir !== want) { want = dir; level = 0; }
    const away = above ? -dy : Math.abs(dx);
    const reach = above ? innerHeight * 0.3 : innerWidth * (corner && dx > 0 ? 0.15 : 0.3);
    const amount = clamp((away - 30) / reach, 0, 1);
    const raw = amount * (head[want].length - 1);
    if (Math.abs(raw - level) > 0.7) {
      level = stops[want].reduce((best, n) => Math.abs(n - raw) < Math.abs(best - raw) ? n : best);
    }
  };

  let dir = 'left', pos = 0, speed = 0;
  const step = dt => {
    // another direction: aim past the centre so she glides through without stopping
    const goal = dir === want ? level : -level;
    const w = 16, d = pos - goal, k = speed + w * d, fade = Math.exp(-w * dt);
    pos = goal + (d + k * dt) * fade;
    speed = (speed - w * k * dt) * fade;
    if (dir !== want && pos <= 0.4) {
      dir = want;
      pos = Math.abs(pos);
      speed = Math.abs(speed);
    }
    pos = Math.min(head[dir].length - 1, Math.max(0, pos));
  };

  const render = now => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // body and head are cut to complement each other, so they are added together
    ctx.globalCompositeOperation = 'lighter';
    const t = still ? 0 : Math.floor(now / 1000 * 12) % 46;
    ctx.drawImage(body[t < 24 ? t : 46 - t], 0, 0);

    const i = Math.round(pos);
    ctx.drawImage(head[dir][i], 0, 0);
  };

  Promise.all(images.map(img => img.decode().catch(() => {}))).then(() => {
    let last = performance.now();
    const frame = now => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      aim();
      step(dt);
      render(now);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
})();
