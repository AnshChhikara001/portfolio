// Minimalist Founder Portfolio Engine (Client-Side Markdown + JSON Loader)
// Experimental Interactive Data Science & Multi-Agent Research Edition
// Reads ./content/site.json and ./content/<section>/*.md via fetch(), with automatic
// fallback to window.__CONTENT_FALLBACK__ if opened locally via file://.

(function () {
  'use strict';

  const CACHE_VER = '20261230a';
  const STORAGE_SURFACE_KEY = 'portfolio_surface';
  const STORAGE_SIM_MODE_KEY = 'portfolio_sim_mode';

  function readPref(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function writePref(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {}
  }

  // Shared controller hooks for Command-K and cross-component triggers
  const labController = {
    setSimMode: null,
    openTeachModal: null,
    openPricingModal: null,
    triggerHeroPulse: null,
    toggleSurface: null,
    copyEmail: null
  };

  /* ---------- 1. Resource Loader (HTTP fetch + file:// fallback) ---------- */
  async function loadText(path) {
    try {
      const sep = path.includes('?') ? '&' : '?';
      const res = await fetch(`${path}${sep}v=${CACHE_VER}`);
      if (res.ok) return await res.text();
    } catch (_) {}
    if (window.__CONTENT_FALLBACK__ && window.__CONTENT_FALLBACK__[path]) {
      return window.__CONTENT_FALLBACK__[path];
    }
    throw new Error('Could not load resource: ' + path);
  }

  async function loadJSON(path) {
    const raw = await loadText(path);
    return JSON.parse(raw);
  }

  /* ---------- 2. Lightweight Frontmatter + Markdown Parser ---------- */
  function parseMarkdownDoc(raw) {
    const meta = {};
    let body = raw.trim();

    if (body.startsWith('---')) {
      const endIdx = body.indexOf('\n---', 3);
      if (endIdx !== -1) {
        const fmLines = body.slice(3, endIdx).trim().split(/\r?\n/);
        body = body.slice(endIdx + 4).trim();
        let currentListKey = null;

        fmLines.forEach(line => {
          if (/^\s*-\s+/.test(line) && currentListKey) {
            meta[currentListKey].push(line.replace(/^\s*-\s+/, '').trim());
          } else {
            const colon = line.indexOf(':');
            if (colon !== -1) {
              const key = line.slice(0, colon).trim();
              let val = line.slice(colon + 1).trim();
              if (!val) {
                meta[key] = [];
                currentListKey = key;
              } else {
                currentListKey = null;
                val = val.replace(/^"(.*)"$/, '$1').replace(/\\"/g, '"');
                if (val === 'true') meta[key] = true;
                else if (val === 'false') meta[key] = false;
                else meta[key] = val;
              }
            }
          }
        });
      }
    }

    return { meta, body };
  }

  function formatInlineMarkdown(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a class="ext-link" href="$2" target="_blank" rel="noopener">$1</a>');
  }

  function renderLinks(linksArray, extraStyle) {
    if (!Array.isArray(linksArray) || !linksArray.length) return '';
    const items = linksArray.map(entry => {
      const parts = entry.split('|').map(s => s.trim());
      const label = parts[0];
      const url = parts[1] || '#';
      const lang = parts[2] || '';
      if (lang === 'ar') {
        const cleanAr = label.replace(/\s*↗$/, '');
        return `<a class="ext-link" href="${url}" target="_blank" rel="noopener"><span lang="ar" dir="rtl" style="font-family:var(--arabic);">${cleanAr}</span> ↗</a>`;
      }
      return `<a class="ext-link" href="${url}" target="_blank" rel="noopener">${label}</a>`;
    }).join('');
    return `<div class="inline-links"${extraStyle ? ` style="${extraStyle}"` : ''}>${items}</div>`;
  }

  /* ---------- 3. Section Renderers ---------- */
  function renderKineticHeadline(container, rawHeadline) {
    const tokens = [];
    const regex = /==(.+?)==|(\S+)/g;
    let m;
    while ((m = regex.exec(rawHeadline)) !== null) {
      if (m[1]) {
        m[1].split(/\s+/).forEach(w => tokens.push({ word: w, highlight: true }));
      } else if (m[2]) {
        tokens.push({ word: m[2], highlight: false });
      }
    }
    container.innerHTML = tokens.map((t, idx) => {
      const delay = (0.06 + idx * 0.042).toFixed(3);
      const cls = t.highlight ? 'word-inner hl' : 'word-inner';
      return `<span class="word-mask"><span class="${cls}" style="animation-delay:${delay}s">${t.word}</span></span>`;
    }).join(' ');
  }

  function renderExperienceItem(doc, index) {
    const { meta, body } = doc;
    const isOpen = Boolean(meta.open);
    const bullets = body
      .split(/\r?\n/)
      .filter(l => l.trim().startsWith('- '))
      .map((l, idx) => `<li style="transition-delay:${idx * 55}ms">${formatInlineMarkdown(l.replace(/^- /, '').trim())}</li>`)
      .join('');

    const hasImage = Boolean(meta.image);
    const contentClass = hasImage ? 'acc-content' : 'acc-content single-col';
    const stationNum = String(index + 1).padStart(2, '0');

    return `
      <div class="acc-item spotlight-card reveal-el${isOpen ? ' open' : ''}" style="transition-delay:${index * 75}ms">
        <span class="acc-node" aria-hidden="true">${stationNum}</span>
        <button type="button" class="acc-trigger" aria-expanded="${isOpen}">
          <div class="acc-role">
            <strong>${meta.company || ''}</strong>
            <span>${meta.role || ''}</span>
          </div>
          <div class="acc-summary">${meta.summary || ''}</div>
          <div class="acc-right">
            <span class="badge-pill">${meta.badge || ''}</span>
            <span class="plus-icon" aria-hidden="true">+</span>
          </div>
        </button>
        <div class="acc-body">
          <div class="acc-inner">
            <div class="${contentClass}">
              <div>
                <ul class="detail-points">${bullets}</ul>
                ${renderLinks(meta.links)}
              </div>
              ${hasImage ? `<img class="acc-photo" src="${meta.image}" alt="${meta.imageAlt || meta.company || ''}" loading="lazy" />` : ''}
            </div>
          </div>
        </div>
      </div>`;
  }

  // Small drawing of each result. The final state is the default, so it is right without motion.
  function renderMetricViz(kind) {
    if (kind === 'attacks') {
      // 47 attacks: the first 18 worked without mcp-guard. They start red, then clear.
      const dots = Array.from({ length: 47 }, (_, i) => {
        const cx = 4 + (i % 12) * 9;
        const cy = 4 + Math.floor(i / 12) * 9;
        return i < 18
          ? `<circle class="viz-hit" cx="${cx}" cy="${cy}" r="2.6" style="animation-delay:${(1.5 + i * 0.09).toFixed(2)}s" />`
          : `<circle class="viz-dot" cx="${cx}" cy="${cy}" r="3" />`;
      }).join('');
      return `<svg class="metric-viz" viewBox="0 0 108 36" width="108" height="36" aria-hidden="true">${dots}</svg>`;
    }
    if (kind === 'recall') {
      return `
        <svg class="metric-viz" viewBox="0 0 108 36" width="108" height="36" aria-hidden="true">
          <rect class="viz-dot" x="0" y="5" width="108" height="10" rx="3" />
          <rect class="viz-one" x="0" y="5" width="74.5" height="10" rx="3" />
          <rect class="viz-dot" x="0" y="21" width="108" height="10" rx="3" />
          <rect class="viz-range" x="0" y="21" width="104.8" height="10" rx="3" />
          <rect class="viz-agent" x="0" y="21" width="100.4" height="10" rx="3" />
        </svg>`;
    }
    if (kind === 'merges') {
      const one = x => `
        <g transform="translate(${x} 4)">
          <path d="M5 8v12M5 8c0 6 5 8 12 8" />
          <circle cx="5" cy="5" r="3" /><circle cx="5" cy="23" r="3" /><circle cx="20" cy="16" r="3" />
        </g>`;
      return `<svg class="metric-viz viz-merge" viewBox="0 0 108 36" width="108" height="36" aria-hidden="true">${[0, 27, 54, 81].map(one).join('')}</svg>`;
    }
    return '';
  }

  function renderMetric(m) {
    return `
      <div class="metric-box">
        <div class="metric-name">
          <span>${m.name}</span>
          <a class="metric-gh" href="${m.url}" target="_blank" rel="noopener" aria-label="${m.linkLabel}" title="${m.linkLabel}">
            <img class="chip-icon" src="./assets/logos/github-mark.svg?v=${CACHE_VER}" width="16" height="16" alt="" />
          </a>
        </div>
        <div class="metric-head"><div class="metric-num">${m.value}</div>${renderMetricViz(m.viz)}</div>
        <p class="metric-lbl">${m.label}</p>
      </div>`;
  }

  function renderProjectPanel(doc) {
    const { meta, body } = doc;
    const paragraphs = body.split(/\n\s*\n/).map(p => `<p>${formatInlineMarkdown(p)}</p>`).join('');
    const links = (meta.links || []).map(l => l.split('|').map(x => x.trim()));
    const buttons = links.map(([label, url], i) =>
      `<a class="btn-proj${i ? '' : ' btn-proj-main'}" href="${url}" target="_blank" rel="noopener">${label}</a>`).join('');
    const learned = meta.learned
      ? `<div class="proj-learned reveal-el">
           <h4><span>What I learned</span>${meta.learnedTitle || ''}</h4>
           <p>${formatInlineMarkdown(meta.learned)}</p>
           ${renderLinks(meta.learnedLinks)}
         </div>`
      : '';
    return `
      <article class="proj-panel">
        <div class="proj-text reveal-el">
          <span class="kept-kicker">${meta.eyebrow || ''}</span>
          <h3>${meta.title || ''}</h3>
          ${paragraphs}
          ${meta.stack ? `<p class="proj-stack">${meta.stack}</p>` : ''}
          <div class="proj-actions">${buttons}</div>
        </div>
        <div class="proj-side">
          <a class="proj-shot reveal-el" href="${links[0] ? links[0][1] : meta.image}" target="_blank" rel="noopener"><img src="${meta.image}" alt="${meta.imageAlt || meta.title}" width="1280" height="748" loading="lazy" /></a>
          ${learned}
        </div>
      </article>`;
  }

  // One box of the "How I build" diagram. The whole box opens the real GitHub page.
  function renderBuildStep(doc, index) {
    const { meta, body } = doc;
    const [label, url] = (meta.link || '').split('|').map(x => x.trim());
    const small = /small/i.test(meta.scope || '');
    return `
      <li class="flow-step flow-${index + 1}${small ? ' flow-small' : ''}">
        <a class="flow-box" href="${url}" target="_blank" rel="noopener">
          <span class="flow-scope">${meta.scope || ''}</span>
          <h3>${meta.title || ''}</h3>
          <p>${formatInlineMarkdown(body)}</p>
          <span class="flow-link">${label} ↗</span>
        </a>
      </li>`;
  }

  function renderCertificate(doc) {
    const { meta } = doc;
    return `
      <a class="cert-card spotlight-card reveal-el" href="${meta.image}" target="_blank" rel="noopener">
        <img src="${meta.image}" alt="${meta.imageAlt || meta.title}" loading="lazy" />
        <div>
          <span class="kept-kicker">${meta.eyebrow || ''}</span>
          <h3>${meta.title || ''}</h3>
        </div>
      </a>`;
  }

  function renderAppDock(appsData) {
    const iconsHtml = (appsData.apps || []).map(app => {
      const arClass = app.lang === 'ar' ? ' ar' : '';
      const dirAttr = app.lang === 'ar' ? ' lang="ar" dir="rtl"' : '';
      return `
        <a class="dock-app" href="${app.url}" target="_blank" rel="noopener" aria-label="${app.name}">
          <span class="dock-tooltip${arClass}"${dirAttr}>${app.name}</span>
          <img src="${app.icon}" alt="${app.name}" loading="lazy" />
        </a>`;
    }).join('');

    const catIconHtml = appsData.catalogLinkIcon
      ? `<img class="dock-cat-icon" width="14" height="14" src="${appsData.catalogLinkIcon}?v=${CACHE_VER}" alt="" aria-hidden="true" />`
      : '';

    return `
      <div>
        <span class="kept-kicker" style="margin-bottom:4px;">${appsData.eyebrow || ''}</span>
        <strong style="font-family:var(--heading); font-size:18px; display:block;">${appsData.title || ''}</strong>
        <span style="font-size:13.5px; color:var(--ink-soft);">${appsData.subtitle || ''}</span>
      </div>
      <div class="dock-icons" id="dock-icons">${iconsHtml}</div>
      <a class="ext-link dock-catalog-link" href="${appsData.catalogLinkUrl}" target="_blank" rel="noopener">${catIconHtml}<span>${appsData.catalogLinkLabel}</span></a>`;
  }

  function renderAcademicCard(doc, index) {
    const { meta, body } = doc;
    const mediaHtml = meta.mediaUrl
      ? `<a class="yt-mini" href="${meta.mediaUrl}" target="_blank" rel="noopener">
           <img src="${meta.mediaThumb}" alt="${meta.mediaTitle || ''}" loading="lazy" />
           <div>
             <strong style="font-size:13.5px; display:block;">${meta.mediaTitle || ''}</strong>
             <span style="font-family:var(--mono); font-size:11px; color:var(--accent-primary);">${meta.mediaSubtitle || ''}</span>
           </div>
         </a>`
      : '';
    const bodyHtml = body ? `<p>${formatInlineMarkdown(body)}</p>` : '';

    return `
      <article class="kept-card spotlight-card reveal-el" style="transition-delay:${index * 90}ms">
        <div>
          <span class="kept-kicker">${meta.eyebrow || ''}</span>
          <h3>${meta.title || ''}</h3>
          ${bodyHtml}
          ${mediaHtml}
        </div>
        ${renderLinks(meta.links, 'margin-top:0;')}
      </article>`;
  }

  function renderCredentialCard(doc) {
    const { meta, body } = doc;
    return `
      <article class="kept-card spotlight-card reveal-el" style="transition-delay:140ms">
        <div>
          <span class="kept-kicker">${meta.eyebrow || ''}</span>
          <h3>${meta.title || ''}</h3>
          <p>${formatInlineMarkdown(body)}</p>
          <video class="cert-video" controls preload="none" poster="${meta.poster || ''}" playsinline>
            <source src="${meta.video || ''}" type="video/mp4" />
          </video>
        </div>
        <span class="kept-footer">${meta.footerText || ''}</span>
      </article>`;
  }

  function renderNewsCard(doc, index) {
    const { meta, body } = doc;
    const inner = `
      <div>
        <div class="news-logo-bar">
          <img src="${meta.logo}" alt="${meta.logoAlt || ''}" style="height:${meta.logoHeight || '22px'}; width:auto; max-width:${meta.logoMaxWidth || '185px'};" />
          <span class="news-date">${meta.date || ''}</span>
        </div>
        <h3>${meta.title || ''}</h3>
        <p>${formatInlineMarkdown(body)}</p>
      </div>
      ${renderLinks(meta.links, 'margin-top:0; gap:10px;')}`;

    if (meta.cardUrl && (!meta.links || meta.links.length <= 1)) {
      const singleLabel = (meta.links && meta.links[0]) ? meta.links[0].split('|')[0].trim() : 'Read Article ↗';
      return `
        <a class="news-card spotlight-card reveal-el" style="transition-delay:${index * 90}ms" href="${meta.cardUrl}" target="_blank" rel="noopener">
          <div>
            <div class="news-logo-bar">
              <img src="${meta.logo}" alt="${meta.logoAlt || ''}" style="height:${meta.logoHeight || '22px'}; width:auto; max-width:${meta.logoMaxWidth || '185px'};" />
              <span class="news-date">${meta.date || ''}</span>
            </div>
            <h3>${meta.title || ''}</h3>
            <p>${formatInlineMarkdown(body)}</p>
          </div>
          <span class="ext-link" style="width:fit-content;">${singleLabel}</span>
        </a>`;
    }

    return `<div class="news-card spotlight-card reveal-el" style="transition-delay:${index * 90}ms">${inner}</div>`;
  }

  function initSurfaceIrisToggle() {
    const btn = document.getElementById('btn-surface');
    if (!btn) return;

    const savedSurface = readPref(STORAGE_SURFACE_KEY);
    if (savedSurface === 'lab') {
      document.documentElement.dataset.surface = 'lab';
    } else if (savedSurface === 'paper') {
      delete document.documentElement.dataset.surface;
    }

    function performToggle(originEvent) {
      const isLab = document.documentElement.dataset.surface === 'lab';
      const apply = () => {
        if (isLab) {
          delete document.documentElement.dataset.surface;
          writePref(STORAGE_SURFACE_KEY, 'paper');
        } else {
          document.documentElement.dataset.surface = 'lab';
          writePref(STORAGE_SURFACE_KEY, 'lab');
        }
      };

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!document.startViewTransition || reduced) {
        apply();
        return;
      }

      const rect = btn.getBoundingClientRect();
      const cx = originEvent && originEvent.clientX ? originEvent.clientX : rect.left + rect.width / 2;
      const cy = originEvent && originEvent.clientY ? originEvent.clientY : rect.top + rect.height / 2;
      const maxR = Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy)
      );

      const vt = document.startViewTransition(apply);
      vt.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${cx}px ${cy}px)`,
              `circle(${Math.ceil(maxR)}px at ${cx}px ${cy}px)`
            ]
          },
          {
            duration: 540,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(() => {});
    }

    btn.addEventListener('click', e => performToggle(e));
    labController.toggleSurface = () => performToggle(null);
  }

  /* ---------- 5. Scroll, Nav Glider & Experience DAG Spine ---------- */
  function initScrollAndNavAnimations() {
    const progressEl = document.getElementById('scroll-progress');
    const navItems = Array.from(document.querySelectorAll('.pill-nav a.nav-item'));
    const glider = document.getElementById('nav-glider');
    const sections = navItems.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const expList = document.getElementById('experience-list');

    function moveGliderTo(linkEl) {
      if (!linkEl || !glider) return;
      glider.style.opacity = '1';
      glider.style.width = linkEl.offsetWidth + 'px';
      glider.style.transform = `translateX(${linkEl.offsetLeft}px)`;
      navItems.forEach(item => item.classList.toggle('active', item === linkEl));
      const track = linkEl.parentElement;
      if (track && track.scrollWidth > track.clientWidth) {
        const targetLeft = linkEl.offsetLeft - (track.clientWidth - linkEl.offsetWidth) / 2;
        track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    }

    function onScroll() {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      if (progressEl) progressEl.style.transform = `scaleX(${ratio})`;

      if (expList) {
        const rect = expList.getBoundingClientRect();
        const span = Math.max(1, rect.height);
        const passed = window.innerHeight * 0.62 - rect.top;
        const p = Math.min(1, Math.max(0.18, passed / span));
        expList.style.setProperty('--exp-progress', p.toFixed(3));
      }

      const atBottom = window.scrollY > 40 && (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24);
      const probeY = window.scrollY + window.innerHeight * 0.32;
      let activeIdx = -1;
      if (atBottom && sections.length > 0) {
        activeIdx = sections.length - 1;
      } else {
        sections.forEach((sec, idx) => {
          if (sec.offsetTop <= probeY) activeIdx = idx;
        });
      }
      if (activeIdx >= 0) {
        moveGliderTo(navItems[activeIdx]);
      } else if (glider) {
        glider.style.opacity = '0';
        navItems.forEach(i => i.classList.remove('active'));
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  // Soft snap: when a scroll stops just short of a project, finish the move.
  // It only goes on in the scroll direction, so it never pulls the reader back.
  function initProjectSettle() {
    const mq = window.matchMedia('(min-width: 961px) and (min-height: 680px) and (hover: hover) and (prefers-reduced-motion: no-preference)');
    const targets = [document.getElementById('projects'), ...document.querySelectorAll('.proj-panel + .proj-panel')].filter(Boolean);
    let restY = window.scrollY;
    let timer = null;
    window.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const dir = Math.sign(window.scrollY - restY);
        restY = window.scrollY;
        if (!mq.matches || !dir) return;
        const near = targets.find(el => {
          const left = (el.getBoundingClientRect().top - 72) * dir;
          return left > 2 && left < window.innerHeight * 0.28;
        });
        if (near) near.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 160);
    }, { passive: true });
  }

  /* ---------- 6. Reveal, KPI Counters & Data-Viz Micro-Animations ---------- */
  function initRevealAndCounters() {
    const revealIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal-el').forEach(el => revealIO.observe(el));
  }

  /* ---------- 7. Spotlights, Continuous Gaussian iOS Dock, Portrait Tilt & Cursor Pill ---------- */
  function initTactilePhysics() {
    document.querySelectorAll('.spotlight-card, .metric-box').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // Continuous Gaussian bell-curve magnification on 7 iOS App Icons
    const dock = document.getElementById('dock-icons');
    if (dock && finePointer) {
      const apps = Array.from(dock.querySelectorAll('.dock-app'));
      const curScale = apps.map(() => 1);
      const curLift = apps.map(() => 0);
      let pointerX = null;
      let dockRaf = null;

      function stepDock() {
        let moving = false;
        apps.forEach((app, i) => {
          let targetS = 1;
          let targetY = 0;
          if (pointerX !== null) {
            const r = app.getBoundingClientRect();
            const center = r.left + r.width / 2;
            const dx = pointerX - center;
            const g = Math.exp(-(dx * dx) / (2 * 56 * 56));
            targetS = 1 + 0.34 * g;
            targetY = -10 * g;
          }
          curScale[i] += (targetS - curScale[i]) * 0.24;
          curLift[i] += (targetY - curLift[i]) * 0.24;
          if (Math.abs(targetS - curScale[i]) > 0.002 || Math.abs(targetY - curLift[i]) > 0.02) {
            moving = true;
          }
          app.style.transform = `translateY(${curLift[i].toFixed(2)}px) scale(${curScale[i].toFixed(3)})`;
        });
        if (moving || pointerX !== null) {
          dockRaf = requestAnimationFrame(stepDock);
        } else {
          apps.forEach(app => { app.style.transform = ''; });
          dockRaf = null;
        }
      }

      dock.addEventListener('mousemove', e => {
        pointerX = e.clientX;
        if (!dockRaf) dockRaf = requestAnimationFrame(stepDock);
      });
      dock.addEventListener('mouseleave', () => {
        pointerX = null;
        if (!dockRaf) dockRaf = requestAnimationFrame(stepDock);
      });
    }

    // Physical Studio Print Tilt & Elastic Drag on Portrait Card
    const portrait = document.getElementById('hero-portrait-card');
    if (portrait && finePointer) {
      let targetRX = 0, targetRY = 0, curRX = 0, curRY = 0;
      let targetDX = 0, targetDY = 0, curDX = 0, curDY = 0;
      let dragging = false, dragOriginX = 0, dragOriginY = 0;
      let pRaf = null;

      function stepPortrait() {
        curRX += (targetRX - curRX) * 0.16;
        curRY += (targetRY - curRY) * 0.16;
        curDX += (targetDX - curDX) * 0.18;
        curDY += (targetDY - curDY) * 0.18;

        portrait.style.transform =
          `perspective(860px) translate3d(${curDX.toFixed(2)}px, ${curDY.toFixed(2)}px, 0) ` +
          `rotateX(${curRX.toFixed(2)}deg) rotateY(${curRY.toFixed(2)}deg)`;

        const settled =
          Math.abs(targetRX - curRX) < 0.02 &&
          Math.abs(targetRY - curRY) < 0.02 &&
          Math.abs(targetDX - curDX) < 0.05 &&
          Math.abs(targetDY - curDY) < 0.05;

        if (!settled || dragging) {
          pRaf = requestAnimationFrame(stepPortrait);
        } else {
          pRaf = null;
          if (targetRX === 0 && targetRY === 0 && targetDX === 0 && targetDY === 0) {
            portrait.style.transform = '';
          }
        }
      }

      function kickPortrait() {
        if (!pRaf) pRaf = requestAnimationFrame(stepPortrait);
      }

      portrait.addEventListener('mousemove', e => {
        const r = portrait.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        portrait.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
        portrait.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
        targetRY = (nx - 0.5) * 9;
        targetRX = (0.5 - ny) * 8;
        if (dragging) {
          targetDX = Math.max(-18, Math.min(18, (e.clientX - dragOriginX) * 0.35));
          targetDY = Math.max(-18, Math.min(18, (e.clientY - dragOriginY) * 0.35));
        }
        kickPortrait();
      });

      portrait.addEventListener('mousedown', e => {
        dragging = true;
        dragOriginX = e.clientX;
        dragOriginY = e.clientY;
        kickPortrait();
      });

      window.addEventListener('mouseup', () => {
        if (!dragging) return;
        dragging = false;
        targetDX = 0;
        targetDY = 0;
        kickPortrait();
      });

      portrait.addEventListener('mouseleave', () => {
        if (!dragging) {
          targetRX = 0;
          targetRY = 0;
          targetDX = 0;
          targetDY = 0;
          kickPortrait();
        }
      });
    }

    // Contextual Editorial Micro-Cursor Pill (keeps native OS cursor intact)
    const pill = document.getElementById('cursor-pill');
    const pillText = document.getElementById('cursor-pill-text');
    if (pill && pillText && finePointer) {
      let tx = -120, ty = -120, cx = -120, cy = -120;
      let activeLabel = '';
      let cRaf = null;

      function stepCursor() {
        cx += (tx - cx) * 0.28;
        cy += (ty - cy) * 0.28;
        pill.style.transform = `translate3d(${(cx + 14).toFixed(1)}px, ${(cy + 14).toFixed(1)}px, 0) scale(${activeLabel ? 1 : 0.84})`;
        if (activeLabel || Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
          cRaf = requestAnimationFrame(stepCursor);
        } else {
          cRaf = null;
        }
      }

      document.addEventListener('mousemove', e => {
        tx = e.clientX;
        ty = e.clientY;
        const t = e.target;
        let nextLabel = '';
        if (t && t.closest) {
          if (t.closest('.pricing-backdrop, .cmdk-backdrop')) {
            nextLabel = '';
          } else {
            const accBtn = t.closest('.acc-trigger');
            if (accBtn) {
              const item = accBtn.closest('.acc-item');
              nextLabel = item && item.classList.contains('open') ? 'Close -' : 'Expand +';
            } else if (t.closest('a.news-card')) {
              nextLabel = 'Read ↗';
            } else if (t.closest('.cert-video')) {
              nextLabel = 'Watch ▶';
            } else if (t.closest('.plugin-pill')) {
              nextLabel = 'Plugin ↗';
            }
          }
        }
        if (nextLabel !== activeLabel) {
          activeLabel = nextLabel;
          if (activeLabel) {
            pillText.textContent = activeLabel;
            pill.classList.add('active');
          } else {
            pill.classList.remove('active');
          }
        }
        if (activeLabel && !cRaf) {
          cRaf = requestAnimationFrame(stepCursor);
        }
      }, { passive: true });
    }
  }

  /* ---------- 8. Hero Simulation (Powered by published neural-canvas npm module) ---------- */
  function waitForNeuralCanvas(timeoutMs) {
    if (window.NeuralCanvas && typeof window.NeuralCanvas.create === 'function') {
      return Promise.resolve(window.NeuralCanvas);
    }
    return new Promise(resolve => {
      const t0 = Date.now();
      const timer = setInterval(() => {
        if (window.NeuralCanvas && typeof window.NeuralCanvas.create === 'function') {
          clearInterval(timer);
          resolve(window.NeuralCanvas);
        } else if (Date.now() - t0 >= timeoutMs) {
          clearInterval(timer);
          resolve(null);
        }
      }, 30);
    });
  }

  async function initHeroDataScienceLab(simCfg) {
    const canvas = document.getElementById('hero-canvas');
    const hero = document.getElementById('hero-section');
    if (!canvas || !hero) return null;

    const nc = await waitForNeuralCanvas(3500);
    if (!nc) return null;

    const cfg = simCfg || {};
    const instance = nc.create(canvas, {
      container: hero,
      settingsMount: '.hero-inner',
      settingsClassName: 'sim-tuner',
      mode: cfg.mode || 'manifold',
      modes: cfg.modes || ['manifold', 'dag', 'ensemble'],
      showSettings: cfg.showSettings !== false,
      showHowTo: cfg.showHowTo !== false,
      storageKey: STORAGE_SIM_MODE_KEY,
      protectSelectors: ['#hero-headline', '#hero-sub'],
      protectMaxWidthRatio: 0.58,
      modeConfig: {
        manifold: {
          code: '01',
          label: 'Loss Manifold',
          meta: '∇L(θ)',
          tag: '-∇L(θ)',
          descriptionHtml:
            'Shows how a machine learning model learns during training. The nested rings work like elevation lines on a map: <strong>outer rings represent high error and the inner ring marks the minimum loss L(θ)</strong>. Moving dots step downhill into that lowest-error valley, and moving your pointer or finger moves that target valley across the page.'
        },
        dag: {
          code: '02',
          label: 'Multi-Agent DAG',
          meta: 'Graph',
          tag: 'Graph',
          descriptionHtml:
            'Models a <strong>Directed Acyclic Graph (DAG)</strong> pipeline where tasks move forward in stages with zero infinite loops. Signals pass left-to-right from input and retrieval (RAG) to parallel specialist agents, evaluation guardrails, and final output.',
        },
        ensemble: {
          code: '03',
          label: '6-Agent Ring',
          meta: 'IEEE',
          tag: 'IEEE',
          descriptionHtml:
            'Represents a collaborative <strong>6-agent consensus architecture</strong> from peer-reviewed clinical AI research. Six specialist agent clusters surround a central governance hub, cross-checking signals around the ring and reporting to the hub to verify predictions.',
          linkLabel: 'IEEE CIBCB Paper ↗',
          linkUrl: 'https://ieeexplore.ieee.org/document/11177136'
        }
      },
      howToConfig: {
        menuLabel: 'Teach Me',
        menuMeta: 'Guide →',
        kicker: 'Data Science & Multi-Agent Concepts',
        title: 'How the Hero Simulations Work',
        repoLabel: 'github.com/Barqawiz/neural-canvas ↗',
        repoUrl: 'https://github.com/Barqawiz/neural-canvas'
      }
    });

    labController.setSimMode = m => instance.setMode(m);
    labController.openTeachModal = () => instance.openHowTo();
    labController.triggerHeroPulse = () => instance.pulse();
    return instance;
  }

  /* ---------- 9. Instant Command-K Palette (Built 100% from Loaded Portfolio Data) ---------- */
  function initCommandPalette(entries) {
    const backdrop = document.getElementById('cmdk-backdrop');
    const input = document.getElementById('cmdk-input');
    const listEl = document.getElementById('cmdk-list');
    const openBtn = document.getElementById('btn-cmdk');
    const footerTipBtn = document.getElementById('footer-cmdk-tip');
    const footerKeyEl = document.getElementById('footer-cmdk-key');
    const closeBtn = document.getElementById('cmdk-close');
    if (!backdrop || !input || !listEl) return;

    if (footerKeyEl) {
      const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
      footerKeyEl.textContent = isMac ? '⌘K' : 'Ctrl K';
    }

    let filtered = entries.slice();
    let selIdx = 0;

    function renderList() {
      if (!filtered.length) {
        listEl.innerHTML = `<div style="padding:14px 12px; font-size:13px; color:var(--ink-muted);">No matching items</div>`;
        return;
      }
      listEl.innerHTML = filtered.map((item, idx) => {
        const cls = idx === selIdx ? 'cmdk-item selected' : 'cmdk-item';
        const titleCls = item.ar ? 'cmdk-item-title ar' : 'cmdk-item-title';
        const dirAttr = item.ar ? ' lang="ar" dir="rtl"' : '';
        return `
          <button type="button" class="${cls}" role="option" data-idx="${idx}">
            <span class="${titleCls}"${dirAttr}>${item.title}</span>
            <span class="cmdk-item-kind">${item.kind}</span>
          </button>`;
      }).join('');

      listEl.querySelectorAll('.cmdk-item').forEach(btn => {
        btn.addEventListener('click', () => {
          const chosen = filtered[Number(btn.dataset.idx)];
          if (chosen) executeItem(chosen);
        });
      });

      const activeEl = listEl.querySelector('.cmdk-item.selected');
      if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
    }

    function openPalette() {
      backdrop.hidden = false;
      input.value = '';
      filtered = entries.slice();
      selIdx = 0;
      renderList();
      requestAnimationFrame(() => input.focus());
    }

    function closePalette() {
      backdrop.hidden = true;
    }

    function executeItem(item) {
      closePalette();
      item.run();
    }

    if (openBtn) openBtn.addEventListener('click', openPalette);
    if (footerTipBtn) footerTipBtn.addEventListener('click', openPalette);
    if (closeBtn) closeBtn.addEventListener('click', closePalette);
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) closePalette();
    });

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      filtered = q
        ? entries.filter(it => (it.title + ' ' + it.kind + ' ' + (it.keywords || '')).toLowerCase().includes(q))
        : entries.slice();
      selIdx = 0;
      renderList();
    });

    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (backdrop.hidden) openPalette();
        else closePalette();
        return;
      }
      if (backdrop.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closePalette();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filtered.length) {
          selIdx = (selIdx + 1) % filtered.length;
          renderList();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filtered.length) {
          selIdx = (selIdx - 1 + filtered.length) % filtered.length;
          renderList();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selIdx]) executeItem(filtered[selIdx]);
      }
    });
  }

  /* ---------- 10. Bootstrap Portfolio from ./content/ ---------- */
  async function bootstrap() {
    const site = await loadJSON('./content/site.json');
    document.title = site.meta.pageTitle || site.meta.name;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && site.meta.description) descMeta.setAttribute('content', site.meta.description);

    document.getElementById('nav-brand').textContent = site.meta.name;
    const fw = document.getElementById('footer-wordmark');
    if (fw) fw.textContent = (site.meta.name || '').toUpperCase();

    // A section with no files is hidden, and so is its menu link.
    const hasContent = id => ((site.sections[id] || {}).files || []).length > 0;
    site.navigation = (site.navigation || []).filter(n => hasContent(n.id));
    ['projects', 'experience', 'process', 'certificates', 'academic'].forEach(id => {
      if (!hasContent(id)) document.getElementById(id).remove();
    });

    const navTrack = document.getElementById('nav-links-track');
    (site.navigation || []).forEach(item => {
      const a = document.createElement('a');
      a.href = '#' + item.id;
      a.className = 'nav-item';
      a.textContent = item.label;
      navTrack.appendChild(a);
    });

    let toastTimer = null;
    function copyEmailWithToast() {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(site.meta.email).catch(() => {});
      }
      const toast = document.getElementById('toast');
      toast.textContent = 'Copied ' + site.meta.email;
      toast.classList.add('visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('visible'), 4000);
    }
    document.getElementById('btn-copy-email').addEventListener('click', copyEmailWithToast);
    labController.copyEmail = copyEmailWithToast;

    // Hero Markdown
    const heroDoc = parseMarkdownDoc(await loadText('./content/hero.md'));
    document.getElementById('hero-eyebrow').textContent = heroDoc.meta.eyebrow || '';
    renderKineticHeadline(document.getElementById('hero-headline'), heroDoc.meta.headline || '');
    const heroSub = document.getElementById('hero-sub');
    heroSub.style.animationDelay = '0.32s';
    heroSub.innerHTML = heroDoc.meta.shortIntro
      ? `<span class="hero-sub-full">${formatInlineMarkdown(heroDoc.body)}</span>` +
        `<span class="hero-sub-short">${formatInlineMarkdown(heroDoc.meta.shortIntro)}</span>`
      : formatInlineMarkdown(heroDoc.body);

    if (heroDoc.meta.photo) {
      const splitEl = document.getElementById('hero-split');
      const portraitEl = document.getElementById('hero-portrait-card');
      splitEl.classList.add('has-photo');
      portraitEl.hidden = false;
      portraitEl.style.animationDelay = '0.28s';
      portraitEl.innerHTML = `
        <div class="portrait-stage">
          <div class="portrait-glare" aria-hidden="true"></div>
          <img src="${heroDoc.meta.photo}" alt="${heroDoc.meta.photoAlt || site.meta.name}" width="960" height="960" draggable="false" />
        </div>
        ${heroDoc.meta.photoCaption ? `<p class="portrait-caption">${heroDoc.meta.photoCaption}</p>` : ''}`;
    }

    // Quick Links
    document.getElementById('quick-links').innerHTML = (site.quickLinks || []).filter(q => !q.hidden).map((q, idx) => {
      const delay = (0.36 + idx * 0.04).toFixed(2);
      const iconHtml = q.icon ? `<img class="chip-icon" width="15" height="15" src="${q.icon}?v=${CACHE_VER}" alt="" aria-hidden="true" />` : '';
      const codeHtml = q.badge
        ? ` <code${q.badgeId ? ` id="${q.badgeId}"` : ''}>${q.badge}</code>`
        : '';
      const cls = q.variant === 'dark' ? 'q-chip q-chip-dark' : 'q-chip';
      return `<a class="${cls}" style="animation-delay:${delay}s" href="${q.url}" target="_blank" rel="noopener">${iconHtml}<span>${q.label}</span>${codeHtml}</a>`;
    }).join('');

    // Result numbers
    if (!(site.metrics || []).length) document.getElementById('metrics-strip').remove();
    else document.getElementById('metrics-strip').innerHTML = site.metrics.map(renderMetric).join('');

    const loadDocs = async id => hasContent(id)
      ? Promise.all(site.sections[id].files.map(async f => parseMarkdownDoc(await loadText(f))))
      : [];
    const setHead = (id, prefix) => {
      document.getElementById(prefix + '-title').textContent = site.sections[id].title;
      document.getElementById(prefix + '-hint').textContent = site.sections[id].hint || '';
    };

    // Projects
    const projDocs = await loadDocs('projects');
    if (projDocs.length) {
      setHead('projects', 'proj');
      document.getElementById('projects-grid').innerHTML = projDocs.map(renderProjectPanel).join('');
    }

    // Open source
    const expDocs = await loadDocs('experience');
    if (expDocs.length) {
      setHead('experience', 'exp');
      const expContainer = document.getElementById('experience-list');
      expContainer.innerHTML = expDocs.map(renderExperienceItem).join('');
      expContainer.querySelectorAll('.acc-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = btn.closest('.acc-item');
          const open = item.classList.toggle('open');
          btn.setAttribute('aria-expanded', String(open));
        });
      });
    }

    // How I build
    const processDocs = await loadDocs('process');
    if (processDocs.length) {
      setHead('process', 'process');
      document.getElementById('process-list').innerHTML = processDocs.map(renderBuildStep).join('');
      document.getElementById('process-lead').textContent = site.sections.process.lead || '';
    }

    // Certificates
    const certDocs = await loadDocs('certificates');
    if (certDocs.length) {
      setHead('certificates', 'cert');
      document.getElementById('certificates-grid').innerHTML = certDocs.map(renderCertificate).join('');
    }

    // Education
    const acadDocs = await loadDocs('academic');
    if (acadDocs.length) {
      setHead('academic', 'acad');
      document.getElementById('academic-list').innerHTML = acadDocs.map(renderAcademicCard).join('');
    }

    // Footer
    document.getElementById('footer-identity').textContent = `${site.meta.name} · ${site.meta.location} · ${site.meta.email}`;
    const footerTagEl = document.getElementById('footer-tagline');
    const footerTagline = site.meta.footerTagline || '';
    if (site.meta.footerTaglineUrl && site.meta.footerTaglineLink && footerTagline.includes(site.meta.footerTaglineLink)) {
      const safeLink = `<a class="footer-link" href="${site.meta.footerTaglineUrl}" target="_blank" rel="noopener">${site.meta.footerTaglineLink}</a>`;
      footerTagEl.innerHTML = footerTagline.replace(site.meta.footerTaglineLink, safeLink);
    } else {
      footerTagEl.textContent = footerTagline;
    }

    // Activate Interactive Controllers & Simulation Engine
    initSurfaceIrisToggle();
    initScrollAndNavAnimations();
    initProjectSettle();
    initRevealAndCounters();
    initTactilePhysics();
    const heroSim = await initHeroDataScienceLab(site.heroSimulation);

    // Build Command-K Index strictly from loaded content + enabled simulation controls
    const enabledModes = heroSim ? heroSim.getEnabledModes() : ['manifold', 'dag', 'ensemble'];
    const showHowTo = !site.heroSimulation || site.heroSimulation.showHowTo !== false;
    const cmdEntries = [];

    if (showHowTo) {
      cmdEntries.push({
        title: 'Teach Me: How the Hero Simulations Work',
        kind: 'Guide',
        keywords: 'teach me explain loss manifold dag ieee ring guide',
        run: () => { if (labController.openTeachModal) labController.openTeachModal(); }
      });
    }
    if (enabledModes.includes('manifold')) {
      cmdEntries.push({
        title: '01 · Loss Manifold L(θ)',
        kind: 'Simulation',
        keywords: 'data science gradient descent loss contour manifold sgd',
        run: () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (labController.setSimMode) labController.setSimMode('manifold');
        }
      });
    }
    if (enabledModes.includes('dag')) {
      cmdEntries.push({
        title: '02 · Multi-Agent DAG Topology',
        kind: 'Simulation',
        keywords: 'graph dag agents',
        run: () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (labController.setSimMode) labController.setSimMode('dag');
        }
      });
    }
    if (enabledModes.includes('ensemble')) {
      cmdEntries.push({
        title: '03 · 6-Agent Consensus Ring',
        kind: 'Simulation',
        keywords: 'ieee governance ensemble ring consensus',
        run: () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (labController.setSimMode) labController.setSimMode('ensemble');
        }
      });
    }
    cmdEntries.push(
      {
        title: 'Switch Surface: Warm Paper / Graphite Lab',
        kind: 'Theme',
        keywords: 'dark light mode theme lab paper iris',
        run: () => { if (labController.toggleSurface) labController.toggleSurface(); }
      },
      {
        title: 'Copy Email (' + site.meta.email + ')',
        kind: 'Contact',
        keywords: 'email contact consultation mcp',
        run: () => { if (labController.copyEmail) labController.copyEmail(); }
      }
    );

    const resume = (site.quickLinks || []).find(q => q.label === 'Resume');
    if (resume) {
      cmdEntries.push({ title: 'Resume (PDF)', kind: 'File', keywords: 'cv pdf download', run: () => window.open(resume.url, '_blank', 'noopener') });
    }

    (site.navigation || []).forEach(nav => {
      cmdEntries.push({
        title: nav.label,
        kind: 'Section',
        keywords: nav.id,
        run: () => {
          const el = document.getElementById(nav.id);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    expDocs.forEach((d, idx) => {
      cmdEntries.push({
        title: `${d.meta.company} · ${d.meta.role}`,
        kind: 'Open Source',
        keywords: d.meta.summary || '',
        run: () => {
          const items = document.querySelectorAll('#experience-list .acc-item');
          const target = items[idx];
          if (target) {
            target.classList.add('open');
            const btn = target.querySelector('.acc-trigger');
            if (btn) btn.setAttribute('aria-expanded', 'true');
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      });
    });

    projDocs.forEach(d => {
      const firstUrl = (d.meta.links && d.meta.links[0]) ? (d.meta.links[0].split('|')[1] || '').trim() : '';
      cmdEntries.push({
        title: d.meta.title,
        kind: 'Project',
        keywords: d.meta.eyebrow || '',
        run: () => {
          if (firstUrl) window.open(firstUrl, '_blank', 'noopener');
          else document.getElementById('projects').scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    cmdEntries.push({
      title: 'Inspect llms.txt Agent Discovery Index',
      kind: 'MCP / AI',
      keywords: 'llms.txt agent mcp openai claude',
      run: () => window.open('./llms.txt', '_blank', 'noopener')
    });

    initCommandPalette(cmdEntries);

  }

  bootstrap().catch(err => console.error('Portfolio init error:', err));
})();
