import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

const STORE_INFO = {
  name: "SHA AHM COLLECTIONS",
  tagline: "Bridal, Party Wear & Designer Dresses",
  address: "Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi",
  phone: "0337-1527111",
  email: "shaahm.pk@gmail.com",
  website: "www.shaahm.store",
};

const BRAND_DARK = "#17090e";
const BRAND_GOLD = "#b8893a";
const TEXT_MAIN = "#111827";
const TEXT_MUTED = "#6b7280";
const BORDER_LIGHT = "#e5e7eb";

const resolveLogoPath = () => {
  const candidates = [
    path.resolve("../frontend/public/logo.jpg"),
    path.resolve("public/logo.jpg"),
    path.resolve("../frontend/dist/logo.jpg"),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
};

const formatOrderDisplayNumber = (order) => {
  if (order.orderNumber) return order.orderNumber;
  const year = order.createdAt ? new Date(order.createdAt).getFullYear() : new Date().getFullYear();
  return `ORD-${year}-${String(order.id || "").slice(-6).toUpperCase()}`;
};

const formatInvoiceNumber = (orderNumber) => {
  if (String(orderNumber).startsWith("ORD-")) {
    return `INV-${String(orderNumber).slice(4)}`;
  }
  return `INV-${orderNumber}`;
};

/**
 * Generates an A4 print-friendly branded PDF Invoice Buffer for an order.
 */
export const generateOrderInvoicePdfBuffer = (order) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 40 });
      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const orderNumber = formatOrderDisplayNumber(order);
      const invoiceNumber = formatInvoiceNumber(orderNumber);
      const createdAt = order.createdAt
        ? new Date(order.createdAt).toLocaleString("en-PK", {
            timeZone: "Asia/Karachi",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : new Date().toLocaleDateString("en-PK");

      const status = String(order.status || "PENDING").toUpperCase();
      const paymentMethod = String(order.paymentMethod || "COD").toUpperCase();
      const paymentStatus = String(
        order.paymentStatus || (order.isPaid ? "PAID" : "UNPAID")
      ).toUpperCase();

      // ─── Top Branded Header ───────────────────────────────────────────────
      doc.rect(0, 0, doc.page.width, 115).fill(BRAND_DARK);

      const logoPath = resolveLogoPath();
      let textStartX = 40;
      if (logoPath) {
        try {
          doc.image(logoPath, 40, 24, { width: 58, height: 58 });
          textStartX = 112;
        } catch {
          // Ignore if logo image cannot be decoded
        }
      }

      doc
        .fillColor("#e0a458")
        .font("Helvetica-Bold")
        .fontSize(18)
        .text(STORE_INFO.name, textStartX, 26);

      doc
        .fillColor("#e5e7eb")
        .font("Helvetica")
        .fontSize(9)
        .text(STORE_INFO.tagline, textStartX, 49)
        .text(STORE_INFO.address, textStartX, 62, { width: 280 })
        .text(`Phone: ${STORE_INFO.phone}  |  Email: ${STORE_INFO.email}`, textStartX, 86);

      // Right Invoice Meta
      doc
        .fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(15)
        .text("INVOICE", 390, 28, { width: 165, align: "right" });

      doc
        .fillColor("#e0a458")
        .font("Helvetica-Bold")
        .fontSize(10)
        .text(invoiceNumber, 390, 48, { width: 165, align: "right" });

      doc
        .fillColor("#d1d5db")
        .font("Helvetica")
        .fontSize(8.5)
        .text(`Order #: ${orderNumber}`, 370, 65, { width: 185, align: "right" })
        .text(`Date: ${createdAt}`, 370, 78, { width: 185, align: "right" });

      // ─── Customer & Shipping + Payment Info ───────────────────────────────
      let y = 135;
      const addr = order.shippingAddress || {};
      const customerName = addr.fullName || order.customer?.name || "Customer";
      const customerPhone = addr.phone || order.customer?.phone || "N/A";
      const customerEmail = order.customer?.email || "N/A";
      const addressParts = [
        addr.addressLine || order.customer?.address,
        addr.city || order.customer?.city,
        addr.province,
        addr.postalCode,
      ]
        .filter(Boolean)
        .join(", ");

      doc
        .fillColor(BRAND_GOLD)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("BILL TO & SHIPPING ADDRESS", 40, y);

      doc
        .fillColor(TEXT_MAIN)
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(customerName, 40, y + 15);

      doc
        .fillColor(TEXT_MUTED)
        .font("Helvetica")
        .fontSize(9)
        .text(`Phone: ${customerPhone}`, 40, y + 31)
        .text(`Email: ${customerEmail}`, 40, y + 44)
        .text(`Address: ${addressParts || "Not provided"}`, 40, y + 57, { width: 280 });

      // Right Box: Order & Payment Summary
      doc
        .roundedRect(355, y - 4, 200, 86, 6)
        .fillAndStroke("#fafafa", BORDER_LIGHT);

      doc
        .fillColor(BRAND_GOLD)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("ORDER & PAYMENT DETAILS", 367, y + 5);

      doc
        .fillColor(TEXT_MAIN)
        .font("Helvetica")
        .fontSize(9)
        .text(`Order Status: `, 367, y + 23, { continued: true })
        .font("Helvetica-Bold")
        .text(status)
        .font("Helvetica")
        .text(`Payment Method: `, 367, y + 38, { continued: true })
        .font("Helvetica-Bold")
        .text(paymentMethod)
        .font("Helvetica")
        .text(`Payment Status: `, 367, y + 53, { continued: true })
        .font("Helvetica-Bold")
        .fillColor(paymentStatus === "PAID" ? "#16a34a" : "#d97706")
        .text(paymentStatus);

      if (order.courierName || order.trackingNumber) {
        doc
          .fillColor(TEXT_MUTED)
          .font("Helvetica")
          .fontSize(8.5)
          .text(
            `Courier: ${order.courierName || "-"}  |  Tracking: ${order.trackingNumber || "-"}`,
            367,
            y + 68,
            { width: 180 }
          );
      }

      // ─── Items Table ──────────────────────────────────────────────────────
      y = 245;
      doc.rect(40, y, 515, 24).fill(BRAND_DARK);
      doc
        .fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text("#", 48, y + 8)
        .text("ITEM / VARIANT", 72, y + 8)
        .text("QTY", 310, y + 8, { width: 40, align: "right" })
        .text("UNIT PRICE", 360, y + 8, { width: 70, align: "right" })
        .text("DISC %", 435, y + 8, { width: 45, align: "right" })
        .text("TOTAL", 485, y + 8, { width: 62, align: "right" });

      y += 28;
      const items = Array.isArray(order.orderItems) ? order.orderItems : [];
      let computedSubtotal = 0;

      items.forEach((item, idx) => {
        if (y > 700) {
          doc.addPage();
          y = 45;
        }
        const title = item.product?.title || item.product?.name || "Designer Dress";
        const variant = item.variant || item.size || "";
        const qty = Number(item.quantity || 1);
        const unitPrice = Number(item.price || 0);
        const prodDiscount = Number(item.product?.Discount || 0);
        const lineTotal = unitPrice * qty;
        computedSubtotal += lineTotal;

        if (idx % 2 === 1) {
          doc.rect(40, y - 4, 515, 24).fill("#f9fafb");
        }

        doc
          .fillColor(TEXT_MAIN)
          .font("Helvetica")
          .fontSize(9)
          .text(String(idx + 1), 48, y + 2)
          .text(variant ? `${title} (${variant})` : title, 72, y + 2, { width: 230, ellipsis: true })
          .text(String(qty), 310, y + 2, { width: 40, align: "right" })
          .text(`Rs. ${Math.round(unitPrice).toLocaleString()}`, 360, y + 2, { width: 70, align: "right" })
          .text(prodDiscount > 0 ? `${prodDiscount}%` : "-", 435, y + 2, { width: 45, align: "right" })
          .font("Helvetica-Bold")
          .text(`Rs. ${Math.round(lineTotal).toLocaleString()}`, 485, y + 2, { width: 62, align: "right" });

        doc.moveTo(40, y + 20).lineTo(555, y + 20).strokeColor(BORDER_LIGHT).lineWidth(0.5).stroke();
        y += 24;
      });

      // ─── Totals Summary ───────────────────────────────────────────────────
      y += 14;
      const subtotal = Number(order.subtotal) > 0 ? Number(order.subtotal) : Math.round(computedSubtotal);
      const discountAmount =
        Number(order.discountAmount) > 0
          ? Number(order.discountAmount)
          : Number(order.discountPercent) > 0
          ? Math.round((subtotal * Number(order.discountPercent)) / 100)
          : 0;
      const deliveryCharges = Number(order.deliveryCharges || 0);
      const grandTotal =
        Number(order.totalAmount) > 0
          ? Number(order.totalAmount)
          : Math.max(0, Math.round(subtotal - discountAmount + deliveryCharges));

      const drawTotalRow = (label, value, bold = false, color = TEXT_MAIN) => {
        doc
          .fillColor(color)
          .font(bold ? "Helvetica-Bold" : "Helvetica")
          .fontSize(bold ? 11 : 9.5)
          .text(label, 350, y, { width: 115, align: "right" })
          .text(value, 470, y, { width: 85, align: "right" });
        y += bold ? 20 : 16;
      };

      drawTotalRow("Subtotal:", `Rs. ${Math.round(subtotal).toLocaleString()}`);
      if (discountAmount > 0) {
        drawTotalRow(
          `Promo (${order.promoCode || "DISCOUNT"}):`,
          `-Rs. ${Math.round(discountAmount).toLocaleString()}`,
          false,
          "#ea580c"
        );
      }
      drawTotalRow("Delivery Charges:", deliveryCharges > 0 ? `Rs. ${Math.round(deliveryCharges).toLocaleString()}` : "Free");

      doc.moveTo(350, y).lineTo(555, y).strokeColor(BRAND_DARK).lineWidth(1.2).stroke();
      y += 8;
      drawTotalRow("Grand Total:", `Rs. ${Math.round(grandTotal).toLocaleString()}`, true, BRAND_DARK);

      // ─── Footer ───────────────────────────────────────────────────────────
      const footerY = 760;
      doc.moveTo(40, footerY - 12).lineTo(555, footerY - 12).strokeColor(BORDER_LIGHT).lineWidth(0.8).stroke();
      doc
        .fillColor(BRAND_GOLD)
        .font("Helvetica-Bold")
        .fontSize(10)
        .text("Thank you for shopping with Sha Ahm Collections!", 40, footerY, {
          width: 515,
          align: "center",
        });
      doc
        .fillColor(TEXT_MUTED)
        .font("Helvetica")
        .fontSize(8)
        .text(
          `${STORE_INFO.website}  ·  WhatsApp Support: ${STORE_INFO.phone}  ·  ${STORE_INFO.address}`,
          40,
          footerY + 15,
          { width: 515, align: "center" }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

/**
 * Generates a branded A4 PDF Statement for a given period and order list.
 */
export const generateStatementPdfBuffer = ({ periodLabel, summary, orders }) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 36 });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.rect(0, 0, doc.page.width, 90).fill(BRAND_DARK);
      doc
        .fillColor("#e0a458")
        .font("Helvetica-Bold")
        .fontSize(16)
        .text(`${STORE_INFO.name} — SALES STATEMENT`, 36, 24);
      doc
        .fillColor("#e5e7eb")
        .font("Helvetica")
        .fontSize(9.5)
        .text(`Period: ${periodLabel}`, 36, 48)
        .text(
          `Generated: ${new Date().toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}`,
          36,
          63
        );

      // Summary Box
      let y = 108;
      doc.roundedRect(36, y, 523, 56, 6).fillAndStroke("#fafafa", BORDER_LIGHT);
      doc
        .fillColor(TEXT_MAIN)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(`Total Orders: ${summary.totalOrders}`, 50, y + 12)
        .text(`Delivered Revenue: Rs. ${Number(summary.totalRevenue || 0).toLocaleString()}`, 180, y + 12)
        .text(`Pending Revenue: Rs. ${Number(summary.pendingRevenue || 0).toLocaleString()}`, 380, y + 12)
        .font("Helvetica")
        .fillColor(TEXT_MUTED)
        .text(`Discounts Given: Rs. ${Number(summary.totalDiscounts || 0).toLocaleString()}`, 50, y + 32)
        .text(`Avg Order Value: Rs. ${Number(summary.averageOrderValue || 0).toLocaleString()}`, 220, y + 32)
        .text(`Cancelled: Rs. ${Number(summary.cancelledAmount || 0).toLocaleString()}`, 400, y + 32);

      // Table Header
      y = 180;
      const drawTableHeader = () => {
        doc.rect(36, y, 523, 22).fill(BRAND_DARK);
        doc
          .fillColor("#ffffff")
          .font("Helvetica-Bold")
          .fontSize(7.5)
          .text("DATE", 42, y + 7)
          .text("ORDER #", 110, y + 7)
          .text("CUSTOMER", 195, y + 7)
          .text("STATUS", 300, y + 7)
          .text("PAYMENT", 365, y + 7)
          .text("DISC.", 430, y + 7, { width: 45, align: "right" })
          .text("NET TOTAL", 482, y + 7, { width: 70, align: "right" });
        y += 26;
      };

      drawTableHeader();

      let sumAmount = 0;
      let sumDiscount = 0;
      let sumNet = 0;

      for (let i = 0; i < orders.length; i++) {
        if (y > 745) {
          doc.addPage();
          y = 40;
          drawTableHeader();
        }
        const o = orders[i];
        const dt = o.createdAt
          ? new Date(o.createdAt).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi" })
          : "-";
        const orderNo = formatOrderDisplayNumber(o);
        const cust = o.shippingAddress?.fullName || o.customer?.name || "Customer";
        const disc = Number(o.discountAmount || 0);
        const net = Number(o.totalAmount || 0);
        sumAmount += Number(o.subtotal || net + disc);
        sumDiscount += disc;
        sumNet += net;

        if (i % 2 === 1) {
          doc.rect(36, y - 3, 523, 18).fill("#f9fafb");
        }
        doc
          .fillColor(TEXT_MAIN)
          .font("Helvetica")
          .fontSize(7.5)
          .text(dt, 42, y + 1, { width: 64 })
          .text(orderNo, 110, y + 1, { width: 82, ellipsis: true })
          .text(cust, 195, y + 1, { width: 100, ellipsis: true })
          .text(String(o.status || "PENDING"), 300, y + 1, { width: 62 })
          .text(String(o.paymentStatus || "UNPAID"), 365, y + 1, { width: 58 })
          .text(`Rs. ${Math.round(disc).toLocaleString()}`, 430, y + 1, { width: 45, align: "right" })
          .font("Helvetica-Bold")
          .text(`Rs. ${Math.round(net).toLocaleString()}`, 482, y + 1, { width: 70, align: "right" });

        y += 18;
      }

      y += 8;
      doc.moveTo(36, y).lineTo(559, y).strokeColor(BRAND_DARK).lineWidth(1).stroke();
      y += 8;
      doc
        .fillColor(BRAND_DARK)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(`TOTALS (${orders.length} orders)`, 42, y)
        .text(`Gross: Rs. ${Math.round(sumAmount).toLocaleString()}`, 260, y)
        .text(`Disc: Rs. ${Math.round(sumDiscount).toLocaleString()}`, 375, y)
        .text(`Net: Rs. ${Math.round(sumNet).toLocaleString()}`, 470, y, { width: 82, align: "right" });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

