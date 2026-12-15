import React from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';

const PromoBanners = () => {
  return (
    <section className="py-12 w-full px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-2 gap-6">

      <div className="group relative overflow-hidden bg-linear-to-r from-red-500 to-orange-500 rounded-3xl p-6 sm:p-8 text-white flex flex-col justify-between min-h-55 border border-white/15 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-orange-500/25">
        <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/15 blur-2xl transition-transform duration-700 group-hover:scale-125" />
        <div className="relative z-10">
          <span className="text-[10px] uppercase tracking-widest bg-white/20 backdrop-blur-xs px-2.5 py-1 rounded-full font-bold">
            Bridal &amp; Party Wear
          </span>
          <h3 className="text-2xl font-bold mt-3" style={{ fontFamily: "'Playfair Display', serif" }}>
            Dress for your special day
          </h3>
          <p className="text-xs text-white/85 mt-2 max-w-xs">
            Bridal dresses and party wear, available to view at our Liberty 2 Mall shop.
          </p>
        </div>
        <a
          href="#categories"
          className="group/btn relative z-10 self-start mt-6 px-4 py-2 bg-white text-orange-600 rounded-xl text-xs font-bold hover:bg-gray-100 hover:scale-105 hover:shadow-lg active:scale-95 transition-all duration-300 flex items-center gap-2"
        >
          Shop Collection <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/btn:translate-x-1" />
        </a>
      </div>

      <div className="group relative overflow-hidden bg-gradient-to-br from-[#2b0f1b] via-[#1c0911] to-[#12060b] rounded-3xl p-6 sm:p-8 text-white flex flex-col justify-between min-h-55 border border-[#9e8289]/25 hover:border-[#d4af37]/65 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-[#d4af37]/20">
        <div className="pointer-events-none absolute -bottom-14 -right-14 w-52 h-52 rounded-full bg-[#d4af37]/15 blur-3xl transition-transform duration-700 group-hover:scale-125" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest text-[#d4af37] font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Order on WhatsApp
          </span>
          <h3 className="text-2xl font-bold mt-2 text-[#f5ebe0]" style={{ fontFamily: "'Playfair Display', serif" }}>
            0337-1527111
          </h3>
          <p className="text-xs text-[#9e8289] mt-2">Bridal · Party Wear · Embroidery · Casual</p>
        </div>
        <a
          href="https://wa.me/923371527111"
          target="_blank"
          rel="noreferrer"
          className="relative z-10 self-start mt-6 px-4 py-2 bg-[#f5ebe0] text-[#12060b] rounded-xl text-xs font-bold hover:bg-[#d4af37] hover:text-[#12060b] hover:scale-105 hover:shadow-lg hover:shadow-[#d4af37]/30 active:scale-95 transition-all duration-300 flex items-center gap-2"
        >
          <MessageCircle className="w-3.5 h-3.5 text-green-600 transition-transform duration-300 group-hover:scale-110" /> Chat Now
        </a>
      </div>

    </section>
  );
};

export default PromoBanners;
