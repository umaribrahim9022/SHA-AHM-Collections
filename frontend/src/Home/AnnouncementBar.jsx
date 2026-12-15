import React from 'react'
import {  Truck, Tag, Zap } from 'lucide-react';

export const AnnouncementBar = () => {
  const items = (
    <div className="flex items-center gap-10 pr-10 shrink-0">
      <span className="flex items-center gap-1.5">
        <Truck className="w-3.5 h-3.5 text-orange-500" />
        <span>Bridal &amp; Party Wear · Embroidery · Casual</span>
      </span>
      <span className="flex items-center gap-1 text-gray-300">
        <Tag className="w-3 h-3 text-orange-400" /> WhatsApp: 0337-1527111
      </span>
      <span className="flex items-center gap-1 text-orange-400 font-semibold">
        <Zap className="w-3 h-3 fill-orange-400" /> Visit us: Liberty 2 Mall, Murree Road, Rawalpindi
      </span>
    </div>
  );

  return (
    <div className="bg-black text-white text-[11px] py-2 overflow-hidden font-medium tracking-wide marquee-container">
      <div className="animate-marquee-rtl">
        {items}
        {items}
        {items}
        {items}
      </div>
    </div>
  );
}
