const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}

(function initMobileNav() {
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("site-nav");
  const backdrop = document.getElementById("nav-backdrop");
  if (!toggle || !nav || !backdrop) return;

  function setOpen(open) {
    document.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    backdrop.hidden = !open;
  }

  function close() {
    setOpen(false);
  }

  toggle.addEventListener("click", () => {
    setOpen(!document.body.classList.contains("nav-open"));
  });

  backdrop.addEventListener("click", close);

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      // Close after the browser accepts the navigation/hash change.
      window.setTimeout(close, 0);
    });
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });

  window.addEventListener("resize", () => {
    if (window.matchMedia("(min-width: 901px)").matches) close();
  });
})();


const hero = document.querySelector(".hero");
const revealEls = Array.from(document.querySelectorAll(".reveal"));

function markVisible(el) {
  el.classList.add("is-visible");
}

function isInView(el) {
  const rect = el.getBoundingClientRect();
  return rect.top < window.innerHeight * 0.92 && rect.bottom > 0;
}

function smoothstep(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function updatePastHero() {
  if (!hero) {
    document.documentElement.style.setProperty("--hero-fade", "1");
    return;
  }

  const height = Math.max(hero.offsetHeight, 1);
  const start = height * 0.12;
  const end = height * 0.92;
  const progress = smoothstep((window.scrollY - start) / (end - start));
  document.documentElement.style.setProperty(
    "--hero-fade",
    progress.toFixed(4)
  );
}

let heroFadeRaf = 0;
function schedulePastHero() {
  if (heroFadeRaf) return;
  heroFadeRaf = requestAnimationFrame(() => {
    heroFadeRaf = 0;
    updatePastHero();
  });
}

requestAnimationFrame(() => {
  updatePastHero();
  revealEls.filter(isInView).forEach(markVisible);
});

window.addEventListener("scroll", schedulePastHero, { passive: true });
window.addEventListener("resize", schedulePastHero);

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          markVisible(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );

  revealEls.forEach((el) => {
    if (!el.classList.contains("is-visible")) observer.observe(el);
  });
} else {
  revealEls.forEach(markVisible);
}

(function initRolesMarquee() {
  const track = document.getElementById("roles-track");
  const viewportEl = document.getElementById("roles-viewport");
  const roles = track && track.closest(".hero-roles");
  if (!track || !roles || !viewportEl) return;

  const phrases = [
    { text: "Award Winning Record Producer" },
    { text: "Creative Director" },
    { text: "2027 Tour details coming", bright: true },
    { text: "Artist" },
    { text: "Extraordinary" },
    { text: "2027 Tour details coming", bright: true },
  ];

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function buildSegment() {
    const frag = document.createDocumentFragment();
    phrases.forEach(({ text, bright }) => {
      const item = document.createElement("span");
      item.className = bright
        ? "hero-roles-item hero-roles-item--bright"
        : "hero-roles-item";
      item.textContent = text;
      frag.appendChild(item);

      const dot = document.createElement("span");
      dot.className = "hero-roles-dot";
      dot.setAttribute("aria-hidden", "true");
      frag.appendChild(dot);
    });
    return frag;
  }

  function fillTrack() {
    track.innerHTML = "";
    track.appendChild(buildSegment());

    // Fill past the viewport so the row never looks empty.
    const viewport = viewportEl.clientWidth || window.innerWidth;
    while (track.scrollWidth < viewport * 1.25) {
      track.appendChild(buildSegment());
    }

    const loopWidth = track.scrollWidth;

    // Exact second copy for a seamless wrap (leave left → enter right).
    const clone = document.createDocumentFragment();
    Array.from(track.children).forEach((child) => {
      clone.appendChild(child.cloneNode(true));
    });
    track.appendChild(clone);

    return loopWidth;
  }

  if (reduceMotion) {
    track.appendChild(buildSegment());
    return;
  }

  let loopWidth = 0;
  let offset = 0;
  let lastTime = null;
  let running = false;
  const speed = 48;

  function frame(time) {
    if (!running) return;
    if (lastTime == null) lastTime = time;
    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    offset -= speed * delta;
    if (offset <= -loopWidth) offset += loopWidth;
    track.style.transform = `translate3d(${offset}px, 0, 0)`;
    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    loopWidth = fillTrack();
    offset = 0;
    running = true;
    lastTime = null;
    requestAnimationFrame(frame);
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const wasRunning = running;
      running = false;
      loopWidth = fillTrack();
      offset = 0;
      track.style.transform = "translate3d(0, 0, 0)";
      if (wasRunning) {
        running = true;
        lastTime = null;
        requestAnimationFrame(frame);
      }
    }, 150);
  });

  if (!roles.classList.contains("is-visible")) {
    const startObserver = new MutationObserver(() => {
      if (roles.classList.contains("is-visible")) {
        startObserver.disconnect();
        start();
      }
    });
    startObserver.observe(roles, {
      attributes: true,
      attributeFilter: ["class"],
    });
  } else {
    start();
  }
})();

(function initArtistsCarousel() {
  const viewport = document.getElementById("artists-viewport");
  const track = document.getElementById("artists-track");
  const prev = document.getElementById("artists-prev");
  const next = document.getElementById("artists-next");
  if (!viewport || !track || !prev || !next) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function cardStep() {
    const item = track.querySelector(":scope > li") || track.querySelector(".artist-card");
    if (!item) return viewport.clientWidth * 0.7;
    const styles = window.getComputedStyle(track);
    const gap = parseFloat(styles.columnGap || styles.gap) || 0;
    return item.getBoundingClientRect().width + gap;
  }

  function updateButtons() {
    const max = Math.max(0, viewport.scrollWidth - viewport.clientWidth - 2);
    prev.disabled = viewport.scrollLeft <= 2;
    next.disabled = viewport.scrollLeft >= max;
  }

  function scrollByCards(dir) {
    viewport.scrollBy({
      left: dir * cardStep(),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  prev.addEventListener("click", () => scrollByCards(-1));
  next.addEventListener("click", () => scrollByCards(1));
  viewport.addEventListener("scroll", updateButtons, { passive: true });
  window.addEventListener("resize", updateButtons);

  viewport.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollByCards(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollByCards(1);
    }
  });

  updateButtons();
})();

(function initSpotifyMonthlyListeners() {
  const cards = Array.from(
    document.querySelectorAll(".artist-card[data-spotify-id]")
  );
  if (!cards.length) return;

  const CACHE_KEY = "juixce-spotify-listeners-v3";
  const CACHE_TTL_MS = 1000 * 60 * 60 * 24;
  const CONCURRENCY = 2;
  const STATS_URL = "assets/artist-listeners.json";

  function loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return {};
      if (Date.now() - (parsed.ts || 0) > CACHE_TTL_MS) return {};
      return parsed.data || {};
    } catch {
      return {};
    }
  }

  function saveCache(data) {
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ ts: Date.now(), data })
      );
    } catch {
      /* ignore quota */
    }
  }

  function formatListeners(count) {
    if (!Number.isFinite(count) || count < 0) return null;
    if (count >= 1_000_000) {
      const value = count / 1_000_000;
      const text =
        value >= 10 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, "");
      return `${text}M monthly listeners`;
    }
    if (count >= 1_000) {
      const value = count / 1_000;
      const text =
        value >= 100 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, "");
      return `${text}K monthly listeners`;
    }
    return `${count.toLocaleString("en-US")} monthly listeners`;
  }

  function parseListeners(text) {
    if (!text) return null;
    const exact = text.match(/([\d,]+)\s*monthly listeners/i);
    if (exact) {
      const n = Number(exact[1].replace(/,/g, ""));
      if (Number.isFinite(n)) return n;
    }
    const short = text.match(/([\d.]+)\s*([kmb])\s*monthly listeners/i);
    if (short) {
      const base = Number(short[1]);
      if (!Number.isFinite(base)) return null;
      const mult =
        short[2].toLowerCase() === "b"
          ? 1_000_000_000
          : short[2].toLowerCase() === "m"
            ? 1_000_000
            : 1_000;
      return Math.round(base * mult);
    }
    return null;
  }

  async function fetchListeners(artistId) {
    const proxyUrl = `https://r.jina.ai/https://open.spotify.com/artist/${artistId}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(proxyUrl, {
        headers: {
          Accept: "text/plain",
          "x-timeout": "45",
          "x-retain-images": "none",
        },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      const count = parseListeners(text);
      if (count == null) throw new Error("listeners not found");
      return count;
    } finally {
      clearTimeout(timer);
    }
  }

  function setLabel(card, label) {
    const el = card.querySelector(".artist-streams");
    if (el) el.textContent = label;
  }

  function applyCounts(data) {
    cards.forEach((card) => {
      const id = card.getAttribute("data-spotify-id");
      if (!id || !Number.isFinite(data[id])) return;
      const label = formatListeners(data[id]);
      if (label) setLabel(card, label);
    });
  }

  const cache = loadCache();
  applyCounts(cache);

  (async () => {
    try {
      const response = await fetch(`${STATS_URL}?t=${Date.now()}`);
      if (response.ok) {
        const payload = await response.json();
        const seeded = payload && payload.data ? payload.data : {};
        Object.keys(seeded).forEach((id) => {
          if (Number.isFinite(seeded[id]) && !Number.isFinite(cache[id])) {
            cache[id] = seeded[id];
          }
        });
        applyCounts(cache);
        saveCache(cache);
      }
    } catch {
      /* seed optional */
    }

    const pending = cards.filter((card) => {
      const id = card.getAttribute("data-spotify-id");
      return id && !Number.isFinite(cache[id]);
    });

    let changed = false;
    let index = 0;

    async function worker() {
      while (index < pending.length) {
        const current = index;
        index += 1;
        const card = pending[current];
        const id = card.getAttribute("data-spotify-id");
        if (!id) continue;

        let count = null;
        for (let attempt = 0; attempt < 2 && count == null; attempt += 1) {
          try {
            count = await fetchListeners(id);
          } catch {
            count = null;
          }
        }

        if (count != null) {
          cache[id] = count;
          changed = true;
          const label = formatListeners(count);
          if (label) setLabel(card, label);
        } else {
          const el = card.querySelector(".artist-streams");
          if (el && /loading/i.test(el.textContent)) {
            el.textContent = "Listeners unavailable";
          }
        }
      }
    }

    if (!pending.length) return;

    const workers = Array.from(
      { length: Math.min(CONCURRENCY, pending.length) },
      () => worker()
    );
    await Promise.all(workers);
    if (changed) saveCache(cache);
  })();
})();

(function initRecognition() {
  const toggles = Array.from(document.querySelectorAll(".recog-toggle"));
  if (!toggles.length) return;

  function closeAll() {
    toggles.forEach((toggle) => {
      toggle.classList.remove("is-active");
      toggle.setAttribute("aria-expanded", "false");
      const panel = document.getElementById(toggle.getAttribute("aria-controls"));
      if (panel) panel.hidden = true;
    });
  }

  toggles.forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const panel = document.getElementById(toggle.getAttribute("aria-controls"));
      const open = toggle.classList.contains("is-active");
      closeAll();
      if (open || !panel) return;
      toggle.classList.add("is-active");
      toggle.setAttribute("aria-expanded", "true");
      panel.hidden = false;
    });
  });

  document.querySelectorAll(".recog-link[href='#']").forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
  });
})();

(function initTourCities() {
  const galleries = Array.from(document.querySelectorAll(".tour-gallery"));
  if (!galleries.length) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const INTERVAL_MS = 3800;

  function createCarousel(gallery) {
    const viewport = gallery.querySelector(".tour-carousel-viewport");
    const track = gallery.querySelector(".tour-carousel-track");
    if (!viewport || !track) return;

    const dots = document.createElement("div");
    dots.className = "tour-dots";
    viewport.insertAdjacentElement("afterend", dots);

    const arrowPath = {
      prev: "M15.4 4.6 8 12l7.4 7.4 1.4-1.4L10.8 12l6-6z",
      next: "M8.6 4.6 7.2 6l6 6-6 6 1.4 1.4L16 12z",
    };
    function makeArrow(dir) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tour-arrow tour-arrow--${dir}`;
      btn.setAttribute("aria-label", dir === "prev" ? "Previous photo" : "Next photo");
      btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${arrowPath[dir]}"/></svg>`;
      return btn;
    }
    const prevBtn = makeArrow("prev");
    const nextBtn = makeArrow("next");
    viewport.insertAdjacentElement("beforebegin", prevBtn);
    viewport.insertAdjacentElement("beforebegin", nextBtn);

    let lastGo = { index: 0, at: 0 };
    let timer = null;
    let paused = false;
    let targets = [];

    // Slides differ in width (portrait vs landscape), so work from each
    // slide's real position instead of a fixed step.
    function computeTargets() {
      const max = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      const trackLeft = track.getBoundingClientRect().left;
      const list = [];
      Array.from(track.children).forEach((item) => {
        const pos = item.getBoundingClientRect().left - trackLeft;
        const target = Math.min(Math.max(0, Math.round(pos)), Math.round(max));
        if (!list.length || target - list[list.length - 1] > 2) list.push(target);
      });
      return list;
    }

    function currentIndex() {
      let best = 0;
      let bestDist = Infinity;
      targets.forEach((target, i) => {
        const dist = Math.abs(target - viewport.scrollLeft);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      return best;
    }

    function updateDots() {
      const index = currentIndex();
      Array.from(dots.children).forEach((dot, i) => {
        const on = i === index;
        dot.classList.toggle("is-active", on);
        if (on) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      prevBtn.disabled = index <= 0;
      nextBtn.disabled = index >= targets.length - 1;
    }

    function goTo(i) {
      lastGo = { index: i, at: Date.now() };
      viewport.scrollTo({ left: targets[i], behavior: "smooth" });
    }

    // Arrows step one slide at a time, even when clicked mid-scroll.
    function step(delta) {
      const base = Date.now() - lastGo.at < 700 ? lastGo.index : currentIndex();
      const i = Math.min(Math.max(base + delta, 0), targets.length - 1);
      goTo(i);
      restart();
    }
    prevBtn.addEventListener("click", () => step(-1));
    nextBtn.addEventListener("click", () => step(1));

    function buildDots() {
      if (!viewport.clientWidth) return;
      targets = computeTargets();
      const count = targets.length;
      dots.hidden = count <= 1;
      prevBtn.hidden = count <= 1;
      nextBtn.hidden = count <= 1;
      dots.classList.toggle("tour-dots--dense", count > 12);
      if (dots.children.length !== count) {
        dots.replaceChildren();
        for (let i = 0; i < count; i += 1) {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "tour-dot";
          dot.setAttribute("aria-label", `Go to photo ${i + 1} of ${count}`);
          dot.addEventListener("click", () => {
            goTo(i);
            restart();
          });
          dots.appendChild(dot);
        }
      }
      updateDots();
    }

    function advance() {
      if (paused || document.hidden || targets.length < 2) return;
      const next = targets.findIndex((target) => target > viewport.scrollLeft + 2);
      goTo(next === -1 ? 0 : next);
    }

    function start() {
      if (reduceMotion || timer) return;
      timer = window.setInterval(advance, INTERVAL_MS);
    }

    function stop() {
      if (timer) window.clearInterval(timer);
      timer = null;
    }

    function restart() {
      if (!timer) return;
      stop();
      start();
    }

    viewport.addEventListener("scroll", updateDots, { passive: true });
    if ("ResizeObserver" in window) {
      new ResizeObserver(buildDots).observe(viewport);
    } else {
      window.addEventListener("resize", buildDots);
    }

    // Images load lazily and change the track width, so rebuild as they arrive.
    track.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", buildDots, { once: true });
    });

    gallery.addEventListener("mouseenter", () => (paused = true));
    gallery.addEventListener("mouseleave", () => (paused = false));
    gallery.addEventListener("focusin", () => (paused = true));
    gallery.addEventListener("focusout", () => (paused = false));
    gallery.addEventListener("touchstart", () => (paused = true), {
      passive: true,
    });
    gallery.addEventListener("touchend", () => {
      window.setTimeout(() => (paused = false), 2500);
    });

    buildDots();
    start();
  }

  galleries.forEach(createCarousel);
})();
