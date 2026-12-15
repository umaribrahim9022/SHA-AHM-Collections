const META_PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID?.trim();
const GA4_ID = import.meta.env.VITE_GA4_ID?.trim();

let initialized = false;

export const initAnalytics = () => {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // 1. Meta Pixel (Facebook / Instagram Ads)
  if (META_PIXEL_ID && !window.fbq) {
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  // 2. Google Analytics 4 (GA4)
  if (GA4_ID && !window.gtag) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID);
  }
};

export const trackViewContent = (product) => {
  if (!product || typeof window === 'undefined') return;
  const id = product.id || product._id;
  const name = product.title || product.name || 'Product';
  const value = Number(product.finalPrice || product.price || 0);

  if (window.fbq) {
    window.fbq('track', 'ViewContent', {
      content_ids: [id],
      content_name: name,
      content_type: 'product',
      value,
      currency: 'PKR',
    });
  }
  if (window.gtag) {
    window.gtag('event', 'view_item', {
      currency: 'PKR',
      value,
      items: [{ item_id: id, item_name: name, price: value }],
    });
  }
};

export const trackAddToCart = (product, quantity = 1) => {
  if (!product || typeof window === 'undefined') return;
  const id = product.id || product._id;
  const name = product.title || product.name || 'Product';
  const price = Number(product.finalPrice || product.price || 0);
  const value = price * Number(quantity || 1);

  if (window.fbq) {
    window.fbq('track', 'AddToCart', {
      content_ids: [id],
      content_name: name,
      content_type: 'product',
      value,
      currency: 'PKR',
    });
  }
  if (window.gtag) {
    window.gtag('event', 'add_to_cart', {
      currency: 'PKR',
      value,
      items: [{ item_id: id, item_name: name, price, quantity }],
    });
  }
};

export const trackInitiateCheckout = (items = [], total = 0) => {
  if (typeof window === 'undefined') return;
  const value = Number(total || 0);
  if (window.fbq) {
    window.fbq('track', 'InitiateCheckout', {
      content_ids: items.map((i) => i.id),
      num_items: items.reduce((s, i) => s + Number(i.quantity || 1), 0),
      value,
      currency: 'PKR',
    });
  }
  if (window.gtag) {
    window.gtag('event', 'begin_checkout', {
      currency: 'PKR',
      value,
      items: items.map((i) => ({
        item_id: i.id,
        item_name: i.title || i.name,
        price: Number(i.price || 0),
        quantity: Number(i.quantity || 1),
      })),
    });
  }
};

export const trackPurchase = (orderId, items = [], total = 0) => {
  if (typeof window === 'undefined') return;
  const value = Number(total || 0);
  if (window.fbq) {
    window.fbq('track', 'Purchase', {
      content_ids: items.map((i) => i.id),
      content_type: 'product',
      value,
      currency: 'PKR',
    });
  }
  if (window.gtag) {
    window.gtag('event', 'purchase', {
      transaction_id: orderId,
      currency: 'PKR',
      value,
      items: items.map((i) => ({
        item_id: i.id,
        item_name: i.title || i.name,
        price: Number(i.price || 0),
        quantity: Number(i.quantity || 1),
      })),
    });
  }
};
