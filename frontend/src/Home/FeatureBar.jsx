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
    <div className="border-y border-gray-100 bg-white py-8">
      <div className="w-full px-4 sm:px-6 lg:px-10 grid grid-cols-2 md:grid-cols-4 gap-6">
        {features.map((feat, i) => {
          const Icon = feat.icon;
          return (
            <div key={i} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-800 shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">{feat.title}</h4>
                <p className="text-[11px] text-gray-400">{feat.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FeatureBar;