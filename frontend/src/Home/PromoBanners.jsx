import React from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';

const PromoBanners = () => {
  return (
    <section className="py-8 sm:py-12 w-full px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">

      <div className="group relative overflow-hidden bg-linear-to-r from-[#a67c52] to-[#c49a6c] rounded-3xl p-5 sm:p-8 text-white flex flex-col justify-between min-h-55 border border-white/15 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-[#a67c52]/25">
        <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/15 blur-2xl transition-transform duration-700 group-hover:scale-125" />
        <div className="relative z-10">
          <span className="text-[10px] uppercase tracking-widest bg-white/20 backdrop-blur-xs px-2.5 py-1 rounded-full font-bold">
            Bridal &amp; Party Wear
          </span>
          <h3 className="text-xl sm:text-2xl font-bold mt-3 break-words" style={{ fontFamily: "'Playfair Display', serif" }}>
            Dress for your special day
          </h3>
          <p className="text-xs text-white/85 mt-2 max-w-xs">
            Bridal dresses and party wear, available to view at our Liberty 2 Mall shop.
          </p>
        </div>
        <a
          href="#categories"
          className="group/btn relative z-10 self-start mt-6 px-4 py-2 bg-[#fffdfb] text-[#8b623b] rounded-xl text-xs font-bold hover:bg-[#f7ece4] hover:scale-105 hover:shadow-lg active:scale-95 transition-all duration-300 flex items-center gap-2"
        >
          Shop Collection <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/btn:translate-x-1" />
        </a>
      </div>

      <div className="group relative overflow-hidden bg-gradient-to-br from-[#26201f] via-[#1c1817] to-[#141110] rounded-3xl p-5 sm:p-8 text-white flex flex-col justify-between min-h-55 border border-[#c99a4e]/35 hover:border-[#c99a4e]/75 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-[#c99a4e]/20">
        <div className="pointer-events-none absolute -bottom-14 -right-14 w-52 h-52 rounded-full bg-[#c99a4e]/15 blur-3xl transition-transform duration-700 group-hover:scale-125" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest text-[#d8b16a] font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Order on WhatsApp
          </span>
          <h3 className="text-xl sm:text-2xl font-bold mt-2 text-[#f7ece4] break-words" style={{ fontFamily: "'Playfair Display', serif" }}>
            0337-1527111
          </h3>
          <p className="text-xs text-[#c7b8b2] mt-2">Bridal · Party Wear · Embroidery · Casual</p>
        </div>
        <a
          href="https://wa.me/923371527111"
          target="_blank"
          rel="noreferrer"
          className="relative z-10 self-start mt-6 px-4 py-2 bg-[#f7ece4] text-[#1c1817] rounded-xl text-xs font-bold hover:bg-[#a67c52] hover:text-white hover:scale-105 hover:shadow-lg hover:shadow-[#a67c52]/30 active:scale-95 transition-all duration-300 flex items-center gap-2"
        >
          <MessageCircle className="w-3.5 h-3.5 text-green-600 transition-transform duration-300 group-hover:scale-110" /> Chat Now
        </a>
      </div>

    </section>
  );
};

export default PromoBanners;
