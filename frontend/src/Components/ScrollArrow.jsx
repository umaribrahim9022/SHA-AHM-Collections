import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

const ScrollArrow = () => {
  const [scrollProgress, setScrollProgress] = useState(0); // 0 to 1
  const [isScrolling, setIsScrolling] = useState(false);
  const [direction, setDirection] = useState('down'); // 'up' | 'down'
  const [hasOverflow, setHasOverflow] = useState(false);

  const lastYRef = useRef(0);
  const idleTimerRef = useRef(null);

  useEffect(() => {
    lastYRef.current = window.scrollY;

    const handleResizeOrScroll = (isScrollEvent = false) => {
      const y = window.scrollY;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      if (maxScroll < 120) {
        setHasOverflow(false);
        return;
      }

      setHasOverflow(true);
      setScrollProgress(Math.max(0, Math.min(1, y / maxScroll)));

      if (isScrollEvent) {
        const delta = y - lastYRef.current;
        if (Math.abs(delta) > 1) {
          setDirection(delta < 0 ? 'up' : 'down');
          setIsScrolling(true);
          if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
          idleTimerRef.current = setTimeout(() => {
            setIsScrolling(false);
          }, 380);
        }
      }

      lastYRef.current = y;
    };

    const onScroll = () => handleResizeOrScroll(true);
    const onResize = () => handleResizeOrScroll(false);

    handleResizeOrScroll(false);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  if (!hasOverflow) return null;

  const handleClick = () => {
    if (direction === 'up' || scrollProgress > 0.5) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'smooth',
      });
    }
  };

  // Track smoothly from below navbar (88px) to above bottom chat button (112px from bottom)
  const topPosition = `calc(88px + (100vh - 200px) * ${scrollProgress.toFixed(4)})`;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={direction === 'up' ? 'Scroll to top' : 'Scroll to bottom'}
      style={{ top: topPosition }}
      className="fixed right-2.5 sm:right-3.5 z-40 -translate-y-1/2 w-8 h-10 flex items-center justify-center text-[#cf4a1c] dark:text-[#e0a458] cursor-pointer select-none"
    >
      {/* Still / Idle State: Sleek Vertical Pill Line */}
      <span
        className={`absolute w-[4px] h-7 rounded-full bg-[#cf4a1c] dark:bg-[#e0a458] transition-all duration-200 ease-out ${
          isScrolling ? 'opacity-0 scale-y-50' : 'opacity-90 scale-y-100'
        }`}
      />

      {/* Active Scrolling State: Up / Down Arrow */}
      <ArrowUp
        strokeWidth={2.75}
        className={`w-6 h-6 transition-all duration-200 ease-out ${
          isScrolling ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        } ${direction === 'down' ? 'rotate-180' : 'rotate-0'}`}
      />
    </button>
  );
};

export default ScrollArrow;
