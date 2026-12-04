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

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
