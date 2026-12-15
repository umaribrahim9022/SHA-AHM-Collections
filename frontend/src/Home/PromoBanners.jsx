import React from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';

const PromoBanners = () => {
  return (
    <section className="py-12 w-full px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-2 gap-6">

      <div className="bg-linear-to-r from-red-500 to-orange-500 rounded-3xl p-6 sm:p-8 text-white flex flex-col justify-between min-h-55">
        <div>
          <span className="text-[10px] uppercase tracking-widest bg-white/20 px-2.5 py-1 rounded-full font-bold">
            Bridal &amp; Party Wear
          </span>
          <h3 className="text-2xl font-bold mt-3" style={{ fontFamily: "'Playfair Display', serif" }}>
            Dress for your special day
          </h3>
          <p className="text-xs text-white/80 mt-2 max-w-xs">
            Bridal dresses and party wear, available to view at our Liberty 2 Mall shop.
          </p>
        </div>
        <a href="#categories" className="self-start mt-6 px-4 py-2 bg-white text-orange-600 rounded-xl text-xs font-bold hover:bg-gray-100 transition-colors flex items-center gap-2">
          Shop Collection <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="bg-black rounded-3xl p-6 sm:p-8 text-white flex flex-col justify-between min-h-55">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-orange-400 font-bold">
            Order on WhatsApp
          </span>
          <h3 className="text-2xl font-bold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            0337-1527111
          </h3>
          <p className="text-xs text-gray-400 mt-2">Bridal · Party Wear · Embroidery · Casual</p>
        </div>
        <a
          href="https://wa.me/923371527111"
          target="_blank"
          rel="noreferrer"
          className="self-start mt-6 px-4 py-2 bg-white text-black rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors flex items-center gap-2"
        >
          <MessageCircle className="w-3.5 h-3.5 text-green-600" /> Chat Now
        </a>
      </div>

    </section>
  );
};

export default PromoBanners;
