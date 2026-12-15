import React, { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label, .cursor-pointer';

const CustomCursor = () => {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const posRef = useRef({ x: -100, y: -100 });
  const ringPosRef = useRef({ x: -100, y: -100 });
  const rafRef = useRef(null);

  const [enabled] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches
  );
  const [visible, setVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    document.documentElement.classList.add('custom-cursor-active');

    const handleMouseMove = (e) => {
      posRef.current.x = e.clientX;
      posRef.current.y = e.clientY;
      setVisible(true);

      const target = e.target;
      if (target && target.closest) {
        setIsHovering(Boolean(target.closest(INTERACTIVE_SELECTOR)));
      }
    };

    const handleMouseDown = () => setIsPressed(true);
    const handleMouseUp = () => setIsPressed(false);
    const handleMouseLeave = () => setVisible(false);
    const handleMouseEnter = () => setVisible(true);

    const animate = () => {
      const { x, y } = posRef.current;
      ringPosRef.current.x += (x - ringPosRef.current.x) * 0.18;
      ringPosRef.current.y += (y - ringPosRef.current.y) * 0.18;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPosRef.current.x.toFixed(2)}px, ${ringPosRef.current.y.toFixed(2)}px, 0) translate(-50%, -50%)`;
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      document.documentElement.classList.remove('custom-cursor-active');
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [enabled]);

  if (!enabled) return null;

  const ringScale = isPressed ? 0.8 : isHovering ? 1.4 : 1;
  const dotScale = isPressed ? 0.75 : isHovering ? 0.75 : 1;

  return (
    <>
      {/* Outer Trailing Terracotta/Gold Ring */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] will-change-transform"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 180ms ease',
        }}
      >
        <div
          className={`w-9 h-9 rounded-full border-[1.6px] border-[#d97757] dark:border-[#e0a458] transition-all duration-200 ease-out ${
            isHovering ? 'bg-[#d97757]/10 dark:bg-[#e0a458]/15' : 'bg-transparent'
          }`}
          style={{
            transform: `scale(${ringScale})`,
          }}
        />
      </div>

      {/* Inner Crisp Center Dot */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[9999] will-change-transform"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 150ms ease',
        }}
      >
        <div
          className="w-2.5 h-2.5 rounded-full bg-[#1e1a17] dark:bg-[#f7f1eb] transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${dotScale})`,
          }}
        />
      </div>
    </>
  );
};

export default CustomCursor;
