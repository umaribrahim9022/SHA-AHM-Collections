import { MessageCircle, MapPin, Wrench } from "lucide-react";

const MaintenancePage = () => {
  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-[#f7ece4] text-[#1c1817] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl bg-[#fffdfb] border border-[#e6d5c7] shadow-xl shadow-[#a67c52]/10 p-6 sm:p-10 text-center space-y-6">
        {/* Brand Logo & Wordmark */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#b88a44]/40 bg-[#f7ece4] shadow-sm flex items-center justify-center">
            <img
              src="/logo.webp"
              alt="Sha Ahm Collections"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="text-xs sm:text-sm font-extrabold tracking-[0.26em] uppercase text-[#a67c52]">
            Sha Ahm Collections
          </p>
        </div>

        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#f7ece4] border border-[#b88a44]/40 text-[#8b633c] text-xs font-bold uppercase tracking-wider">
          <Wrench className="w-3.5 h-3.5 text-[#b88a44]" />
          Website Under Maintenance
        </div>

        {/* Main Message */}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-black text-[#1c1817] leading-tight">
            We&apos;ll Be Back Shortly
          </h1>
          <p className="text-sm text-[#5c4e46] leading-relaxed">
            Our online store is temporarily under maintenance while we update our collections,
            stock, and shopping experience. Thank you for your patience!
          </p>
        </div>

        {/* WhatsApp Order Support */}
        <div className="space-y-3 pt-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8b633c]">
            For Orders &amp; Inquiries — Message Us on WhatsApp
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <a
              href="https://wa.me/923371527111"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold tracking-wide shadow-md shadow-emerald-600/20 transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              0337-1527111
            </a>
            <a
              href="https://wa.me/923361527111"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#1c1817] hover:bg-[#a67c52] text-white text-xs font-bold tracking-wide shadow-md transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              0336-1527111
            </a>
          </div>
        </div>

        {/* Showroom Footer */}
        <div className="pt-5 border-t border-[#efe2d7] flex items-start justify-center gap-2 text-[11px] sm:text-xs text-[#6e5f56]">
          <MapPin className="w-4 h-4 text-[#b88a44] shrink-0 mt-0.5" />
          <span>
            Shop LG-26, Liberty 2 Shopping Mall, Satellite Town, Murree Road, Rawalpindi
          </span>
        </div>
      </div>
    </div>
  );
};

export default MaintenancePage;
