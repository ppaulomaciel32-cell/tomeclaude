/**
 * Astrée® Haute Beauté - Unified Scroll-Choreographed Engine & GPU Snake Carousel
 *
 * Scroll Timeline (p in 0..1):
 * - p = 0.00 -> 0.08: Hero State (Full-screen Hero model + Infinite Snake Carousel)
 * - p = 0.06 -> 0.14: Desdobra o cone 3D
 * - p = 0.14 -> 0.22: Giro 3D do cone (Belle Éclat & FloSuit)
 * - p = 0.22 -> 0.30: Expansão suave dos Cards 1 & 2 para a tela inteira
 * - p = 0.30 -> 0.38: Pausa de leitura dos Cards 1 & 2
 * - p = 0.38 -> 0.48: Deslize horizontal suave trazendo Cards 3 & 4 (Velvet Glow & Satin Bloom)
 * - p = 0.48 -> 0.54: Pausa de leitura dos Cards 3 & 4
 * - p = 0.54 -> 0.62: Transição horizontal contínua da Seção 2 para a Seção 3 (O Ritual)
 * - p = 0.62 -> 0.84: Seção 3: Linha do tempo horizontal contínua dos 4 passos com a fita
 * - p = 0.84 -> 0.92: Transição horizontal contínua da Seção 3 para a Seção 4 (CTA da Coleção)
 * - p = 0.92 -> 1.00: Seção 4: CTA Final da Coleção 100% interativa com showcase e compras
 */

document.addEventListener('DOMContentLoaded', () => {
  const scrollExperience = document.getElementById('scrollExperience');
  const siteHeader = document.getElementById('siteHeader');
  const heroLayer = document.getElementById('heroLayer');
  const sec2MarqueeLayer = document.getElementById('sec2MarqueeLayer');
  const sec2MarqueeTrack = document.getElementById('sec2MarqueeTrack');
  const sec2Stage3D = document.getElementById('sec2Stage3D');

  const heroMorphCard = document.getElementById('heroMorphCard');
  const morphCardSurface = document.getElementById('morphCardSurface');
  const morphMetricA = document.getElementById('morphMetricA');
  const heroFigureImg = document.getElementById('heroFigureImg');

  const foldSpine = document.getElementById('foldSpine');
  const spineLogo = document.getElementById('spineLogo');
  const cardItem1 = document.getElementById('cardItem1');
  const metricBHeader = document.getElementById('metricBHeader');
  const cardItem2 = document.getElementById('cardItem2');
  const cardItem3 = document.getElementById('cardItem3');
  const cardItem4 = document.getElementById('cardItem4');

  // Seção 3 - Elementos do Processo (Fita de Cetim e Passos 1 a 4)
  const sec3ProcessLayer = document.getElementById('sec3ProcessLayer');
  const processStage = document.getElementById('processStage');
  const processTapePath = document.getElementById('processTapePath');
  const processTapeShadow = document.getElementById('processTapeShadow');
  const processScreenHero = document.getElementById('processScreenHero');
  const stepSlides = [
    document.getElementById('stepItem1'),
    document.getElementById('stepItem2'),
    document.getElementById('stepItem3'),
    document.getElementById('stepItem4')
  ];

  // Seção 4 - Elementos do CTA da Coleção
  const sec4CtaLayer = document.getElementById('sec4CtaLayer');

  const compactViewport = window.matchMedia('(max-width: 900px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const naturalLayout = () => reducedMotion.matches;
  const foldAssembly = document.getElementById('foldAssembly');
  const heroVisual = document.querySelector('.hero-visual-stage');
  const menuToggle = document.querySelector('.menu-toggle');
  let animationFrame = 0;
  const stickyStage = document.getElementById('stickyStage');
  const heroLeft = document.querySelector('.hero-left');
  const heroCopy = document.querySelector('.hero-copy');
  let mobileHeroTop = 45;
  let mobileHeroHeight = 55;
  const mobileConeWidth = 66;
  let mobileConeHeight = 60;
  let mobileConeTop = 32;
  const heroBottomLeft = document.querySelector('.hero-bottom-left');
  const heroBottomRight = document.querySelector('.hero-bottom-right');
  const heroTopRight = document.querySelector('.hero-top-right');
  const snakeCarousel = document.getElementById('snakeCarousel');
  const caseHeaders = [...document.querySelectorAll('.showcase-card .case-card-header')];
  let maxScroll = 1;
  let headerHeight = 68;

  function requestRender() {
    if (!animationFrame && !naturalLayout() && !document.hidden) {
      animationFrame = requestAnimationFrame(animate);
    }
  }
  window.addEventListener('scroll', requestRender, { passive: true });

  function closeMenu() {
    siteHeader.classList.remove('menu-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menu');
  }

  menuToggle.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') !== 'true';
    siteHeader.classList.toggle('menu-open', expanded);
    menuToggle.setAttribute('aria-expanded', String(expanded));
    menuToggle.setAttribute('aria-label', expanded ? 'Fechar menu' : 'Abrir menu');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && siteHeader.classList.contains('menu-open')) {
      closeMenu();
      menuToggle.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!siteHeader.contains(event.target)) closeMenu();
  });

  let totalTapeLength = 0;
  if (processTapePath) {
    totalTapeLength = processTapePath.getTotalLength();
    processTapePath.style.strokeDasharray = `${totalTapeLength} ${totalTapeLength}`;
    processTapePath.style.strokeDashoffset = `${totalTapeLength}`;
    if (processTapeShadow) {
      processTapeShadow.style.strokeDasharray = `${totalTapeLength} ${totalTapeLength}`;
      processTapeShadow.style.strokeDashoffset = `${totalTapeLength}`;
    }
  }

  const cards = Array.from(document.querySelectorAll('.ad-card-item'));
  const badgeSvg = document.querySelector('.circular-badge-svg');
  const badgeWrapper = document.querySelector('.circular-badge-wrapper');

  // Decode the animated desktop assets; let mobile products load on demand.
  document.querySelectorAll(naturalLayout() ? '.hero-figure-img' : 'img').forEach((img) => {
    if (img.decode) {
      img.decode().catch(() => {});
    }
  });

  // Helper math functions
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (min, max, v) => {
    const x = clamp((v - min) / (max - min), 0, 1);
    return x * x * (3 - 2 * x);
  };

  // ==========================================================================
  // 1. ARC-LENGTH PARAMETERIZED LUT FOR HERO SNAKE CAROUSEL
  // ==========================================================================
  const CONTROL_POINTS = [
    { cx: -24.0, cy: 65.0, sc: 0.96 },
    { cx: -10.0, cy: 59.5, sc: 0.96 },
    { cx:   4.2, cy: 54.5, sc: 0.98 },
    { cx:  19.8, cy: 50.8, sc: 1.05 },
    { cx:  34.8, cy: 57.8, sc: 0.88 },
    { cx:  50.0, cy: 70.5, sc: 0.86 },
    { cx:  65.2, cy: 73.5, sc: 0.94 },
    { cx:  81.2, cy: 61.5, sc: 1.08 },
    { cx:  96.5, cy: 45.5, sc: 1.00 },
    { cx: 111.5, cy: 30.0, sc: 0.96 },
    { cx: 126.0, cy: 15.0, sc: 0.95 }
  ];

  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (
      (2 * p1) +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    );
  }

  const LUT_SIZE = 800;
  let lut = [];
  let vwPx = window.innerWidth / 100;
  let vhPx = window.innerHeight / 100;
  let cardHalfW = 0;
  let cardHalfH = 0;

  function buildArcLengthLUT() {
    vwPx = window.innerWidth / 100;
    vhPx = stickyStage.clientHeight / 100;
    maxScroll = Math.max(1, scrollExperience.offsetHeight - window.innerHeight);
    headerHeight = siteHeader.offsetHeight;
    mobileConeHeight = (97 - (headerHeight + 12) / vhPx) * mobileConeWidth / 88;
    mobileConeTop = Math.max((headerHeight + 12) / vhPx, (100 - mobileConeHeight) / 2);
    if (compactViewport.matches && !naturalLayout()) {
      const previousDisplay = heroLayer.style.display;
      heroLayer.style.display = 'block';
      mobileHeroTop = (heroCopy.offsetTop + heroCopy.offsetHeight + 20) / vhPx;
      mobileHeroHeight = Math.max(16, 100 - mobileHeroTop);
      heroLayer.style.display = previousDisplay;
    }
    cardHalfW = (cards[0]?.offsetWidth || 0) * 0.5;
    cardHalfH = (cards[0]?.offsetHeight || 0) * 0.5;

    const raw = [];
    const points = compactViewport.matches ? CONTROL_POINTS.map((point) => ({
      ...point, cy: mobileHeroTop + mobileHeroHeight * 0.56 + (point.cy - 50) * 0.28
    })) : CONTROL_POINTS;
    const maxSeg = points.length - 1;
    for (let i = 0; i <= LUT_SIZE; i++) {
      const u = (i / LUT_SIZE) * maxSeg;
      const idx = Math.min(maxSeg - 1, Math.floor(u));
      const t = u - idx;

      const p0 = points[Math.max(0, idx - 1)];
      const p1 = points[idx];
      const p2 = points[Math.min(maxSeg, idx + 1)];
      const p3 = points[Math.min(maxSeg, idx + 2)];

      const x = catmullRom(p0.cx, p1.cx, p2.cx, p3.cx, t) * vwPx;
      const y = catmullRom(p0.cy, p1.cy, p2.cy, p3.cy, t) * vhPx;
      const sc = catmullRom(p0.sc, p1.sc, p2.sc, p3.sc, t);
      raw.push({ x, y, sc, len: 0, rot: 0 });
    }

    let totalLen = 0;
    for (let i = 1; i <= LUT_SIZE; i++) {
      totalLen += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
      raw[i].len = totalLen;
    }

    const win = 55;
    for (let i = 0; i <= LUT_SIZE; i++) {
      const iA = Math.max(0, i - win);
      const iB = Math.min(LUT_SIZE, i + win);
      raw[i].rot = Math.atan2(raw[iB].y - raw[iA].y, raw[iB].x - raw[iA].x) * (180 / Math.PI) * 0.85;
    }

    lut = new Array(LUT_SIZE);
    let ptr = 0;
    for (let i = 0; i < LUT_SIZE; i++) {
      const targetLen = (i / LUT_SIZE) * totalLen;
      while (ptr < LUT_SIZE - 1 && raw[ptr + 1].len < targetLen) {
        ptr++;
      }
      const a = raw[ptr];
      const b = raw[ptr + 1];
      const f = (targetLen - a.len) / (b.len - a.len || 1);
      lut[i] = {
        x:   lerp(a.x,   b.x,   f),
        y:   lerp(a.y,   b.y,   f),
        sc:  lerp(a.sc,  b.sc,  f),
        rot: lerp(a.rot, b.rot, f)
      };
    }
  }

  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      buildArcLengthLUT();
      requestRender();
    });
  });

  function sampleLUT(normU) {
    const u = ((normU % 1) + 1) % 1;
    const exact = u * (LUT_SIZE - 1);
    const idx = Math.floor(exact);
    const frac = exact - idx;
    const a = lut[idx];
    const b = lut[Math.min(LUT_SIZE - 1, idx + 1)];
    return {
      x:   lerp(a.x,   b.x,   frac),
      y:   lerp(a.y,   b.y,   frac),
      sc:  lerp(a.sc,  b.sc,  frac),
      rot: lerp(a.rot, b.rot, frac)
    };
  }

  let numCards = cards.length;
  const cardState = cards.map((el, idx) => {
    const state = { el, idx, hovered: false, hoverScale: 1 };
    el.addEventListener('mouseenter', () => { state.hovered = true; requestRender(); });
    el.addEventListener('mouseleave', () => { state.hovered = false; requestRender(); });
    return state;
  });

  let mouseX = 0;
  let mouseY = 0;
  let currentX = 0;
  let currentY = 0;
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;

  if (isFinePointer) {
    window.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      requestRender();
    });
  }

  // ==========================================================================
  // 2. UNIFIED RENDER LOOP (SNAKE CAROUSEL + SCROLL CHOREOGRAPHY)
  // ==========================================================================
  let carouselProgress = 0;
  const BASE_SPEED = 0.032;
  let currentSpeed = BASE_SPEED;
  let smoothScrollP = 0;
  let lastTime = performance.now();

  // Uniform mobile scaling keeps images and lettering in their original proportions.
  function placeCard(element, x, y, width, height, depth, rotation, baseWidth = 88) {
    if (compactViewport.matches) {
      const scale = width / baseWidth;
      const layoutHeight = height / scale;
      element.style.left = '0px';
      element.style.top = '0px';
      element.style.width = `${baseWidth}vw`;
      element.style.height = `${(layoutHeight * vhPx).toFixed(2)}px`;
      element.style.transform = `translate3d(${((x - baseWidth / 2) * vwPx).toFixed(2)}px, ${(y * vhPx).toFixed(2)}px, ${(depth * vwPx).toFixed(2)}px) rotateY(${rotation.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    } else {
      element.style.left = `${x.toFixed(2)}vw`;
      element.style.top = `${(y * vhPx).toFixed(2)}px`;
      element.style.width = `${width.toFixed(2)}vw`;
      element.style.height = `${(height * vhPx).toFixed(2)}px`;
      element.style.transform = `translate3d(-50%, 0, ${depth.toFixed(2)}vw) rotateY(${rotation.toFixed(2)}deg)`;
    }
  }

  function animate(now) {
    animationFrame = 0;
    if (naturalLayout() || document.hidden) return;
    const dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;

    // Calculate raw scroll progress p in [0, 1] across .scroll-experience
    const targetScrollP = clamp(window.scrollY / maxScroll, 0, 1);
    const isMobile = compactViewport.matches;
    const response = 1 - Math.exp(-(isMobile ? 18 : 12) * dt);
    smoothScrollP += (targetScrollP - smoothScrollP) * response;
    if (Math.abs(targetScrollP - smoothScrollP) < 0.00001) smoothScrollP = targetScrollP;
    const p = smoothScrollP;

    // Smooth mouse parallax
    currentX += (mouseX - currentX) * 0.06;
    currentY += (mouseY - currentY) * 0.06;

    // ------------------------------------------------------------------------
    // A. LAYER 1: HERO CONTENT & INFINITE SNAKE CAROUSEL
    // ------------------------------------------------------------------------
    if (p < 0.08) {
      heroLayer.style.display = 'block';

      // Speed deceleration on card hover
      const anyHovered = cardState.some((c) => c.hovered);
      const targetSpeed = (anyHovered ? BASE_SPEED * 0.28 : BASE_SPEED) * (isMobile ? 0.7 : 1);
      currentSpeed += (targetSpeed - currentSpeed) * 0.1;
      carouselProgress = (carouselProgress + currentSpeed * dt) % 1;

      // Parallax offsets
      const cardParallaxX = isFinePointer ? currentX * 10 : 0;
      const cardParallaxY = isFinePointer ? currentY * 8 : 0;

      // Render each card along the Catmull-Rom arc
      const step = 1 / numCards;
      for (let i = 0; i < numCards; i++) {
        const c = cardState[i];
        const u = (carouselProgress + i * step) % 1;
        const pt = sampleLUT(u);

        const targetHScale = c.hovered ? 1.08 : 1.0;
        c.hoverScale += (targetHScale - c.hoverScale) * 0.15;
        const finalScale = pt.sc * c.hoverScale;

        const leftPx = pt.x - cardHalfW + cardParallaxX;
        const topPx = pt.y - cardHalfH + cardParallaxY;

        c.el.style.transform = `translate3d(${leftPx.toFixed(1)}px, ${topPx.toFixed(1)}px, 0) rotate(${pt.rot.toFixed(2)}deg) scale(${finalScale.toFixed(3)})`;
        c.el.style.zIndex = c.hovered ? '10' : '2';
      }

      // Hero text & CTA fade out as the user scrolls into the case studies
      const heroContentOpacity = 1 - smoothstep(0.00, 0.07, p);
      const heroTranslateY = smoothstep(0.00, 0.07, p) * -35;
      heroLeft.style.opacity = heroContentOpacity.toFixed(3);
      heroLeft.style.transform = `translate3d(0, ${heroTranslateY.toFixed(1)}px, 0)`;
      heroBottomLeft.style.opacity = heroContentOpacity.toFixed(3);
      heroBottomRight.style.opacity = heroContentOpacity.toFixed(3);
      heroTopRight.style.opacity = heroContentOpacity.toFixed(3);
      snakeCarousel.style.opacity = heroContentOpacity.toFixed(3);
      heroBottomLeft.inert = heroContentOpacity < 0.1;
    } else {
      heroLayer.style.display = 'none';
    }

    // ------------------------------------------------------------------------
    // B. LAYER 2: SECTION 2 GIANT HORIZONTAL SCROLLING SERIF MARQUEE
    // ------------------------------------------------------------------------
    const marqueeFadeIn = smoothstep(0.02, 0.08, p);
    const marqueeFadeOut = 1 - smoothstep(0.24, 0.32, p);
    const marqueeOpacity = marqueeFadeIn * marqueeFadeOut;
    sec2MarqueeLayer.style.opacity = marqueeOpacity.toFixed(3);

    if (marqueeOpacity > 0.005) {
      const marqueeProgress = clamp((p - 0.04) / 0.42, 0, 1);
      const marqueeX = lerp(42, -135, marqueeProgress);
      sec2MarqueeTrack.style.transform = `translate3d(${marqueeX.toFixed(2)}vw, 0, 0) scaleX(0.94)`;
    }

    // ------------------------------------------------------------------------
    // C. MORPHING HERO -> 3D CONE -> FLUID EXPANSION -> CALM HORIZONTAL FLOW
    // ------------------------------------------------------------------------

    const tMorph = smoothstep(0.00, 0.08, p);
    const tFoldIn = smoothstep(0.06, 0.14, p);
    const tRotate = smoothstep(0.14, 0.22, p);
    const tExpand = smoothstep(0.22, 0.30, p);

    // Deslize horizontal suave entre os cards adaptado
    const tHorizontalRaw = clamp((p - 0.38) / 0.12, 0, 1);
    const tHorizontal = isMobile
      ? (smoothstep(0.36, 0.39, p) + smoothstep(0.42, 0.45, p) + smoothstep(0.48, 0.51, p)) / 3
      : smoothstep(0, 1, tHorizontalRaw);

    siteHeader.classList.toggle('header-hidden', !isMobile && p > 0.28);

    // 1. CARD A (#heroMorphCard): Hero Model
    const cardABaseLeft = isMobile ? lerp(50, 42.0, tFoldIn) : lerp(49.2, 48.0, tFoldIn);
    const cardALeftVw = isMobile ? lerp(cardABaseLeft, 38.0, tRotate) : lerp(cardABaseLeft, 32.0, tRotate);
    const cardATopVh = isMobile ? lerp(mobileHeroTop, mobileConeTop, tMorph) : lerp(8.5, 28.2, tMorph);
    const cardAWidthVw = isMobile ? lerp(86.0, mobileConeWidth, tMorph) : lerp(52.0, 21.8, tMorph);
    const cardAHeightVh = isMobile ? lerp(mobileHeroHeight, mobileConeHeight, tMorph) : lerp(91.5, 54.0, tMorph);
    const cardARadiusPx = isMobile ? lerp(12, 16, tMorph) : lerp(0, 16, tMorph);

    const cardATzVw = isMobile ? (lerp(0, 1.0, tFoldIn) + lerp(0, -8.0, tRotate)) : (lerp(0, 1.5, tFoldIn) + lerp(0, -14.0, tRotate));
    const cardARotY = isMobile ? (lerp(0, -8, tFoldIn) + lerp(0, -20, tRotate)) : (lerp(0, -16, tFoldIn) + lerp(0, -58, tRotate));
    const cardAOpacity = 1 - (isMobile ? smoothstep(0.10, 0.16, p) : smoothstep(0.14, 0.22, p));

    placeCard(heroMorphCard, cardALeftVw, cardATopVh, cardAWidthVw, cardAHeightVh, cardATzVw, cardARotY, 86);
    heroMorphCard.style.borderRadius = `${cardARadiusPx.toFixed(1)}px`;
    heroMorphCard.style.overflow = tMorph > 0.08 ? 'hidden' : 'visible';
    heroMorphCard.style.opacity = cardAOpacity.toFixed(3);
    heroMorphCard.style.zIndex = tRotate > 0.35 ? '6' : '11';

    const surfaceOpacity = smoothstep(0.03, 0.11, p);
    morphCardSurface.style.opacity = surfaceOpacity.toFixed(3);
    const metricAAppear = smoothstep(0.10, 0.18, p);
    morphMetricA.style.opacity = metricAAppear.toFixed(3);

    const figHeightPct = lerp(100, 75, tMorph);
    const heroParallaxX = isFinePointer ? currentX * 6 * (1 - tMorph) : 0;
    heroFigureImg.style.height = `${figHeightPct.toFixed(2)}%`;
    heroFigureImg.style.transform = `translate3d(calc(-50% + ${heroParallaxX.toFixed(1)}px), 0, 0)`;

    // 2. BACK CARD (#foldSpine):
    const spineLeftVw = isMobile ? lerp(50.0, 56.0, tFoldIn) : lerp(52.0, 59.6, tFoldIn);
    const spineTzVw = isMobile ? lerp(-6.0, -12.0, tFoldIn) : lerp(-8.0, -16.5, tFoldIn);
    const spineRotY = isMobile ? lerp(22, 10, tFoldIn) : lerp(35, 10, tFoldIn);
    const spineOpacity = tFoldIn * (1 - tExpand);

    foldSpine.style.left = `${spineLeftVw.toFixed(2)}vw`;
    foldSpine.style.top = isMobile ? `${mobileConeTop * vhPx}px` : `${28.2 * vhPx}px`;
    foldSpine.style.width = isMobile ? `56.0vw` : `18.0vw`;
    foldSpine.style.height = isMobile ? `${mobileConeHeight * vhPx}px` : `${54 * vhPx}px`;
    foldSpine.style.borderRadius = `14px`;
    foldSpine.style.opacity = spineOpacity.toFixed(3);
    foldSpine.style.transform = `translate3d(-50%, 0, ${spineTzVw.toFixed(2)}vw) rotateY(${spineRotY.toFixed(2)}deg)`;
    foldSpine.style.background = 'linear-gradient(180deg, #b80d27 0%, #7a0517 100%)';

    if (spineLogo) {
      spineLogo.style.opacity = (0.9 * spineOpacity).toFixed(3);
    }

    // DIMENSÕES DOS CARDS QUE SE EXPANDEM:
    const fullCardWidthVw = isMobile ? 88.0 : 47.5;
    const fullCardTopVh = isMobile ? (headerHeight + 12) / vhPx : 2.2;
    const fullCardHeightVh = isMobile ? 97 - fullCardTopVh : 95.6;
    const cardGapVw = isMobile ? 5.0 : 1.4;
    const cardStepVw = fullCardWidthVw + cardGapVw;

    const coneCardW = isMobile ? mobileConeWidth : 21.8;
    const coneCardH = isMobile ? mobileConeHeight : 54.0;
    const coneCardTop = isMobile ? mobileConeTop : 28.2;

    const currentCardW = lerp(coneCardW, fullCardWidthVw, tExpand);
    const currentCardH = lerp(coneCardH, fullCardHeightVh, tExpand);
    const currentCardTop = lerp(coneCardTop, fullCardTopVh, tExpand);
    const currentRadius = lerp(16, 22, tExpand);

    const horizontalShiftVw = isMobile ? (tHorizontal * (cardStepVw * 3)) : (tHorizontal * (cardStepVw * 2));

    const caseHeadersOpacity = isMobile ? smoothstep(0.10, 0.16, p) : smoothstep(0.26, 0.34, p);
    caseHeaders.forEach((h) => {
      h.style.opacity = caseHeadersOpacity.toFixed(3);
    });

    // 3. CARD 1 (#cardItem1 - Belle Éclat):
    const c1FoldLeft = isMobile ? lerp(50.0, 44.0, tFoldIn) : lerp(56.0, 70.8, tFoldIn);
    const c1FoldTz = isMobile ? lerp(-8.0, -4.0, tFoldIn) : lerp(-12.0, -5.0, tFoldIn);
    const c1FoldRotY = isMobile ? lerp(12, 8, tFoldIn) : lerp(34, 20, tFoldIn);

    const c1ConeLeft = lerp(c1FoldLeft, isMobile ? 44.0 : 48.0, tRotate);
    const c1ConeTz = isMobile ? lerp(c1FoldTz, 1.0, tRotate) : lerp(c1FoldTz, 1.5, tRotate);
    const c1ConeRotY = isMobile ? lerp(c1FoldRotY, -6, tRotate) : lerp(c1FoldRotY, -16, tRotate);

    const c1ExpandedLeft = isMobile ? 50.0 : 25.55;
    const c1FinalLeft = lerp(c1ConeLeft, c1ExpandedLeft, tExpand) - horizontalShiftVw;
    const c1FinalTz = lerp(c1ConeTz, 0, tExpand);
    const c1FinalRotY = lerp(c1ConeRotY, 0, tExpand);

    placeCard(cardItem1, c1FinalLeft, currentCardTop, currentCardW, currentCardH, c1FinalTz, c1FinalRotY);
    cardItem1.style.borderRadius = `${currentRadius.toFixed(1)}px`;
    cardItem1.style.opacity = tFoldIn.toFixed(3);
    cardItem1.style.zIndex = isMobile || tRotate > 0.35 ? '11' : '9';
    cardItem1.classList.toggle('is-interactive', p > 0.30 && p < 0.54 && Math.abs(c1FinalLeft - (isMobile ? 50 : 25.55)) < 25);

    if (metricBHeader) {
      const metricBOpacity = smoothstep(0.14, 0.22, p) * (1 - smoothstep(0.26, 0.32, p));
      metricBHeader.style.opacity = metricBOpacity.toFixed(3);
    }

    // 4. CARD 2 (#cardItem2 - FloSuit Grip):
    const c2Appear = smoothstep(0.13, 0.21, p);
    const c2ConeLeft = isMobile ? lerp(58.0, 61.0, tRotate) : lerp(62.0, 70.8, tRotate);
    const c2ConeTz = isMobile ? lerp(-12.0, -4.0, tRotate) : lerp(-17.0, -5.0, tRotate);
    const c2ConeRotY = isMobile ? lerp(14, 10, tRotate) : lerp(36, 20, tRotate);

    const c2ExpandedLeft = isMobile ? (c1ExpandedLeft + cardStepVw) : 74.45;
    const c2FinalLeft = lerp(c2ConeLeft, c2ExpandedLeft, tExpand) - horizontalShiftVw;
    const c2FinalTz = lerp(c2ConeTz, 0, tExpand);
    const c2FinalRotY = lerp(c2ConeRotY, 0, tExpand);

    placeCard(cardItem2, c2FinalLeft, currentCardTop, currentCardW, currentCardH, c2FinalTz, c2FinalRotY);
    cardItem2.style.borderRadius = `${currentRadius.toFixed(1)}px`;
    cardItem2.style.opacity = c2Appear.toFixed(3);
    cardItem2.style.zIndex = '10';
    cardItem2.classList.toggle('is-interactive', p > 0.30 && p < 0.54 && Math.abs(c2FinalLeft - (isMobile ? 50 : 74.45)) < 25);

    // 5. CARD 3 (#cardItem3 - Velvet Glow):
    const c3ExpandedLeft = isMobile ? (c1ExpandedLeft + cardStepVw * 2) : (c2ExpandedLeft + cardStepVw);
    const c3Left = c3ExpandedLeft - horizontalShiftVw;
    const c3Appear = smoothstep(0.26, 0.34, p);
    placeCard(cardItem3, c3Left, fullCardTopVh, fullCardWidthVw, fullCardHeightVh, 0, 0);
    cardItem3.style.borderRadius = `22px`;
    cardItem3.style.opacity = c3Appear.toFixed(3);
    cardItem3.style.zIndex = '10';
    cardItem3.classList.toggle('is-interactive', p > 0.30 && p < 0.54 && Math.abs(c3Left - (isMobile ? 50 : 25.55)) < 25);

    // 6. CARD 4 (#cardItem4 - Satin Bloom):
    const c4ExpandedLeft = isMobile ? (c1ExpandedLeft + cardStepVw * 3) : (c2ExpandedLeft + cardStepVw * 2);
    const c4Left = c4ExpandedLeft - horizontalShiftVw;
    const c4Appear = smoothstep(0.26, 0.34, p);
    placeCard(cardItem4, c4Left, fullCardTopVh, fullCardWidthVw, fullCardHeightVh, 0, 0);
    cardItem4.style.borderRadius = `22px`;
    cardItem4.style.opacity = c4Appear.toFixed(3);
    cardItem4.style.zIndex = '10';
    cardItem4.classList.toggle('is-interactive', p > 0.30 && p < 0.54 && Math.abs(c4Left - (isMobile ? 50 : 74.45)) < 25);

    // ------------------------------------------------------------------------
    // TRANSIÇÃO HORIZONTAL CONTÍNUA ENTRE SEÇÃO 2 E SEÇÃO 3 (SEM FADE OUT!)
    // p = 0.54 -> 0.62: Seção 2 desliza pela lateral esquerda
    // e Seção 3 entra simultaneamente pela lateral direita
    // ------------------------------------------------------------------------
    const tTransitionRaw = clamp((p - 0.54) / 0.08, 0, 1);
    const tTransition = smoothstep(0, 1, tTransitionRaw);

    const sec2ExitX = tTransition * 100;
    sec2Stage3D.style.transform = `translate3d(${-sec2ExitX.toFixed(2)}vw, 0, 0)`;
    sec2Stage3D.style.opacity = '1';
    sec2Stage3D.style.pointerEvents = 'none';

    // ------------------------------------------------------------------------
    // TRANSIÇÃO VERTICAL PURA (DESCIDA NORMAL) DA SEÇÃO 3 PARA A SEÇÃO 4 (CTA)
    // Rolagem contínua como uma página comum: a Seção 3 sobe (-100vh)
    // e a Seção 4 entra conectada logo abaixo (de +100vh até 0vh).
    // Opacidade 100% sólida, sem sobreposição nem efeito de dissolver/curtina.
    // ------------------------------------------------------------------------
    const tCtaRaw = clamp((p - 0.84) / 0.14, 0, 1);
    const tCta = smoothstep(0, 1, tCtaRaw);
    const verticalScrollY = tCta * 100; // de 0vh a 100vh

    if (sec3ProcessLayer) {
      const sec3EnterX = (1 - tTransition) * 100;

      sec3ProcessLayer.style.transform = `translate3d(${sec3EnterX.toFixed(2)}vw, ${(-verticalScrollY * vhPx).toFixed(2)}px, 0)`;
      sec3ProcessLayer.style.visibility = (p > 0.48 && tCta < 0.999) ? 'visible' : 'hidden';
      sec3ProcessLayer.style.opacity = '1';
      sec3ProcessLayer.classList.toggle('is-interactive', tTransition > 0.8 && tCta < 0.08);

      // ----------------------------------------------------------------------
      // D. SEÇÃO 3: LINHA DO TEMPO HORIZONTAL DO RITUAL (RITMO CONFORTÁVEL)
      // p = 0.62 -> 0.84 (~260vh de navegação tranquila pelos 4 passos)
      // ----------------------------------------------------------------------
      if (tTransition > 0.05 && processStage) {
        const processProgress = isMobile
          ? (smoothstep(0.65, 0.675, p) + smoothstep(0.715, 0.74, p) + smoothstep(0.785, 0.81, p)) / 3
          : clamp((p - 0.62) / 0.22, 0, 1);

        // Movimentação horizontal ampla dos 4 passos
        const trackX = processProgress * 300;
        processStage.style.transform = `translate3d(${-trackX.toFixed(2)}vw, 0, 0)`;

        // Fita ativa em cetim rubi desenhando continuamente ao longo do trajeto
        if (totalTapeLength > 0 && processTapePath) {
          const tapeDrawRatio = clamp((p - 0.61) / 0.23, 0, 1);
          const offset = totalTapeLength * (1 - Math.min(1, tapeDrawRatio * 1.04));
          processTapePath.style.strokeDashoffset = `${offset.toFixed(1)}`;
          if (processTapeShadow) {
            processTapeShadow.style.strokeDashoffset = `${offset.toFixed(1)}`;
          }
        }

        // Título da Seção (NOSSO RITUAL):
        if (processScreenHero) {
          const heroOpacity = 1 - smoothstep(0.02, 0.16, processProgress);
          processScreenHero.style.opacity = Math.max(0, heroOpacity).toFixed(3);
        }

        // Transição de foco sutil em cada passo:
        stepSlides.forEach((slide, idx) => {
          if (!slide) return;
          const targetCenter = idx / 3;
          const dist = Math.abs(processProgress - targetCenter);

          // Fator de foco equilibrado e agradável
          const focus = clamp(1 - dist * 2.2, 0, 1);
          const opacity = lerp(0.55, 1.0, focus);
          const scale = lerp(0.97, 1.02, focus);
          const translateY = (1 - focus) * 12;

          slide.style.opacity = opacity.toFixed(3);
          slide.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
          slide.style.pointerEvents = focus > 0.4 ? 'auto' : 'none';
        });
      }
    }

    // ------------------------------------------------------------------------
    // E. SEÇÃO 4: CTA FINAL MINIMALISTA E CENTRADA (ROLAGEM VERTICAL CONTÍNUA)
    // Entra emparelhada à base da Seção 3 (de 100vh a 0vh), 100% sólida e sem fade
    // ------------------------------------------------------------------------
    if (sec4CtaLayer) {
      const sec4EnterY = 100 - verticalScrollY;
      sec4CtaLayer.style.transform = `translate3d(0, ${(sec4EnterY * vhPx).toFixed(2)}px, 0)`;
      sec4CtaLayer.style.visibility = tCta > 0.001 ? 'visible' : 'hidden';
      sec4CtaLayer.style.opacity = '1';
      sec4CtaLayer.classList.toggle('is-interactive', tCta > 0.85);
    }

    // Keep the decorative hero alive; stop rendering settled scroll sections.
    if (p < 0.07 || Math.abs(targetScrollP - smoothScrollP) > 0.00001 ||
        (isFinePointer && p < 0.08 && Math.abs(mouseX - currentX) > 0.001)) {
      requestRender();
    }
  }

  function syncLayout() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    closeMenu();
    // Clear only engine-owned styles; the ritual's desktop positions are authored inline.
    [heroLayer, sec2MarqueeLayer, sec2MarqueeTrack, sec2Stage3D, heroMorphCard,
      morphCardSurface, morphMetricA, heroFigureImg, foldSpine, metricBHeader,
      cardItem1, cardItem2, cardItem3, cardItem4, sec3ProcessLayer, processStage,
      processScreenHero, sec4CtaLayer, ...cards,
      ...document.querySelectorAll('.hero-left, .hero-bottom-left, .hero-bottom-right, .hero-top-right, .case-card-header, #snakeCarousel')
    ].forEach((element) => element?.removeAttribute('style'));
    stepSlides.forEach((slide) => {
      ['opacity', 'transform', 'pointer-events'].forEach((property) => slide.style.removeProperty(property));
    });
    siteHeader.classList.remove('header-hidden');
    heroBottomLeft.inert = false;

    if (naturalLayout()) {
      heroVisual.append(heroMorphCard);
    } else {
      foldAssembly.append(heroMorphCard);
      numCards = compactViewport.matches ? 6 : cards.length;
      buildArcLengthLUT();
      smoothScrollP = clamp(window.scrollY / Math.max(1, scrollExperience.offsetHeight - window.innerHeight), 0, 1);
      lastTime = performance.now();
      requestRender();
    }
  }

  compactViewport.addEventListener('change', syncLayout);
  reducedMotion.addEventListener('change', syncLayout);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (!document.hidden && !naturalLayout()) {
      lastTime = performance.now();
      requestRender();
    }
  });
  syncLayout();
  document.fonts?.ready.then(() => {
    if (!naturalLayout()) {
      buildArcLengthLUT();
      requestRender();
    }
  });

  if (badgeWrapper && badgeSvg) {
    badgeWrapper.addEventListener('mouseenter', () => {
      badgeSvg.style.animationDuration = '5s';
    });
    badgeWrapper.addEventListener('mouseleave', () => {
      badgeSvg.style.animationDuration = '20s';
    });
  }

  // Accessible anchors for reduced motion; timeline destinations for animated layouts.
  const destinations = {
    '#colecao': { element: sec2Stage3D, progress: 0.34 },
    '#ritual': { element: sec3ProcessLayer, progress: 0.62 },
    '#resultados': { element: cardItem3, progress: 0.50 },
    '#maison': { element: sec4CtaLayer, progress: 1 },
    '#comprar': { element: sec4CtaLayer, progress: 1 },
    '#': { element: scrollExperience, progress: 0 }
  };
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const destination = destinations[link.getAttribute('href')];
      if (!destination) return;
      event.preventDefault();
      closeMenu();
      const behavior = reducedMotion.matches ? 'instant' : 'smooth';
      if (naturalLayout()) {
        if (destination.element === cardItem3) {
          foldAssembly.scrollTo({ left: cardItem3.offsetLeft - 24, behavior });
        }
        const target = destination.element === cardItem3 ? sec2Stage3D : destination.element;
        const top = target.getBoundingClientRect().top + window.scrollY - siteHeader.offsetHeight - 20;
        window.scrollTo({ top: Math.max(0, top), behavior });
      } else {
        const maxScroll = Math.max(1, scrollExperience.offsetHeight - window.innerHeight);
        const progress = link.getAttribute('href') === '#resultados' && compactViewport.matches ? 0.46 : destination.progress;
        window.scrollTo({ top: maxScroll * progress, behavior });
      }
    });
  });
});
