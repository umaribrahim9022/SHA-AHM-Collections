import React from 'react';

const MARQUEE_ITEMS = [
  'Bridal Lehenga',
  'Ready-to-Wear Pret',
  'Party Wear Maxi',
  'Gharara & Sharara',
  'Hand Embroidery',
  'Stitched Casual Suits',
  'Luxury Chiffon & Velvet',
  'Festive Formal Wear',
  'Nationwide COD',
];

const FashionMarquee = () => {
  const track = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <section
      aria-label="Sha Ahm Collections highlights"
      className="w-full overflow-hidden marquee-container bg-[#fbf5ef] dark:bg-[#230912] border-y border-orange-200/70 dark:border-[#4a1a2a] py-3.5 select-none"
    >
      <div className="animate-marquee-rtl items-center">
        {track.map((label, idx) => (
          <div
            key={`${label}-${idx}`}
            className="flex items-center shrink-0"
          >
            <span
              className="px-7 sm:px-9 text-sm sm:text-[15px] italic tracking-wide text-[#5c3d2e] dark:text-[#d8c8be] whitespace-nowrap"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              {label}
            </span>
            <span
              aria-hidden="true"
              className="text-[10px] text-orange-400/70 dark:text-[#e0a458]/60"
            >
              ✦
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default FashionMarquee;

