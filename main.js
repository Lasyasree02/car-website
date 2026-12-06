/**
 * SREE — Main Application Script
 * Vanilla ES6+ scrollytelling engine, progressive WebP frame preloader,
 * line/word scroll reveals, headlight custom cursor, and lineup accordion.
 */

(() => {
  "use strict";

  const CFG = window.SREE_CONFIG || window.NOCTIS_CONFIG;
  if (!CFG) return;

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  const padZero = (num, len) => String(num).padStart(len, "0");

  const finePointerMQ = window.matchMedia("(pointer: fine)");
  const reducedMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  const isReducedMotion = () => reducedMotionMQ.matches;
  const isMobileViewport = () => window.innerWidth < CFG.mobileBreakpoint;

  function getFrameUrl(seqCfg, useMobile, indexOneBased) {
    const base = useMobile ? seqCfg.pathMobile : seqCfg.pathDesktop;
    return `${base}${padZero(indexOneBased, seqCfg.padLength)}${seqCfg.ext}`;
  }

  function getPinnedProgress(wrapperEl) {
    const rect = wrapperEl.getBoundingClientRect();
    const scrollable = Math.max(1, wrapperEl.offsetHeight - window.innerHeight);
    return clamp(-rect.top / scrollable, 0, 1);
  }

  // ---------------------------------------------------------------------------
  // Apply Config Heights
  // ---------------------------------------------------------------------------

  function applyConfigHeights() {
    const root = document.documentElement;
    root.style.setProperty("--hero-height", CFG.heights.hero);
    root.style.setProperty("--statement-height", CFG.heights.statement);
    root.style.setProperty("--dismantle-height", CFG.heights.dismantle);
    root.style.setProperty("--lineup-height", CFG.heights.lineup);
    root.style.setProperty("--reserve-height", CFG.heights.reserve);
  }

  // ---------------------------------------------------------------------------
  // Film Grain Overlay (single offscreen canvas noise tile, shifted ~8x/sec)
  // ---------------------------------------------------------------------------

  const grainState = {
    el: document.getElementById("filmGrain"),
    lastShift: 0,
  };

  function initFilmGrain() {
    if (!grainState.el) return;
    const size = 140;
    const offscreen = document.createElement("canvas");
    offscreen.width = size;
    offscreen.height = size;
    const ctx = offscreen.getContext("2d");
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 256);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }

    ctx.putImageData(imgData, 0, 0);
    grainState.el.style.backgroundImage = `url(${offscreen.toDataURL("image/png")})`;
  }

  function updateFilmGrain(now) {
    if (!grainState.el || isReducedMotion()) return;
    // Shift ~8 times per second (~125ms)
    if (now - grainState.lastShift >= 125) {
      grainState.lastShift = now;
      const rx = Math.floor(Math.random() * 64) - 32;
      const ry = Math.floor(Math.random() * 64) - 32;
      grainState.el.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    }
  }

  // ---------------------------------------------------------------------------
  // Custom Headlight Cursor (desktop pointer: fine, no reduced motion)
  // ---------------------------------------------------------------------------

  const cursorState = {
    el: document.getElementById("headlightCursor"),
    labelEl: document.getElementById("headlightCursorLabel"),
    active: false,
    visible: false,
    targetX: -100,
    targetY: -100,
    x: -100,
    y: -100,
    pressTimer: null,
    currentHoverEl: null,
  };

  function refreshCursorTarget(target) {
    if (!cursorState.active) return;
    const interactive = target && target.closest
      ? target.closest("a, button, select, input, [data-cursor]")
      : null;

    cursorState.currentHoverEl = interactive;

    if (interactive) {
      const label = interactive.getAttribute("data-cursor") || "VIEW";
      cursorState.labelEl.textContent = label;
      cursorState.el.classList.add("is-bar");
    } else {
      cursorState.el.classList.remove("is-bar");
    }
  }

  function initHeadlightCursor() {
    if (!cursorState.el || !finePointerMQ.matches || isReducedMotion()) return;

    cursorState.active = true;
    document.documentElement.classList.add("has-custom-cursor");

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        cursorState.targetX = e.clientX;
        cursorState.targetY = e.clientY;
        if (!cursorState.visible) {
          cursorState.x = e.clientX;
          cursorState.y = e.clientY;
          cursorState.visible = true;
          cursorState.el.classList.add("is-visible");
        }
        refreshCursorTarget(e.target);
      },
      { passive: true }
    );

    window.addEventListener("mousedown", () => {
      if (!cursorState.active) return;
      cursorState.el.classList.add("is-pressed");
      if (cursorState.pressTimer) clearTimeout(cursorState.pressTimer);
      cursorState.pressTimer = setTimeout(() => {
        cursorState.el.classList.remove("is-pressed");
      }, 120);
    });

    document.addEventListener("mouseleave", () => {
      cursorState.visible = false;
      cursorState.el.classList.remove("is-visible");
    });
  }

  function updateHeadlightCursor() {
    if (!cursorState.active || !cursorState.visible) return;
    const lerp = CFG.scroll.cursorLerp;
    cursorState.x += (cursorState.targetX - cursorState.x) * lerp;
    cursorState.y += (cursorState.targetY - cursorState.y) * lerp;
    cursorState.el.style.transform = `translate3d(${cursorState.x}px, ${cursorState.y}px, 0)`;
  }

  // ---------------------------------------------------------------------------
  // Navigation (hide on scroll down, show on scroll up)
  // ---------------------------------------------------------------------------

  function initNavigation() {
    const nav = document.getElementById("siteNav");
    if (!nav) return;

    let lastY = window.scrollY;
    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY;
        if (y > 90 && y > lastY + 4) {
          nav.classList.add("is-hidden");
        } else if (y < lastY - 4 || y <= 90) {
          nav.classList.remove("is-hidden");
        }
        lastY = y;
      },
      { passive: true }
    );

    nav.addEventListener("focusin", () => {
      nav.classList.remove("is-hidden");
    });
  }

  // ---------------------------------------------------------------------------
  // DOM Builders (Hero Chapters + HUD, Statement Words, Dismantle Callouts, Lineup)
  // ---------------------------------------------------------------------------

  const heroChapterEls = [];
  const heroHudChapterEls = [];
  const statementWords = [];
  const dismantleCalloutEls = [];
  let lineupOpenIndex = 0;
  let lineupSlideEls = [];

  function buildHeroDom() {
    const chaptersRoot = document.getElementById("heroChapters");
    const hudRoot = document.getElementById("heroHudChapters");
    const reducedRoot = document.getElementById("heroReduced");
    if (!chaptersRoot || !hudRoot) return;

    const useMobile = isMobileViewport();

    CFG.heroChapters.forEach((ch, idx) => {
      // Sticky overlay chapter
      const block = document.createElement("div");
      block.className = "hero-chapter";
      if (ch.ctaLabel) block.classList.add("hero-chapter--cta");
      if (idx === 0) block.classList.add("is-active");

      const hTag = idx === 0 ? "h1" : "h2";
      const titleClass = idx === 0 || idx === 3
        ? "hero-chapter__title display-type"
        : "hero-chapter__title display-type display-type--medium";

      let html = `<${hTag} class="${titleClass}">
        <span class="reveal-line"><span class="reveal-line__inner hero-chapter__line">${ch.headline}</span></span>
      </${hTag}>`;

      if (ch.subtitle) {
        html += `<p class="hero-chapter__sub body-copy">
          <span class="reveal-line"><span class="reveal-line__inner hero-chapter__line">${ch.subtitle}</span></span>
        </p>`;
      }

      if (ch.hint) {
        html += `<div class="hero-chapter__hint mono-hud" aria-hidden="true">
          <span>${ch.hint}</span>
          <span class="hero-chapter__pulse-line"></span>
        </div>`;
      }

      if (ch.specs) {
        html += `<div class="hero-chapter__specs mono-hud">
          <span class="reveal-line"><span class="reveal-line__inner hero-chapter__line">${ch.specs}</span></span>
        </div>`;
      }

      if (ch.ctaLabel) {
        html += `<a class="hero-chapter__link mono-hud" href="${ch.ctaHref}" data-discover-gte data-cursor="VIEW">${ch.ctaLabel}</a>`;
      }

      block.innerHTML = html;
      chaptersRoot.appendChild(block);

      heroChapterEls.push({
        el: block,
        lines: Array.from(block.querySelectorAll(".hero-chapter__line")),
        cfg: ch,
      });

      // Left-edge HUD chapter item
      const hudItem = document.createElement("div");
      hudItem.className = "hero__hud-chapter mono-hud";
      if (idx === 0) hudItem.classList.add("is-active");
      hudItem.innerHTML = `<span class="hero__hud-tick"></span><span>${ch.hud}</span>`;
      hudRoot.appendChild(hudItem);
      heroHudChapterEls.push(hudItem);

      // Reduced-motion static fallback block (only mount images if reduced motion active)
      if (reducedRoot && isReducedMotion()) {
        const frac = CFG.reducedMotionFrames.hero[idx] ?? 0;
        const frameNum = Math.round(frac * (CFG.sequences.hero.count - 1)) + 1;
        const rBlock = document.createElement("article");
        rBlock.className = "reduced-frame-block";
        rBlock.innerHTML = `
          <img
            class="reduced-frame-block__img"
            src="${getFrameUrl(CFG.sequences.hero, useMobile, frameNum)}"
            alt="SREE GT-E night scene chapter ${ch.id}"
            loading="lazy"
            decoding="async"
          >
          <div class="reduced-frame-block__caption">
            <span class="mono-hud">${ch.hud}</span>
            <h2 class="display-type display-type--medium">${ch.headline}</h2>
            ${ch.subtitle ? `<p class="body-copy">${ch.subtitle}</p>` : ""}
            ${ch.specs ? `<p class="mono-hud">${ch.specs}</p>` : ""}
          </div>
        `;
        reducedRoot.appendChild(rBlock);
      }
    });

    // Discover link opens GT-E cleanly on #lineup
    const discoverBtn = chaptersRoot.querySelector("[data-discover-gte]");
    if (discoverBtn) {
      discoverBtn.addEventListener("click", () => {
        openLineupSlide(0);
      });
    }
  }

  function buildStatementWords() {
    const titleEl = document.getElementById("statementTitle");
    if (!titleEl) return;
    const raw = (titleEl.getAttribute("data-statement-text") || titleEl.textContent).trim();
    const words = raw.split(/\s+/);
    titleEl.textContent = "";

    words.forEach((word, i) => {
      const span = document.createElement("span");
      span.className = "statement__word";
      span.textContent = word;
      titleEl.appendChild(span);
      statementWords.push(span);
      if (i < words.length - 1) {
        titleEl.appendChild(document.createTextNode(" "));
      }
    });
  }

  function buildDismantleDom() {
    const calloutsRoot = document.getElementById("dismantleCallouts");
    const reducedRoot = document.getElementById("dismantleReduced");
    const useMobile = isMobileViewport();

    if (calloutsRoot) {
      CFG.dismantleCallouts.forEach((c) => {
        const el = document.createElement("div");
        el.className = `callout callout--${c.align}`;
        el.style.setProperty("--cx", `${c.x}%`);
        el.style.setProperty("--cy", `${c.y}%`);
        el.innerHTML = `
          <span class="callout__dot" aria-hidden="true"></span>
          <span class="callout__stem" aria-hidden="true"></span>
          <div class="callout__card">
            <div class="callout__label mono-hud">${c.label}</div>
            <div class="callout__text">${c.text}</div>
          </div>
        `;
        calloutsRoot.appendChild(el);
        dismantleCalloutEls.push({ el, cfg: c });
      });
    }

    if (reducedRoot && isReducedMotion()) {
      const firstFrame = 1;
      const lastFrame = CFG.sequences.dismantle.count;
      const imgsHtml = [firstFrame, lastFrame]
        .map(
          (f, i) => `
          <img
            class="dismantle__reduced-img"
            src="${getFrameUrl(CFG.sequences.dismantle, useMobile, f)}"
            alt="SREE GT-E ${i === 0 ? "assembled vehicle" : "exploded architecture"}"
            loading="lazy"
            decoding="async"
          >
        `
        )
        .join("");

      const specsHtml = CFG.dismantleCallouts
        .map(
          (c) => `
          <div class="dismantle__reduced-item">
            <div class="callout__label mono-hud">${c.label}</div>
            <div class="callout__text">${c.text}</div>
          </div>
        `
        )
        .join("");

      reducedRoot.innerHTML = `${imgsHtml}<div class="dismantle__reduced-list">${specsHtml}</div>`;
    }
  }

  function openLineupSlide(index) {
    if (index < 0 || index >= lineupSlideEls.length) return;
    lineupOpenIndex = index;

    lineupSlideEls.forEach((slideEl, i) => {
      const isOpen = i === index;
      slideEl.classList.toggle("is-open", isOpen);
      const trigger = slideEl.querySelector(".slide__trigger");
      if (trigger) {
        trigger.setAttribute("aria-expanded", String(isOpen));
        trigger.setAttribute("data-cursor", isOpen ? "CONFIGURE" : "OPEN");
      }
      if (isOpen && cursorState.currentHoverEl === trigger) {
        refreshCursorTarget(trigger);
      }
    });
  }

  function buildLineupDom() {
    const root = document.getElementById("lineupAccordion");
    if (!root) return;

    let hoverDebounceTimer = null;

    CFG.lineupModels.forEach((model, idx) => {
      const isDefaultOpen = idx === 0;
      const slide = document.createElement("article");
      slide.className = `slide${isDefaultOpen ? " is-open" : ""}`;
      slide.style.setProperty("--enter-delay", `${idx * 0.08}s`);

      const specsHtml = model.specs
        .map(
          (s, sIdx) => `
          <div class="slide__spec">
            <span class="slide__spec-label mono-hud slide__reveal">
              <span class="slide__reveal-inner" style="--stagger:${sIdx + 1}">${s.label}</span>
            </span>
            <span class="slide__spec-value mono-hud slide__reveal">
              <span class="slide__reveal-inner" style="--stagger:${sIdx + 1}">${s.value}</span>
            </span>
          </div>
        `
        )
        .join("");

      const swatchesHtml = model.swatches
        .map(
          (sw, swIdx) => `
          <button
            type="button"
            class="swatch${swIdx === 0 ? " is-active" : ""}"
            role="radio"
            aria-checked="${swIdx === 0 ? "true" : "false"}"
            aria-label="${model.name} finish ${sw.name}"
            data-swatch-name="${sw.name}"
            style="--swatch-color:${sw.hex}"
            data-cursor="VIEW"
          ></button>
        `
        )
        .join("");

      slide.innerHTML = `
        <button
          type="button"
          class="slide__trigger"
          aria-expanded="${isDefaultOpen ? "true" : "false"}"
          aria-label="Select SREE ${model.name}"
          data-slide-index="${idx}"
          data-cursor="${isDefaultOpen ? "CONFIGURE" : "OPEN"}"
        ></button>

        <div class="slide__floor-line" aria-hidden="true"></div>

        <div class="slide__closed">
          <img
            class="slide__closed-img"
            src="${model.image}"
            alt=""
            loading="lazy"
            decoding="async"
          >
          <span class="slide__number mono-hud">${model.number}</span>
          <span class="slide__vertical-name mono-hud">${model.name}</span>
        </div>

        <div class="slide__open">
          <div class="slide__open-header">
            <span class="slide__open-num mono-hud">${model.number} — MODEL</span>
            <h3 class="slide__open-name display-type">${model.name}</h3>
          </div>

          <div class="slide__open-media">
            <img
              class="slide__open-img"
              src="${model.image}"
              alt="${model.alt}"
              loading="lazy"
              decoding="async"
            >
          </div>

          <div class="slide__details">
            <p class="slide__desc body-copy slide__reveal">
              <span class="slide__reveal-inner" style="--stagger:0">${model.description}</span>
            </p>

            <div class="slide__specs">
              ${specsHtml}
            </div>

            <div class="slide__footer-row slide__reveal">
              <div class="slide__reveal-inner slide__footer-row" style="--stagger:4; width:100%">
                <div class="slide__swatches" role="radiogroup" aria-label="${model.name} exterior finish">
                  ${swatchesHtml}
                  <span class="slide__swatch-label mono-hud">${model.swatches[0].name}</span>
                </div>
                <a
                  class="slide__configure mono-hud"
                  href="#reserve"
                  data-configure-model="${model.name}"
                  data-cursor="CONFIGURE"
                >Configure →</a>
              </div>
            </div>
          </div>
        </div>
      `;

      const trigger = slide.querySelector(".slide__trigger");

      // Desktop hover debounced by 80ms
      slide.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse" || isMobileViewport()) return;
        if (hoverDebounceTimer) clearTimeout(hoverDebounceTimer);
        hoverDebounceTimer = setTimeout(() => {
          openLineupSlide(idx);
        }, CFG.scroll.lineupHoverDebounceMs);
      });

      slide.addEventListener("pointerleave", () => {
        if (hoverDebounceTimer) {
          clearTimeout(hoverDebounceTimer);
          hoverDebounceTimer = null;
        }
      });

      // Click / Tap / Focus
      trigger.addEventListener("click", () => {
        if (idx === lineupOpenIndex && !isMobileViewport()) {
          // Clicking an already-open desktop slide proceeds to Configure / Reserve
          selectReserveModel(model.name, true);
          document.getElementById("reserve")?.scrollIntoView({ behavior: isReducedMotion() ? "auto" : "smooth" });
        } else {
          openLineupSlide(idx);
        }
      });

      trigger.addEventListener("focus", () => {
        openLineupSlide(idx);
      });

      // Arrow-key navigation between slides
      trigger.addEventListener("keydown", (e) => {
        let nextIdx = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          nextIdx = (idx + 1) % CFG.lineupModels.length;
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          nextIdx = (idx - 1 + CFG.lineupModels.length) % CFG.lineupModels.length;
        } else if (e.key === "Home") {
          nextIdx = 0;
        } else if (e.key === "End") {
          nextIdx = CFG.lineupModels.length - 1;
        }

        if (nextIdx !== null) {
          e.preventDefault();
          openLineupSlide(nextIdx);
          lineupSlideEls[nextIdx].querySelector(".slide__trigger")?.focus();
        }
      });

      // Swatch selection
      const swatches = Array.from(slide.querySelectorAll(".swatch"));
      const swatchLabel = slide.querySelector(".slide__swatch-label");
      swatches.forEach((swBtn) => {
        swBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          swatches.forEach((b) => {
            b.classList.remove("is-active");
            b.setAttribute("aria-checked", "false");
          });
          swBtn.classList.add("is-active");
          swBtn.setAttribute("aria-checked", "true");
          if (swatchLabel) {
            swatchLabel.textContent = swBtn.getAttribute("data-swatch-name") || "";
          }
        });
      });

      // Configure link -> pre-select model in Reserve section
      const configLink = slide.querySelector("[data-configure-model]");
      if (configLink) {
        configLink.addEventListener("click", () => {
          selectReserveModel(model.name, true);
        });
      }

      root.appendChild(slide);
      lineupSlideEls.push(slide);
    });

    // Footer model links scroll & open corresponding slide
    document.querySelectorAll("[data-model-link]").forEach((link) => {
      link.addEventListener("click", () => {
        const id = link.getAttribute("data-model-link");
        const foundIdx = CFG.lineupModels.findIndex((m) => m.id === id);
        if (foundIdx !== -1) openLineupSlide(foundIdx);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Reserve Panel & Form
  // ---------------------------------------------------------------------------

  function selectReserveModel(modelName, shouldOpen) {
    const select = document.getElementById("reserveModelSelect");
    const panel = document.getElementById("reservePanel");
    const trigger = document.getElementById("reserveTrigger");
    if (select && modelName) {
      select.value = modelName;
    }
    if (shouldOpen && panel && trigger) {
      panel.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
    }
  }

  function initReserve() {
    const trigger = document.getElementById("reserveTrigger");
    const panel = document.getElementById("reservePanel");
    const form = document.getElementById("reserveForm");
    const select = document.getElementById("reserveModelSelect");
    const email = document.getElementById("reserveEmail");
    const status = document.getElementById("reserveStatus");
    if (!trigger || !panel || !form) return;

    trigger.addEventListener("click", () => {
      const opening = !panel.classList.contains("is-open");
      panel.classList.toggle("is-open", opening);
      trigger.setAttribute("aria-expanded", String(opening));
      if (opening) email?.focus();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const chosen = select ? select.value : "GT-E";
      const code = Math.floor(1000 + Math.random() * 9000);
      if (status) {
        status.textContent = `ALLOCATION REQUEST LOGGED · SREE ${chosen} · REF #SRE-${code}`;
      }
      form.reset();
      if (select) select.value = chosen;
    });
  }

  // ---------------------------------------------------------------------------
  // IntersectionObservers (Line Reveals & Lineup Entrance)
  // ---------------------------------------------------------------------------

  function initRevealObservers() {
    const targets = document.querySelectorAll("[data-reveal-lines], #lineup");

    if (isReducedMotion() || !("IntersectionObserver" in window)) {
      targets.forEach((el) => {
        if (el.id === "lineup") el.classList.add("is-in-view");
        else el.classList.add("is-revealed");
      });
      return;
    }

    // Apply 0.08s stagger to multi-line elements
    document.querySelectorAll("[data-reveal-lines]").forEach((container) => {
      container.querySelectorAll(".reveal-line__inner").forEach((line, idx) => {
        line.style.setProperty("--line-delay", `${idx * 0.08}s`);
      });
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          if (entry.target.id === "lineup") {
            entry.target.classList.add("is-in-view");
          } else {
            entry.target.classList.add("is-revealed");
          }
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.18 }
    );

    targets.forEach((el) => io.observe(el));
  }

  // ---------------------------------------------------------------------------
  // Progressive Image Sequence Engine & Canvas Renderer
  // ---------------------------------------------------------------------------

  const heroCanvas = document.getElementById("heroCanvas");
  const heroCtx = heroCanvas ? heroCanvas.getContext("2d", { alpha: false }) : null;
  const dismantleCanvas = document.getElementById("dismantleCanvas");
  const dismantleCtx = dismantleCanvas ? dismantleCanvas.getContext("2d", { alpha: false }) : null;

  const seqStore = {
    mobileMode: isMobileViewport(),
    generation: 0,
    hero: [],
    dismantle: [],
  };

  const scrubState = {
    hero: { target: 0, current: 0, lastDrawn: -1, lastUiP: -1, forceRedraw: true },
    dismantle: { target: 0, current: 0, lastDrawn: -1, lastUiP: -1, forceRedraw: true, drawRect: null },
  };

  function getNearestReadyImage(frames, idx) {
    if (!frames.length) return null;
    const clamped = clamp(idx, 0, frames.length - 1);
    if (frames[clamped]?.ready) return frames[clamped].img;

    for (let offset = 1; offset < frames.length; offset++) {
      const back = clamped - offset;
      if (back >= 0 && frames[back]?.ready) return frames[back].img;
      const fwd = clamped + offset;
      if (fwd < frames.length && frames[fwd]?.ready) return frames[fwd].img;
    }
    return null;
  }

  function drawCanvasFrame(canvas, ctx, img) {
    if (!canvas || !ctx) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.fillStyle = "#07080A";
    ctx.fillRect(0, 0, targetW, targetH);

    if (!img || !img.naturalWidth) {
      return { dx: 0, dy: 0, dw: rect.width, dh: rect.height };
    }

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const isPortrait = rect.height > rect.width;

    // Landscape: cover-fit | Portrait: contain-fit vertically centered on --asphalt
    const scale = isPortrait
      ? Math.min(targetW / iw, targetH / ih)
      : Math.max(targetW / iw, targetH / ih);

    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (targetW - dw) / 2;
    const dy = (targetH - dh) / 2;

    ctx.drawImage(img, dx, dy, dw, dh);

    return {
      dx: dx / dpr,
      dy: dy / dpr,
      dw: dw / dpr,
      dh: dh / dpr,
    };
  }

  function loadSingleFrame(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";

      const finish = (ok) => {
        if (!ok) {
          resolve({ img: null, ready: false });
          return;
        }
        if (typeof img.decode === "function") {
          img.decode()
            .then(() => resolve({ img, ready: true }))
            .catch(() => resolve({ img, ready: img.complete && img.naturalWidth > 0 }));
        } else {
          resolve({ img, ready: true });
        }
      };

      img.onload = () => finish(true);
      img.onerror = () => finish(false);
      img.src = url;
    });
  }

  async function loadRangeInOrder(seqCfg, targetArray, startIdx, endIdx, useMobile, genId, onEachDone) {
    const concurrency = 6;
    let cursor = startIdx;

    async function worker() {
      while (cursor <= endIdx) {
        if (genId !== seqStore.generation) return;
        const myIdx = cursor++;
        const url = getFrameUrl(seqCfg, useMobile, myIdx + 1);
        const result = await loadSingleFrame(url);
        if (genId !== seqStore.generation) return;

        if (result.ready) {
          targetArray[myIdx] = result;
          if (onEachDone) onEachDone(myIdx, result);
        }
      }
    }

    const workers = [];
    for (let w = 0; w < concurrency; w++) {
      workers.push(worker());
    }
    await Promise.all(workers);
  }

  async function bootPreloaderAndSequences() {
    const preloader = document.getElementById("preloader");
    const bar = document.getElementById("preloaderBar");
    const counter = document.getElementById("preloaderCounter");

    const finishPreloader = () => {
      if (!preloader) return;
      if (bar) bar.style.transform = "scaleX(1)";
      if (counter) counter.textContent = "100";
      preloader.classList.add("is-bright");

      setTimeout(() => {
        preloader.classList.add("is-done");
        document.body.classList.remove("is-loading");
      }, 220);
    };

    const useMobile = isMobileViewport();
    seqStore.mobileMode = useMobile;
    const genId = ++seqStore.generation;

    // Reduced-motion mode only needs static keyframe images before revealing
    if (isReducedMotion()) {
      const staticUrls = [
        ...CFG.reducedMotionFrames.hero.map((f) =>
          getFrameUrl(CFG.sequences.hero, useMobile, Math.round(f * (CFG.sequences.hero.count - 1)) + 1)
        ),
        ...CFG.reducedMotionFrames.dismantle.map((f) =>
          getFrameUrl(CFG.sequences.dismantle, useMobile, Math.round(f * (CFG.sequences.dismantle.count - 1)) + 1)
        ),
      ];
      let done = 0;
      await Promise.all(
        staticUrls.map((u) =>
          loadSingleFrame(u).then(() => {
            done++;
            const pct = done / staticUrls.length;
            if (bar) bar.style.transform = `scaleX(${pct})`;
            if (counter) counter.textContent = padZero(Math.round(pct * 100), 3);
          })
        )
      );
      finishPreloader();
      return;
    }

    seqStore.hero = new Array(CFG.sequences.hero.count).fill(null);
    seqStore.dismantle = new Array(CFG.sequences.dismantle.count).fill(null);

    const initialTarget = Math.min(CFG.scroll.preloaderInitialFrames, CFG.sequences.hero.count);
    let initialLoaded = 0;

    // Stage 1: Load Hero frames 1–40
    await loadRangeInOrder(
      CFG.sequences.hero,
      seqStore.hero,
      0,
      initialTarget - 1,
      useMobile,
      genId,
      (idx) => {
        initialLoaded++;
        const ratio = initialLoaded / initialTarget;
        if (bar) bar.style.transform = `scaleX(${ratio})`;
        if (counter) counter.textContent = padZero(Math.round(ratio * 100), 3);
        if (idx === 0) scrubState.hero.forceRedraw = true;
      }
    );

    if (genId !== seqStore.generation) return;
    scrubState.hero.forceRedraw = true;
    finishPreloader();

    // Stage 2: Continue loading remaining Hero frames in background
    if (initialTarget < CFG.sequences.hero.count) {
      await loadRangeInOrder(
        CFG.sequences.hero,
        seqStore.hero,
        initialTarget,
        CFG.sequences.hero.count - 1,
        useMobile,
        genId,
        (idx) => {
          if (Math.abs(idx - Math.round(scrubState.hero.current)) <= 2) {
            scrubState.hero.forceRedraw = true;
          }
        }
      );
    }

    if (genId !== seqStore.generation) return;

    // Stage 3: Load Dismantle frames sequentially in background
    await loadRangeInOrder(
      CFG.sequences.dismantle,
      seqStore.dismantle,
      0,
      CFG.sequences.dismantle.count - 1,
      useMobile,
      genId,
      (idx) => {
        if (idx === 0 || Math.abs(idx - Math.round(scrubState.dismantle.current)) <= 2) {
          scrubState.dismantle.forceRedraw = true;
        }
      }
    );
  }

  // ---------------------------------------------------------------------------
  // Scroll Choreography Updates (Hero, Statement, Dismantle)
  // ---------------------------------------------------------------------------

  const heroWrapper = document.getElementById("hero");
  const heroProgressBar = document.getElementById("heroProgressBar");
  const hudSpeedEl = document.getElementById("hudSpeed");
  const hudDistanceEl = document.getElementById("hudDistance");

  const statementSection = document.getElementById("statement");

  const dismantleWrapper = document.getElementById("dismantle");
  const dismantleProgressBar = document.getElementById("dismantleProgressBar");
  const dismantleCalloutsRoot = document.getElementById("dismantleCallouts");

  function updateHeroChaptersAndHud(progress) {
    // Chapters visibility + line-by-line scroll-driven entrance/exit
    let activeHudIdx = 0;

    heroChapterEls.forEach((chObj, idx) => {
      const [start, end] = chObj.cfg.range;
      const isFirst = idx === 0;
      const isLast = idx === heroChapterEls.length - 1;

      let opacity = 0;
      let lineReveal = 0;

      if (isFirst) {
        if (progress <= end) {
          const fadeOutStart = end - 0.04;
          const outT = progress > fadeOutStart ? clamp((progress - fadeOutStart) / 0.04, 0, 1) : 0;
          opacity = 1 - outT;
          lineReveal = 1;
        }
      } else {
        const enterStart = start - 0.025;
        const enterEnd = start + 0.045;
        const exitStart = isLast ? 1.01 : end - 0.045;
        const exitEnd = isLast ? 1.01 : end + 0.015;

        if (progress >= enterStart && progress <= exitEnd) {
          const inT = clamp((progress - enterStart) / (enterEnd - enterStart), 0, 1);
          const outT = isLast ? 0 : clamp((progress - exitStart) / (exitEnd - exitStart), 0, 1);
          opacity = inT * (1 - outT);
          lineReveal = inT;
        }
      }

      chObj.el.style.opacity = opacity.toFixed(3);
      chObj.el.classList.toggle("is-active", opacity > 0.01);

      chObj.lines.forEach((lineEl, lIdx) => {
        const staggeredP = clamp((lineReveal - lIdx * 0.14) / (1 - lIdx * 0.14), 0, 1);
        const yPct = (1 - staggeredP) * 105;
        lineEl.style.transition = "none";
        lineEl.style.opacity = staggeredP.toFixed(3);
        lineEl.style.transform = `translateY(${yPct.toFixed(2)}%)`;
      });

      if (progress >= start - 0.04) {
        activeHudIdx = idx;
      }
    });

    heroHudChapterEls.forEach((el, idx) => {
      el.classList.toggle("is-active", idx === activeHudIdx);
    });

    if (hudSpeedEl) {
      const kmh = Math.round(progress * CFG.heroTelemetry.maxSpeedKmh);
      hudSpeedEl.textContent = `${padZero(kmh, 3)} KM/H`;
    }
    if (hudDistanceEl) {
      const dist = (progress * CFG.heroTelemetry.maxDistanceKm).toFixed(1);
      hudDistanceEl.textContent = `${dist} KM`;
    }

    if (heroCanvas) {
      const fadeStart = CFG.scroll.heroFadeOutStart;
      const canvasAlpha = progress >= fadeStart
        ? 1 - clamp((progress - fadeStart) / (1 - fadeStart), 0, 1)
        : 1;
      heroCanvas.style.opacity = canvasAlpha.toFixed(3);
    }

    if (heroProgressBar) {
      heroProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  }

  function updateStatementScroll() {
    if (!statementSection || !statementWords.length || isReducedMotion()) return;

    const rect = statementSection.getBoundingClientRect();
    const vh = window.innerHeight;
    // Start revealing when section enters lower 82% of viewport; finish by mid-upper viewport
    const startY = vh * 0.82;
    const endY = vh * 0.18;
    const p = clamp((startY - rect.top) / Math.max(1, startY - endY), 0, 1);

    const total = statementWords.length;
    statementWords.forEach((span, i) => {
      const wStart = (i / total) * 0.78;
      const wEnd = wStart + 0.22;
      const wp = clamp((p - wStart) / (wEnd - wStart), 0, 1);
      const op = 0.15 + wp * 0.85;
      span.style.opacity = op.toFixed(3);
    });
  }

  function positionDismantleCallouts(drawRect) {
    if (!dismantleCalloutsRoot || !drawRect) return;
    if (isMobileViewport()) {
      dismantleCalloutsRoot.style.left = "";
      dismantleCalloutsRoot.style.top = "";
      dismantleCalloutsRoot.style.width = "";
      dismantleCalloutsRoot.style.height = "";
      return;
    }

    dismantleCalloutsRoot.style.left = `${drawRect.dx.toFixed(1)}px`;
    dismantleCalloutsRoot.style.top = `${drawRect.dy.toFixed(1)}px`;
    dismantleCalloutsRoot.style.width = `${drawRect.dw.toFixed(1)}px`;
    dismantleCalloutsRoot.style.height = `${drawRect.dh.toFixed(1)}px`;
  }

  function updateDismantleUi(progress) {
    if (dismantleProgressBar) {
      dismantleProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    dismantleCalloutEls.forEach(({ el, cfg }) => {
      const visible = progress >= CFG.scroll.dismantleCalloutThreshold && progress >= cfg.threshold;
      el.classList.toggle("is-visible", visible);
    });
  }

  // ---------------------------------------------------------------------------
  // Main Animation Loop (Single rAF)
  // ---------------------------------------------------------------------------

  function tick(now) {
    updateFilmGrain(now);
    updateHeadlightCursor();

    if (!isReducedMotion()) {
      // Hero
      if (heroWrapper && heroCanvas && heroCtx) {
        const heroP = getPinnedProgress(heroWrapper);
        scrubState.hero.target = heroP * (CFG.sequences.hero.count - 1);
        scrubState.hero.current += (scrubState.hero.target - scrubState.hero.current) * CFG.scroll.lerp;

        if (Math.abs(scrubState.hero.target - scrubState.hero.current) < 0.005) {
          scrubState.hero.current = scrubState.hero.target;
        }

        const targetIdx = Math.round(scrubState.hero.current);
        if (targetIdx !== scrubState.hero.lastDrawn || scrubState.hero.forceRedraw) {
          const img = getNearestReadyImage(seqStore.hero, targetIdx);
          if (img) {
            drawCanvasFrame(heroCanvas, heroCtx, img);
            scrubState.hero.lastDrawn = targetIdx;
            scrubState.hero.forceRedraw = false;
          }
        }

        if (Math.abs(heroP - scrubState.hero.lastUiP) > 0.0002 || scrubState.hero.lastUiP < 0) {
          scrubState.hero.lastUiP = heroP;
          updateHeroChaptersAndHud(heroP);
        }
      }

      // Statement
      updateStatementScroll();

      // Dismantle
      if (dismantleWrapper && dismantleCanvas && dismantleCtx) {
        const disP = getPinnedProgress(dismantleWrapper);
        scrubState.dismantle.target = disP * (CFG.sequences.dismantle.count - 1);
        scrubState.dismantle.current +=
          (scrubState.dismantle.target - scrubState.dismantle.current) * CFG.scroll.lerp;

        if (Math.abs(scrubState.dismantle.target - scrubState.dismantle.current) < 0.005) {
          scrubState.dismantle.current = scrubState.dismantle.target;
        }

        const disIdx = Math.round(scrubState.dismantle.current);
        if (disIdx !== scrubState.dismantle.lastDrawn || scrubState.dismantle.forceRedraw) {
          const img = getNearestReadyImage(seqStore.dismantle, disIdx);
          if (img) {
            const rect = drawCanvasFrame(dismantleCanvas, dismantleCtx, img);
            scrubState.dismantle.drawRect = rect;
            scrubState.dismantle.lastDrawn = disIdx;
            scrubState.dismantle.forceRedraw = false;
            positionDismantleCallouts(rect);
          }
        }

        if (Math.abs(disP - scrubState.dismantle.lastUiP) > 0.0002 || scrubState.dismantle.lastUiP < 0) {
          scrubState.dismantle.lastUiP = disP;
          updateDismantleUi(disP);
        }
      }
    }

    requestAnimationFrame(tick);
  }

  // ---------------------------------------------------------------------------
  // Resize Handling
  // ---------------------------------------------------------------------------

  function handleResize() {
    scrubState.hero.forceRedraw = true;
    scrubState.dismantle.forceRedraw = true;

    const nowMobile = isMobileViewport();
    if (nowMobile !== seqStore.mobileMode && !isReducedMotion()) {
      seqStore.mobileMode = nowMobile;
      bootPreloaderAndSequences();
    } else if (scrubState.dismantle.drawRect) {
      positionDismantleCallouts(scrubState.dismantle.drawRect);
    }
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------

  function init() {
    applyConfigHeights();
    initFilmGrain();
    initHeadlightCursor();
    initNavigation();
    buildHeroDom();
    buildStatementWords();
    buildDismantleDom();
    buildLineupDom();
    initReserve();
    initRevealObservers();

    window.addEventListener("resize", handleResize, { passive: true });

    bootPreloaderAndSequences();
    requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
