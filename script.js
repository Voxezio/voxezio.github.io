document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const isCompactViewport = () => window.innerWidth <= 900;

  /* =========================================================
   * 1. Procedural 16x16 Minecraft Pixel Textures
   * ========================================================= */
  const makeTexture = (drawFn) => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    drawFn(ctx);
    return c.toDataURL();
  };

  const randShade = (baseRgb, variance, seed) => {
    const n = Math.sin(seed * 12.9898) * 43758.5453;
    const frac = n - Math.floor(n);
    const delta = Math.floor((frac - 0.5) * variance);
    const clamp = (v) => Math.max(0, Math.min(255, v + delta));
    return `rgb(${clamp(baseRgb[0])},${clamp(baseRgb[1])},${clamp(baseRgb[2])})`;
  };

  const fillNoise = (ctx, rgb, variance, seedOffset = 0) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = randShade(rgb, variance, x * 17 + y * 31 + seedOffset);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  const textures = {
    grassTop: makeTexture((ctx) => fillNoise(ctx, [86, 158, 56], 36, 1)),
    dirt: makeTexture((ctx) => fillNoise(ctx, [121, 85, 58], 34, 2)),
    grassSide: makeTexture((ctx) => {
      fillNoise(ctx, [121, 85, 58], 34, 3);
      for (let x = 0; x < 16; x++) {
        const drop = 3 + ((x * 7) % 3);
        for (let y = 0; y < drop; y++) {
          ctx.fillStyle = randShade([86, 158, 56], 32, x * 13 + y * 19);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }),
    diamond: makeTexture((ctx) => {
      fillNoise(ctx, [95, 100, 108], 32, 10);
      const gems = [
        [3, 3], [4, 3], [3, 4],
        [10, 4], [11, 4], [11, 5],
        [6, 9], [7, 9], [6, 10], [7, 10],
        [11, 12], [12, 12], [2, 12]
      ];
      gems.forEach(([x, y], i) => {
        ctx.fillStyle = i % 2 === 0 ? '#55ffff' : '#22d3ee';
        ctx.fillRect(x, y, 1, 1);
      });
    }),
    creeperSkin: makeTexture((ctx) => fillNoise(ctx, [65, 168, 54], 42, 20)),
    creeperFace: makeTexture((ctx) => {
      fillNoise(ctx, [65, 168, 54], 42, 21);
      ctx.fillStyle = '#0c120b';
      // Eyes
      ctx.fillRect(3, 4, 3, 3);
      ctx.fillRect(10, 4, 3, 3);
      // Nose & mouth
      ctx.fillRect(6, 7, 4, 3);
      ctx.fillRect(5, 9, 6, 4);
      ctx.fillStyle = randShade([65, 168, 54], 20, 99);
      ctx.fillRect(7, 11, 2, 2);
    }),
    tntSide: makeTexture((ctx) => {
      fillNoise(ctx, [196, 48, 38], 30, 30);
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 5, 16, 6);
      ctx.fillStyle = '#111827';
      // T
      ctx.fillRect(2, 6, 3, 1);
      ctx.fillRect(3, 6, 1, 4);
      // N
      ctx.fillRect(6, 6, 1, 4);
      ctx.fillRect(7, 7, 1, 1);
      ctx.fillRect(8, 8, 1, 1);
      ctx.fillRect(9, 6, 1, 4);
      // T
      ctx.fillRect(11, 6, 3, 1);
      ctx.fillRect(12, 6, 1, 4);
    }),
    tntTop: makeTexture((ctx) => {
      fillNoise(ctx, [178, 46, 36], 24, 31);
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#374151';
      ctx.fillRect(7, 7, 2, 2);
    })
  };

  const applyCubeTexture = (cubeEl, type) => {
    if (!cubeEl) return;
    const faces = {
      front: cubeEl.querySelector('.front'),
      back: cubeEl.querySelector('.back'),
      right: cubeEl.querySelector('.right'),
      left: cubeEl.querySelector('.left'),
      top: cubeEl.querySelector('.top'),
      bottom: cubeEl.querySelector('.bottom')
    };

    const setBg = (el, url) => {
      if (el) el.style.backgroundImage = `url(${url})`;
    };

    if (type === 'grass') {
      setBg(faces.front, textures.grassSide);
      setBg(faces.back, textures.grassSide);
      setBg(faces.right, textures.grassSide);
      setBg(faces.left, textures.grassSide);
      setBg(faces.top, textures.grassTop);
      setBg(faces.bottom, textures.dirt);
    } else if (type === 'diamond') {
      Object.values(faces).forEach((el) => setBg(el, textures.diamond));
    } else if (type === 'creeper') {
      setBg(faces.front, textures.creeperFace);
      setBg(faces.back, textures.creeperSkin);
      setBg(faces.right, textures.creeperSkin);
      setBg(faces.left, textures.creeperSkin);
      setBg(faces.top, textures.creeperSkin);
      setBg(faces.bottom, textures.creeperSkin);
    } else if (type === 'tnt') {
      setBg(faces.front, textures.tntSide);
      setBg(faces.back, textures.tntSide);
      setBg(faces.right, textures.tntSide);
      setBg(faces.left, textures.tntSide);
      setBg(faces.top, textures.tntTop);
      setBg(faces.bottom, textures.tntTop);
    }
  };

  document.querySelectorAll('.mc-cube').forEach((cube) => {
    applyCubeTexture(cube, cube.dataset.texture || 'grass');
  });

  /* =========================================================
   * 2. Mobile Menu & Splash Text
   * ========================================================= */
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');

  if (menuToggle && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    };

    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', (e) => {
      if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !menuToggle.contains(e.target)) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        closeMenu();
      }
    });
  }

  const splashes = [
    '3D Voxel Edition!',
    'Теперь в 3D!',
    'Копай и создавай!',
    'Текстовый квест ждёт!',
    '100% Pixel Art!'
  ];
  const splashEl = document.getElementById('mc-splash');
  if (splashEl) {
    splashEl.textContent = splashes[Math.floor(Math.random() * splashes.length)];
  }

  /* =========================================================
   * 3. Mouse Tracking (Cursor, Ambient Glow, 3D Tilt Cards)
   * ========================================================= */
  let mouseX = 0.5;
  let mouseY = 0.5;
  let smoothMouseX = 0.5;
  let smoothMouseY = 0.5;

  const cursorGlow = document.getElementById('cursor-glow');

  if (hasFineHover) {
    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX / window.innerWidth;
      mouseY = e.clientY / window.innerHeight;
      document.documentElement.style.setProperty('--mx', mouseX.toFixed(4));
      document.documentElement.style.setProperty('--my', mouseY.toFixed(4));

      if (cursorGlow) {
        cursorGlow.classList.add('active');
        cursorGlow.style.left = `${e.clientX}px`;
        cursorGlow.style.top = `${e.clientY}px`;
      }
    });

    document.addEventListener('mouseleave', () => {
      if (cursorGlow) cursorGlow.classList.remove('active');
    });

    document.querySelectorAll('a, button, [role="button"], .mc-panel').forEach((el) => {
      el.addEventListener('mouseenter', () => cursorGlow && cursorGlow.classList.add('hovering'));
      el.addEventListener('mouseleave', () => cursorGlow && cursorGlow.classList.remove('hovering'));
    });
  }

  // 3D Tilt Cards (smooth lerped in rAF to eliminate hover/text jitter)
  const tiltStates = [];
  if (!prefersReducedMotion && hasFineHover) {
    document.querySelectorAll('.tilt-card').forEach((card) => {
      const state = { el: card, targetRx: 0, targetRy: 0, curRx: 0, curRy: 0 };
      tiltStates.push(state);

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--card-mx', `${x.toFixed(0)}px`);
        card.style.setProperty('--card-my', `${y.toFixed(0)}px`);

        const nx = Math.max(0, Math.min(1, x / (rect.width || 1))) - 0.5;
        const ny = Math.max(0, Math.min(1, y / (rect.height || 1))) - 0.5;
        state.targetRx = ny * -6;
        state.targetRy = nx * 6;
      });

      card.addEventListener('mouseleave', () => {
        state.targetRx = 0;
        state.targetRy = 0;
      });
    });
  }

  /* =========================================================
   * 4. Minecraft XP Bar & Toast (declared before listeners)
   * ========================================================= */
  const xpLevelEl = document.getElementById('xp-level-num');
  const xpProgressEl = document.getElementById('xp-progress');
  const toastEl = document.getElementById('mc-toast');
  let bonusXp = 0;
  let toastTimer = null;

  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = `★ ${msg}`;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };

  const updateXpHud = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const totalXp = Math.floor(scrollRatio * 100) + bonusXp;
    const level = Math.floor(totalXp / 100);
    const remainder = totalXp % 100;

    if (xpLevelEl) xpLevelEl.textContent = String(level);
    if (xpProgressEl) xpProgressEl.style.width = `${remainder}%`;
  };

  const addBonusXp = (amount, message) => {
    bonusXp += amount;
    updateXpHud();
    if (message) showToast(message);
  };

  /* =========================================================
   * 5. Interactive 3D Hero Rig & Workbench Cube
   * ========================================================= */
  const heroStage = document.getElementById('hero-3d-stage');
  const heroRig = document.getElementById('hero-rig');
  let rigRotX = -18;
  let rigRotY = 35;
  let heroMouseX = 0;
  let heroMouseY = 0;
  let isDraggingHero = false;
  let dragStartX = 0;
  let dragStartY = 0;

  if (heroStage && heroRig) {
    if (prefersReducedMotion) {
      heroRig.style.transform = `rotateX(${rigRotX}deg) rotateY(${rigRotY}deg)`;
    }

    heroStage.addEventListener('pointerdown', (e) => {
      isDraggingHero = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDraggingHero) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      rigRotY += dx * 0.55;
      rigRotX = Math.max(-65, Math.min(65, rigRotX - dy * 0.55));
    });

    const stopHeroDrag = () => {
      isDraggingHero = false;
    };
    window.addEventListener('pointerup', stopHeroDrag);
    window.addEventListener('pointercancel', stopHeroDrag);
  }

  // Workbench 3D Model Switcher + Drag Control
  const workbenchCube = document.getElementById('workbench-cube');
  const workbenchViewer = document.getElementById('workbench-viewer');
  const modelNameEl = document.getElementById('model-name');
  const modelDescEl = document.getElementById('model-desc');
  let wbRotX = -16;
  let wbRotY = 30;
  let wbMouseX = 0;
  let wbMouseY = 0;
  let isDraggingWb = false;
  let wbHasDragged = false;
  let wbStartX = 0;
  let wbStartY = 0;

  if (workbenchCube && prefersReducedMotion) {
    workbenchCube.style.transform = `rotateX(${wbRotX}deg) rotateY(${wbRotY}deg)`;
  }

  if (workbenchViewer && workbenchCube) {
    workbenchViewer.addEventListener('pointerdown', (e) => {
      isDraggingWb = true;
      wbHasDragged = false;
      wbStartX = e.clientX;
      wbStartY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDraggingWb) return;
      const dx = e.clientX - wbStartX;
      const dy = e.clientY - wbStartY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        wbHasDragged = true;
      }
      wbStartX = e.clientX;
      wbStartY = e.clientY;
      wbRotY += dx * 0.6;
      wbRotX = Math.max(-65, Math.min(65, wbRotX - dy * 0.6));
    });

    const stopWbDrag = () => {
      isDraggingWb = false;
    };
    window.addEventListener('pointerup', stopWbDrag);
    window.addEventListener('pointercancel', stopWbDrag);

    workbenchViewer.addEventListener('click', () => {
      if (!wbHasDragged) {
        addBonusXp(15, '+15 XP за осмотр 3D-модели!');
      }
    });
  }

  const modelMeta = {
    grass: {
      name: 'Блок травы',
      desc: 'Классический символ Minecraft: зелёная трава сверху и земля снизу. Сгенерирован на Canvas 16×16.'
    },
    diamond: {
      name: 'Алмазная руда',
      desc: 'Редкий глубинный блок с бирюзовыми вкраплениями. Покрути его курсором или кликни для XP!'
    },
    creeper: {
      name: 'Крипер',
      desc: 'Тссс... Лучше не подходить слишком близко! Пиксельная 3D-голова с объёмными гранями.'
    },
    tnt: {
      name: 'Блок TNT',
      desc: 'Взрывной блок с пиксельной надписью TNT. Безопасен на 100%, но выглядит мощно.'
    }
  };

  document.querySelectorAll('.slot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const model = btn.dataset.model;
      applyCubeTexture(workbenchCube, model);
      if (modelMeta[model]) {
        if (modelNameEl) modelNameEl.textContent = modelMeta[model].name;
        if (modelDescEl) modelDescEl.textContent = modelMeta[model].desc;
      }
      addBonusXp(10, `Выбрана модель: ${modelMeta[model]?.name || model}`);
    });
  });

  const bonusCard = document.getElementById('bonus-xp-card');
  if (bonusCard) {
    const triggerXp = () => addBonusXp(25, '+25 XP получено!');
    bonusCard.addEventListener('click', triggerXp);
    bonusCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerXp();
      }
    });
  }

  /* =========================================================
   * 6. 3D Parallax Canvas & 3D Scroll Loop
   * ========================================================= */
  const canvas = document.getElementById('mc-bg-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const particles = [];
  const particleColors = ['#55ff55', '#55ffff', '#ffaa00', '#c084fc', '#4caf50'];

  const resizeCanvas = () => {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };

  if (canvas && ctx) {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const particleCount = window.innerWidth <= 680 ? 35 : 65;
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: (Math.random() - 0.5) * 2000,
        y: (Math.random() - 0.5) * 2000,
        z: Math.random() * 1400 + 100,
        size: Math.random() * 14 + 6,
        color: particleColors[i % particleColors.length],
        speed: Math.random() * 0.6 + 0.2
      });
    }
  }

  const scrollSections = Array.from(document.querySelectorAll('.scroll-3d'));

  // Compute untransformed document top to avoid getBoundingClientRect() transform feedback loops
  const getLayoutTop = (el) => {
    let top = 0;
    let cur = el;
    while (cur) {
      top += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return top;
  };

  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;

  const animate = () => {
    smoothMouseX += (mouseX - smoothMouseX) * 0.08;
    smoothMouseY += (mouseY - smoothMouseY) * 0.08;

    const scrollY = window.scrollY;
    const vh = window.innerHeight;
    const deltaScroll = Math.abs(scrollY - lastScrollY);
    lastScrollY = scrollY;
    scrollVelocity = Math.min(28, scrollVelocity * 0.88 + deltaScroll * 0.25);

    // Update Hero 3D Rig (auto-rotate + scroll zoom + mouse parallax frozen while dragging)
    if (heroRig && !prefersReducedMotion) {
      if (!isDraggingHero) {
        rigRotY += 0.32;
        heroMouseX += (((smoothMouseX - 0.5) * 28) - heroMouseX) * 0.1;
        heroMouseY += (((smoothMouseY - 0.5) * -20) - heroMouseY) * 0.1;
      }
      const heroZoom = 1 + Math.min(0.14, (scrollY / Math.max(1, vh)) * 0.18);
      const tiltX = rigRotX + heroMouseY - scrollY * 0.025;
      const tiltY = rigRotY + heroMouseX;
      heroRig.style.transform = `scale(${heroZoom.toFixed(3)}) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
    }

    // Update Workbench Cube (frozen while holding/dragging)
    if (workbenchCube && !prefersReducedMotion) {
      if (!isDraggingWb) {
        wbRotY += 0.4;
        wbMouseX += (((smoothMouseX - 0.5) * 40) - wbMouseX) * 0.1;
        wbMouseY += (((smoothMouseY - 0.5) * -24) - wbMouseY) * 0.1;
      }
      const wbX = wbRotX + wbMouseY;
      const wbY = wbRotY + wbMouseX;
      workbenchCube.style.transform = `rotateX(${wbX.toFixed(2)}deg) rotateY(${wbY.toFixed(2)}deg)`;
    }

    // Smooth lerped 3D Tilt Cards
    if (!prefersReducedMotion) {
      tiltStates.forEach((s) => {
        s.curRx += (s.targetRx - s.curRx) * 0.14;
        s.curRy += (s.targetRy - s.curRy) * 0.14;
        if (Math.abs(s.curRx) > 0.01 || Math.abs(s.curRy) > 0.01 || s.targetRx !== 0 || s.targetRy !== 0) {
          s.el.style.transform = `perspective(900px) rotateX(${s.curRx.toFixed(2)}deg) rotateY(${s.curRy.toFixed(2)}deg)`;
        } else if (s.el.style.transform) {
          s.el.style.transform = '';
        }
      });
    }

    // Horizontal Cylinder 3D Scroll + Zoom
    if (!prefersReducedMotion) {
      const compact = isCompactViewport();
      const cylinderRadius = compact ? 900 : 620;
      const maxAngleRad = ((compact ? 16 : 44) * Math.PI) / 180;
      const minScale = compact ? 0.92 : 0.78;
      const minOpacity = compact ? 0.75 : 0.28;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const lastIdx = scrollSections.length - 1;

      scrollSections.forEach((sec, idx) => {
        const layoutTop = getLayoutTop(sec);
        const height = sec.offsetHeight;
        const viewportCenter = scrollY + vh / 2;
        const secCenter = layoutTop + height / 2;

        // First section rests flat at scrollY = 0; last section rests flat at maxScroll
        let offset;
        if (idx === 0) {
          offset = -scrollY / (vh * 0.95);
        } else if (idx === lastIdx) {
          offset = (maxScroll - scrollY) / (vh * 0.95);
        } else {
          offset = (secCenter - viewportCenter) / (vh * 0.85);
        }
        const clamped = Math.max(-1.15, Math.min(1.15, offset));
        const depth = parseFloat(sec.dataset.depth || '1');

        const theta = clamped * maxAngleRad * (0.85 + depth * 0.15);
        const rotXDeg = -(theta * 180) / Math.PI;
        const transZ = cylinderRadius * (Math.cos(theta) - 1);
        // Slight vertical arc pull so sections wrap tightly around the horizontal drum
        const transY = compact ? 0 : (Math.sin(theta) * 45) - (clamped * 32);
        const scale = Math.max(minScale, 1 - (1 - Math.cos(theta)) * 0.42);
        const opacity = Math.max(minOpacity, Math.cos(theta * 0.95));

        sec.style.transform = `translate3d(0, ${transY.toFixed(1)}px, ${transZ.toFixed(1)}px) scale(${scale.toFixed(3)}) rotateX(${rotXDeg.toFixed(2)}deg)`;
        sec.style.opacity = opacity.toFixed(2);
      });
    }

    // 3D Parallax Pixel Voxel Background with seamless Y wrapping & scroll warp-zoom
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2 + (smoothMouseX - 0.5) * -140;
      const cy = canvas.height / 2 + (smoothMouseY - 0.5) * -140;

      particles.forEach((p) => {
        if (!prefersReducedMotion) {
          p.z -= p.speed + scrollVelocity * 0.9;
          if (p.z <= 20) p.z = 1500;
        }

        const scale = 320 / p.z;
        const wrappedY = ((((p.y - scrollY * 0.35) + 1000) % 2000) + 2000) % 2000 - 1000;
        const sx = cx + p.x * scale;
        const sy = cy + wrappedY * scale;
        const sz = p.size * scale;

        if (sx < -40 || sx > canvas.width + 40 || sy < -40 || sy > canvas.height + 40) return;

        ctx.globalAlpha = Math.min(0.65, scale * 0.45);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.max(2, Math.round(sz)), Math.max(2, Math.round(sz)));
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(sx), Math.round(sy), Math.max(2, Math.round(sz)), Math.max(2, Math.round(sz)));
      });
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(animate);
  };

  window.addEventListener('scroll', updateXpHud, { passive: true });
  updateXpHud();

  /* =========================================================
   * 7. Magnetic Cylinder-Face Snap Scroll (Custom Smooth Ease)
   * ========================================================= */
  if (!prefersReducedMotion && scrollSections.length > 0) {
    let snapTimer = null;
    let snapRaf = null;
    let isAutoSnapping = false;
    let isPointerDown = false;

    const getSnapTargets = () => {
      const vh = window.innerHeight;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      const lastIdx = scrollSections.length - 1;

      return scrollSections.map((sec, idx) => {
        if (idx === 0) return 0;
        if (idx === lastIdx) return maxScroll;
        const center = getLayoutTop(sec) + sec.offsetHeight / 2;
        return Math.max(0, Math.min(maxScroll, Math.round(center - vh / 2)));
      });
    };

    const animateScrollTo = (targetY) => {
      cancelAnimationFrame(snapRaf);
      const startY = window.scrollY;
      const distance = targetY - startY;
      if (Math.abs(distance) <= 2) return;

      const duration = Math.min(680, Math.max(280, Math.abs(distance) * 0.9));
      const startTime = performance.now();
      isAutoSnapping = true;

      const step = (now) => {
        if (!isAutoSnapping) return;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        // Smooth easeOutQuart for soft landing on cylinder face
        const eased = 1 - Math.pow(1 - t, 4);
        window.scrollTo({ top: startY + distance * eased, behavior: 'instant' });

        if (t < 1) {
          snapRaf = requestAnimationFrame(step);
        } else {
          window.scrollTo({ top: targetY, behavior: 'instant' });
          isAutoSnapping = false;
        }
      };

      snapRaf = requestAnimationFrame(step);
    };

    const snapToNearestFace = () => {
      if (isPointerDown || isCoarsePointer || isCompactViewport()) return;
      const curY = window.scrollY;
      const targets = getSnapTargets();
      let closest = targets[0];
      let minDist = Infinity;

      targets.forEach((t) => {
        const d = Math.abs(t - curY);
        if (d < minDist) {
          minDist = d;
          closest = t;
        }
      });

      if (minDist > 2) {
        animateScrollTo(closest);
      }
    };

    const cancelSnap = () => {
      clearTimeout(snapTimer);
      cancelAnimationFrame(snapRaf);
      isAutoSnapping = false;
    };

    window.addEventListener('pointerdown', () => {
      isPointerDown = true;
      cancelSnap();
    });
    window.addEventListener('pointerup', () => {
      isPointerDown = false;
    });
    window.addEventListener('pointercancel', () => {
      isPointerDown = false;
    });
    window.addEventListener('wheel', cancelSnap, { passive: true });
    window.addEventListener('touchstart', cancelSnap, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Space', 'Home', 'End'].includes(e.code)) {
        cancelSnap();
      }
    });

    window.addEventListener('scroll', () => {
      if (isAutoSnapping || isCoarsePointer || isCompactViewport()) return;
      clearTimeout(snapTimer);
      snapTimer = setTimeout(snapToNearestFace, 90);
    }, { passive: true });

    // Intercept anchor links (#top, #projects, #models, #about) so they roll straight to the exact cylinder face
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const hash = anchor.getAttribute('href');
        if (!hash || hash === '#') return;
        const targetEl = document.querySelector(hash);
        if (!targetEl) return;

        e.preventDefault();
        clearTimeout(snapTimer);

        const targets = getSnapTargets();
        if (hash === '#top') {
          animateScrollTo(0);
          return;
        }

        const idx = scrollSections.indexOf(targetEl);
        if (idx !== -1 && targets[idx] !== undefined) {
          animateScrollTo(targets[idx]);
        } else {
          const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          const fallbackY = Math.max(0, Math.min(maxScroll, getLayoutTop(targetEl) - 80));
          animateScrollTo(fallbackY);
        }
      });
    });
  }

  requestAnimationFrame(animate);

  /* =========================================================
   * 8. GitHub Public Releases Explorer
   * ========================================================= */
  const GITHUB_USER = 'voxezio';
  const RELEASES_CACHE_KEY = 'voxezio_releases_cache_v1';
  const RELEASES_CACHE_TTL = 24 * 60 * 60 * 1000; // 1 day
  let dailyRefreshTimer = null;

  const releasesListEl = document.getElementById('releases-list');
  const releasesSummaryEl = document.getElementById('releases-summary');
  const releasesDetectedEl = document.getElementById('releases-detected');
  const searchInputEl = document.getElementById('release-search');
  const sortSelectEl = document.getElementById('release-sort');
  const refreshBtnEl = document.getElementById('releases-refresh');
  const osFiltersEl = document.getElementById('os-filters');
  const archFiltersEl = document.getElementById('arch-filters');

  let allReleases = [];
  let selectedOs = 'all';
  let selectedArch = 'all';
  let searchQuery = '';
  let sortBy = 'newest';

  const OS_LABELS = {
    windows: 'Windows',
    linux: 'Linux',
    macos: 'macOS',
    android: 'Android',
    other: 'Другое'
  };

  const ARCH_LABELS = {
    x64: 'x64',
    arm64: 'ARM64',
    x86: 'x86',
    arm: 'ARM',
    universal: 'Universal'
  };

  const detectAssetOS = (filename) => {
    const f = filename.toLowerCase();
    if (/\.(apk|aab)$|android/.test(f)) return 'android';
    if (/\.(exe|msi)$|windows|win32|win64|mingw|msvc|[-_]win[-_.]/.test(f)) return 'windows';
    if (/\.(dmg|pkg)$|macos|darwin|osx|apple|[-_]mac[-_.]/.test(f)) return 'macos';
    if (/\.(appimage|deb|rpm|snap|flatpak|tar\.xz)$|linux|ubuntu|debian|musl/.test(f)) return 'linux';
    return 'other';
  };

  const detectAssetArch = (filename) => {
    const f = filename.toLowerCase();
    if (/arm64|aarch64/.test(f)) return 'arm64';
    if (/x86_64|x86-64|amd64|x64|win64|64bit/.test(f)) return 'x64';
    if (/i386|i686|x86|win32|32bit/.test(f)) return 'x86';
    if (/armv7|armv6|armhf|armel|[-_.]arm[-_.]/.test(f)) return 'arm';
    return 'universal';
  };

  const formatBytes = (bytes) => {
    if (!bytes || bytes <= 0) return '—';
    const units = ['Б', 'КБ', 'МБ', 'ГБ'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  };

  const showDetectedPlatform = () => {
    if (!releasesDetectedEl) return;
    const ua = `${navigator.userAgent} ${navigator.platform || ''}`.toLowerCase();
    let os = 'Другая ОС';
    if (/android/.test(ua)) os = 'Android';
    else if (/win/.test(ua)) os = 'Windows';
    else if (/mac|iphone|ipad/.test(ua)) os = 'macOS';
    else if (/linux/.test(ua)) os = 'Linux';

    let arch = '';
    if (/arm64|aarch64/.test(ua)) arch = 'ARM64';
    else if (/x86_64|win64|wow64|amd64|x64/.test(ua)) arch = 'x64';
    else if (/i386|i686|x86/.test(ua)) arch = 'x86';

    releasesDetectedEl.textContent = arch ? `Ваша система: ${os} • ${arch}` : `Ваша система: ${os}`;
  };

  const renderEmptyState = (text, includeRepoLink = false) => {
    if (!releasesListEl) return;
    releasesListEl.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'releases-empty';
    box.textContent = text;
    if (includeRepoLink) {
      box.appendChild(document.createTextNode(' '));
      const link = document.createElement('a');
      link.href = `https://github.com/${GITHUB_USER}?tab=repositories`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Открыть репозитории на GitHub →';
      box.appendChild(link);
    }
    releasesListEl.appendChild(box);
  };

  const renderReleases = () => {
    if (!releasesListEl) return;
    const q = searchQuery.trim().toLowerCase();

    const filtered = allReleases
      .map((rel) => {
        const matchingAssets = rel.assets.filter((asset) => {
          const osOk = selectedOs === 'all' || asset.os === selectedOs;
          const archOk = selectedArch === 'all' || asset.arch === selectedArch;
          const assetSearchOk = !q || asset.name.toLowerCase().includes(q);
          const relSearchOk =
            !q ||
            rel.repoName.toLowerCase().includes(q) ||
            rel.title.toLowerCase().includes(q) ||
            rel.tagName.toLowerCase().includes(q) ||
            rel.notes.toLowerCase().includes(q);
          return osOk && archOk && (relSearchOk || assetSearchOk);
        });

        return {
          ...rel,
          matchingAssets,
          matchingDownloads: matchingAssets.reduce((sum, a) => sum + (a.downloads || 0), 0)
        };
      })
      .filter((rel) => rel.matchingAssets.length > 0);

    filtered.sort((a, b) => {
      if (sortBy === 'oldest') return a.publishedAtMs - b.publishedAtMs;
      if (sortBy === 'downloads') return b.matchingDownloads - a.matchingDownloads || b.publishedAtMs - a.publishedAtMs;
      if (sortBy === 'name') return `${a.repoName} ${a.title}`.localeCompare(`${b.repoName} ${b.title}`, 'ru');
      return b.publishedAtMs - a.publishedAtMs;
    });

    const totalAssets = filtered.reduce((sum, r) => sum + r.matchingAssets.length, 0);
    if (releasesSummaryEl) {
      releasesSummaryEl.textContent = allReleases.length
        ? `Найдено релизов: ${filtered.length} (файлов: ${totalAssets})`
        : 'Публичных релизов пока нет';
    }

    if (!allReleases.length) {
      renderEmptyState('В публичных репозиториях пока нет опубликованных релизов.', true);
      return;
    }

    if (!filtered.length) {
      renderEmptyState('По выбранным фильтрам ничего не найдено. Попробуйте сбросить ОС, архитектуру или поиск.');
      return;
    }

    releasesListEl.innerHTML = '';
    const fragment = document.createDocumentFragment();

    filtered.forEach((rel) => {
      const card = document.createElement('article');
      card.className = 'release-card';

      const head = document.createElement('div');
      head.className = 'release-card-head';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'release-title-wrap';

      const repoBadge = document.createElement('span');
      repoBadge.className = 'release-repo-badge';
      repoBadge.textContent = `${GITHUB_USER}/${rel.repoName}`;

      const h4 = document.createElement('h4');
      h4.textContent = rel.title || rel.tagName;

      titleWrap.append(repoBadge, h4);

      const meta = document.createElement('div');
      meta.className = 'release-meta';

      const tagPill = document.createElement('span');
      tagPill.className = 'release-tag-pill';
      tagPill.textContent = rel.tagName;
      meta.appendChild(tagPill);

      if (rel.prerelease) {
        const prePill = document.createElement('span');
        prePill.className = 'release-pre-pill';
        prePill.textContent = 'Pre-release';
        meta.appendChild(prePill);
      }

      const dateSpan = document.createElement('span');
      dateSpan.textContent = rel.publishedDate;
      meta.appendChild(dateSpan);

      const ghLink = document.createElement('a');
      ghLink.href = rel.htmlUrl;
      ghLink.target = '_blank';
      ghLink.rel = 'noopener noreferrer';
      ghLink.className = 'mc-link';
      ghLink.textContent = 'GitHub ↗';
      meta.appendChild(ghLink);

      head.append(titleWrap, meta);
      card.appendChild(head);

      if (rel.notes) {
        const notes = document.createElement('div');
        notes.className = 'release-notes';
        notes.textContent = rel.notes;
        card.appendChild(notes);
      }

      const assetsWrap = document.createElement('div');
      assetsWrap.className = 'release-assets';

      rel.matchingAssets.forEach((asset) => {
        const row = document.createElement('div');
        row.className = 'asset-row';

        const info = document.createElement('div');
        info.className = 'asset-info';

        const nameEl = document.createElement('div');
        nameEl.className = 'asset-name';
        nameEl.textContent = asset.name;

        const badges = document.createElement('div');
        badges.className = 'asset-badges';

        const osBadge = document.createElement('span');
        osBadge.className = 'asset-badge';
        osBadge.textContent = OS_LABELS[asset.os] || asset.os;

        const archBadge = document.createElement('span');
        archBadge.className = 'asset-badge arch';
        archBadge.textContent = ARCH_LABELS[asset.arch] || asset.arch;

        const sizeSpan = document.createElement('span');
        sizeSpan.textContent = formatBytes(asset.size);

        badges.append(osBadge, archBadge, sizeSpan);

        if (asset.downloads > 0) {
          const dlSpan = document.createElement('span');
          dlSpan.textContent = `↓ ${asset.downloads}`;
          badges.appendChild(dlSpan);
        }

        info.append(nameEl, badges);

        const dlBtn = document.createElement('a');
        dlBtn.href = asset.url;
        dlBtn.target = '_blank';
        dlBtn.rel = 'noopener noreferrer';
        dlBtn.className = 'mc-btn mc-btn-green asset-dl-btn';
        dlBtn.textContent = 'Скачать';

        row.append(info, dlBtn);
        assetsWrap.appendChild(row);
      });

      card.appendChild(assetsWrap);
      fragment.appendChild(card);
    });

    releasesListEl.appendChild(fragment);
  };

  const scheduleDailyRefresh = (lastTs) => {
    clearTimeout(dailyRefreshTimer);
    const remaining = Math.max(1000, RELEASES_CACHE_TTL - (Date.now() - lastTs));
    dailyRefreshTimer = setTimeout(() => fetchAllReleases(true), remaining);
  };

  const fetchAllReleases = async (forceRefresh = false) => {
    if (!releasesListEl) return;

    let staleCache = null;
    try {
      const cachedRaw = localStorage.getItem(RELEASES_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed.data)) staleCache = parsed;
      }
    } catch (_) {
      // Ignore cache parse errors
    }

    if (!forceRefresh && staleCache && Date.now() - staleCache.ts < RELEASES_CACHE_TTL) {
      allReleases = staleCache.data;
      renderReleases();
      scheduleDailyRefresh(staleCache.ts);
      return;
    }

    if (releasesSummaryEl) releasesSummaryEl.textContent = 'Загрузка релизов из GitHub...';
    renderEmptyState('Загрузка репозиториев и релизов...');

    try {
      const reposRes = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?type=public&per_page=100&sort=updated`);
      if (!reposRes.ok) throw new Error(`GitHub API HTTP ${reposRes.status}`);
      const repos = await reposRes.json();

      const releaseResponses = await Promise.all(
        repos.map(async (repo) => {
          try {
            const r = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${encodeURIComponent(repo.name)}/releases?per_page=30`);
            if (!r.ok) return [];
            const list = await r.json();
            return list.map((rel) => ({ repoName: repo.name, rel }));
          } catch (_) {
            return [];
          }
        })
      );

      allReleases = releaseResponses
        .flat()
        .filter(({ rel }) => !rel.draft)
        .map(({ repoName, rel }) => {
          const rawAssets = Array.isArray(rel.assets) && rel.assets.length > 0
            ? rel.assets.map((a) => ({
                name: a.name,
                size: a.size,
                downloads: a.download_count || 0,
                url: a.browser_download_url,
                os: detectAssetOS(a.name),
                arch: detectAssetArch(a.name)
              }))
            : [
                {
                  name: `${repoName}-${rel.tag_name}.zip (исходный код)`,
                  size: 0,
                  downloads: 0,
                  url: rel.zipball_url,
                  os: 'other',
                  arch: 'universal'
                }
              ];

          const publishedMs = rel.published_at ? Date.parse(rel.published_at) : 0;
          return {
            repoName,
            title: rel.name || rel.tag_name,
            tagName: rel.tag_name,
            prerelease: Boolean(rel.prerelease),
            publishedAtMs: publishedMs,
            publishedDate: publishedMs ? new Date(publishedMs).toLocaleDateString('ru-RU') : '—',
            notes: (rel.body || '').trim(),
            htmlUrl: rel.html_url,
            assets: rawAssets
          };
        });

      const now = Date.now();
      try {
        localStorage.setItem(RELEASES_CACHE_KEY, JSON.stringify({ ts: now, data: allReleases }));
      } catch (_) {
        // Ignore storage quota errors
      }

      renderReleases();
      scheduleDailyRefresh(now);
    } catch (err) {
      console.error(err);
      if (staleCache) {
        allReleases = staleCache.data;
        renderReleases();
        scheduleDailyRefresh(Date.now());
        return;
      }
      if (releasesSummaryEl) releasesSummaryEl.textContent = 'Ошибка загрузки GitHub API';
      renderEmptyState(`Не удалось загрузить релизы (${err.message}).`, true);
    }
  };

  if (releasesListEl) {
    showDetectedPlatform();

    osFiltersEl?.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        osFiltersEl.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedOs = btn.dataset.os || 'all';
        renderReleases();
      });
    });

    archFiltersEl?.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        archFiltersEl.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedArch = btn.dataset.arch || 'all';
        renderReleases();
      });
    });

    searchInputEl?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderReleases();
    });

    sortSelectEl?.addEventListener('change', (e) => {
      sortBy = e.target.value;
      renderReleases();
    });

    refreshBtnEl?.addEventListener('click', () => {
      fetchAllReleases(true);
      showToast('Список релизов обновлён');
    });

    fetchAllReleases(false);
  }

  /* =========================================================
   * 9. GitHub Activity Panel, Latest Update & Public Stats
   * ========================================================= */
  const ACTIVITY_CACHE_KEY = 'voxezio_activity_cache_v1';
  const latestRepoBoxEl = document.getElementById('latest-repo-box');
  const activityFeedEl = document.getElementById('activity-feed-list');
  const activityHeatmapEl = document.getElementById('activity-heatmap');
  const activityRefreshBtn = document.getElementById('activity-refresh');
  const statCommitsEl = document.getElementById('stat-commits');
  const statIssuesEl = document.getElementById('stat-issues');
  const statCommentsEl = document.getElementById('stat-comments');
  const statReposEl = document.getElementById('stat-repos');
  let activityRefreshTimer = null;

  const formatDateTime = (isoOrMs) => {
    const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
    if (!ms) return '—';
    return new Date(ms).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderActivityPanel = (data) => {
    if (statCommitsEl) statCommitsEl.textContent = String(data.totalCommits);
    if (statIssuesEl) statIssuesEl.textContent = String(data.totalIssues);
    if (statCommentsEl) statCommentsEl.textContent = String(data.totalComments);
    if (statReposEl) statReposEl.textContent = String(data.totalRepos);

    if (latestRepoBoxEl) {
      latestRepoBoxEl.innerHTML = '';
      if (data.latestRepo) {
        const titleDiv = document.createElement('div');
        titleDiv.className = 'latest-repo-title';
        const repoLink = document.createElement('a');
        repoLink.href = data.latestRepo.htmlUrl;
        repoLink.target = '_blank';
        repoLink.rel = 'noopener noreferrer';
        repoLink.textContent = `${GITHUB_USER}/${data.latestRepo.name}`;
        titleDiv.appendChild(repoLink);

        const msgP = document.createElement('p');
        msgP.className = 'latest-commit-msg';
        msgP.textContent = data.latestRepo.commitMessage || 'Обновление репозитория';

        const metaRow = document.createElement('div');
        metaRow.className = 'latest-meta-row';

        if (data.latestRepo.commitSha) {
          const shaLink = document.createElement('a');
          shaLink.className = 'latest-sha-pill';
          shaLink.href = data.latestRepo.commitUrl;
          shaLink.target = '_blank';
          shaLink.rel = 'noopener noreferrer';
          shaLink.textContent = `#${data.latestRepo.commitSha}`;
          metaRow.appendChild(shaLink);
        }

        if (data.latestRepo.language) {
          const langTag = document.createElement('span');
          langTag.className = 'mc-tag';
          langTag.textContent = data.latestRepo.language;
          metaRow.appendChild(langTag);
        }

        const timeSpan = document.createElement('span');
        timeSpan.textContent = `Обновлено: ${formatDateTime(data.latestRepo.updatedAt)}`;
        metaRow.appendChild(timeSpan);

        latestRepoBoxEl.append(titleDiv, msgP, metaRow);
      } else {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'releases-empty';
        emptyDiv.textContent = 'Публичные репозитории не найдены.';
        latestRepoBoxEl.appendChild(emptyDiv);
      }
    }

    if (activityHeatmapEl) {
      activityHeatmapEl.innerHTML = '';
      const counts = data.heatmap || [];
      const maxCount = Math.max(1, ...counts.map((d) => d.count));
      counts.forEach((day) => {
        const cell = document.createElement('div');
        let lvl = 0;
        if (day.count > 0) {
          const ratio = day.count / maxCount;
          lvl = ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1;
        }
        cell.className = `heat-cell${lvl ? ` lvl-${lvl}` : ''}`;
        cell.title = `${day.label}: ${day.count} активн.`;
        activityHeatmapEl.appendChild(cell);
      });
    }

    if (activityFeedEl) {
      activityFeedEl.innerHTML = '';
      if (!data.feed || !data.feed.length) {
        const empty = document.createElement('div');
        empty.className = 'releases-empty';
        empty.textContent = 'Недавняя публичная активность пока отсутствует.';
        activityFeedEl.appendChild(empty);
        return;
      }

      const frag = document.createDocumentFragment();
      data.feed.forEach((item) => {
        const row = document.createElement('div');
        row.className = 'activity-item';

        const main = document.createElement('div');
        main.className = 'activity-item-main';

        const icon = document.createElement('span');
        icon.className = 'activity-item-icon';
        icon.textContent = item.icon;

        const text = document.createElement('div');
        text.className = 'activity-item-text';

        const repoSpan = document.createElement('span');
        repoSpan.className = 'activity-item-repo';
        repoSpan.textContent = `[${item.repo}]`;
        text.appendChild(repoSpan);
        text.appendChild(document.createTextNode(item.text));

        main.append(icon, text);

        const time = document.createElement('span');
        time.className = 'activity-item-time';
        time.textContent = formatDateTime(item.dateMs);

        row.append(main, time);
        frag.appendChild(row);
      });
      activityFeedEl.appendChild(frag);
    }
  };

  const scheduleActivityRefresh = (lastTs) => {
    clearTimeout(activityRefreshTimer);
    const remaining = Math.max(1000, RELEASES_CACHE_TTL - (Date.now() - lastTs));
    activityRefreshTimer = setTimeout(() => fetchActivityData(true), remaining);
  };

  const fetchActivityData = async (forceRefresh = false) => {
    if (!latestRepoBoxEl && !activityFeedEl) return;

    let staleCache = null;
    try {
      const raw = localStorage.getItem(ACTIVITY_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.data) staleCache = parsed;
      }
    } catch (_) {
      // Ignore cache parse errors
    }

    if (!forceRefresh && staleCache && Date.now() - staleCache.ts < RELEASES_CACHE_TTL) {
      renderActivityPanel(staleCache.data);
      scheduleActivityRefresh(staleCache.ts);
      return;
    }

    try {
      const reposRes = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?type=public&per_page=100&sort=pushed`);
      if (!reposRes.ok) throw new Error(`GitHub API HTTP ${reposRes.status}`);
      const repos = await reposRes.json();

      const targetRepos = repos.slice(0, 15);
      const repoDetails = await Promise.all(
        targetRepos.map(async (repo) => {
          const base = `https://api.github.com/repos/${GITHUB_USER}/${encodeURIComponent(repo.name)}`;
          const [commitsRes, issuesRes, commentsRes] = await Promise.all([
            fetch(`${base}/commits?per_page=100`).catch(() => null),
            fetch(`${base}/issues?state=all&per_page=100`).catch(() => null),
            fetch(`${base}/comments?per_page=100`).catch(() => null)
          ]);

          const commits = commitsRes && commitsRes.ok ? await commitsRes.json() : [];
          const issuesRaw = issuesRes && issuesRes.ok ? await issuesRes.json() : [];
          const commitComments = commentsRes && commentsRes.ok ? await commentsRes.json() : [];

          const issues = Array.isArray(issuesRaw) ? issuesRaw.filter((it) => !it.pull_request) : [];
          const issueCommentsCount = issues.reduce((sum, it) => sum + (it.comments || 0), 0);

          return {
            repo,
            commits: Array.isArray(commits) ? commits : [],
            issues,
            commitCommentsCount: Array.isArray(commitComments) ? commitComments.length : 0,
            issueCommentsCount
          };
        })
      );

      let totalCommits = 0;
      let totalIssues = 0;
      let totalComments = 0;
      const feedItems = [];
      const dayBuckets = {};

      for (let i = 13; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        const key = d.toISOString().slice(0, 10);
        dayBuckets[key] = {
          key,
          label: d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }),
          count: 0
        };
      }

      repoDetails.forEach((detail) => {
        totalCommits += detail.commits.length;
        totalIssues += detail.issues.length;
        totalComments += detail.issueCommentsCount + detail.commitCommentsCount;

        detail.commits.forEach((c) => {
          const iso = c.commit?.author?.date || c.commit?.committer?.date;
          const dateMs = iso ? Date.parse(iso) : 0;
          if (iso) {
            const key = iso.slice(0, 10);
            if (dayBuckets[key]) dayBuckets[key].count += 1;
          }
          feedItems.push({
            icon: '◆',
            repo: detail.repo.name,
            text: (c.commit?.message || 'Коммит').split('\n')[0],
            dateMs
          });
        });

        detail.issues.forEach((iss) => {
          const dateMs = iss.created_at ? Date.parse(iss.created_at) : 0;
          if (iss.created_at) {
            const key = iss.created_at.slice(0, 10);
            if (dayBuckets[key]) dayBuckets[key].count += 1;
          }
          feedItems.push({
            icon: '!',
            repo: detail.repo.name,
            text: `Issue #${iss.number}: ${iss.title}`,
            dateMs
          });
        });
      });

      feedItems.sort((a, b) => b.dateMs - a.dateMs);

      const newestDetail = repoDetails[0];
      const newestCommit = newestDetail && newestDetail.commits[0];
      const latestRepo = newestDetail
        ? {
            name: newestDetail.repo.name,
            htmlUrl: newestDetail.repo.html_url,
            language: newestDetail.repo.language,
            updatedAt: newestCommit?.commit?.author?.date || newestDetail.repo.pushed_at,
            commitMessage: newestCommit ? newestCommit.commit.message.split('\n')[0] : newestDetail.repo.description,
            commitSha: newestCommit ? newestCommit.sha.slice(0, 7) : '',
            commitUrl: newestCommit ? newestCommit.html_url : newestDetail.repo.html_url
          }
        : null;

      const payload = {
        totalCommits,
        totalIssues,
        totalComments,
        totalRepos: repos.length,
        latestRepo,
        heatmap: Object.values(dayBuckets),
        feed: feedItems.slice(0, 20)
      };

      const now = Date.now();
      try {
        localStorage.setItem(ACTIVITY_CACHE_KEY, JSON.stringify({ ts: now, data: payload }));
      } catch (_) {
        // Ignore storage quota errors
      }

      renderActivityPanel(payload);
      scheduleActivityRefresh(now);
    } catch (err) {
      console.error(err);
      if (staleCache) {
        renderActivityPanel(staleCache.data);
        scheduleActivityRefresh(Date.now());
        return;
      }
      if (activityFeedEl) {
        activityFeedEl.innerHTML = '';
        const errBox = document.createElement('div');
        errBox.className = 'releases-empty';
        errBox.textContent = `Не удалось загрузить активность (${err.message}).`;
        activityFeedEl.appendChild(errBox);
      }
    }
  };

  if (latestRepoBoxEl || activityFeedEl) {
    activityRefreshBtn?.addEventListener('click', () => {
      fetchActivityData(true);
      showToast('Активность обновлена');
    });
    fetchActivityData(false);
  }

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
