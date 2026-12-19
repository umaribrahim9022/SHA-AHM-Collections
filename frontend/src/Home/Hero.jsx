import React, { useState, useEffect, useRef } from 'react';

const HERO_DRESSES = [
  {
    src: '/hero/dress-3.webp',
    label: 'Royal Bridal Lehenga',
    tag: 'Bridal',
    bg: 'from-[#fdf2f4] via-[#fff9fa] to-[#f8e7ea] dark:from-[#4a1826] dark:via-[#2b0f18] dark:to-[#1a0b10]',
  },
  {
    src: '/hero/dress-5.webp',
    label: 'Emerald Velvet Embroidery',
    tag: 'Embroidery',
    bg: 'from-[#ecfdf5] via-[#f7fefb] to-[#dff5ec] dark:from-[#0d3b2e] dark:via-[#0a261e] dark:to-[#081713]',
  },
  {
    src: '/hero/dress-1.webp',
    label: 'Navy Casual Collection',
    tag: 'Casual',
    bg: 'from-[#eef2ff] via-[#f8faff] to-[#e2e8fb] dark:from-[#141a3a] dark:via-[#0f1329] dark:to-[#0a0d1c]',
  },
  {
    src: '/hero/dress-2.webp',
    label: 'Sage Party Wear Dress',
    tag: 'Party Wear',
    bg: 'from-[#fdf6ee] via-[#fffbf7] to-[#f6e8d7] dark:from-[#5a4332] dark:via-[#36261d] dark:to-[#1e1511]',
  },
];

const AUTO_SPIN_DEG_PER_SEC = 18;
const CARD_COUNT = HERO_DRESSES.length;
const STEP_DEG = 360 / CARD_COUNT;

const Hero = () => {
  const [rotation, setRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);
  const isDraggingRef = useRef(false);
  const isHoveredRef = useRef(false);
  const lastPointerXRef = useRef(0);
  const velocityRef = useRef(0);

  useEffect(() => {
    const step = (now) => {
      if (lastTimeRef.current !== null) {
        const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
        if (!isDraggingRef.current) {
          if (Math.abs(velocityRef.current) > 0.05) {
            setRotation((prev) => prev + velocityRef.current);
            velocityRef.current *= 0.94;
          } else if (!isHoveredRef.current) {
            velocityRef.current = 0;
            setRotation((prev) => prev - AUTO_SPIN_DEG_PER_SEC * dt);
          }
        }
      }
      lastTimeRef.current = now;
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerDown = (e) => {
    isDraggingRef.current = true;
    setIsDragging(true);
    lastPointerXRef.current = e.clientX;
    velocityRef.current = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerXRef.current;
    lastPointerXRef.current = e.clientX;
    const deltaDeg = dx * 0.45;
    velocityRef.current = deltaDeg;
    setRotation((prev) => prev + deltaDeg);
  };

  const handlePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  return (
    <section className="relative min-h-0 lg:min-h-[76vh] flex items-center bg-gradient-to-b from-[#f7ece4] via-[#fbf3ec] to-[#f4e4dc] py-8 sm:py-14 lg:py-20 overflow-hidden">
      {/* Subtle editorial ambient glow */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#a67c52]/12 blur-3xl animate-pulse-glow" />
      <div className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-[#c99a4e]/14 blur-3xl animate-pulse-glow" />

      <div className="relative w-full px-4 sm:px-8 lg:px-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

        {/* Left Hero Editorial Content */}
        <div className="lg:col-span-5 flex flex-col items-start gap-5 sm:gap-6 min-w-0">
          <h1
            className="animate-fade-up hero-title-3d block w-full text-4xl sm:text-5xl md:text-7xl font-bold text-gray-900 leading-[1.05] tracking-wide break-words"
            style={{ fontFamily: "'Cinzel', serif", animationDelay: '0ms' }}
          >
            Sha Ahm <br />
            <span className="hero-script-3d inline-block text-5xl sm:text-6xl md:text-8xl leading-[1.1] pr-2 sm:pr-3 -mt-2">
              Collections
            </span>
          </h1>

          <p
            className="animate-fade-up text-xl sm:text-3xl font-normal text-[#1c1817] leading-snug tracking-tight -mt-1 sm:-mt-2"
            style={{ fontFamily: "'Playfair Display', serif", animationDelay: '80ms' }}
          >
            Bridal &amp; party wear with{' '}
            <span className="italic text-[#a67c52]">
              quiet glamour.
            </span>
          </p>

          <p
            className="animate-fade-up text-sm sm:text-[15px] text-[#524440] max-w-md leading-relaxed"
            style={{ animationDelay: '160ms' }}
          >
            Sha Ahm Collections brings ready-to-wear bridal lehengas, ghararas,
            hand embroidery and casual stitched suits — crafted for your
            special day and every day.
          </p>

          <div
            className="animate-fade-up flex flex-wrap items-center gap-3 sm:gap-3.5 pt-1"
            style={{ animationDelay: '220ms' }}
          >
            <a
              href="#categories"
              className="px-5 sm:px-7 py-3 sm:py-3.5 rounded-full bg-[#1c1817] hover:bg-[#a67c52] text-[#fffdfb] font-semibold text-xs sm:text-[13px] shadow-lg shadow-[#a67c52]/20 hover:-translate-y-0.5 transition-all duration-300"
            >
              Shop the collection
            </a>
            <a
              href="https://wa.me/923371527111"
              target="_blank"
              rel="noreferrer"
              className="px-5 sm:px-7 py-3 sm:py-3.5 rounded-full bg-transparent border border-[#c99a4e]/45 text-[#1c1817] hover:bg-[#f2e4da] font-medium text-xs sm:text-[13px] hover:-translate-y-0.5 transition-all duration-300"
            >
              WhatsApp Us
            </a>
          </div>

          {/* 3-Column Editorial Metrics Row */}
          <div
            className="animate-fade-up grid grid-cols-3 gap-3 sm:gap-10 pt-4 sm:pt-6 mt-1 w-full max-w-md"
            style={{ animationDelay: '300ms' }}
          >
            <div>
              <p
                className="text-lg sm:text-2xl font-normal text-gray-900 dark:text-[#f7f1eb]"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                5+
              </p>
              <p className="text-[10px] sm:text-xs text-gray-500 dark:text-[#a89098] mt-1">
                signature categories
              </p>
            </div>
            <div>
              <p
                className="text-lg sm:text-2xl font-normal text-gray-900 dark:text-[#f7f1eb]"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                3-piece
              </p>
              <p className="text-[10px] sm:text-xs text-gray-500 dark:text-[#a89098] mt-1">
                shirt, dupatta, bottom
              </p>
            </div>
            <div>
              <p
                className="text-lg sm:text-2xl font-normal text-gray-900 dark:text-[#f7f1eb]"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                2–4 days
              </p>
              <p className="text-[10px] sm:text-xs text-gray-500 dark:text-[#a89098] mt-1">
                nationwide COD
              </p>
            </div>
          </div>
        </div>

        {/* Right: True 3D Cylinder Spin Carousel (Drag to Spin + Auto-Spin) */}
        <div className="lg:col-span-7 relative flex flex-col items-center justify-center py-2 sm:py-4 select-none overflow-hidden">
          {/* Ambient glow */}
          <div className="pointer-events-none absolute w-[240px] sm:w-[440px] h-[240px] sm:h-[440px] bg-gradient-to-tr from-red-500/20 via-orange-400/20 to-amber-300/15 rounded-full blur-3xl animate-pulse-glow" />

          {/* 3D Perspective Stage */}
          <div
            role="region"
            aria-label="3D spinning dress showcase"
            onMouseEnter={() => {
              isHoveredRef.current = true;
            }}
            onMouseLeave={() => {
              isHoveredRef.current = false;
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ perspective: '1100px', touchAction: 'pan-y' }}
            className={`relative w-full h-[285px] sm:h-[410px] overflow-hidden flex items-center justify-center ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* Rotating 3D Cylinder Ring */}
            <div
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateY(${rotation.toFixed(2)}deg)`,
              }}
              className="relative w-[144px] sm:w-[215px] h-[225px] sm:h-[325px] [--hero-z:125px] sm:[--hero-z:210px] will-change-transform"
            >
              {HERO_DRESSES.map((dress, idx) => {
                const cardAngle = idx * STEP_DEG;

                return (
                  <div
                    key={dress.src}
                    style={{
                      transform: `rotateY(${cardAngle}deg) translateZ(var(--hero-z))`,
                    }}
                    className={`group absolute inset-0 rounded-2xl overflow-hidden border border-orange-200/70 dark:border-white/15 bg-gradient-to-b ${dress.bg} shadow-[0_20px_45px_-14px_rgba(0,0,0,0.22)] dark:shadow-[0_22px_50px_-14px_rgba(0,0,0,0.65)] transition-[border-color,box-shadow] duration-300 hover:border-[#e0a458]/70 hover:shadow-[0_26px_60px_-10px_rgba(224,164,88,0.35)] flex flex-col`}
                  >
                    {/* Dress Image Area */}
                    <div className="relative flex-1 w-full flex items-center justify-center p-3 overflow-hidden">
                      <span className="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/85 dark:bg-black/45 text-orange-600 dark:text-[#f3d4a3] backdrop-blur-xs border border-orange-200/80 dark:border-white/10">
                        {dress.tag}
                      </span>
                      <img
                        src={dress.src}
                        alt={dress.label}
                        width={215}
                        height={280}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        fetchPriority={idx === 0 ? 'high' : 'low'}
                        decoding="async"
                        draggable={false}
                        className="h-full w-auto object-contain drop-shadow-2xl pointer-events-none transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    {/* Theme-Aware Caption Bar */}
                    <div className="w-full py-3 px-3 bg-[#fffdfb]/95 border-t border-[#e5d2c5] text-center">
                      <p
                        className="text-xs sm:text-sm font-medium text-gray-900 dark:text-[#f5efe8] truncate tracking-wide"
                        style={{ fontFamily: "'Playfair Display', serif" }}
                      >
                        {dress.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* Seamless bottom blend into BridalScrollShowcase (eliminates hard seam line) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#f7ece4]" />
    </section>
  );
};

export default Hero;
