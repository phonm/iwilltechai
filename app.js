/* ==========================================================================
   I WILL TECH AI — Interactive Optics Lab, 3-Product Range & Bilingual Engine
   Default entry language: English ('en')
   ========================================================================== */

(function () {
  "use strict";

  const I18N = window.IWILL_I18N;
  const state = {
    lang: "en",
    selectedProductId: "retrofit-kit",
    zoom: 1,
    brightness: 100,
    splitPos: 50,
    hudVisible: true,
    lastBriefText: ""
  };

  /* ---------- Utilities ---------- */
  function getNested(obj, path) {
    return path.split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
  }

  function currentDict() {
    return I18N[state.lang] || I18N.en;
  }

  function resolveInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get("lang");
    if (paramLang === "zh" || paramLang === "zh-TW") return "zh";
    if (paramLang === "en") return "en";
    try {
      const saved = localStorage.getItem("iwill_lang");
      if (saved === "zh" || saved === "en") return saved;
    } catch (_) {
      /* ignore storage errors */
    }
    return "en";
  }

  /* ---------- Language Engine ---------- */
  function applyLanguage(lang) {
    state.lang = lang === "zh" ? "zh" : "en";
    const dict = currentDict();

    document.documentElement.lang = state.lang === "zh" ? "zh-TW" : "en";
    document.title = dict.meta.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", dict.meta.description);

    try {
      localStorage.setItem("iwill_lang", state.lang);
    } catch (_) {
      /* ignore */
    }

    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      const isMatch = btn.getAttribute("data-set-lang") === state.lang;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-pressed", String(isMatch));
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = getNested(dict, key);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      const val = getNested(dict, key);
      if (typeof val === "string") {
        el.setAttribute("placeholder", val);
      }
    });

    renderMissionReveal();
    renderGains();
    renderProductRange();
    renderCapabilities();
    renderCompanyFacts();
    renderProductSelectOptions();
    updateHudToggleText();
  }

  /* ---------- Scroll-Reveal Mission Statement ---------- */
  function renderMissionReveal() {
    const el = document.getElementById("missionStatement");
    if (!el) return;
    const text = currentDict().mission.statement;
    const chunks = state.lang === "zh" ? Array.from(text) : text.split(" ");
    const spacer = state.lang === "zh" ? "" : " ";
    el.innerHTML = chunks
      .map((chunk) => `<span class="reveal-word">${escapeHtml(chunk)}</span>${spacer}`)
      .join("");
    updateMissionRevealOnScroll();
  }

  function updateMissionRevealOnScroll() {
    const el = document.getElementById("missionStatement");
    if (!el) return;
    const words = el.querySelectorAll(".reveal-word");
    if (!words.length) return;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    const progress = Math.min(1, Math.max(0.12, (vh * 0.85 - rect.top) / (vh * 0.55)));
    const litCount = Math.ceil(words.length * progress);
    words.forEach((w, idx) => {
      w.classList.toggle("lit", idx < litCount);
    });
  }

  /* ---------- Render 4-Column "What You Gain" Strip ---------- */
  function renderGains() {
    const grid = document.getElementById("gainsGrid");
    if (!grid) return;
    const gains = currentDict().retrofit.gains;
    grid.innerHTML = gains
      .map(
        (g) => `
        <article class="gain-card">
          <div class="gain-num">${escapeHtml(g.num)}</div>
          <h3 class="gain-title">${escapeHtml(g.title)}</h3>
          <p class="gain-desc">${escapeHtml(g.desc)}</p>
        </article>
      `
      )
      .join("");
  }

  /* ---------- Render Interactive Product Range (Strictly 01–03) ---------- */
  function renderProductRange() {
    const products = currentDict().products;
    const selector = document.getElementById("rangeSelector");
    if (!selector) return;

    let activeIdx = products.findIndex((p) => p.id === state.selectedProductId);
    if (activeIdx < 0) {
      activeIdx = 0;
      state.selectedProductId = products[0].id;
    }

    selector.innerHTML = products
      .map(
        (p, idx) => `
        <div class="range-row ${idx === activeIdx ? "active" : ""}" role="tab" tabindex="0" aria-selected="${idx === activeIdx}" data-product-row="${p.id}">
          <div class="range-row-info">
            <div class="range-row-meta">
              <span class="range-row-idx">${escapeHtml(p.index)}</span>
              <span class="range-row-tag">${escapeHtml(p.badge)}</span>
            </div>
            <div class="range-row-name">${escapeHtml(p.shortLabel)}</div>
          </div>
          <button type="button" class="range-row-plus" data-open-spec="${p.id}" aria-label="${escapeHtml(currentDict().range.quickSpecLabel)}: ${escapeHtml(p.name)}">+</button>
        </div>
      `
      )
      .join("");

    selector.querySelectorAll("[data-product-row]").forEach((row) => {
      const id = row.getAttribute("data-product-row");
      row.addEventListener("click", (e) => {
        if (e.target.closest("[data-open-spec]")) return;
        selectProduct(id, true);
      });
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectProduct(id, true);
        }
      });
    });

    selector.querySelectorAll("[data-open-spec]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.getAttribute("data-open-spec");
        selectProduct(id, false);
        openProductSpecModal(id);
      });
    });

    updateRangeViewer(products[activeIdx], activeIdx, products.length, false);
  }

  function selectProduct(productId, animate) {
    const products = currentDict().products;
    const idx = products.findIndex((p) => p.id === productId);
    if (idx < 0) return;
    state.selectedProductId = productId;

    document.querySelectorAll("[data-product-row]").forEach((row) => {
      const isMatch = row.getAttribute("data-product-row") === productId;
      row.classList.toggle("active", isMatch);
      row.setAttribute("aria-selected", String(isMatch));
    });

    updateRangeViewer(products[idx], idx, products.length, animate);
  }

  function updateRangeViewer(product, idx, total, animate) {
    const counter = document.getElementById("rangeCounter");
    const badge = document.getElementById("rangeBadge");
    const category = document.getElementById("rangeCategory");
    const title = document.getElementById("rangeTitle");
    const pills = document.getElementById("rangePills");
    const desc = document.getElementById("rangeDesc");
    const watermark = document.getElementById("rangeWatermark");
    const img = document.getElementById("rangeImage");
    const stage = document.getElementById("rangeVisualStage");
    const progress = document.getElementById("rangeProgressBar");
    const inquireBtn = document.getElementById("rangeInquireBtn");
    const specBtn = document.getElementById("rangeSpecBtn");
    const sheetBtn = document.getElementById("rangeSheetBtn");

    if (counter) counter.innerHTML = `<strong>${escapeHtml(product.index)}</strong> — 0${total}`;
    if (badge) badge.textContent = product.badge;
    if (category) category.textContent = product.category;
    if (title) title.textContent = product.name;
    if (watermark) watermark.textContent = product.watermark;
    if (desc) desc.textContent = product.summary;
    if (pills) {
      pills.innerHTML = product.pills.map((p) => `<span class="spec-pill">${escapeHtml(p)}</span>`).join("");
    }
    if (progress) {
      progress.style.width = `${((idx + 1) / total) * 100}%`;
    }
    if (inquireBtn) {
      inquireBtn.setAttribute("data-inquire-product", product.id);
    }
    if (specBtn) {
      specBtn.onclick = () => openProductSpecModal(product.id);
    }
    if (sheetBtn) {
      sheetBtn.onclick = () => openProductSheetLightbox(product.id);
    }

    if (img && stage) {
      if (animate) {
        stage.classList.add("switching");
        setTimeout(() => {
          img.src = product.image;
          img.alt = product.name;
          stage.classList.remove("switching");
        }, 160);
      } else {
        img.src = product.image;
        img.alt = product.name;
      }
    }
  }

  /* ---------- Render 4×2 Capabilities & Applications ---------- */
  function renderCapabilities() {
    const grid = document.getElementById("capGrid");
    if (!grid) return;
    const items = currentDict().capabilities.items;
    grid.innerHTML = items
      .map(
        (item) => `
        <article class="cap-card">
          <div>
            <div class="cap-card-head">
              <span class="cap-num">${escapeHtml(item.num)}</span>
              <span class="cap-tag">${escapeHtml(item.tag)}</span>
            </div>
            <div class="cap-card-body">
              <h3 class="cap-title">${escapeHtml(item.title)}</h3>
              <p class="cap-desc">${escapeHtml(item.desc)}</p>
            </div>
          </div>
          <div class="cap-card-foot">
            <a href="#contact" class="card-arrow-box" aria-label="${escapeHtml(item.title)}">↗</a>
          </div>
        </article>
      `
      )
      .join("");
  }

  /* ---------- Render Official Corporate Credentials ---------- */
  function renderCompanyFacts() {
    const grid = document.getElementById("factsGrid");
    if (!grid) return;
    const facts = currentDict().company.facts;
    grid.innerHTML = facts
      .map(
        (f) => `
        <div class="fact-cell ${f.full ? "full" : ""}">
          <div class="fact-label">${escapeHtml(f.label)}</div>
          <div class="fact-value">${escapeHtml(f.value)}</div>
        </div>
      `
      )
      .join("");
  }

  /* ---------- Render Contact Product Select (Strictly 3 Products) ---------- */
  function renderProductSelectOptions() {
    const select = document.getElementById("inqProduct");
    if (!select) return;
    const prevVal = select.value || state.selectedProductId;
    const products = currentDict().products;
    select.innerHTML = products
      .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.index)} — ${escapeHtml(p.shortLabel)}</option>`)
      .join("");
    if (products.some((p) => p.id === prevVal)) {
      select.value = prevVal;
    }
  }

  /* ---------- Interactive Flagship Optics Lab ---------- */
  function initOpticsLab() {
    const viewport = document.getElementById("opticsViewport");
    const imgBefore = document.getElementById("opticsImgBefore");
    const imgAfter = document.getElementById("opticsImgAfter");
    const zoomBtns = document.querySelectorAll("[data-zoom]");
    const zoomLabel = document.getElementById("zoomValueLabel");
    const brightnessSlider = document.getElementById("brightnessSlider");
    const brightnessLabel = document.getElementById("brightnessValueLabel");
    const hudReadout = document.getElementById("opticsHudReadout");
    const hudToggleBtn = document.getElementById("hudToggleBtn");
    const hudBar = document.getElementById("opticsHudBar");
    const crosshair = document.getElementById("opticsCrosshair");

    function updateOpticsReadout() {
      if (zoomLabel) zoomLabel.textContent = `${state.zoom.toFixed(1)}×`;
      if (brightnessLabel) brightnessLabel.textContent = `${state.brightness}%`;
      if (hudReadout) hudReadout.textContent = `ZOOM ${state.zoom.toFixed(1)}×  |  LUM ${state.brightness}%`;
      if (imgBefore) imgBefore.style.transform = `scale(${state.zoom})`;
      if (imgAfter) imgAfter.style.transform = `scale(${state.zoom})`;
      if (viewport) viewport.style.setProperty("--nv-bright", String(state.brightness / 100));
    }

    if (viewport) {
      let dragging = false;
      const setSplitFromClientX = (clientX) => {
        const rect = viewport.getBoundingClientRect();
        const pct = Math.min(94, Math.max(6, ((clientX - rect.left) / rect.width) * 100));
        state.splitPos = pct;
        viewport.style.setProperty("--split-pos", `${pct}%`);
      };

      viewport.addEventListener("pointerdown", (e) => {
        dragging = true;
        viewport.setPointerCapture(e.pointerId);
        setSplitFromClientX(e.clientX);
      });
      viewport.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        setSplitFromClientX(e.clientX);
      });
      viewport.addEventListener("pointerup", () => {
        dragging = false;
      });
      viewport.addEventListener("pointercancel", () => {
        dragging = false;
      });
    }

    zoomBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.zoom = Number(btn.getAttribute("data-zoom")) || 1;
        zoomBtns.forEach((b) => b.classList.toggle("active", b === btn));
        updateOpticsReadout();
      });
    });

    if (brightnessSlider) {
      brightnessSlider.addEventListener("input", () => {
        state.brightness = Number(brightnessSlider.value) || 100;
        updateOpticsReadout();
      });
    }

    if (hudToggleBtn) {
      hudToggleBtn.addEventListener("click", () => {
        state.hudVisible = !state.hudVisible;
        hudToggleBtn.setAttribute("aria-pressed", String(state.hudVisible));
        if (hudBar) hudBar.classList.toggle("hidden", !state.hudVisible);
        if (crosshair) crosshair.classList.toggle("hidden", !state.hudVisible);
        updateHudToggleText();
      });
    }

    const tabs = document.querySelectorAll("[data-retrofit-tab]");
    const panelLab = document.getElementById("panelOpticsLab");
    const panelPoster = document.getElementById("panelOfficialPoster");

    function switchRetrofitTab(target) {
      tabs.forEach((t) => {
        const isActive = t.getAttribute("data-retrofit-tab") === target;
        t.classList.toggle("active", isActive);
        t.setAttribute("aria-selected", String(isActive));
      });
      if (panelLab) panelLab.classList.toggle("active", target === "lab");
      if (panelPoster) panelPoster.classList.toggle("active", target === "poster");
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        switchRetrofitTab(tab.getAttribute("data-retrofit-tab"));
      });
    });

    const openPosterFromHeader = document.getElementById("openPosterFromHeader");
    if (openPosterFromHeader) {
      openPosterFromHeader.addEventListener("click", () => {
        switchRetrofitTab("poster");
      });
    }

    const posterTrigger = document.getElementById("posterLightboxTrigger");
    const posterZoomBtn = document.getElementById("posterZoomBtn");
    if (posterTrigger) {
      posterTrigger.addEventListener("click", () => openProductSheetLightbox("retrofit-kit"));
      posterTrigger.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openProductSheetLightbox("retrofit-kit");
        }
      });
    }
    if (posterZoomBtn) {
      posterZoomBtn.addEventListener("click", () => openProductSheetLightbox("retrofit-kit"));
    }

    updateOpticsReadout();
  }

  function updateHudToggleText() {
    const pill = document.getElementById("hudStatusPill");
    if (!pill) return;
    const dict = currentDict().retrofit;
    pill.textContent = state.hudVisible ? dict.hudOn : dict.hudOff;
    pill.classList.toggle("off", !state.hudVisible);
  }

  /* ---------- Modals (Spec Sheet, 3-Product Comparison, Product Sheet Lightbox) ---------- */
  function openModal({ eyebrow, heading, bodyHtml, wide = false }) {
    const backdrop = document.getElementById("appModal");
    const dialog = document.getElementById("modalDialog");
    const mEyebrow = document.getElementById("modalEyebrow");
    const mHeading = document.getElementById("modalHeading");
    const mBody = document.getElementById("modalBody");
    if (!backdrop || !dialog || !mBody) return;

    dialog.classList.toggle("wide", wide);
    if (mEyebrow) mEyebrow.textContent = eyebrow;
    if (mHeading) mHeading.textContent = heading;
    mBody.innerHTML = bodyHtml;
    backdrop.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    const backdrop = document.getElementById("appModal");
    if (!backdrop) return;
    backdrop.classList.remove("open");
    document.body.style.overflow = "";
  }

  function openProductSpecModal(productId) {
    const dict = currentDict();
    const p = dict.products.find((item) => item.id === productId);
    if (!p) return;

    const specsRows = p.specs
      .map(
        (s) => `
        <tr>
          <th style="width: 30%;">${escapeHtml(s.k)}</th>
          <td>${escapeHtml(s.v)}</td>
        </tr>
      `
      )
      .join("");

    openModal({
      eyebrow: `${p.index}  •  ${dict.range.modalTitle}`,
      heading: p.name,
      wide: true,
      bodyHtml: `
        <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 24px; align-items: center;">
          <div style="border: 1px solid var(--line); background: #040607;">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" style="width: 100%; aspect-ratio: 16/10; object-fit: cover;" />
          </div>
          <div>
            <div class="eyebrow">${escapeHtml(p.category)}</div>
            <p style="margin-top: 12px; color: var(--text-body-soft); line-height: 1.6;">${escapeHtml(p.summary)}</p>
            <div class="spec-pills" style="margin-top: 16px;">
              ${p.pills.map((pill) => `<span class="spec-pill">${escapeHtml(pill)}</span>`).join("")}
            </div>
          </div>
        </div>
        <div class="table-scroll">
          <table class="spec-table">
            <tbody>${specsRows}</tbody>
          </table>
        </div>
        <p style="margin-top: 14px; font-size: 12px; color: var(--text-dim);">${escapeHtml(p.footnote)}</p>
        <div style="margin-top: 20px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;">
          <button type="button" class="btn-outline" id="modalOpenSheetTrigger">${escapeHtml(dict.range.sheetBtnLabel)} ↗</button>
          <a href="#contact" class="btn-solid" id="modalInquireTrigger">${escapeHtml(dict.range.modalInquire)} →</a>
        </div>
      `
    });

    const trigger = document.getElementById("modalInquireTrigger");
    if (trigger) {
      trigger.addEventListener("click", () => {
        preselectInquiryProduct(p.id);
        closeModal();
      });
    }
    const sheetTrigger = document.getElementById("modalOpenSheetTrigger");
    if (sheetTrigger) {
      sheetTrigger.addEventListener("click", () => {
        openProductSheetLightbox(p.id);
      });
    }
  }

  function openProductSheetLightbox(productId) {
    const dict = currentDict();
    const p = dict.products.find((item) => item.id === productId) || dict.products[0];
    openModal({
      eyebrow: `${p.index}  •  ${p.category}`,
      heading: p.name,
      wide: true,
      bodyHtml: `
        <div style="background: #fff; padding: 10px;">
          <img src="${escapeHtml(p.sheetImage)}" alt="${escapeHtml(p.name)}" style="width: 100%; height: auto; margin-inline: auto;" />
        </div>
        <p style="margin-top: 14px; font-size: 12px; color: var(--text-muted);">
          ${escapeHtml(p.footnote)}
        </p>
        <div style="margin-top: 18px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;">
          <a href="${escapeHtml(p.sheetImage)}" target="_blank" rel="noopener" class="btn-outline">${escapeHtml(dict.range.openFullResLabel)} ↗</a>
          <a href="#contact" class="btn-solid" id="sheetInquireTrigger">${escapeHtml(dict.range.modalInquire)} →</a>
        </div>
      `
    });

    const trigger = document.getElementById("sheetInquireTrigger");
    if (trigger) {
      trigger.addEventListener("click", () => {
        preselectInquiryProduct(p.id);
        closeModal();
      });
    }
  }

  function openComparisonModal() {
    const dict = currentDict();
    const h = dict.range.compareHeaders;
    const rows = dict.products
      .map(
        (p) => `
        <tr>
          <td style="color: var(--text-bright); font-weight: 600;">${escapeHtml(p.index)} ${escapeHtml(p.shortLabel)}</td>
          <td>${escapeHtml(p.sensitivity)}</td>
          <td>${escapeHtml(p.coreTech)}</td>
          <td>${escapeHtml(p.interface)}</td>
          <td>${escapeHtml(p.deployment)}</td>
        </tr>
      `
      )
      .join("");

    openModal({
      eyebrow: dict.range.eyebrow,
      heading: dict.range.compareTitle,
      wide: true,
      bodyHtml: `
        <div class="table-scroll">
          <table class="spec-table">
            <thead>
              <tr>
                <th>${escapeHtml(h.model)}</th>
                <th>${escapeHtml(h.sensitivity)}</th>
                <th>${escapeHtml(h.coreTech)}</th>
                <th>${escapeHtml(h.interface)}</th>
                <th>${escapeHtml(h.deployment)}</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `
    });
  }

  /* ---------- Contact Form & Clipboard Helpers ---------- */
  function preselectInquiryProduct(productId) {
    const select = document.getElementById("inqProduct");
    if (select && productId) {
      select.value = productId;
    }
  }

  function copyToClipboard(text, btnEl) {
    const originalText = btnEl.textContent;
    const feedback = currentDict().contact.copiedFeedback;
    const done = () => {
      btnEl.textContent = feedback;
      setTimeout(() => {
        btnEl.textContent = originalText;
      }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_) {
      /* ignore */
    }
    document.body.removeChild(ta);
  }

  function initContactAndNav() {
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLanguage(btn.getAttribute("data-set-lang"));
      });
    });

    document.querySelectorAll("[data-select-product]").forEach((link) => {
      link.addEventListener("click", () => {
        const id = link.getAttribute("data-select-product");
        if (id) selectProduct(id, true);
      });
    });

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-inquire-product]");
      if (trigger) {
        const id = trigger.getAttribute("data-inquire-product");
        preselectInquiryProduct(id);
      }
    });

    const openCompareBtn = document.getElementById("openCompareBtn");
    const footerCompareBtn = document.getElementById("footerCompareBtn");
    if (openCompareBtn) openCompareBtn.addEventListener("click", openComparisonModal);
    if (footerCompareBtn) footerCompareBtn.addEventListener("click", openComparisonModal);

    const modalCloseBtn = document.getElementById("modalCloseBtn");
    const appModal = document.getElementById("appModal");
    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
    if (appModal) {
      appModal.addEventListener("click", (e) => {
        if (e.target === appModal) closeModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });

    const copyEmailBtn = document.getElementById("copyEmailBtn");
    if (copyEmailBtn) {
      copyEmailBtn.addEventListener("click", () => {
        copyToClipboard("shannonpan@iwilltechai.com", copyEmailBtn);
      });
    }

    const form = document.getElementById("inquiryForm");
    const statusBox = document.getElementById("formStatusBox");
    const statusTitle = document.getElementById("formStatusTitle");
    const statusBody = document.getElementById("formStatusBody");
    const submitBtn = document.getElementById("submitInquiryBtn");
    const openMailFallbackBtn = document.getElementById("openMailFallbackBtn");
    const copyBriefBtn = document.getElementById("copyBriefBtn");

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const dict = currentDict();
        const name = document.getElementById("inqName").value.trim();
        const company = document.getElementById("inqCompany").value.trim();
        const email = document.getElementById("inqEmail").value.trim();
        const productSel = document.getElementById("inqProduct");
        const productLabel = productSel.options[productSel.selectedIndex]?.text || "Digital Retrofit Kit";
        const message = document.getElementById("inqMessage").value.trim();

        const subject = `[I Will Tech AI B2B Inquiry] ${productLabel} — ${company}`;
        const body = [
          `Product: ${productLabel}`,
          `Name: ${name}`,
          `Company / Organization: ${company}`,
          `Business Email: ${email}`,
          ``,
          `Technical Requirements / Notes:`,
          message
        ].join("\n");

        state.lastBriefText = `To: shannonpan@iwilltechai.com\nSubject: ${subject}\n\n${body}`;
        const mailtoUrl = `mailto:shannonpan@iwilltechai.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        if (openMailFallbackBtn) openMailFallbackBtn.setAttribute("href", mailtoUrl);

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = dict.contact.formSending || "SENDING...";
        }

        let dispatched = false;
        try {
          const resp = await fetch("https://formsubmit.co/ajax/b45b62995eb2c1a368d3c50dbffb8911", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json"
            },
            body: JSON.stringify({
              _subject: subject,
              _replyto: email,
              _template: "table",
              _captcha: "false",
              _honey: "",
              name,
              company,
              email,
              product: productLabel,
              message
            })
          });
          const data = await resp.json().catch(() => null);
          if (resp.ok && (!data || (data.success !== false && data.success !== "false"))) {
            dispatched = true;
          }
        } catch (_) {
          dispatched = false;
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = currentDict().contact.formSubmit;
          }
        }

        const latestDict = currentDict();
        if (statusTitle) {
          statusTitle.textContent = dispatched
            ? latestDict.contact.successTitle
            : latestDict.contact.fallbackTitle;
        }
        if (statusBody) {
          statusBody.textContent = dispatched
            ? latestDict.contact.successBody
            : latestDict.contact.fallbackBody;
        }
        if (statusBox) {
          statusBox.classList.add("visible");
          statusBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }

        if (dispatched) {
          const selectedVal = productSel.value;
          form.reset();
          if (selectedVal) productSel.value = selectedVal;
        }
      });
    }

    if (copyBriefBtn) {
      copyBriefBtn.addEventListener("click", () => {
        if (state.lastBriefText) {
          copyToClipboard(state.lastBriefText, copyBriefBtn);
        }
      });
    }

    const mobileBtn = document.getElementById("mobileMenuBtn");
    const drawer = document.getElementById("mobileDrawer");
    if (mobileBtn && drawer) {
      const toggleDrawer = (forceClose) => {
        const nextState = forceClose === true ? false : !drawer.classList.contains("open");
        drawer.classList.toggle("open", nextState);
        drawer.setAttribute("aria-hidden", String(!nextState));
        mobileBtn.setAttribute("aria-expanded", String(nextState));
      };
      mobileBtn.addEventListener("click", () => toggleDrawer());
      drawer.querySelectorAll(".mobile-nav-item").forEach((item) => {
        item.addEventListener("click", () => toggleDrawer(true));
      });
    }

    const header = document.getElementById("siteHeader");
    let lastScrollY = window.scrollY;
    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY;
        if (header) {
          if (y > 260 && y > lastScrollY + 8) {
            header.classList.add("header-hidden");
          } else if (y < lastScrollY - 6 || y < 120) {
            header.classList.remove("header-hidden");
          }
        }
        lastScrollY = y;
        updateMissionRevealOnScroll();
        updateActiveNavLink();
      },
      { passive: true }
    );
  }

  function updateActiveNavLink() {
    const sections = ["retrofit", "solutions", "products", "capabilities", "company", "contact"];
    const scrollMarker = window.scrollY + 240;
    let activeId = "";
    for (const id of sections) {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= scrollMarker) {
        activeId = id;
      }
    }
    document.querySelectorAll("#desktopNavLinks a").forEach((a) => {
      a.classList.toggle("active", a.getAttribute("href") === `#${activeId}`);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    initOpticsLab();
    initContactAndNav();
    applyLanguage(resolveInitialLang());
  });
})();
