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
    }),
    emerald: makeTexture((ctx) => {
      fillNoise(ctx, [95, 100, 108], 32, 40);
      const gems = [
        [4, 3], [5, 3], [4, 4], [5, 4],
        [10, 5], [11, 5], [10, 6],
        [3, 10], [4, 10], [3, 11],
        [9, 11], [10, 11], [10, 12]
      ];
      gems.forEach(([x, y], i) => {
        ctx.fillStyle = i % 2 === 0 ? '#55ff55' : '#16a34a';
        ctx.fillRect(x, y, 1, 1);
      });
    }),
    gold: makeTexture((ctx) => {
      fillNoise(ctx, [95, 100, 108], 32, 50);
      const nuggets = [
        [3, 4], [4, 4], [4, 5],
        [9, 3], [10, 3], [11, 4],
        [6, 8], [7, 8], [7, 9],
        [11, 11], [12, 11], [3, 12]
      ];
      nuggets.forEach(([x, y], i) => {
        ctx.fillStyle = i % 2 === 0 ? '#ffdd55' : '#ffaa00';
        ctx.fillRect(x, y, 1, 1);
      });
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
    } else if (type === 'emerald') {
      Object.values(faces).forEach((el) => setBg(el, textures.emerald));
    } else if (type === 'gold') {
      Object.values(faces).forEach((el) => setBg(el, textures.gold));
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
    'Воксельный мир!',
    'Собрано из кубов!',
    'Копай и твори!',
    'Новелла ждёт тебя!',
    'Пиксель за пикселем!'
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

  const createPixelSvg = (type) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'px-icon');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    if (type === 'star') {
      svg.innerHTML = '<path fill="#ffaa00" d="M7 1h2v4H7zm0 10h2v4H7zM1 7h4v2H1zm10 0h4v2h-4zM3 3h2v2H3zm8 0h2v2h-2zM3 11h2v2H3zm8 0h2v2h-2z"/><path fill="#ffff55" d="M5 5h6v6H5z"/>';
    } else if (type === 'issue') {
      svg.innerHTML = '<path fill="#ffaa00" d="M2 2h12v12H2z"/><path fill="#0b0d10" d="M7 4h2v5H7zm0 6h2v2H7z"/>';
    } else {
      svg.innerHTML = '<path fill="#55ff55" d="M6 2h4v2H6zM4 4h8v2H4zM2 6h12v4H2zM4 10h8v2H4zM6 12h4v2H6z"/><path fill="#a4ff4d" d="M6 6h4v4H6z"/>';
    }
    return svg;
  };

  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.innerHTML = '';
    toastEl.append(createPixelSvg('star'), document.createTextNode(msg));
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };

  const scrollSections = Array.from(document.querySelectorAll('.scroll-3d'));
  const xpSegmentsEl = document.getElementById('xp-segments');
  let sectionRanges = [];

  const updateScrollSegments = () => {
    if (!scrollSections.length) return;
    const heights = scrollSections.map((sec) => Math.max(1, sec.offsetHeight));
    const totalHeight = heights.reduce((sum, h) => sum + h, 0) || 1;

    sectionRanges = [];
    let acc = 0;
    heights.forEach((h) => {
      const startPct = (acc / totalHeight) * 100;
      acc += h;
      const endPct = (acc / totalHeight) * 100;
      sectionRanges.push({ startPct, endPct });
    });

    if (xpSegmentsEl) {
      xpSegmentsEl.innerHTML = '';
      for (let i = 0; i < sectionRanges.length - 1; i++) {
        const tick = document.createElement('span');
        tick.className = 'xp-segment-tick';
        tick.style.left = `${sectionRanges[i].endPct.toFixed(2)}%`;
        xpSegmentsEl.appendChild(tick);
      }
    }
  };

  const updateScrollHud = () => {
    const totalParts = Math.max(1, scrollSections.length);
    if (!sectionRanges.length) updateScrollSegments();

    const scrollY = window.scrollY;
    const vh = window.innerHeight;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

    let currentPart = 1;
    let progressPct = 0;

    if (scrollY >= maxScroll - 24) {
      currentPart = totalParts;
      progressPct = 100;
    } else {
      const probeY = scrollY + vh * 0.42;
      scrollSections.forEach((sec, idx) => {
        if (sec.offsetTop <= probeY) {
          currentPart = idx + 1;
        }
      });

      const activeIdx = currentPart - 1;
      const activeSec = scrollSections[activeIdx];
      const range = sectionRanges[activeIdx] || { startPct: 0, endPct: 100 };
      const secTop = activeSec ? activeSec.offsetTop : 0;
      const secHeight = Math.max(1, activeSec ? activeSec.offsetHeight : 1);
      const localProgress = Math.max(0, Math.min(1, (probeY - secTop) / secHeight));
      progressPct = range.startPct + (range.endPct - range.startPct) * localProgress;
    }

    if (xpLevelEl) xpLevelEl.textContent = `${currentPart} / ${totalParts}`;
    if (xpProgressEl) xpProgressEl.style.width = `${Math.max(0, Math.min(100, progressPct)).toFixed(2)}%`;

    // Keep XP bar pinned at screen bottom, but dock it cleanly above footer when footer appears
    const xpHudEl = document.querySelector('.xp-hud');
    const footerEl = document.querySelector('.footer');
    if (xpHudEl && footerEl) {
      const footerTop = footerEl.getBoundingClientRect().top;
      if (footerTop < vh) {
        const baseBottom = window.innerWidth <= 680 ? 10 : 14;
        const footerVisible = vh - footerTop;
        xpHudEl.style.bottom = `${Math.max(baseBottom, footerVisible + 12).toFixed(1)}px`;
      } else {
        xpHudEl.style.bottom = '';
      }
    }
  };

  updateScrollSegments();

  /* =========================================================
   * 5. 3D Hero Rig (Calm Isometric Levitation)
   * ========================================================= */
  const heroRig = document.getElementById('hero-rig');
  const rigRotX = -20;
  const rigRotY = 36;
  let heroMouseX = 0;
  let heroMouseY = 0;
  let idleTime = 0;

  if (heroRig && prefersReducedMotion) {
    heroRig.style.transform = `rotateX(${rigRotX}deg) rotateY(${rigRotY}deg)`;
  }

  /* =========================================================
   * 6. Three.js WebGL 3D Cubes Background & Animation Loop
   * ========================================================= */
  const canvas = document.getElementById('mc-bg-canvas');
  let threeScene = null;
  let threeCamera = null;
  let threeRenderer = null;
  const threeBlocks = [];

  if (canvas && typeof THREE !== 'undefined') {
    threeScene = new THREE.Scene();
    threeScene.fog = new THREE.FogExp2(0x0b0d10, 0.048);

    threeCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    threeCamera.position.z = 16;

    threeRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    threeRenderer.setSize(window.innerWidth, window.innerHeight);
    threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    threeScene.add(new THREE.AmbientLight(0xffffff, 0.78));

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
    dirLight.position.set(8, 12, 10);
    threeScene.add(dirLight);

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const texLoader = new THREE.TextureLoader();
    const resPrefix = /\/(blog|admin)\//.test(window.location.pathname) ? '../resources/' : 'resources/';

    const loadPixelTex = (file) => {
      const tex = texLoader.load(`${resPrefix}${file}`);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      return new THREE.MeshLambertMaterial({ map: tex });
    };

    const grassTopMat = loadPixelTex('grass_top.png');
    const grassSideMat = loadPixelTex('grass_side.png');
    const dirtMat = loadPixelTex('dirt.png');
    const tntSideMat = loadPixelTex('tnt_side.png');
    const tntTopMat = loadPixelTex('tnt_top.png');

    // Pool of random textured Minecraft block materials
    const blockMaterials = [
      [grassSideMat, grassSideMat, grassTopMat, dirtMat, grassSideMat, grassSideMat], // Grass block
      [tntSideMat, tntSideMat, tntTopMat, tntTopMat, tntSideMat, tntSideMat],         // TNT block
      loadPixelTex('diamond_ore.png'),
      loadPixelTex('gold_ore.png'),
      loadPixelTex('emerald_ore.png'),
      loadPixelTex('amethyst_block.png'),
      loadPixelTex('oak_planks.png'),
      loadPixelTex('obsidian.png'),
      dirtMat
    ];

    const blockCount = window.innerWidth <= 680 ? 24 : 44;

    for (let i = 0; i < blockCount; i++) {
      const mat = blockMaterials[Math.floor(Math.random() * blockMaterials.length)];
      const mesh = new THREE.Mesh(boxGeo, mat);

      const baseScale = Math.random() * 0.8 + 0.85;
      mesh.scale.set(baseScale, baseScale, baseScale);

      // Keep a clear corridor near camera; blocks far away can still fill center
      const baseX = (Math.random() - 0.5) * 34;
      const baseY = (Math.random() - 0.5) * 24;

      mesh.position.set(
        baseX,
        baseY,
        Math.random() * 47 - 28
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);

      threeScene.add(mesh);
      threeBlocks.push({
        mesh,
        baseScale,
        baseX,
        baseY,
        speed: Math.random() * 0.025 + 0.012,
        vrx: (Math.random() - 0.5) * 0.012,
        vry: (Math.random() - 0.5) * 0.016
      });
    }

    window.addEventListener('resize', () => {
      if (!threeCamera || !threeRenderer) return;
      threeCamera.aspect = window.innerWidth / window.innerHeight;
      threeCamera.updateProjectionMatrix();
      threeRenderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  /* =========================================================
   * 6b. Hero 3D Voxel Showcase (Three.js WebGL — zero CSS seam artifacts)
   * ========================================================= */
  const heroCanvas = document.getElementById('hero-3d-canvas');
  let heroScene = null;
  let heroCamera = null;
  let heroRenderer = null;
  let heroGroup = null;
  const heroOrbits = [];

  if (heroCanvas && typeof THREE !== 'undefined') {
    const heroStageEl = document.getElementById('hero-3d-stage');
    const w = heroStageEl ? heroStageEl.clientWidth : 400;
    const h = heroStageEl ? heroStageEl.clientHeight : 360;

    heroScene = new THREE.Scene();
    heroCamera = new THREE.PerspectiveCamera(40, w / Math.max(1, h), 0.1, 50);
    heroCamera.position.set(0, 0, 7.2);

    heroRenderer = new THREE.WebGLRenderer({ canvas: heroCanvas, antialias: true, alpha: true });
    heroRenderer.setSize(w, h);
    heroRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    heroScene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const hDir = new THREE.DirectionalLight(0xffffff, 0.55);
    hDir.position.set(5, 8, 6);
    heroScene.add(hDir);

    const hLoader = new THREE.TextureLoader();
    const hPrefix = /\/(blog|admin)\//.test(window.location.pathname) ? '../resources/' : 'resources/';
    const makeHeroMat = (file) => {
      const tex = hLoader.load(`${hPrefix}${file}`);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      return new THREE.MeshLambertMaterial({ map: tex });
    };

    const gTop = makeHeroMat('grass_top.png');
    const gSide = makeHeroMat('grass_side.png');
    const gDirt = makeHeroMat('dirt.png');
    const tSide = makeHeroMat('tnt_side.png');
    const tTop = makeHeroMat('tnt_top.png');

    heroGroup = new THREE.Group();
    heroGroup.rotation.set(0.35, -0.62, 0);
    heroScene.add(heroGroup);

    const mainMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 2.1, 2.1),
      [gSide, gSide, gTop, gDirt, gSide, gSide]
    );
    heroGroup.add(mainMesh);

    const orbitConfigs = [
      { pos: [2.15, 1.35, 0.35], size: 0.78, mat: makeHeroMat('diamond_ore.png'), speed: 1.1, phase: 0 },
      { pos: [-2.15, -1.25, 0.45], size: 0.76, mat: [tSide, tSide, tTop, tTop, tSide, tSide], speed: 0.95, phase: 1.5 },
      { pos: [-1.85, 1.45, -0.35], size: 0.64, mat: makeHeroMat('emerald_ore.png'), speed: 1.25, phase: 2.8 },
      { pos: [1.95, -1.25, -0.25], size: 0.58, mat: makeHeroMat('gold_ore.png'), speed: 1.05, phase: 4.1 }
    ];

    orbitConfigs.forEach((cfg) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(cfg.size, cfg.size, cfg.size), cfg.mat);
      m.position.set(...cfg.pos);
      m.rotation.set(0.3, 0.5, 0);
      heroGroup.add(m);
      heroOrbits.push({ mesh: m, baseY: cfg.pos[1], speed: cfg.speed, phase: cfg.phase });
    });

    window.addEventListener('resize', () => {
      if (!heroStageEl || !heroCamera || !heroRenderer) return;
      const nw = heroStageEl.clientWidth;
      const nh = heroStageEl.clientHeight;
      if (nw > 0 && nh > 0) {
        heroCamera.aspect = nw / nh;
        heroCamera.updateProjectionMatrix();
        heroRenderer.setSize(nw, nh);
      }
    });
  }

  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;

  const animate = () => {
    smoothMouseX += (mouseX - smoothMouseX) * 0.08;
    smoothMouseY += (mouseY - smoothMouseY) * 0.08;

    const scrollY = window.scrollY;
    const vh = window.innerHeight;
    const deltaScroll = scrollY - lastScrollY;
    lastScrollY = scrollY;
    scrollVelocity = Math.max(-28, Math.min(28, scrollVelocity * 0.88 + deltaScroll * 0.35));

    // Update Hero 3D Showcase (Three.js WebGL — smooth levitation + mouse tilt + scroll zoom)
    if (heroRenderer && heroScene && heroCamera && heroGroup) {
      if (!prefersReducedMotion) {
        idleTime += 0.025;
        heroMouseX += (((smoothMouseX - 0.5) * 0.35) - heroMouseX) * 0.1;
        heroMouseY += (((smoothMouseY - 0.5) * 0.25) - heroMouseY) * 0.1;

        heroGroup.position.y = Math.sin(idleTime * 1.5) * 0.14;
        heroGroup.rotation.x = 0.35 + Math.cos(idleTime * 1.05) * 0.06 + heroMouseY;
        heroGroup.rotation.y = -0.62 + Math.sin(idleTime * 0.85) * 0.14 + heroMouseX;
        const hZoom = 1 + Math.min(0.1, (scrollY / Math.max(1, vh)) * 0.12);
        heroGroup.scale.set(hZoom, hZoom, hZoom);

        heroOrbits.forEach((o) => {
          o.mesh.position.y = o.baseY + Math.sin(idleTime * o.speed + o.phase) * 0.16;
          o.mesh.rotation.y += 0.008 * o.speed;
          o.mesh.rotation.x += 0.004 * o.speed;
        });
      }
      heroRenderer.render(heroScene, heroCamera);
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

    // Three.js WebGL 3D Cubes with mouse parallax, forward drift & bidirectional scroll depth
    if (threeRenderer && threeScene && threeCamera) {
      threeCamera.position.x = (smoothMouseX - 0.5) * 3.5;
      threeCamera.position.y = (smoothMouseY - 0.5) * -2.5;
      threeCamera.lookAt(0, 0, 0);

      threeBlocks.forEach((b) => {
        if (!prefersReducedMotion) {
          b.mesh.position.z += b.speed + scrollVelocity * 0.045;
          if (b.mesh.position.z > 19) b.mesh.position.z = -28;
          else if (b.mesh.position.z < -28) b.mesh.position.z = 19;

          b.mesh.rotation.x += b.vrx;
          b.mesh.rotation.y += b.vry;
        }
        const wrappedY = ((((b.baseY + scrollY * 0.008) + 12) % 24) + 24) % 24 - 12;
        b.mesh.position.y = wrappedY;

        // Smoothly part blocks away from camera lens if they approach dead-center
        const z = b.mesh.position.z;
        let px = b.baseX;
        if (z > 4 && Math.abs(px) < 3.8 && Math.abs(wrappedY) < 2.8) {
          const push = Math.min(1, (z - 4) / 10);
          px = px >= 0 ? px + (3.8 - px) * push : px - (3.8 + px) * push;
        }
        b.mesh.position.x = px;

        // Smooth scale fade-in from deep fog (-28..-18) and smooth fade-out behind camera (14..19)
        const farFade = Math.max(0.001, Math.min(1, (z + 28) / 10));
        const nearFade = z > 14 ? Math.max(0.001, 1 - (z - 14) / 5) : 1;
        const s = b.baseScale * farFade * nearFade;
        b.mesh.scale.set(s, s, s);
      });

      threeRenderer.render(threeScene, threeCamera);
    }

    requestAnimationFrame(animate);
  };

  window.addEventListener('scroll', updateScrollHud, { passive: true });
  window.addEventListener('resize', () => {
    updateScrollSegments();
    updateScrollHud();
  }, { passive: true });
  updateScrollHud();

  /* =========================================================
   * 7. Subtle Scroll Reveal (Fade In / Out on Viewport Enter/Leave)
   * ========================================================= */
  if (scrollSections.length > 0) {
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      scrollSections.forEach((sec) => sec.classList.add('is-visible'));
    } else {
      scrollSections[0].classList.add('is-visible');

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            entry.target.classList.toggle('is-visible', entry.isIntersecting);
          });
        },
        {
          threshold: 0.02,
          rootMargin: '0px 0px -20px 0px'
        }
      );

      scrollSections.forEach((sec) => observer.observe(sec));
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      if (hash === '#top') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        return;
      }
      const targetEl = document.querySelector(hash);
      if (!targetEl) return;
      e.preventDefault();
      targetEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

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
  const osSelectEl = document.getElementById('os-select');
  const archSelectEl = document.getElementById('arch-select');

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

  const detectUserOsAndArch = () => {
    const ua = `${navigator.userAgent} ${navigator.platform || ''}`.toLowerCase();
    let os = 'other';
    let osLabel = 'Другая ОС';
    if (/android/.test(ua)) {
      os = 'android';
      osLabel = 'Android';
    } else if (/win/.test(ua)) {
      os = 'windows';
      osLabel = 'Windows';
    } else if (/mac|iphone|ipad/.test(ua)) {
      os = 'macos';
      osLabel = 'macOS';
    } else if (/linux/.test(ua)) {
      os = 'linux';
      osLabel = 'Linux';
    }

    let arch = 'all';
    let archLabel = '';
    if (/arm64|aarch64/.test(ua)) {
      arch = 'arm64';
      archLabel = 'ARM64';
    } else if (/x86_64|win64|wow64|amd64|x64/.test(ua)) {
      arch = 'x64';
      archLabel = 'x64';
    } else if (/i386|i686|x86/.test(ua)) {
      arch = 'x86';
      archLabel = 'x86';
    }

    return { os, arch, osLabel, archLabel };
  };

  const showDetectedPlatform = () => {
    if (!releasesDetectedEl) return;
    const { osLabel, archLabel } = detectUserOsAndArch();
    releasesDetectedEl.textContent = archLabel ? `Твоё устройство: ${osLabel} • ${archLabel}` : `Твоё устройство: ${osLabel}`;
  };

  let latestRepoSummaries = [];
  let exceptionsMap = null;
  let exceptionsPromise = null;

  const loadReleaseExceptions = () => {
    if (!exceptionsPromise) {
      exceptionsPromise = fetch('release-exceptions.json')
        .then((res) => (res.ok ? res.json() : { exceptions: [] }))
        .then((json) => {
          const map = new Map();
          const list = Array.isArray(json?.exceptions) ? json.exceptions : [];
          list.forEach((item) => {
            if (item && item.repo) {
              map.set(String(item.repo).toLowerCase(), item);
            }
          });
          exceptionsMap = map;
          return map;
        })
        .catch(() => {
          exceptionsMap = new Map();
          return exceptionsMap;
        });
    }
    return exceptionsPromise;
  };

  const updateLatestUpdatePromo = async () => {
    const titleEl = document.getElementById('latest-update-title');
    const descEl = document.getElementById('latest-update-desc');
    const tagsEl = document.getElementById('latest-update-tags');
    const btnEl = document.getElementById('latest-update-btn');
    if (!titleEl || !descEl || !tagsEl || !btnEl) return;

    const exMap = exceptionsMap || (await loadReleaseExceptions());
    const { os, arch, osLabel, archLabel } = detectUserOsAndArch();
    const sysText = archLabel ? `${osLabel} • ${archLabel}` : osLabel;

    // 1. Latest GitHub Release across all repos that actually have Releases
    const sortedReleases = [...allReleases].sort((a, b) => b.publishedAtMs - a.publishedAtMs);
    const newestRel = sortedReleases[0] || null;

    // 2. Latest updated exception repo from release-exceptions.json (e.g. quest)
    const exceptionCandidates = latestRepoSummaries
      .map((summary) => {
        const cfg = exMap.get(String(summary.name || '').toLowerCase());
        if (!cfg) return null;
        const updatedAtMs = summary.updatedAt ? Date.parse(summary.updatedAt) : 0;
        return { summary, cfg, updatedAtMs };
      })
      .filter(Boolean)
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);

    const newestEx = exceptionCandidates[0] || null;
    if (!newestRel && !newestEx) return;

    tagsEl.innerHTML = '';
    const addTag = (txt) => {
      const span = document.createElement('span');
      span.className = 'mc-tag';
      span.textContent = txt;
      tagsEl.appendChild(span);
    };

    const useRelease = newestRel && (!newestEx || newestRel.publishedAtMs >= newestEx.updatedAtMs);

    if (useRelease) {
      const exact = newestRel.assets.find((a) => a.os === os && (arch === 'all' || a.arch === arch));
      const osMatch = newestRel.assets.find((a) => a.os === os);
      const fallback = newestRel.assets.find((a) => a.arch === 'universal') || newestRel.assets[0];
      const best = exact || osMatch || fallback;

      titleEl.textContent = `Опробуйте обновление ${newestRel.repoName}`;
      addTag(newestRel.repoName);
      addTag(newestRel.tagName);
      addTag(sysText);
      descEl.textContent = best
        ? `Подобран релиз ${newestRel.tagName} (${best.name}) под вашу систему (${sysText}).`
        : `Вышел релиз ${newestRel.tagName} для ${newestRel.repoName}.`;
      btnEl.href = best ? best.url : newestRel.htmlUrl;
      btnEl.target = '_blank';
      btnEl.rel = 'noopener noreferrer';
      btnEl.dataset.autoFilter = 'false';
      btnEl.querySelector('span').textContent = best ? `Скачать (${sysText}) →` : 'Открыть релиз →';
    } else if (newestEx) {
      const { summary, cfg, updatedAtMs } = newestEx;
      titleEl.textContent = cfg.title || `Опробуйте обновление ${summary.name}`;
      descEl.textContent = summary.commitMessage
        ? `Свежая правка в ${summary.name}: «${summary.commitMessage}».`
        : `Вышло свежее обновление проекта ${summary.name}.`;
      (Array.isArray(cfg.tags) && cfg.tags.length ? cfg.tags : [summary.name]).forEach(addTag);
      if (updatedAtMs) addTag(new Date(updatedAtMs).toLocaleDateString('ru-RU'));
      btnEl.href = cfg.url || summary.htmlUrl;
      btnEl.removeAttribute('target');
      btnEl.removeAttribute('rel');
      btnEl.dataset.autoFilter = 'false';
      btnEl.querySelector('span').textContent = cfg.buttonText || 'Открыть →';
    }
  };

  document.getElementById('latest-update-btn')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (btn.dataset.autoFilter !== 'true') return;
    const { os, arch } = detectUserOsAndArch();
    selectedOs = os;
    selectedArch = arch;
    searchQuery = btn.dataset.targetRepo || '';
    if (osSelectEl) osSelectEl.value = selectedOs;
    if (archSelectEl) archSelectEl.value = selectedArch;
    if (searchInputEl) searchInputEl.value = searchQuery;
    renderReleases();
  });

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
      link.textContent = 'Перейти к хранилищам на GitHub →';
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
        ? `Показано выпусков: ${filtered.length} (файлов: ${totalAssets})`
        : 'Открытых сборок пока нет';
    }

    if (!allReleases.length) {
      renderEmptyState('В открытых хранилищах пока нет опубликованных сборок.', true);
      return;
    }

    if (!filtered.length) {
      renderEmptyState('Подходящие файлы не найдены. Попробуй сбросить платформу, разрядность или строку поиска.');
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
        dlBtn.textContent = 'Загрузить';

        row.append(info, dlBtn);
        assetsWrap.appendChild(row);
      });

      card.appendChild(assetsWrap);
      fragment.appendChild(card);
    });

    releasesListEl.appendChild(fragment);
    updateScrollSegments();
    updateScrollHud();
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

    if (releasesSummaryEl) releasesSummaryEl.textContent = 'Опрашиваем хранилища GitHub...';
    renderEmptyState('Загружаем список хранилищ и сборок...');

    try {
      const repos = await getPublicRepos(forceRefresh);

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
      updateLatestUpdatePromo();
      scheduleDailyRefresh(now);
    } catch (err) {
      console.error(err);
      if (staleCache) {
        allReleases = staleCache.data;
        renderReleases();
        updateLatestUpdatePromo();
        scheduleDailyRefresh(Date.now());
        return;
      }
      if (releasesSummaryEl) releasesSummaryEl.textContent = 'Ошибка загрузки GitHub API';
      renderEmptyState(`Не удалось загрузить релизы (${err.message}).`, true);
    }
  };

  if (releasesListEl) {
    const detected = detectUserOsAndArch();
    selectedOs = detected.os !== 'other' ? detected.os : 'all';
    selectedArch = detected.arch || 'all';
    if (osSelectEl) osSelectEl.value = selectedOs;
    if (archSelectEl) archSelectEl.value = selectedArch;

    osSelectEl?.addEventListener('change', (e) => {
      selectedOs = e.target.value || 'all';
      renderReleases();
    });

    archSelectEl?.addEventListener('change', (e) => {
      selectedArch = e.target.value || 'all';
      renderReleases();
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
      showToast('Каталог сборок синхронизирован');
    });

    fetchAllReleases(false);
  }

  /* =========================================================
   * 9. GitHub Activity Panel, Latest Update & Public Stats
   * ========================================================= */
  let sharedReposPromise = null;
  const getPublicRepos = (forceRefresh = false) => {
    if (!sharedReposPromise || forceRefresh) {
      sharedReposPromise = fetch(`https://api.github.com/users/${GITHUB_USER}/repos?type=public&per_page=100&sort=pushed`)
        .then(async (res) => {
          if (!res.ok) {
            const reset = res.headers.get('X-RateLimit-Reset');
            const resetTime = reset ? new Date(Number(reset) * 1000).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '';
            throw new Error(res.status === 403 && resetTime ? `Лимит GitHub API (до ${resetTime})` : `GitHub API HTTP ${res.status}`);
          }
          return res.json();
        })
        .catch((err) => {
          sharedReposPromise = null;
          throw err;
        });
    }
    return sharedReposPromise;
  };

  const ACTIVITY_CACHE_KEY = 'voxezio_activity_cache_v5';
  const latestRepoBoxEl = document.getElementById('latest-repo-box');
  const activityFeedEl = document.getElementById('activity-feed-list');
  const activityHeatmapEl = document.getElementById('activity-heatmap');
  const activityRefreshBtn = document.getElementById('activity-refresh');
  const statCommitsEl = document.getElementById('stat-commits');
  const statIssuesEl = document.getElementById('stat-issues');
  const statDiscussionsEl = document.getElementById('stat-discussions');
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

  let lastHeatmapCounts = [];
  const getHeatmapDaysCount = () => {
    if (window.innerWidth <= 680) return 112;  // 16 weeks on mobile (0.75x cell size at 100% width)
    if (window.innerWidth <= 900) return 245;  // 35 weeks on tablet
    return 365;                                // full year on desktop
  };

  const renderHeatmapGrid = (counts = lastHeatmapCounts) => {
    lastHeatmapCounts = counts;
    if (!activityHeatmapEl) return;
    activityHeatmapEl.innerHTML = '';
    const daysCount = getHeatmapDaysCount();
    const visibleCounts = counts.slice(-daysCount);
    const maxCount = Math.max(1, ...visibleCounts.map((d) => d.count));
    const countMap = new Map(counts.map((d) => [d.key, d]));

    const toLocalKey = (dt) => {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const day = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (daysCount - 1));

    // Align grid to Monday..Sunday weeks; out-of-range/future days render as empty spacers (no squares/icons)
    const gridStart = new Date(startDate);
    gridStart.setDate(startDate.getDate() - ((startDate.getDay() + 6) % 7));
    const gridEnd = new Date(today);
    gridEnd.setDate(today.getDate() + (6 - ((today.getDay() + 6) % 7)));

    const frag = document.createDocumentFragment();
    let totalCells = 0;
    for (let d = new Date(gridStart); d <= gridEnd; d.setDate(d.getDate() + 1)) {
      totalCells += 1;
      if (d < startDate || d > today) {
        const spacer = document.createElement('div');
        spacer.className = 'heat-cell-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        frag.appendChild(spacer);
        continue;
      }

      const key = toLocalKey(d);
      const entry = countMap.get(key) || {
        label: d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }),
        count: 0
      };
      const cell = document.createElement('div');
      let lvl = 0;
      if (entry.count > 0) {
        const ratio = entry.count / maxCount;
        lvl = ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1;
      }
      cell.className = `heat-cell${lvl ? ` lvl-${lvl}` : ''}`;
      cell.title = `${entry.label}: ${entry.count} активн.`;
      frag.appendChild(cell);
    }
    activityHeatmapEl.style.setProperty('--cols', String(Math.max(1, Math.ceil(totalCells / 7))));
    activityHeatmapEl.appendChild(frag);
  };

  const renderActivityPanel = (data) => {
    if (statCommitsEl) statCommitsEl.textContent = String(data.totalCommits);
    if (statIssuesEl) {
      const val = data.totalIssues;
      statIssuesEl.textContent = typeof val === 'number' && val > 0 ? `+${val}` : String(val);
      const card = statIssuesEl.closest('.stat-issues');
      if (card) {
        card.classList.toggle('is-negative', typeof val === 'number' && val < 0);
        card.classList.toggle('is-positive', typeof val === 'number' && val > 0);
      }
    }
    if (statDiscussionsEl) statDiscussionsEl.textContent = String(data.totalDiscussions ?? '—');
    if (statCommentsEl) statCommentsEl.textContent = String(data.totalComments);
    if (statReposEl) statReposEl.textContent = String(data.totalRepos);

    if (Array.isArray(data.repoSummaries)) {
      latestRepoSummaries = data.repoSummaries;
      updateLatestUpdatePromo();
    }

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
        timeSpan.textContent = `Правка: ${formatDateTime(data.latestRepo.updatedAt)}`;
        metaRow.appendChild(timeSpan);

        latestRepoBoxEl.append(titleDiv, msgP, metaRow);
      } else {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'releases-empty';
        emptyDiv.textContent = 'Открытых хранилищ не обнаружено.';
        latestRepoBoxEl.appendChild(emptyDiv);
      }
    }

    renderHeatmapGrid(data.heatmap || []);

    if (activityFeedEl) {
      activityFeedEl.innerHTML = '';
      if (!data.feed || !data.feed.length) {
        const empty = document.createElement('div');
        empty.className = 'releases-empty';
        empty.textContent = 'Свежих записей в журнале пока нет.';
        activityFeedEl.appendChild(empty);
        return;
      }

      const frag = document.createDocumentFragment();
      data.feed.slice(0, 5).forEach((item) => {
        const row = document.createElement('div');
        row.className = 'activity-item';

        const main = document.createElement('div');
        main.className = 'activity-item-main';

        const icon = document.createElement('span');
        icon.className = 'activity-item-icon';
        icon.appendChild(createPixelSvg(item.icon === '!' ? 'issue' : 'commit'));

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
    updateScrollSegments();
    updateScrollHud();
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
      const repos = await getPublicRepos(forceRefresh);

      const yearCutoffMs = Date.now() - 365 * 86400000;
      const fetchRepoCommits = async (base) => {
        const collected = [];
        for (let page = 1; page <= 4; page++) {
          const res = await fetch(`${base}/commits?per_page=100&page=${page}`).catch(() => null);
          if (!res) break;
          if (res.status === 403) {
            hitRateLimit = true;
            break;
          }
          if (!res.ok) break;
          const chunk = await res.json();
          if (!Array.isArray(chunk) || chunk.length === 0) break;
          collected.push(...chunk);
          const lastIso = chunk[chunk.length - 1]?.commit?.author?.date;
          if (chunk.length < 100 || (lastIso && Date.parse(lastIso) < yearCutoffMs)) break;
        }
        return collected;
      };

      const ownedRepos = repos.filter(
        (r) => !r.fork && (r.owner?.login || '').toLowerCase() === GITHUB_USER.toLowerCase()
      );
      const targetRepos = ownedRepos.slice(0, 15);
      let hitRateLimit = false;

      const discussionsPromise = fetch(
        `https://api.github.com/search/issues?q=${encodeURIComponent(`user:${GITHUB_USER} type:discussion -repo:${GITHUB_USER}/voxezio.github.io`)}`
      )
        .then((res) => (res.ok ? res.json() : { total_count: 0 }))
        .then((json) => Number(json?.total_count || 0))
        .catch(() => 0);

      const [totalDiscussions, repoDetails] = await Promise.all([
        discussionsPromise,
        Promise.all(
        targetRepos.map(async (repo) => {
          const base = `https://api.github.com/repos/${GITHUB_USER}/${encodeURIComponent(repo.name)}`;
          const [commits, issuesRes, commentsRes] = await Promise.all([
            fetchRepoCommits(base),
            fetch(`${base}/issues?state=all&per_page=100`).catch(() => null),
            fetch(`${base}/comments?per_page=100`).catch(() => null)
          ]);

          if (issuesRes?.status === 403 || commentsRes?.status === 403) {
            hitRateLimit = true;
          }

          const issuesRaw = issuesRes && issuesRes.ok ? await issuesRes.json() : [];
          const commitComments = commentsRes && commentsRes.ok ? await commentsRes.json() : [];

          const issues = Array.isArray(issuesRaw) ? issuesRaw.filter((it) => !it.pull_request) : [];
          const issueCommentsCount = issues.reduce((sum, it) => sum + (it.comments || 0), 0);

          return {
            repo,
            commits,
            issues,
            commitCommentsCount: Array.isArray(commitComments) ? commitComments.length : 0,
            issueCommentsCount
          };
        })
      )]);

      let totalCommits = 0;
      let totalIssues = 0;
      let totalComments = 0;
      const feedItems = [];
      const dayBuckets = {};

      const toLocalDateKey = (dt) => {
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const day = String(dt.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      };

      const todayLocal = new Date();
      todayLocal.setHours(0, 0, 0, 0);
      for (let i = 364; i >= 0; i--) {
        const d = new Date(todayLocal);
        d.setDate(todayLocal.getDate() - i);
        const key = toLocalDateKey(d);
        dayBuckets[key] = {
          key,
          label: d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }),
          count: 0
        };
      }

      repoDetails.forEach((detail) => {
        totalCommits += detail.commits.length;
        const openIssues = detail.issues.filter((it) => it.state === 'open').length;
        const closedIssues = detail.issues.filter((it) => it.state === 'closed').length;
        totalIssues += (-openIssues) + closedIssues;
        totalComments += detail.issueCommentsCount + detail.commitCommentsCount;

        detail.commits.forEach((c) => {
          const iso = c.commit?.author?.date || c.commit?.committer?.date;
          const dateMs = iso ? Date.parse(iso) : 0;
          if (dateMs) {
            const key = toLocalDateKey(new Date(dateMs));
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
          if (dateMs) {
            const key = toLocalDateKey(new Date(dateMs));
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

      const repoSummaries = repoDetails.map((d) => {
        const c0 = d.commits[0];
        return {
          name: d.repo.name,
          htmlUrl: d.repo.html_url,
          updatedAt: c0?.commit?.author?.date || d.repo.pushed_at,
          commitMessage: c0 ? c0.commit.message.split('\n')[0] : d.repo.description
        };
      });

      const payload = {
        totalCommits,
        totalIssues,
        totalDiscussions,
        totalComments,
        totalRepos: ownedRepos.length,
        latestRepo,
        repoSummaries,
        heatmap: Object.values(dayBuckets),
        feed: feedItems.slice(0, 5)
      };

      if (hitRateLimit && totalCommits === 0) {
        throw new Error('Лимит запросов GitHub API (403)');
      }

      const now = Date.now();
      if (!hitRateLimit) {
        try {
          localStorage.setItem(ACTIVITY_CACHE_KEY, JSON.stringify({ ts: now, data: payload }));
        } catch (_) {
          // Ignore storage quota errors
        }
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
      renderActivityPanel({
        totalCommits: '—',
        totalIssues: '—',
        totalComments: '—',
        totalRepos: '—',
        latestRepo: null,
        heatmap: [],
        feed: []
      });
      if (latestRepoBoxEl) {
        latestRepoBoxEl.innerHTML = '';
        const errTitle = document.createElement('div');
        errTitle.className = 'latest-repo-title';
        errTitle.textContent = 'Не удалось получить данные';
        const errMsg = document.createElement('p');
        errMsg.className = 'latest-commit-msg';
        errMsg.textContent = `${err.message}. Нажмите «Обновить» чуть позже.`;
        latestRepoBoxEl.append(errTitle, errMsg);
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
    renderHeatmapGrid([]);
    activityRefreshBtn?.addEventListener('click', () => {
      fetchActivityData(true);
      showToast('Журнал событий синхронизирован');
    });
    fetchActivityData(false);
  }

  /* =========================================================
   * 10. Minecraft Player Head Avatar (2-Layer Skin Parser)
   * ========================================================= */
  const initMinecraftHeadAvatar = () => {
    const avatarCanvas = document.getElementById('mc-avatar-canvas');
    if (!avatarCanvas) return;
    const actx = avatarCanvas.getContext('2d');
    if (!actx) return;

    const AVATAR_CACHE_KEY = 'voxezio_mc_head_v1';
    const MC_USER = 'Voxezio';

    const drawCachedOrImg = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    // Draw cached 2-layer head immediately if fresh
    try {
      const cachedRaw = localStorage.getItem(AVATAR_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed?.url && Date.now() - parsed.ts < 24 * 60 * 60 * 1000) {
          drawCachedOrImg(parsed.url)
            .then((img) => {
              actx.imageSmoothingEnabled = false;
              actx.clearRect(0, 0, 32, 32);
              actx.drawImage(img, 0, 0, 32, 32);
            })
            .catch(() => {});
          return;
        }
      }
    } catch (_) {
      // Ignore cache errors
    }

    const skinSources = [
      `https://mc-heads.net/skin/${MC_USER}`,
      `https://minotar.net/skin/${MC_USER}`,
      `https://mineskin.eu/skin/${MC_USER}`
    ];

    (async () => {
      for (const src of skinSources) {
        try {
          const skin = await drawCachedOrImg(src);
          actx.imageSmoothingEnabled = false;
          actx.clearRect(0, 0, 32, 32);
          // Layer 1: Base head (8x8 at 8,8)
          actx.drawImage(skin, 8, 8, 8, 8, 2, 2, 28, 28);
          // Layer 2: Outer hat/overlay (8x8 at 40,8)
          if (skin.width >= 64) {
            actx.drawImage(skin, 40, 8, 8, 8, 0, 0, 32, 32);
          }
          try {
            localStorage.setItem(AVATAR_CACHE_KEY, JSON.stringify({ ts: Date.now(), url: avatarCanvas.toDataURL('image/png') }));
          } catch (_) {
            // Ignore storage quota errors
          }
          return;
        } catch (_) {
          // Try next skin source
        }
      }
    })();
  };

  initMinecraftHeadAvatar();

  /* =========================================================
   * 11. Skills: Programming Languages Stats & Repo Topics
   * ========================================================= */
  const SKILLS_CACHE_KEY = 'voxezio_skills_cache_v1';
  const langsBarEl = document.getElementById('skills-langs-bar');
  const langsListEl = document.getElementById('skills-langs-list');
  const topicsEl = document.getElementById('skills-topics');

  const LANG_COLORS = {
    JavaScript: '#f1e05a',
    TypeScript: '#3178c6',
    HTML: '#e34c26',
    CSS: '#563d7c',
    Python: '#3572A5',
    Ink: '#c084fc',
    Java: '#b07219',
    'C#': '#178600',
    'C++': '#f34b7d',
    C: '#555555',
    Go: '#00ADD8',
    Rust: '#dea584',
    Shell: '#89e051'
  };

  const getLangColor = (lang, idx) => {
    if (LANG_COLORS[lang]) return LANG_COLORS[lang];
    const palette = ['#55ff55', '#55ffff', '#ffaa00', '#c084fc', '#ff5555', '#60a5fa'];
    return palette[idx % palette.length];
  };

  const renderSkillsPanel = (data) => {
    if (langsBarEl && langsListEl) {
      langsBarEl.innerHTML = '';
      langsListEl.innerHTML = '';
      const langs = data.languages || [];

      if (!langs.length) {
        const empty = document.createElement('span');
        empty.className = 'inv-empty';
        empty.textContent = 'Нет данных по языкам.';
        langsListEl.appendChild(empty);
      } else {
        const totalBytes = langs.reduce((sum, l) => sum + l.bytes, 0) || 1;
        langs.forEach((item, idx) => {
          const pct = (item.bytes / totalBytes) * 100;
          const color = getLangColor(item.name, idx);

          const seg = document.createElement('div');
          seg.className = 'lang-bar-seg';
          seg.style.width = `${pct.toFixed(2)}%`;
          seg.style.backgroundColor = color;
          seg.title = `${item.name}: ${pct.toFixed(1)}%`;
          langsBarEl.appendChild(seg);

          const label = document.createElement('div');
          label.className = 'lang-item';

          const dot = document.createElement('span');
          dot.className = 'lang-dot';
          dot.style.backgroundColor = color;

          const nameSpan = document.createElement('span');
          nameSpan.textContent = item.name;

          const pctSpan = document.createElement('span');
          pctSpan.className = 'lang-pct';
          pctSpan.textContent = `${pct.toFixed(1)}%`;

          label.append(dot, nameSpan, pctSpan);
          langsListEl.appendChild(label);
        });
      }
    }

    if (topicsEl) {
      topicsEl.innerHTML = '';
      const topics = data.topics || [];
      if (!topics.length) {
        const empty = document.createElement('span');
        empty.className = 'inv-empty';
        empty.textContent = 'Теги (topics) в открытых репозиториях пока не заданы.';
        topicsEl.appendChild(empty);
      } else {
        topics.forEach((t) => {
          const link = document.createElement('a');
          link.className = 'mc-tag';
          link.href = `https://github.com/search?q=${encodeURIComponent(`user:${GITHUB_USER} topic:${t.name}`)}`;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = t.count > 1 ? `#${t.name} (${t.count})` : `#${t.name}`;
          topicsEl.appendChild(link);
        });
      }
    }
    updateScrollSegments();
    updateScrollHud();
  };

  const fetchSkillsData = async (forceRefresh = false) => {
    if (!langsListEl && !topicsEl) return;

    let staleCache = null;
    try {
      const raw = localStorage.getItem(SKILLS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.data) staleCache = parsed;
      }
    } catch (_) {
      // Ignore cache errors
    }

    if (!forceRefresh && staleCache && Date.now() - staleCache.ts < RELEASES_CACHE_TTL) {
      renderSkillsPanel(staleCache.data);
      return;
    }

    try {
      const repos = await getPublicRepos(forceRefresh);
      const topicCounts = new Map();
      repos.forEach((repo) => {
        if (Array.isArray(repo.topics)) {
          repo.topics.forEach((topic) => {
            topicCounts.set(topic, (topicCounts.get(topic) || 0) + 1);
          });
        }
      });

      const langResponses = await Promise.all(
        repos.slice(0, 20).map(async (repo) => {
          try {
            const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${encodeURIComponent(repo.name)}/languages`);
            return res.ok ? await res.json() : {};
          } catch (_) {
            return {};
          }
        })
      );

      const langTotals = new Map();
      langResponses.forEach((obj) => {
        Object.entries(obj).forEach(([lang, bytes]) => {
          langTotals.set(lang, (langTotals.get(lang) || 0) + bytes);
        });
      });

      const languages = Array.from(langTotals.entries())
        .map(([name, bytes]) => ({ name, bytes }))
        .sort((a, b) => b.bytes - a.bytes);

      const topics = Array.from(topicCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

      const payload = { languages, topics };
      try {
        localStorage.setItem(SKILLS_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: payload }));
      } catch (_) {
        // Ignore storage quota errors
      }
      renderSkillsPanel(payload);
    } catch (_) {
      if (staleCache) {
        renderSkillsPanel(staleCache.data);
      }
    }
  };

  fetchSkillsData(false);

  let lastHeatmapColsMode = getHeatmapDaysCount();
  window.addEventListener('resize', () => {
    const mode = getHeatmapDaysCount();
    if (mode !== lastHeatmapColsMode) {
      lastHeatmapColsMode = mode;
      renderHeatmapGrid(lastHeatmapCounts);
    }
  }, { passive: true });

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
