import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_BASE } from '../utils/apiClient';
import { Mail, ShieldCheck, X, MessageCircle, MapPin, Globe, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const INFO_CONTENT = {
  shipping: {
    title: 'Shipping Policy',
    body: [
      'Delivery across Pakistan within 2 to 4 working days.',
      'Cash on Delivery (COD) is available nationwide — pay the courier rider at your doorstep.',
      'For urgent or custom bridal/party wear orders, contact us on WhatsApp at 0337-1527111.',
    ],
  },
  returns: {
    title: 'No Return Policy',
    body: [
      'Sha Ahm Collections follows a strict No Return & No Exchange policy once an order is delivered.',
      'Please inspect your package carefully at the time of delivery and confirm your size/design before placing an order.',
      'For sizing guidance before ordering, message us on WhatsApp: 0337-1527111.',
    ],
  },
  faqs: {
    title: 'Frequently Asked Questions',
    body: [
      'Q: How can I place an order? — Add items to your cart and checkout directly via Cash on Delivery (COD), or message us on WhatsApp (0337-1527111).',
      'Q: Where is your physical store? — Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi.',
      'Q: How long does delivery take? — Usually 2 to 4 working days across Pakistan.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Your name, email, phone number, and delivery address are used strictly to process and deliver your orders.',
      'We never sell or share your personal details with third parties outside of delivery fulfillment.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    body: [
      'All prices are listed in Pakistani Rupees (PKR).',
      'Orders are confirmed via email or WhatsApp prior to dispatch. Sha Ahm Collections reserves the right to cancel unverified orders.',
    ],
  },
  cookies: {
    title: 'Cookie Preferences',
    body: [
      'We use essential cookies and local storage solely to keep you signed in, save your cart/wishlist items, and remember your Dark/Light mode preference.',
    ],
  },
};

const Footer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [activeInfoKey, setActiveInfoKey] = useState(null);

  useEffect(() => {
    if (!activeInfoKey) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setActiveInfoKey(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeInfoKey]);

  const scrollToSection = (sectionId) => {
    const scroll = () => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(scroll, 250);
    } else {
      scroll();
    }
  };

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setIsSubscribing(true);
    try {
      const backendUrl = API_BASE;
      const res = await axios.post(`${backendUrl}/newsletter/subscribe`, { email });
      if (res.data?.success) {
        toast.success(res.data.message || 'Subscribed! Check your email for confirmation.');
        setNewsletterEmail('');
      } else {
        toast.error(res.data?.message || 'Subscription failed.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to subscribe. Please try again.');
    } finally {
      setIsSubscribing(false);
    }
  };

  const activeInfo = activeInfoKey ? INFO_CONTENT[activeInfoKey] : null;

  return (
    <footer className="bg-white border-t border-gray-100 pt-12 sm:pt-16 pb-8 w-full overflow-x-clip">
      {/* Top Value Badges Bar */}
      <div className="w-full px-4 sm:px-6 lg:px-10 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 pb-10 sm:pb-12 border-b border-gray-100 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-5 h-5 text-orange-500 shrink-0" />
          <div className="min-w-0">
            <p className="font-bold">Premium Quality</p>
            <p className="text-gray-400 text-[10px]">Elegant, quality fabrics</p>
          </div>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-5 h-5 text-orange-500 shrink-0" />
          <div className="min-w-0">
            <p className="font-bold">Fast Delivery</p>
            <p className="text-gray-400 text-[10px]">Delivery across Pakistan</p>
          </div>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-5 h-5 text-orange-500 shrink-0" />
          <div className="min-w-0">
            <p className="font-bold">Secure Checkout</p>
            <p className="text-gray-400 text-[10px]">Your data is protected</p>
          </div>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-5 h-5 text-orange-500 shrink-0" />
          <div className="min-w-0">
            <p className="font-bold">Customer Satisfaction</p>
            <p className="text-gray-400 text-[10px]">100% satisfaction guarantee</p>
          </div>
        </div>
      </div>

      {/* Main Footer Column Grid */}
      <div className="w-full px-4 sm:px-6 lg:px-10 py-12 grid grid-cols-1 md:grid-cols-5 gap-8">
        
        {/* Brand Section */}
        <div className="md:col-span-2 space-y-4">
          <div className="flex items-center gap-3">
            <img src="/logo.webp" alt="Sha Ahm Collections" className="h-16 w-16 rounded-full object-cover" />
            <div>
              <p className="text-xl font-bold text-gray-900" style={{fontFamily:"'Playfair Display', serif"}}>Sha Ahm</p>
              <p className="text-xs italic text-red-500">Collections</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 max-w-sm leading-relaxed">
            Ladies Fashion Destination. Bridal, Party Wear, Embroidery &amp; Casual Dresses.
          </p>
          <ul className="space-y-2 text-xs text-gray-600 pt-1">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi</span>
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 32 32" aria-hidden="true">
                <circle cx="16" cy="16" r="16" fill="#25D366" />
                <path fill="#FFFFFF" d="M23.5 8.5A10.4 10.4 0 0 0 7.1 21.1L5.6 26.4l5.5-1.4a10.4 10.4 0 0 0 12.4-16.5Zm-7.5 16a8.6 8.6 0 0 1-4.4-1.2l-.3-.2-3.3.9.9-3.2-.2-.3a8.6 8.6 0 1 1 7.3 4Zm4.7-6.4c-.3-.1-1.5-.8-1.8-.8-.2-.1-.4-.1-.6.1-.2.3-.7.8-.8 1-.2.2-.3.2-.6.1-.3-.1-1.1-.4-2.1-1.3-.8-.7-1.3-1.6-1.5-1.8-.2-.3 0-.4.1-.6l.4-.5c.1-.1.2-.3.3-.4.1-.2 0-.3 0-.5 0-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3s1 2.7 1.1 2.9c.1.2 2 3 4.8 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3Z" />
              </svg>
              <a href="https://wa.me/923371527111" target="_blank" rel="noreferrer" className="hover:text-orange-500 font-medium">
                0337-1527111
              </a>
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <rect width="24" height="24" rx="6" fill="#111111" />
                <path fill="#25F4EE" d="M16.6 8.2a3.7 3.7 0 0 1-2.2-2.6h-.7v8.7a2.3 2.3 0 1 1-1.6-2.2V9.7a4.6 4.6 0 1 0 3.9 4.5V9.8a5.8 5.8 0 0 0 3.3 1V8.6a3.7 3.7 0 0 1-2.7-.4Z" />
                <path fill="#FE2C55" d="M17.2 8.7a3.7 3.7 0 0 1-2.2-2.6h-1.2v8.7a2.3 2.3 0 1 1-1.6-2.2v-2.4a4.6 4.6 0 1 0 3.9 4.5v-4.4a5.8 5.8 0 0 0 3.3 1V9.1a3.7 3.7 0 0 1-2.2-.4Z" />
                <path fill="#FFFFFF" d="M16.9 8.5a3.7 3.7 0 0 1-2.2-2.6h-1v8.7a2.3 2.3 0 1 1-1.6-2.2v-2.3a4.6 4.6 0 1 0 3.9 4.5v-4.4a5.8 5.8 0 0 0 3.3 1V8.9a3.7 3.7 0 0 1-2.4-.4Z" />
              </svg>
              <span>
                <a href="https://www.tiktok.com/@sha_ahm" target="_blank" rel="noreferrer" className="hover:text-orange-500">sha_ahm</a> ·{' '}
                <a href="https://www.tiktok.com/@sha.ahm3" target="_blank" rel="noreferrer" className="hover:text-orange-500">sha.ahm3</a>
              </span>
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <defs>
                  <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#F58529" />
                    <stop offset="50%" stopColor="#DD2A7B" />
                    <stop offset="100%" stopColor="#8134AF" />
                  </linearGradient>
                </defs>
                <rect width="24" height="24" rx="6" fill="url(#ig-grad)" />
                <rect x="6" y="6" width="12" height="12" rx="3.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
                <circle cx="12" cy="12" r="2.8" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
                <circle cx="15.8" cy="8.2" r="0.9" fill="#FFFFFF" />
              </svg>
              <a href="https://www.instagram.com/sha_ahmofficial" target="_blank" rel="noreferrer" className="hover:text-orange-500">
                sha_ahmofficial
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-orange-500 shrink-0" />
              <a href="https://www.shaahm.store" target="_blank" rel="noreferrer" className="hover:text-orange-500">
                www.shaahm.store
              </a>
            </li>
          </ul>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="text-xs font-bold uppercase text-gray-900 mb-4">Shop</h4>
          <ul className="space-y-2.5 text-xs text-gray-500">
            <li><button type="button" onClick={() => scrollToSection('categories')} className="hover:text-orange-500 transition-colors cursor-pointer">All Products</button></li>
            <li><button type="button" onClick={() => scrollToSection('new-arrivals')} className="hover:text-orange-500 transition-colors cursor-pointer">New Arrivals</button></li>
            <li><button type="button" onClick={() => scrollToSection('trending')} className="hover:text-orange-500 transition-colors cursor-pointer">Best Sellers</button></li>
            <li><button type="button" onClick={() => scrollToSection('huge-discounts')} className="hover:text-orange-500 transition-colors cursor-pointer">Discount Deals</button></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase text-gray-900 mb-4">Customer Support</h4>
          <ul className="space-y-2.5 text-xs text-gray-500">
            <li><button type="button" onClick={() => navigate('/track-order')} className="hover:text-orange-500 transition-colors cursor-pointer font-semibold text-orange-600">Track Your Order</button></li>
            <li><button type="button" onClick={() => setActiveInfoKey('shipping')} className="hover:text-orange-500 transition-colors cursor-pointer">Shipping Policy</button></li>
            <li><button type="button" onClick={() => setActiveInfoKey('returns')} className="hover:text-orange-500 transition-colors cursor-pointer">No Return Policy</button></li>
            <li><button type="button" onClick={() => setActiveInfoKey('faqs')} className="hover:text-orange-500 transition-colors cursor-pointer">FAQs</button></li>
          </ul>
        </div>

        {/* Newsletter Signup */}
        <div>
          <h4 className="text-xs font-bold uppercase text-gray-900 mb-4">Newsletter</h4>
          <p className="text-xs text-gray-400 mb-3">Subscribe to get special discounts and updates.</p>
          <form onSubmit={handleNewsletterSubmit} className="flex gap-1">
            <input
              type="email"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Your email"
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs w-full outline-none focus:border-orange-500"
            />
            <button type="submit" disabled={isSubscribing} aria-label="Subscribe to newsletter" className="bg-black text-white px-3 py-2 rounded-xl text-xs font-bold hover:bg-orange-500 transition-colors cursor-pointer disabled:opacity-60">
              {isSubscribing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            </button>
          </form>
        </div>

      </div>

      {/* Footer Bottom Bar */}
      <div className="w-full px-4 sm:px-6 lg:px-10 pt-6 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] text-gray-400 text-center sm:text-left">
        <p>© 2026 Sha Ahm Collections. All rights reserved.</p>
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          <button type="button" onClick={() => setActiveInfoKey('privacy')} className="hover:text-orange-500 transition-colors cursor-pointer">Privacy Policy</button>
          <button type="button" onClick={() => setActiveInfoKey('terms')} className="hover:text-orange-500 transition-colors cursor-pointer">Terms of Service</button>
          <button type="button" onClick={() => setActiveInfoKey('cookies')} className="hover:text-orange-500 transition-colors cursor-pointer">Cookie Preferences</button>
        </div>
      </div>

      {/* Info / Policy Modal */}
      {activeInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveInfoKey(null)}
        >
          <div
            className="bg-white border border-gray-200 rounded-2xl max-w-md w-full max-h-[85dvh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">{activeInfo.title}</h3>
              <button
                type="button"
                aria-label="Close policy dialog"
                onClick={() => setActiveInfoKey(null)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-gray-600 leading-relaxed">
              {activeInfo.body.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            <div className="pt-2 flex items-center justify-end gap-2">
              <a
                href="https://wa.me/923371527111"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Support
              </a>
              <button
                type="button"
                onClick={() => setActiveInfoKey(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;