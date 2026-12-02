(function () {
  'use strict';

  const THEME_KEY = 'thezorg_theme_v1';
  const PERSPECTIVE_THEME_KEY = 'perspective_theme_v1';

  const state = {
    query: '',
    activeTag: 'All',
  };

  const previewUpdaters = [];

  /* ------------------------------------------------------------------------
     Theme Management (synced with Perspective Lessons)
     ------------------------------------------------------------------------ */
  function isDarkMode() {
    return document.documentElement.classList.contains('dark');
  }

  function applyTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
      localStorage.setItem(PERSPECTIVE_THEME_KEY, dark ? 'dark' : 'light');
    } catch (_) {
      // Ignore storage errors in private browsing modes.
    }
    syncThemeButton();
    previewUpdaters.forEach((fn) => fn());
  }

  function syncThemeButton() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const dark = isDarkMode();
    btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    const label = btn.querySelector('.theme-label');
    if (label) {
      label.textContent = dark ? 'Light' : 'Dark';
    }
    const sun = btn.querySelector('.icon-sun');
    const moon = btn.querySelector('.icon-moon');
    if (sun && moon) {
      sun.style.display = dark ? 'block' : 'none';
      moon.style.display = dark ? 'none' : 'block';
    }
  }

  function initThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    syncThemeButton();
    btn.addEventListener('click', () => {
      applyTheme(isDarkMode() ? 'light' : 'dark');
    });
  }

  /* ------------------------------------------------------------------------
     Interactive Perspective Geometry Preview Canvas
     Exact two-point perspective + Thales' semicircle right-angle construction
     ------------------------------------------------------------------------ */
  function mountPerspectivePreview(canvas, stageEl) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const DEFAULT_THETA = (38 * Math.PI) / 180;
    let targetTheta = DEFAULT_THETA;
    let currentTheta = DEFAULT_THETA;
    let rafId = null;

    function getPalette() {
      const dark = isDarkMode();
      if (dark) {
        return {
          horizon: 'rgba(150, 157, 169, 0.42)',
          guide: 'rgba(96, 165, 250, 0.24)',
          semicircle: 'rgba(96, 165, 250, 0.48)',
          ray: 'rgba(150, 157, 169, 0.22)',
          cubeEdge: '#eceef2',
          cubeBackEdge: 'rgba(236, 238, 242, 0.34)',
          faceLeft: 'rgba(96, 165, 250, 0.14)',
          faceRight: 'rgba(96, 165, 250, 0.06)',
          faceTop: 'rgba(251, 191, 36, 0.10)',
          accent: '#60a5fa',
          warm: '#fbbf24',
          label: 'rgba(196, 203, 214, 0.78)',
          dotFill: '#181b21',
        };
      }
      return {
        horizon: 'rgba(88, 93, 104, 0.36)',
        guide: 'rgba(29, 78, 216, 0.22)',
        semicircle: 'rgba(29, 78, 216, 0.42)',
        ray: 'rgba(88, 93, 104, 0.22)',
        cubeEdge: '#18191d',
        cubeBackEdge: 'rgba(24, 25, 29, 0.26)',
        faceLeft: 'rgba(29, 78, 216, 0.09)',
        faceRight: 'rgba(29, 78, 216, 0.035)',
        faceTop: 'rgba(180, 83, 9, 0.075)',
        accent: '#1d4ed8',
        warm: '#b45309',
        label: 'rgba(68, 73, 84, 0.82)',
        dotFill: '#ffffff',
      };
    }

    function resize() {
      const rect = stageEl.getBoundingClientRect();
      width = Math.max(240, rect.width);
      height = Math.max(220, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw();
    }

    function draw() {
      if (!width || !height) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const p = getPalette();
      const theta = currentTheta;

      const cx = width * 0.5;
      const horizonY = height * 0.40;
      const d = Math.min(width * 0.24, height * 0.30);

      const vpLx = cx - d * Math.tan(theta);
      const vpRx = cx + d / Math.tan(theta);
      const spX = cx;
      const spY = horizonY + d;

      // 1. Horizon Line
      ctx.beginPath();
      ctx.moveTo(16, horizonY);
      ctx.lineTo(width - 16, horizonY);
      ctx.strokeStyle = p.horizon;
      ctx.lineWidth = 1;
      ctx.stroke();

      // 2. Thales' Semicircle connecting VP_L, SP, and VP_R
      const semiCenterX = (vpLx + vpRx) * 0.5;
      const semiR = (vpRx - vpLx) * 0.5;
      ctx.beginPath();
      ctx.arc(semiCenterX, horizonY, semiR, 0, Math.PI, false);
      ctx.strokeStyle = p.semicircle;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3. Sight rays from Station Point to VP_L and VP_R (exact 90° corner)
      ctx.beginPath();
      ctx.moveTo(vpLx, horizonY);
      ctx.lineTo(spX, spY);
      ctx.lineTo(vpRx, horizonY);
      ctx.strokeStyle = p.guide;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 90° right-angle symbol at SP
      const sq = 9;
      const uLx = (vpLx - spX) / Math.hypot(vpLx - spX, horizonY - spY);
      const uLy = (horizonY - spY) / Math.hypot(vpLx - spX, horizonY - spY);
      const uRx = (vpRx - spX) / Math.hypot(vpRx - spX, horizonY - spY);
      const uRy = (horizonY - spY) / Math.hypot(vpRx - spX, horizonY - spY);
      ctx.beginPath();
      ctx.moveTo(spX + uLx * sq, spY + uLy * sq);
      ctx.lineTo(spX + (uLx + uRx) * sq, spY + (uLy + uRy) * sq);
      ctx.lineTo(spX + uRx * sq, spY + uRy * sq);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 4. 3D Wireframe Cube projected with exact focal length `d`
      const half = 0.54;
      const cubeCenterY = 0.16; // Slightly above horizon so base sits below horizon
      const cubeCenterZ = 2.45;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      function project(lx, ly, lz) {
        const wx = lx * cosT - lz * sinT;
        const wz = lx * sinT + lz * cosT + cubeCenterZ;
        const wy = ly + cubeCenterY;
        return {
          x: cx + (d * wx) / wz,
          y: horizonY - (d * wy) / wz,
          z: wz,
        };
      }

      // 8 vertices of cube
      const verts = [
        project(-half, -half, -half), // 0: front-bottom-left (in local)
        project(half, -half, -half),  // 1: front-bottom-right
        project(half, -half, half),   // 2: back-bottom-right
        project(-half, -half, half),  // 3: back-bottom-left
        project(-half, half, -half),  // 4: front-top-left
        project(half, half, -half),   // 5: front-top-right
        project(half, half, half),    // 6: back-top-right
        project(-half, half, half),   // 7: back-top-left
      ];

      // Faint construction rays from key cube vertices to VP_L & VP_R
      ctx.save();
      ctx.strokeStyle = p.ray;
      ctx.lineWidth = 0.85;
      ctx.setLineDash([2.5, 3.5]);
      // Front corner is vertex 0 (-half, -half, -half) and vertex 4 (-half, +half, -half)
      // Wait: closest corner to camera (minimum wz) for theta in (0, 90°):
      // wz = lx * sinT + lz * cosT -> minimum when lx = -half, lz = -half (verts 0 & 4)!
      [0, 4].forEach((idx) => {
        ctx.beginPath();
        ctx.moveTo(verts[idx].x, verts[idx].y);
        ctx.lineTo(vpLx, horizonY);
        ctx.moveTo(verts[idx].x, verts[idx].y);
        ctx.lineTo(vpRx, horizonY);
        ctx.stroke();
      });
      ctx.restore();

      // Subtle shaded visible faces
      // Right-facing side (local +X direction -> goes to VP_R): 0-1-5-4
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      ctx.lineTo(verts[1].x, verts[1].y);
      ctx.lineTo(verts[5].x, verts[5].y);
      ctx.lineTo(verts[4].x, verts[4].y);
      ctx.closePath();
      ctx.fillStyle = p.faceRight;
      ctx.fill();

      // Left-facing side (local +Z direction -> goes to VP_L): 0-3-7-4
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      ctx.lineTo(verts[3].x, verts[3].y);
      ctx.lineTo(verts[7].x, verts[7].y);
      ctx.lineTo(verts[4].x, verts[4].y);
      ctx.closePath();
      ctx.fillStyle = p.faceLeft;
      ctx.fill();

      // Back/hidden edges (subtle)
      const hiddenEdges = [
        [1, 2],
        [3, 2],
        [2, 6],
        [5, 6],
        [7, 6],
      ];
      ctx.beginPath();
      hiddenEdges.forEach(([a, b]) => {
        ctx.moveTo(verts[a].x, verts[a].y);
        ctx.lineTo(verts[b].x, verts[b].y);
      });
      ctx.strokeStyle = p.cubeBackEdge;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Front/visible edges (crisp)
      const visibleEdges = [
        [0, 1],
        [0, 3],
        [0, 4],
        [1, 5],
        [3, 7],
        [4, 5],
        [4, 7],
      ];
      ctx.beginPath();
      visibleEdges.forEach(([a, b]) => {
        ctx.moveTo(verts[a].x, verts[a].y);
        ctx.lineTo(verts[b].x, verts[b].y);
      });
      ctx.strokeStyle = p.cubeEdge;
      ctx.lineWidth = 1.65;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // 5. Key geometric points & labels
      function drawPoint(x, y, label, color, offsetX, offsetY, align) {
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = p.dotFill;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = color;
        ctx.stroke();

        ctx.font = '500 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = align || 'center';
        ctx.fillStyle = p.label;
        ctx.fillText(label, x + offsetX, y + offsetY);
      }

      drawPoint(vpLx, horizonY, 'VP L', p.accent, 0, -11, 'center');
      drawPoint(vpRx, horizonY, 'VP R', p.accent, 0, -11, 'center');
      drawPoint(spX, spY, 'SP · 90°', p.warm, 0, 18, 'center');

      ctx.restore();
    }

    function step() {
      const diff = targetTheta - currentTheta;
      if (Math.abs(diff) < 0.0006) {
        currentTheta = targetTheta;
        draw();
        rafId = null;
        return;
      }
      currentTheta += diff * 0.14;
      draw();
      rafId = requestAnimationFrame(step);
    }

    function schedule() {
      if (prefersReducedMotion) {
        currentTheta = targetTheta;
        draw();
        return;
      }
      if (!rafId) {
        rafId = requestAnimationFrame(step);
      }
    }

    stageEl.addEventListener('pointermove', (e) => {
      const rect = stageEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const minDeg = 31;
      const maxDeg = 59;
      targetTheta = ((minDeg + ratio * (maxDeg - minDeg)) * Math.PI) / 180;
      schedule();
    });

    stageEl.addEventListener('pointerleave', () => {
      targetTheta = DEFAULT_THETA;
      schedule();
    });

    const ro = new ResizeObserver(resize);
    ro.observe(stageEl);
    resize();

    previewUpdaters.push(draw);
  }

  /* ------------------------------------------------------------------------
     Project Inventory Rendering
     ------------------------------------------------------------------------ */
  function createStageElement(project, indexStr) {
    const stage = document.createElement('a');
    stage.className = 'entry-stage';
    stage.href = project.href;
    stage.setAttribute('aria-label', `Open ${project.title}`);

    if (project.preview === 'perspective') {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      stage.appendChild(canvas);

      if (project.previewCaption) {
        const cap = document.createElement('span');
        cap.className = 'stage-caption';
        cap.textContent = project.previewCaption;
        stage.appendChild(cap);
      }

      requestAnimationFrame(() => mountPerspectivePreview(canvas, stage));
    } else if (project.image) {
      const img = document.createElement('img');
      img.src = project.image;
      img.alt = project.title;
      img.loading = 'lazy';
      stage.appendChild(img);
    } else {
      const fallback = document.createElement('div');
      fallback.className = 'stage-fallback';

      const num = document.createElement('span');
      num.className = 'stage-fallback-num';
      num.textContent = `${indexStr} · HTML`;

      const title = document.createElement('span');
      title.className = 'stage-fallback-title';
      title.textContent = project.title;

      fallback.appendChild(num);
      fallback.appendChild(title);
      stage.appendChild(fallback);
    }

    return stage;
  }

  function createProjectCard(project, index) {
    const indexStr = String(index + 1).padStart(2, '0');

    const article = document.createElement('article');
    article.className = 'project-entry';
    article.id = `project-${project.id}`;

    // Visual preview stage
    const stage = createStageElement(project, indexStr);
    article.appendChild(stage);

    // Body
    const body = document.createElement('div');
    body.className = 'entry-body';

    // Top metadata row
    const top = document.createElement('div');
    top.className = 'entry-top';

    const meta = document.createElement('span');
    meta.className = 'entry-index';
    meta.textContent = project.dateLabel ? `${indexStr} / ${project.dateLabel.toUpperCase()}` : indexStr;
    top.appendChild(meta);

    if (Array.isArray(project.tags) && project.tags.length > 0) {
      const tagsEl = document.createElement('div');
      tagsEl.className = 'entry-tags';
      project.tags.forEach((tag) => {
        const span = document.createElement('span');
        span.className = 'entry-tag';
        span.textContent = tag;
        tagsEl.appendChild(span);
      });
      top.appendChild(tagsEl);
    }
    body.appendChild(top);

    // Title
    const h2 = document.createElement('h2');
    h2.className = 'entry-title';
    const titleLink = document.createElement('a');
    titleLink.href = project.href;
    titleLink.textContent = project.title;
    h2.appendChild(titleLink);
    body.appendChild(h2);

    // Description
    const desc = document.createElement('p');
    desc.className = 'entry-description';
    desc.textContent = project.description;
    body.appendChild(desc);

    // Optional expandable syllabus / highlights
    if (Array.isArray(project.highlights) && project.highlights.length > 0) {
      const details = document.createElement('details');
      details.className = 'entry-details';

      const summary = document.createElement('summary');
      summary.innerHTML = `<svg class="summary-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5L8 6L4 9.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const summaryText = document.createElement('span');
      summaryText.textContent = project.highlightsTitle || `${project.highlights.length} sections`;
      summary.appendChild(summaryText);
      details.appendChild(summary);

      const list = document.createElement('ol');
      list.className = 'highlights-list';
      project.highlights.forEach((item, idx) => {
        const li = document.createElement('li');
        const num = document.createElement('span');
        num.className = 'highlight-num';
        num.textContent = String(idx + 1).padStart(2, '0');
        const text = document.createElement('span');
        text.textContent = item;
        li.appendChild(num);
        li.appendChild(text);
        list.appendChild(li);
      });
      details.appendChild(list);
      body.appendChild(details);
    }

    // Actions
    const actions = document.createElement('div');
    actions.className = 'entry-actions';

    const launch = document.createElement('a');
    launch.className = 'btn-primary';
    launch.href = project.href;
    launch.innerHTML = 'Open project <span class="arrow" aria-hidden="true">&rarr;</span>';
    actions.appendChild(launch);

    if (project.sourceHref) {
      const src = document.createElement('a');
      src.className = 'link-subtle';
      src.href = project.sourceHref;
      src.target = '_blank';
      src.rel = 'noopener noreferrer';
      src.textContent = 'Source files ↗';
      actions.appendChild(src);
    }

    body.appendChild(actions);
    article.appendChild(body);
    return article;
  }

  function getFilteredProjects(allProjects) {
    const q = state.query.trim().toLowerCase();
    return allProjects.filter((p) => {
      const matchesTag =
        state.activeTag === 'All' || (Array.isArray(p.tags) && p.tags.includes(state.activeTag));
      if (!matchesTag) return false;
      if (!q) return true;
      const haystack = [
        p.title,
        p.description,
        ...(p.tags || []),
        ...(p.highlights || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderCatalog() {
    const allProjects = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
    const listEl = document.getElementById('project-list');
    const countEl = document.getElementById('catalog-count');
    if (!listEl) return;

    const filtered = getFilteredProjects(allProjects);
    previewUpdaters.length = 0;
    listEl.innerHTML = '';

    if (countEl) {
      const n = filtered.length;
      const padded = String(n).padStart(2, '0');
      countEl.textContent = `${padded} ${n === 1 ? 'project' : 'projects'}`;
    }

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `<p>No matching projects found.</p>`;
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'filter-chip';
      resetBtn.textContent = 'Reset filters';
      resetBtn.addEventListener('click', () => {
        state.query = '';
        state.activeTag = 'All';
        const input = document.getElementById('project-search');
        if (input) input.value = '';
        renderFilters(allProjects);
        renderCatalog();
      });
      empty.appendChild(resetBtn);
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach((project) => {
      const originalIndex = allProjects.indexOf(project);
      listEl.appendChild(createProjectCard(project, originalIndex));
    });
  }

  function renderFilters(allProjects) {
    const controlsEl = document.getElementById('catalog-controls');
    const tagsEl = document.getElementById('tag-filters');
    if (!controlsEl || !tagsEl) return;

    // Keep the interface quiet and uncluttered when only 1 project exists.
    // Automatically unlocks instant search & tag filters once a 2nd project is added.
    if (allProjects.length <= 1) {
      controlsEl.hidden = true;
      return;
    }

    controlsEl.hidden = false;
    const tagSet = new Set();
    allProjects.forEach((p) => (p.tags || []).forEach((t) => tagSet.add(t)));
    const tags = ['All', ...Array.from(tagSet)];

    tagsEl.innerHTML = '';
    tags.forEach((tag) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip';
      btn.textContent = tag;
      btn.setAttribute('aria-pressed', String(state.activeTag === tag));
      btn.addEventListener('click', () => {
        state.activeTag = tag;
        renderFilters(allProjects);
        renderCatalog();
      });
      tagsEl.appendChild(btn);
    });
  }

  function initSearch(allProjects) {
    const input = document.getElementById('project-search');
    if (!input) return;
    input.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderCatalog();
    });
    renderFilters(allProjects);
  }

  function init() {
    initThemeToggle();
    const allProjects = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
    initSearch(allProjects);
    renderCatalog();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
