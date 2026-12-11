const DATA = window.MIND_MOJITO_DATA;
let lenisInstance = null;

// ── 1. MOBILE NAV ──
function toggleMobileNav() {
  const drawer = document.getElementById("mobileDrawer");
  drawer.classList.toggle("open");
  document.body.style.overflow = drawer.classList.contains("open") ? "hidden" : "";
}

// ── 2. SILKY COASTING INFINITE MARQUEE (LERP + TOUCH SWIPE + PIXEL-EXACT WRAP) ──
function fillLoopItems(items, minItemWidth) {
  if (!items.length) return [];
  const minHalf = Math.max(window.innerWidth + 500, 1800);
  const repeats = Math.max(1, Math.ceil(minHalf / (items.length * minItemWidth)));
  const half = [];
  for (let i = 0; i < repeats; i++) half.push(...items);
  return [...half, ...half];
}

function createInfiniteMarquee({ viewport, track, prevBtn, nextBtn, direction = 1, speed = 0.045, stepPx = 360 }) {
  let targetScale = 1;
  let currentScale = 1;
  let offset = 0;
  let nudgeRemaining = 0;
  let lastTime = performance.now();
  let lastTouchX = 0;

  const getHalfWidth = () => {
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 26;
    return (track.scrollWidth + gap) / 2;
  };

  function tick(now) {
    const dt = Math.min(now - lastTime, 48);
    lastTime = now;

    currentScale += (targetScale - currentScale) * 0.085;

    const halfWidth = getHalfWidth();
    if (halfWidth > 0) {
      offset += direction * speed * currentScale * dt;

      if (Math.abs(nudgeRemaining) > 0.3) {
        const step = nudgeRemaining * 0.14;
        offset += step;
        nudgeRemaining -= step;
      }

      while (offset <= -halfWidth) offset += halfWidth;
      while (offset > 0) offset -= halfWidth;
      track.style.transform = `translateX(${offset}px)`;
    }
    requestAnimationFrame(tick);
  }

  viewport.addEventListener("mouseenter", () => { targetScale = 0; });
  viewport.addEventListener("mouseleave", () => { targetScale = 1; });

  viewport.addEventListener("touchstart", (e) => {
    targetScale = 0;
    currentScale = 0;
    lastTouchX = e.touches[0].clientX;
  }, { passive: true });

  viewport.addEventListener("touchmove", (e) => {
    const x = e.touches[0].clientX;
    offset += (x - lastTouchX);
    lastTouchX = x;
  }, { passive: true });

  viewport.addEventListener("touchend", () => { targetScale = 1; }, { passive: true });

  if (prevBtn) prevBtn.onclick = () => { nudgeRemaining += stepPx; };
  if (nextBtn) nextBtn.onclick = () => { nudgeRemaining -= stepPx; };

  requestAnimationFrame(tick);

  return {
    reset() {
      offset = 0;
      nudgeRemaining = 0;
    }
  };
}

let workMarqueeCtrl = null;
let shootMarqueeCtrl = null;
let creatorMarqueeCtrl = null;

// ── 3. RENDER SERVICES (DESKTOP HOVER + CLEAN MOBILE TAP-TO-TOGGLE) ──
function renderServices() {
  const container = document.getElementById("servicesAccordion");
  const isTouchOnly = !window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  container.innerHTML = DATA.services
    .map((s, idx) => {
      const startOpen = !isTouchOnly && idx === 1;
      return `
        <article class="service-row ${startOpen ? "is-open" : ""}">
          <button type="button" class="service-trigger" aria-expanded="${startOpen}">
            <span class="service-head-left">
              <span class="service-icon" aria-hidden="true">${s.icon}</span>
              <span class="service-name">${s.title}</span>
              <span class="service-tag">${s.tag}</span>
            </span>
            <span class="service-arrow">↗</span>
          </button>
          <div class="service-panel">
            <div class="service-panel-inner">
              <div class="service-body">
                <div>
                  <p class="service-desc">${s.desc}</p>
                  <ul class="service-bullets">${s.bullets.map(b => `<li>${b}</li>`).join("")}</ul>
                  <div class="chip-row">${s.chips.map(c => `<span class="chip">${c}</span>`).join("")}</div>
                  <div class="service-stat">${s.stat}</div>
                </div>
                <div class="service-preview">
                  <img class="video-poster" src="${s.poster}" alt="${s.title}">
                  <video autoplay muted loop playsinline preload="metadata">
                    <source src="${s.video}" type="video/mp4">
                  </video>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  const rows = container.querySelectorAll(".service-row");
  rows.forEach((row) => {
    if (!isTouchOnly) {
      row.addEventListener("mouseenter", () => {
        rows.forEach((r) => {
          r.classList.remove("is-open");
          r.querySelector(".service-trigger").setAttribute("aria-expanded", "false");
        });
      });
    }
    row.querySelector(".service-trigger").addEventListener("click", () => {
      const wasOpen = row.classList.contains("is-open");
      rows.forEach((r) => {
        r.classList.remove("is-open");
        r.querySelector(".service-trigger").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        row.classList.add("is-open");
        row.querySelector(".service-trigger").setAttribute("aria-expanded", "true");
      }
    });
  });
}

// ── 4. RENDER OUR WORK & PHOTOSHOOTS ──
function renderWork(activeFilter = "all") {
  const filtersEl = document.getElementById("workFilters");
  const trackEl = document.getElementById("workTrack");
  const viewportEl = document.getElementById("workViewport");
  const arrowsEl = document.getElementById("workArrows");
  const shootsBlock = document.getElementById("photoshootsBlock");

  filtersEl.innerHTML = DATA.workFilters
    .map(f => `<button type="button" class="filter-btn ${f.key === activeFilter ? "active" : ""}" data-filter="${f.key}">${f.label}</button>`)
    .join("");

  filtersEl.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => renderWork(btn.dataset.filter));
  });

  const isPhotosOnly = activeFilter === "photoshoots";
  viewportEl.classList.toggle("hidden", isPhotosOnly);
  arrowsEl.classList.toggle("hidden", isPhotosOnly);
  shootsBlock.style.marginTop = isPhotosOnly ? "0" : "";
  shootsBlock.style.borderTop = isPhotosOnly ? "none" : "";
  shootsBlock.style.paddingTop = isPhotosOnly ? "0" : "";

  if (!isPhotosOnly) {
    const filtered = DATA.works.filter(w => activeFilter === "all" || w.category === activeFilter);
    const list = fillLoopItems(filtered, 280);

    trackEl.innerHTML = list
      .map((w) => {
        const origIdx = DATA.works.indexOf(w);
        return `
          <article class="work-card ${w.vertical ? "is-vertical" : ""}" data-work-idx="${origIdx}">
            <div class="work-media">
              <img class="video-poster" src="${w.poster}" alt="${w.title}">
              <video autoplay muted loop playsinline preload="metadata">
                <source src="${w.video}" type="video/mp4">
              </video>
              <span class="watch-cue">▶ View Case</span>
            </div>
            <div class="work-caption">
              <h3 class="work-title">${w.title}</h3>
              <span class="work-metric">${w.metrics}</span>
            </div>
          </article>
        `;
      })
      .join("");

    trackEl.querySelectorAll(".work-card").forEach((card) => {
      card.addEventListener("click", () => openCaseModal("video", DATA.works[Number(card.dataset.workIdx)]));
    });

    if (!workMarqueeCtrl) {
      workMarqueeCtrl = createInfiniteMarquee({
        viewport: viewportEl,
        track: trackEl,
        prevBtn: document.getElementById("workPrev"),
        nextBtn: document.getElementById("workNext"),
        direction: -1,
        speed: 0.045,
        stepPx: 380
      });
    }
    workMarqueeCtrl.reset();
    observeVideos();
  }
}

function renderPhotoshoots() {
  const trackEl = document.getElementById("shootsTrack");
  const list = fillLoopItems(DATA.photoshoots, 320);

  trackEl.innerHTML = list
    .map((sh) => {
      const origIdx = DATA.photoshoots.indexOf(sh);
      return `
        <article class="shoot-card" data-shoot-idx="${origIdx}">
          <div class="shoot-media">
            <img src="${sh.cover}" alt="${sh.title}">
            <span class="watch-cue">${sh.gallery.length} Shots</span>
          </div>
          <div>
            <h4 class="shoot-title">${sh.title}</h4>
            <div class="shoot-meta">${sh.metrics}</div>
          </div>
        </article>
      `;
    })
    .join("");

  trackEl.querySelectorAll(".shoot-card").forEach((card) => {
    card.addEventListener("click", () => openCaseModal("photo", DATA.photoshoots[Number(card.dataset.shootIdx)]));
  });

  if (!shootMarqueeCtrl) {
    shootMarqueeCtrl = createInfiniteMarquee({
      viewport: document.getElementById("shootsViewport"),
      track: trackEl,
      prevBtn: document.getElementById("shootPrev"),
      nextBtn: document.getElementById("shootNext"),
      direction: 1,
      speed: 0.04,
      stepPx: 346
    });
  }
  shootMarqueeCtrl.reset();
}

// ── 5. RENDER BRANDS ──
function renderBrands() {
  document.getElementById("statsCounters").innerHTML = DATA.stats
    .map(st => `
      <div>
        <div class="stat-num">${st.target}${st.suffix}</div>
        <div class="stat-label">${st.label}</div>
      </div>
    `)
    .join("");

  const m = DATA.mascot;
  document.getElementById("mascotCard").innerHTML = `
    ${m.video
      ? `<video autoplay muted loop playsinline poster="${m.image}"><source src="${m.video}" type="video/mp4"></video>`
      : `<img src="${m.image}" alt="${m.title} Mascot" onerror="this.onerror=null;this.src='${m.fallbackImage}'">`}
    <div class="mascot-badge">
      <span>${m.role}</span>
      ${m.title}
    </div>
  `;

  document.getElementById("brandsMarquee").innerHTML = DATA.brandRows
    .map((row, idx) => {
      const doubled = [...row, ...row, ...row, ...row];
      return `
        <div class="brand-marquee-row ${idx === 0 ? "dir-left" : "dir-right"}">
          ${doubled.map(b => `<div class="brand-item">${b.name}</div>`).join("")}
        </div>
      `;
    })
    .join("");
}

// ── 6. RENDER CREATORS & CREATIVE MOBILE-SAFE CLIENT VOICES ──
function renderCreators(activeNiche = "All") {
  const filtersEl = document.getElementById("creatorFilters");
  const trackEl = document.getElementById("creatorsTrack");

  filtersEl.innerHTML = DATA.creatorNiches
    .map(n => `<button type="button" class="filter-btn ${n === activeNiche ? "active" : ""}" data-niche="${n}">${n}</button>`)
    .join("");

  filtersEl.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => renderCreators(btn.dataset.niche));
  });

  const filtered = DATA.creators.filter(c => activeNiche === "All" || c.niche === activeNiche);
  const list = fillLoopItems(filtered, 295);

  trackEl.innerHTML = list
    .map((c) => `
      <article class="creator-card" data-creator="${c.name}">
        <div class="creator-media">
          ${c.video
            ? `<video autoplay muted loop playsinline preload="metadata" poster="${c.photo}"><source src="${c.video}" type="video/mp4"></video>`
            : `<img src="${c.photo}" alt="${c.name}">`}
          <span class="niche-pill">${c.niche}</span>
        </div>
        <div>
          <div class="creator-name">${c.name}</div>
          <div class="creator-meta">${c.city} · ${c.reach}</div>
        </div>
      </article>
    `)
    .join("");

  trackEl.querySelectorAll(".creator-card").forEach((card) => {
    card.addEventListener("click", () => {
      document.getElementById("projectTypeSelect").value = "Influencer Marketing";
      document.querySelector('#contactForm textarea[name="message"]').value =
        `Interested in collaborating with ${card.dataset.creator}.`;
      scrollToSection("#contact");
    });
  });

  if (!creatorMarqueeCtrl) {
    creatorMarqueeCtrl = createInfiniteMarquee({
      viewport: document.getElementById("creatorsViewport"),
      track: trackEl,
      prevBtn: document.getElementById("creatorPrev"),
      nextBtn: document.getElementById("creatorNext"),
      direction: 1,
      speed: 0.04,
      stepPx: 321
    });
  }
  creatorMarqueeCtrl.reset();
  observeVideos();
}

function initQuoteBar() {
  const card = document.getElementById("clientQuoteBar");
  let idx = 0;
  let timer = null;

  const draw = () => {
    const t = DATA.testimonials[idx];
    card.innerHTML = `
      <div class="quote-body">
        <p class="quote-text">${t.quote}</p>
        <div class="quote-meta-row">
          <span class="quote-author">${t.author}</span>
          <div class="quote-controls">
            <div class="quote-dots">
              ${DATA.testimonials.map((_, i) => `<button type="button" class="quote-dot ${i === idx ? "active" : ""}" data-q="${i}" aria-label="Review ${i + 1}"></button>`).join("")}
            </div>
            <button type="button" class="quote-nav-btn" id="qPrev" aria-label="Previous Review">←</button>
            <button type="button" class="quote-nav-btn" id="qNext" aria-label="Next Review">→</button>
          </div>
        </div>
      </div>
    `;

    card.querySelectorAll(".quote-dot").forEach((dot) => {
      dot.addEventListener("click", () => goTo(Number(dot.dataset.q)));
    });
    card.querySelector("#qPrev").addEventListener("click", () => goTo((idx - 1 + DATA.testimonials.length) % DATA.testimonials.length));
    card.querySelector("#qNext").addEventListener("click", () => goTo((idx + 1) % DATA.testimonials.length));
  };

  const goTo = (nextIdx) => {
    card.classList.add("is-fading");
    setTimeout(() => {
      idx = nextIdx;
      draw();
      card.classList.remove("is-fading");
    }, 260);
    restartTimer();
  };

  const restartTimer = () => {
    clearInterval(timer);
    timer = setInterval(() => goTo((idx + 1) % DATA.testimonials.length), 5200);
  };

  card.addEventListener("mouseenter", () => clearInterval(timer));
  card.addEventListener("mouseleave", restartTimer);

  draw();
  restartTimer();
}

// ── 7. CONTACT, WEB3FORMS, WHATSAPP & SPOTLIGHT ──
function setupContact() {
  const c = DATA.contact;
  document.getElementById("web3formsKey").value = c.web3formsKey;

  document.getElementById("whatsappBtn").href =
    `https://wa.me/${c.whatsappNumber}?text=${encodeURIComponent(c.whatsappText)}`;

  const emailEl = document.getElementById("contactEmail");
  emailEl.href = `mailto:${c.email}`;
  emailEl.textContent = c.email;

  document.getElementById("socialRow").innerHTML = c.socials
    .map(s => `<a href="${s.url}" target="_blank" rel="noopener noreferrer" class="social-btn" aria-label="${s.name}" title="${s.name}">${s.icon}</a>`)
    .join("");

  const section = document.getElementById("contact");
  section.addEventListener("mousemove", (e) => {
    const rect = section.getBoundingClientRect();
    document.documentElement.style.setProperty("--mx", `${((e.clientX - rect.left) / rect.width) * 100}%`);
    document.documentElement.style.setProperty("--my", `${((e.clientY - rect.top) / rect.height) * 100}%`);
  });

  const form = document.getElementById("contactForm");
  const statusEl = document.getElementById("formStatus");
  const submitBtn = document.getElementById("submitBtn");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    statusEl.textContent = "Sending brief...";

    try {
      const res = await fetch(form.action, { method: "POST", body: new FormData(form) });
      const data = await res.json();
      if (data.success) {
        statusEl.textContent = "Brief received! We'll reply within 24 hours.";
        form.reset();
      } else {
        statusEl.textContent = "Please add your Web3Forms Access Key in js/data.js.";
      }
    } catch {
      statusEl.textContent = "Network error — try WhatsApp or email directly.";
    } finally {
      submitBtn.disabled = false;
    }
  });
}

// ── 8. 2-COLUMN CASE STUDY & GALLERY MODAL ──
function openCaseModal(type, item) {
  const modal = document.getElementById("caseModal");
  const mediaPane = document.getElementById("caseMediaPane");
  const infoPane = document.getElementById("caseInfoPane");

  if (type === "video") {
    mediaPane.innerHTML = `<video controls autoplay playsinline><source src="${item.video}" type="video/mp4"></video>`;
  } else {
    mediaPane.innerHTML = `
      <img src="${item.gallery[0]}" id="activeGalleryImg" alt="${item.title}">
      <div class="gallery-thumbs">
        ${item.gallery.map((src, i) => `<img src="${src}" class="${i === 0 ? "active" : ""}" data-src="${src}" alt="Shoot frame">`).join("")}
      </div>
    `;
    mediaPane.querySelectorAll(".gallery-thumbs img").forEach((thumb) => {
      thumb.addEventListener("click", () => {
        mediaPane.querySelectorAll(".gallery-thumbs img").forEach(t => t.classList.remove("active"));
        thumb.classList.add("active");
        document.getElementById("activeGalleryImg").src = thumb.dataset.src;
      });
    });
  }

  infoPane.innerHTML = `
    <div class="case-client">${item.client}</div>
    <h3 class="case-title">${item.title}</h3>
    <div class="case-metrics">${item.metrics}</div>
    <p class="case-brief">${item.brief}</p>
    <div class="case-scope"><strong>Production Scope:</strong> ${item.scope}</div>
    <button type="button" class="btn btn-primary" id="bookSimilarBtn">Book Similar Project →</button>
  `;

  document.getElementById("bookSimilarBtn").addEventListener("click", () => {
    closeCaseModal();
    document.getElementById("projectTypeSelect").value =
      type === "photo" ? "Editorial Photoshoot" : "4K Video Production & Studio";
    document.querySelector('#contactForm textarea[name="message"]').value =
      `We'd like to create a project similar to "${item.title}".`;
    scrollToSection("#contact");
  });

  modal.classList.add("active");
}

function closeCaseModal() {
  document.getElementById("caseModal").classList.remove("active");
  document.getElementById("caseMediaPane").innerHTML = "";
}

document.getElementById("modalClose").addEventListener("click", closeCaseModal);
document.getElementById("caseModal").addEventListener("click", (e) => {
  if (e.target.id === "caseModal") closeCaseModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeCaseModal();
    const drawer = document.getElementById("mobileDrawer");
    if (drawer.classList.contains("open")) toggleMobileNav();
  }
});

const heroPortal = document.getElementById("heroPortal");
heroPortal.addEventListener("click", () => openCaseModal("video", DATA.showreelCase));
heroPortal.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    openCaseModal("video", DATA.showreelCase);
  }
});
document.getElementById("watchShowreelBtn").addEventListener("click", () => openCaseModal("video", DATA.showreelCase));

// ── 9. SAFARI-SAFE VIDEO AUTOPLAY, SCROLL PROGRESS & WEIGHTED MOTION ──
let videoObserver = null;
function observeVideos() {
  if (videoObserver) videoObserver.disconnect();

  document.querySelectorAll("video").forEach((v) => {
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    if (!v.dataset.bound) {
      v.dataset.bound = "1";
      v.addEventListener("playing", () => v.classList.add("is-playing"));
    }
  });

  videoObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.play().catch(() => {});
      else entry.target.pause();
    });
  }, { threshold: 0.15 });

  document.querySelectorAll("video").forEach((v) => videoObserver.observe(v));
}

function scrollToSection(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  if (lenisInstance) lenisInstance.scrollTo(target, { offset: -64 });
  else target.scrollIntoView({ behavior: "smooth" });
}

function setupScrollSpyAndProgress() {
  const progressBar = document.getElementById("scrollProgress");
  window.addEventListener("scroll", () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.width = `${docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0}%`;
  }, { passive: true });

  const navLinks = document.querySelectorAll(".nav-links a");
  const sections = document.querySelectorAll("main section[id]");
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.id === "creators" ? "brands" : entry.target.id;
        navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`));
      }
    });
  }, { rootMargin: "-40% 0px -45% 0px" });

  sections.forEach((s) => navObserver.observe(s));
}

function initMotion() {
  if (typeof Lenis !== "undefined" && typeof gsap !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);

    lenisInstance = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });
    lenisInstance.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenisInstance.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        e.preventDefault();
        scrollToSection(anchor.getAttribute("href"));
      });
    });

    gsap.fromTo("#scrollCinema",
      { scale: 0.93, borderRadius: "28px" },
      { scale: 1, borderRadius: "16px", scrollTrigger: { trigger: "#scrollCinema", start: "top 92%", end: "top 25%", scrub: 1 } }
    );
    gsap.fromTo("#scrollCinema video",
      { yPercent: -6, scale: 1.12 },
      { yPercent: 6, scale: 1.04, scrollTrigger: { trigger: "#scrollCinema", start: "top bottom", end: "bottom top", scrub: true } }
    );

    gsap.fromTo("#mascotCard",
      { y: 24 },
      { y: -24, scrollTrigger: { trigger: "#brands", start: "top bottom", end: "bottom top", scrub: 1 } }
    );

    gsap.fromTo(".contact-light-prop",
      { y: 36, opacity: 0.6 },
      { y: 0, opacity: 0.92, scrollTrigger: { trigger: "#contact", start: "top 90%", end: "center center", scrub: 1 } }
    );
  }
}

// ── BOOT ──
renderServices();
renderWork();
renderPhotoshoots();
renderBrands();
renderCreators();
initQuoteBar();
setupContact();
observeVideos();
setupScrollSpyAndProgress();
initMotion();