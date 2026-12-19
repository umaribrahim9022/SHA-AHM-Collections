import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';

const LAYERS = [
  {
    id: 'choli',
    num: '01',
    eyebrow: 'Layer One',
    title: 'The Choli',
    subtitle: 'Ornate embroidery & detailed zardozi work',
    min: 0.06,
    max: 0.40,
    jumpTo: 0.24,
  },
  {
    id: 'skirt',
    num: '02',
    eyebrow: 'Layer Two',
    title: 'The Lehenga Skirt',
    subtitle: 'Grand flare & intricate craftsmanship',
    min: 0.40,
    max: 0.72,
    jumpTo: 0.58,
  },
  {
    id: 'dupatta',
    num: '03',
    eyebrow: 'Layer Three',
    title: 'The Dupatta',
    subtitle: 'Silken elegance & golden borders — complete bridal set',
    min: 0.72,
    max: 1.01,
    jumpTo: 0.94,
  },
];

// Pure transparent PNG layers — zero clip-path needed
const CHOLI_IMG = '/showcase/layer-choli.webp';
const SKIRT_IMG = '/showcase/layer-skirt.webp';
const COMPLETE_IMG = '/showcase/complete.webp';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOut = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
const rangeP = (p, start, end) => clamp01((p - start) / (end - start));

const BridalScrollShowcase = () => {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const targetRef = useRef(0);
  const smoothRef = useRef(0);
  const rafRef = useRef(null);

  const [progress, setProgress] = useState(0);
  const [animTime, setAnimTime] = useState(0);

  // Smooth scroll progress tracker + continuous 60fps 3D runway motion
  useEffect(() => {
    const onScroll = () => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const scrollable = section.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;
      targetRef.current = clamp01(-rect.top / scrollable);
    };

    let lastNow = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      const diff = targetRef.current - smoothRef.current;
      if (Math.abs(diff) > 0.0004) {
        smoothRef.current += diff * 0.12;
        setProgress(smoothRef.current);
      }

      // Only advance continuous 3D motion while section is near viewport
      const section = sectionRef.current;
      if (section) {
        const rect = section.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          setAnimTime((prev) => prev + dt);
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Pure HTML5 Canvas: drifting light-brown cinematic smoke plumes + golden dust particles
  // Disabled on mobile viewports & reduced-motion devices to keep scrolling butter-smooth
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof window !== 'undefined') {
      const isMobile = window.innerWidth < 768;
      const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (isMobile || prefersReduced) return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = null;
    let isVisible = false;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const observer =
      typeof IntersectionObserver !== 'undefined' && sectionRef.current
        ? new IntersectionObserver(
            (entries) => {
              isVisible = Boolean(entries[0]?.isIntersecting);
            },
            { threshold: 0 }
          )
        : null;
    if (observer && sectionRef.current) observer.observe(sectionRef.current);

    const handleResize = () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    // Billowing light warm-brown smoke clouds
    const smokeClouds = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 29 + 10) % 100) / 100 * width,
      y: height * (0.42 + (i % 5) * 0.14),
      radius: 150 + (i % 4) * 75,
      vx: (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 3) * 0.08),
      vy: -(0.08 + (i % 4) * 0.05),
      phase: i * 1.1,
      alpha: 0.08 + (i % 3) * 0.035,
    }));

    // Floating golden dust motes
    const particles = Array.from({ length: 38 }, (_, i) => ({
      x: (((i * 73) % 100) / 100) * width,
      y: (((i * 37) % 100) / 100) * height,
      r: 0.9 + (i % 4) * 0.5,
      vy: 0.16 + (i % 5) * 0.08,
      drift: (i % 7) * 0.35,
      alpha: 0.24 + (i % 5) * 0.12,
    }));

    let t = 0;
    const draw = () => {
      if (observer && !isVisible) {
        animId = requestAnimationFrame(draw);
        return;
      }
      t += 0.01;
      ctx.clearRect(0, 0, width, height);

      // 1. Light warm-brown billowing smoke clouds
      for (const s of smokeClouds) {
        s.x += s.vx + Math.sin(t + s.phase) * 0.22;
        s.y += s.vy;
        if (s.y < -s.radius) {
          s.y = height + s.radius * 0.6;
          s.x = ((s.x + width * 0.25) % (width + s.radius)) - s.radius * 0.25;
        }
        if (s.x < -s.radius) s.x = width + s.radius;
        if (s.x > width + s.radius) s.x = -s.radius;

        const pulse = s.alpha * (0.8 + 0.2 * Math.sin(t * 0.9 + s.phase));
        const grad = ctx.createRadialGradient(s.x, s.y, s.radius * 0.08, s.x, s.y, s.radius);
        grad.addColorStop(0, `rgba(184, 140, 98, ${pulse.toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(146, 102, 68, ${(pulse * 0.55).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(120, 82, 54, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Golden dust particles
      for (const p of particles) {
        p.y -= p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = (p.x + width * 0.37) % width;
        }
        const px = p.x + Math.sin(t + p.drift) * 14;
        const glow = p.alpha * (0.65 + 0.35 * Math.sin(t * 2 + p.drift));
        ctx.beginPath();
        ctx.arc(px, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 164, 88, ${glow.toFixed(3)})`;
        ctx.fill();
      }

      animId = requestAnimationFrame(draw);
    };
    animId = requestAnimationFrame(draw);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', handleResize);
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  const scrollToProgress = (targetP) => {
    const section = sectionRef.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const scrollable = section.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: top + scrollable * targetP,
      behavior: 'smooth',
    });
  };

  // Smooth unified timeline:
  // Phase 1 (0.05 -> 0.36): Choli enters center stage alone
  const choliIn = easeOutCubic(rangeP(progress, 0.05, 0.22));
  // Phase 2 (0.36 -> 0.64): Choli glides into exact bodice position (scale 0.532, Y -19.3%) while Skirt rises underneath
  const skirtIn = easeInOut(rangeP(progress, 0.36, 0.62));
  // Phase 3 (0.70 -> 0.88): Complete Set with Dupatta crossfades seamlessly over exact same silhouette
  const completeIn = easeInOut(rangeP(progress, 0.70, 0.88));
  const completeZoom = easeOutCubic(rangeP(progress, 0.72, 1.0));

  // Continuous 3D runway sway & gentle levitation
  const idleRotateY = Math.sin(animTime * 1.05) * 15;
  const idleRotateX = Math.cos(animTime * 0.85) * 2.5;
  const idleFloatY = Math.sin(animTime * 1.5) * 6;
  const ringSpinDeg = (animTime * 22) % 360;

  // Choli transforms: 3D spin entrance -> glides to exact bodice position above Skirt
  const choliScale = (0.86 + 0.08 * choliIn) * (1 - skirtIn) + 0.532 * skirtIn;
  const choliTranslateY = (1 - choliIn) * 8 - 19.3 * skirtIn; // %
  const choliEntrySpinY = (1 - choliIn) * -36;

  // Skirt rises from below with graceful 3D whirl into exact 0% alignment
  const skirtOffsetY = (1 - skirtIn) * 140; // px
  const skirtRotX = (1 - skirtIn) * 16;
  const skirtEntrySpinY = (1 - skirtIn) * 38;

  // Complete Bridal Set enters with a regal 3D turn
  const completeEntrySpinY = (1 - completeIn) * -26;
  const stageScale = 1 + 0.03 * completeZoom;

  const activeLayer =
    LAYERS.find((l) => progress >= l.min && progress < l.max) || null;
  const showScrollPrompt = progress < 0.06;

  return (
    <section
      ref={sectionRef}
      aria-label="Bridal craftsmanship scroll showcase"
      className="relative w-full h-[260vh] sm:h-[340vh] overflow-x-clip bg-[#f7ece4]"
    >
      {/* Sticky Full-Viewport Studio Stage */}
      <div className="sticky top-0 h-[100dvh] sm:h-screen w-full overflow-hidden bg-gradient-to-b from-[#f7ece4] via-[#f1ddd2] to-[#f7ece4] flex items-center justify-center">
        {/* Seamless top blend from Hero */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 z-20 bg-gradient-to-b from-[#f7ece4] to-transparent" />
        {/* Seamless bottom blend into next sections */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 z-20 bg-gradient-to-t from-[#f7ece4] to-transparent" />
        {/* Soft Warm Light-Brown Ambient Smoke Glow Behind Dress */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] blur-3xl"
          style={{
            opacity: 0.42 + progress * 0.22,
            background:
              'radial-gradient(ellipse 68% 60% at 50% 78%, rgba(186, 138, 94, 0.42) 0%, rgba(142, 98, 64, 0.22) 48%, transparent 78%)',
          }}
        />

        {/* Animated Light-Brown Smoke + Golden Dust Canvas (behind dress) */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-10"
        />

        {/* Unified 3-Layer Bridal Assembly Stage (Pure Transparent PNGs + 3D Runway Rotation) */}
        <div
          className="relative z-20 w-[260px] max-w-[85vw] sm:w-[410px] md:w-[480px] h-[380px] max-h-[60dvh] sm:max-h-none sm:h-[570px] md:h-[650px] flex items-center justify-center pointer-events-none select-none"
          style={{ perspective: '1200px' }}
        >
          {/* Subtle 3D Rotating Golden Podium Halo Ring */}
          <div
            className="pointer-events-none absolute bottom-10 w-[210px] sm:w-[360px] h-[210px] sm:h-[360px] rounded-full border border-dashed border-[#c98838]/30 dark:border-[#e0a458]/25"
            style={{
              opacity: choliIn * 0.85,
              transform: `rotateX(75deg) rotateZ(${ringSpinDeg.toFixed(1)}deg)`,
            }}
          />

          <div
            className="relative w-full h-full will-change-transform"
            style={{
              transformStyle: 'preserve-3d',
              transform: `translate3d(0, ${idleFloatY.toFixed(2)}px, 0) scale(${stageScale.toFixed(3)}) rotateY(${idleRotateY.toFixed(2)}deg) rotateX(${idleRotateX.toFixed(2)}deg)`,
            }}
          >
            {/* Layer 1: Choli (stays seamlessly in place above Skirt in Layer 2) */}
            <img
              src={CHOLI_IMG}
              alt="Layer One - The Choli"
              loading="lazy"
              decoding="async"
              style={{
                opacity: choliIn * (1 - completeIn),
                zIndex: 20,
                transform: `translate3d(0, ${choliTranslateY.toFixed(2)}%, 0) scale(${choliScale.toFixed(3)}) rotateY(${choliEntrySpinY.toFixed(2)}deg)`,
              }}
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
            />

            {/* Layer 2: Lehenga Skirt (rises smoothly with 3D whirl and aligns under Choli) */}
            <img
              src={SKIRT_IMG}
              alt="Layer Two - The Lehenga Skirt"
              loading="lazy"
              decoding="async"
              style={{
                opacity: skirtIn * (1 - completeIn),
                zIndex: 15,
                transformOrigin: '50% 45%',
                transform: `translate3d(0, ${skirtOffsetY.toFixed(1)}px, 0) rotateX(${skirtRotX.toFixed(2)}deg) rotateY(${skirtEntrySpinY.toFixed(2)}deg)`,
              }}
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
            />

            {/* Layer 3: Complete Bridal Set with Dupatta (pixel-aligned over Layer 1 + 2) */}
            <img
              src={COMPLETE_IMG}
              alt="Layer Three - Complete Bridal Set with Dupatta"
              loading="lazy"
              decoding="async"
              style={{
                opacity: completeIn,
                zIndex: 25,
                transform: `rotateY(${completeEntrySpinY.toFixed(2)}deg)`,
              }}
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
            />
          </div>
        </div>

        {/* Center "SCROLL DOWN TO PLAY" Prompt */}
        <button
          type="button"
          onClick={() => scrollToProgress(0.24)}
          className={`absolute z-30 flex flex-col items-center gap-3 text-center transition-all duration-500 cursor-pointer ${
            showScrollPrompt
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 -translate-y-4 pointer-events-none'
          }`}
        >
          <span className="w-11 h-11 rounded-full border border-[#e0a458]/50 bg-white/75 dark:bg-black/35 backdrop-blur-xs flex items-center justify-center text-[#c98838] dark:text-[#e0a458] animate-bounce">
            <ChevronDown className="w-5 h-5" />
          </span>
          <span className="text-xs sm:text-sm font-medium tracking-[0.32em] uppercase text-gray-800 dark:text-[#f7f1eb]/90">
            Scroll Down To Play
          </span>
        </button>

        {/* Right-Side Interactive Chapter Dots */}
        <div className="hidden sm:flex flex-col gap-3 absolute right-6 sm:right-10 top-1/2 -translate-y-1/2 z-30">
          {LAYERS.map((layer) => {
            const isActive = activeLayer?.id === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => scrollToProgress(layer.jumpTo)}
                aria-label={`Jump to ${layer.title}`}
                className="group flex items-center justify-end gap-2 cursor-pointer"
              >
                <span
                  className={`text-[10px] font-semibold tracking-widest uppercase transition-opacity ${
                    isActive
                      ? 'text-[#c98838] dark:text-[#e0a458] opacity-100'
                      : 'text-gray-400 dark:text-[#a89098] opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {layer.num}
                </span>
                <span
                  className={`rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-2.5 h-6 bg-[#c98838] dark:bg-[#e0a458]'
                      : 'w-2 h-2 bg-gray-400/50 dark:bg-white/25 group-hover:bg-[#e0a458]/70'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Bottom-Left Layer Story Overlay */}
        <div className="absolute bottom-16 sm:bottom-10 left-4 right-4 sm:right-auto sm:left-12 z-30 max-w-full sm:max-w-md pointer-events-none">
          <div
            className={`transition-all duration-500 ${
              activeLayer ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            {activeLayer && (
              <>
                <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#c98838] dark:text-[#e0a458] mb-1.5">
                  {activeLayer.eyebrow}
                </p>
                <h2
                  className="text-2xl sm:text-5xl font-normal text-gray-900 dark:text-[#f7f1eb] leading-tight"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  {activeLayer.title}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-[#c7b4ba] mt-2 leading-relaxed">
                  {activeLayer.subtitle}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Bottom-Right "SEE THE COLLECTION" CTA (cleared from Ask Sha Ahm button) */}
        <div className="absolute bottom-4 left-4 sm:left-auto sm:bottom-10 sm:right-48 z-30">
          <a
            href="#categories"
            className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-[0.2em] uppercase text-[#c98838] dark:text-[#e0a458] hover:text-gray-900 dark:hover:text-[#f7f1eb] transition-colors"
          >
            See The Collection <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Bottom Gold Scroll Progress Bar */}
        <div className="absolute bottom-0 inset-x-0 h-[2px] bg-gray-300/60 dark:bg-white/10 z-30">
          <div
            className="h-full bg-[#c98838] dark:bg-[#e0a458] transition-[width] duration-75"
            style={{ width: `${(progress * 100).toFixed(2)}%` }}
          />
        </div>
      </div>
    </section>
  );
};

export default BridalScrollShowcase;
