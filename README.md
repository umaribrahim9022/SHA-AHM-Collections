# Sha Ahm Collections — Official Storefront & Client Handover Guide

Assalam-o-Alaikum!  
Yeh document **Sha Ahm Collections** ke complete Luxury Bridal & Fashion E-Commerce Platform ki **Official Handover & User Guide** hai. Ismein aapki live website ke saare links, customer features, Admin Dashboard chalane ka tareeqa, daily routine checklist, security details, aur technical reference Roman English mein asaan alfaz mein shamil hain.

---

## 1. Live Links & Deployment Details

Aapki complete website aur backend infrastructure **Railway** par live deploy ho chuki hai aur code **GitHub** par securely backup hai.

| Item | Details / Link |
| :--- | :--- |
| **Live Customer Store** | [https://shaahm-frontend-production.up.railway.app](https://shaahm-frontend-production.up.railway.app) |
| **Backend REST API** | [https://shaahm-collections-production.up.railway.app](https://shaahm-collections-production.up.railway.app) |
| **Live Health Monitor** | [https://shaahm-collections-production.up.railway.app/health](https://shaahm-collections-production.up.railway.app/health) |
| **Railway Project Dashboard** | [Open Railway Project](https://railway.com/project/385aa3e5-0f8a-4fcd-8966-b5f5b53fb204) |
| **Railway & Store Account Email** | `shaahm.pk@gmail.com` |
| **Store WhatsApp Order Number** | `0337-1527111` (Liberty 2 Mall Showroom Support) |

### Active Cloud Services (Railway)
- **`shaahm-frontend`**: React 19 + Vite production bundle Nginx server par run ho raha hai.
- **`shaahm-collections`**: Node.js + Express 5 + Prisma API server live hai (Cloudinary CDN configured).
- **`Redis` (`redis:8.2`)**: Railway private network par active hai — API responses ko ultra-fast rakhne ke liye caching aur sessions manage karta hai.

---

## 2. Customer Storefront Features (Website Ke Andar Kya Kya Hai)

### Luxury Design & Interactive UI/UX
- **Signature Brand Light Theme**: Official Sha Ahm Collections logo aur business card ke mutabiq luxury **Light-Only** design — Soft **Blush-Ivory** (`#f7ece4`) background, **Pearl Cream** (`#fffdfb`) cards, **Light Brown / Caramel-Tan** (`#a67c52`) accents, **Antique Gold** (`#b88a44`) highlights, aur **Obsidian Charcoal** (`#1c1817`) typography.
- **Smart Floating Pill Header**: Page ke bilkul top par classic full-width header rehta hai, aur jaise hi customer scroll down karta hai yeh smoothly **Floating Pill Header** mein convert ho jata hai.
- **3D Spinning Dress Showcase (Hero Section)**: Interactive 3D spinning carousel jo hover par pause hota hai aur mouse/touch drag se spin kiya ja sakta hai (`Royal Bridal Lehenga`, `Emerald Velvet Embroidery`, `Navy Casual Collection`, `Sage Party Wear Dress`).
- **Bridal Craftsmanship Scroll Showcase**: Scroll karne par Bridal dress ke 3 layers (`The Choli`, `The Lehenga Skirt`, `The Dupatta`) step-by-step animated spotlight mein assemble hote hain.
- **Interactive Runway Category Accordion**: "Shop by Categories" mein unique horizontal expanding blades (desktop) aur vertical accordion (mobile). Har category par **Explore Collection** aur inline **Quick view** (bina page reload kiye products dekhne ke liye) maujood hai.
- **Custom Luxury Cursor & Click Effects**: Desktop par smooth trailing ring cursor, har left-click/tap par subtle light-ripple glow effect, aur brand images/assets ki protection ke liye global **Right-Click Off**.

### Smart Shopping & Discovery
- **Dedicated Collection Pages**:
  - **New Arrivals**: `/new-arrivals`
  - **Trending**: `/trending`
  - **Discounts**: `/discounts`
  - **Category Pages**: `/category/:categoryId`
  - **Occasion Lookbook**: `/occasion/:occasionId`
- **Live Debounced Search**: Header search bar mein type karte hi fast cached search results dropdown mein show hote hain (price aur thumbnail ke sath).
- **Product Detail Page (`/product/:id`)**: High-res zoomable dress showcase, stitching/size options, promo/discount pricing, related dresses, aur WhatsApp/Social sharing support.
- **Wishlist & Cart Drawer**:
  - Customer pasand ke dresses **Wishlist** mein save kar sakta hai.
  - Slide-out **Cart Drawer** se quantity update, item remove, aur **Promo Code** apply ho sakta hai.
  - **Login-Protected Cart & Checkout**: Kisi bhi item ko cart mein add karne ya order place karne ke liye customer ka login hona zaroori hai — taake har order verified user ke account aur address se link rahe.

### Customer Account, Tracking & Invoices (`/profile` & `/track-order`)
- **Profile Management (`/profile`)**:
  - Customer apna **Name update** aur **Password change** kar sakta hai (Forgot Password & Email OTP support ke sath).
  - Apna **Delivery Address & Phone Number** save rakh sakta hai taake har order par dobara likhna na pare.
- **Visual Order Tracking Timeline**: Har order ka live status (`Pending → Confirmed → Shipped → Delivered` ya `Cancelled`) date/time aur courier tracking details ke sath nazar aata hai. `/track-order` page se bhi order track kiya ja sakta hai.
- **Branded PDF / Print Invoice**: Customer apne kisi bhi order ki clean branded receipt download ya print kar sakta hai.
- **Auto Token Refresh**: Customer bina baar-baar login kiye smoothly logged in rehta hai.
- **Ask Sha Ahm (AI Shopping Assistant)**: Floating AI Chatbot jo Urdu aur English dono mein dresses dhundne aur customer ko guide karne mein madad karta hai.

---

## 3. Admin Dashboard Guide (`/dashboard`)

Store owners aur admins `/login` se Admin account ke zariye login karke top navbar ke **Admin** button ya directly `/dashboard` par ja sakte hain.

| Dashboard Section | Route | Aap Ismein Kya Kar Sakte Hain |
| :--- | :--- | :--- |
| **Overview & Analytics** | `/dashboard` | Total revenue, orders summary, revenue/status charts, aur store ki live performance dekhein. |
| **Create & Manage Products** | `/dashboard/create-products` | Naye dresses add karein (Name, Price, Discount, Stock, Category, Description, Images). Images automatically **Cloudinary CDN** par WebP/AVIF format mein fast upload hoti hain. |
| **Create & Manage Categories** | `/dashboard/create-category` | Nayi categories banayein (Bridal, Embroidery, Party Wear, Casual, etc.), images update karein ya edit/delete karein. |
| **Manage Orders** | `/dashboard/all-orders` | Saare customer orders dekhein, customer ka complete address & phone check karein, order status update karein (`Confirmed` → `Shipped` courier/tracking ke sath → `Delivered` → `Cancelled`), aur **Branded PDF Invoice** download/print karein. |
| **Promo Codes** | `/dashboard/promo-codes` | Sale campaigns (jaise Eid Sale ya Bridal Offer) ke liye discount coupon codes create, activate, ya expire karein. |
| **Popup Manager** | `/dashboard/popup-manager` | Homepage par show hone wala Special Offer / Discount Popup live edit, enable, ya disable karein. |
| **Abandoned Carts** | `/dashboard/abandoned-carts` | Un customers ki list dekhein jinhone cart mein items add kiye magar checkout complete nahi kiya — follow-up aur sales recovery ke liye. |
| **Newsletter Broadcast** | `/dashboard/newsletter` | Website ke newsletter subscribers ko new collections ya sale announcements ke broadcast emails bhejein. |
| **All Admins** | `/dashboard/all-admins` | Store team ke liye Admin accounts dekhein aur manage karein. |

### Order Status Flow (Admin Rules)
1. **Pending**: Jab customer naya order place karta hai (is stage par customer khud cancel kar sakta hai).
2. **Confirmed**: Jab aap call/WhatsApp par order verify karke confirm karein.
3. **Shipped**: Courier ka naam aur Tracking Number enter karke parcel dispatch mark karein — customer ko automatic email alert chali jati hai.
4. **Delivered**: Parcel deliver hone par status update karein (COD orders automatic `PAID` mark ho jate hain).
5. **Cancelled**: Agar order cancel karna ho to reason select karein — product stock automatic wapas restore ho jata hai.

---

## 4. Security, Performance & Technology Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Redux Toolkit, Axios (auto token-refresh interceptor ke sath), Lucide Icons, Sonner Toasts.
- **Backend**: Node.js, Express 5, Prisma ORM, PDFKit (branded invoices ke liye), Nodemailer / Brevo email notifications.
- **Speed & Caching**:
  - **Redis (`redis:8.2`)** + client-side `cachedGet` caching se repeat visits aur category/product browsing bohot fast hoti hai.
  - **Cloudinary CDN** har dress photo ko automatic compress aur optimize karta hai.
- **Security**:
  - **JWT + HttpOnly Cookies** (secure session handling).
  - **Rate Limiting & Failed-Login Lockout** (brute-force attacks se bachao).
  - **Input Sanitization & Security Headers** (OWASP best practices).
  - **Strict Role Checks**: Admin routes sirf `Admin` role users ke liye protected hain.

---

## 5. Daily Store Owner Checklist

1. **Subah / Sham `/dashboard/all-orders` Check Karein**: Naye `Pending` orders verify karke `Confirmed` ya `Shipped` mark karein aur tracking number dal dein.
2. **Stock & Prices Update Rakhein**: Jo dress out-of-stock ho jaye use `/dashboard/create-products` se update karein taake unavailable items order na hon.
3. **Promo & Popup Campaigns**: Eid, Wedding season, ya Weekend Flash Sale par `/dashboard/promo-codes` aur `/dashboard/popup-manager` se live offers lagayein.
4. **Abandoned Carts Follow-up**: `/dashboard/abandoned-carts` check karke interested customers ko WhatsApp (`0337-1527111`) ya Newsletter se convert karein.
5. **Health Check**: Agar kabhi verify karna ho ke server aur Redis bilkul theek chal rahe hain, browser mein `/health` open karein — wahan `"status": "ok"` aur `"redis": "ready"` dikhna chahiye.

---

## 6. Local Setup & Developer Reference (Future Updates Ke Liye)

Agar kisi developer ne future mein project apne laptop par run karna ho ya GitHub se update karna ho:

### Prerequisites
- Node.js 20+
- Database URL (`DATABASE_URL` configured in `backend/.env`)

### Environment Variable Names (Keys Only — Actual Values Railway / `.env` Mein Hain)
- **Backend (`backend/.env`)**: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `REDIS_URL` (ya `REDIS_HOST`, `REDIS_PORT`), `EMAIL_USER`, `EMAIL_PASS`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `FRONTEND_URL`, `CORS_ORIGIN`, `CLIENT_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`, `GROQ_API_KEY`, `PINECONE_API_KEY`, `PINECONE_INDEX_NAME`, `PINECONE_NAMESPACE`, `SENTRY_DSN`.
- **Frontend (`frontend/.env` / Docker Build Args)**: `VITE_BACKEND_URL`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`.

### Local Commands (PowerShell / Terminal)
```bash
# 1. Backend start karein
cd backend
npm install
npx prisma generate
npm start

# 2. Frontend start karein (alag terminal mein)
cd frontend
npm install
npm run dev
```

### Production Lint & Build Check (Frontend)
```bash
cd frontend
npm run lint
npm run build
```

---

## 7. Quick Troubleshooting & FAQ

- **Q: Website par naya product ya category foran show nahi ho rahi?**  
  **A:** Performance ke liye Redis aur browser cache active hai. Product/Category save karne par backend cache auto-clear ho jata hai; agar browser mein purana data dikhe to page ko hard refresh (`Ctrl + Shift + R`) kar lein.
- **Q: Customer ko login kyun zaroori hai Cart mein add karne par?**  
  **A:** Security aur order tracking accuracy ke liye login required rakha gaya hai, taake customer ka cart, delivery address, aur PDF invoice uske apne account mein safely save rahe.
- **Q: Railway par server health aur Redis kaise check karein?**  
  **A:** [https://shaahm-collections-production.up.railway.app/health](https://shaahm-collections-production.up.railway.app/health) kholein. Agar `"status": "ok"`, `"redis": "ready"`, aur `"cloudinary": "configured"` nazar aaye to sab 100% healthy hai.
- **Q: Code backup kahan hai?**  
  **A:** Poora latest code GitHub par `https://github.com/umaribrahim9022/SHA-AHM-Collections` (`main` branch) par push kiya ja chuka hai.

---

*Built & Handed Over with Care for **Sha Ahm Collections**.*

