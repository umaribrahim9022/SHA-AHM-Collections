import React from 'react';
import { Truck, ShieldCheck, RefreshCw, Headphones } from 'lucide-react';

const features = [
  { icon: Truck, title: 'Delivery Across Pakistan', desc: 'Order online or via WhatsApp' },
  { icon: ShieldCheck, title: 'Quality Assured', desc: 'Carefully selected collections' },
  { icon: RefreshCw, title: 'No Return Policy', desc: 'Please check before purchase' },
  { icon: Headphones, title: 'WhatsApp Support', desc: '0337-1527111' },
];

const FeatureBar = () => {
  return (
    <div className="border-y border-gray-100 bg-white py-6 sm:py-8">
      <div className="w-full px-4 sm:px-6 lg:px-10 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {features.map((feat, i) => {
          const Icon = feat.icon;
          return (
            <div key={i} className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-800 shrink-0">
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-[11px] sm:text-xs font-bold text-gray-900 leading-tight">{feat.title}</h4>
                <p className="text-[10px] sm:text-[11px] text-gray-400 truncate">{feat.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FeatureBar;