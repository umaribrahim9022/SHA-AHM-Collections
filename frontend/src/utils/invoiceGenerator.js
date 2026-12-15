const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Opens a clean, branded ShaAhm Collections invoice in a print/PDF window.
 */
export const printOrderInvoice = (order, fallbackCustomer = {}) => {
  if (!order) return;

  const orderIdShort = String(order.id || '').slice(-8).toUpperCase() || 'ORDER';
  const createdAt = order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-PK', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleDateString('en-PK');

  const status = String(
    order.status || (order.isDelivered ? 'DELIVERED' : 'PENDING')
  ).toUpperCase();
  const isPaid = Boolean(order.isPaid);

  const customerName = order.customer?.name || fallbackCustomer.name || 'Customer';
  const customerEmail = order.customer?.email || fallbackCustomer.email || '';

  const items = Array.isArray(order.orderItems) ? order.orderItems : [];
  const computedSubtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  const subtotal = computedSubtotal > 0 ? computedSubtotal : Number(order.totalAmount || 0);
  const discountPercent = Number(order.discountPercent || 0);
  const discountAmount =
    discountPercent > 0 ? Math.round((subtotal * discountPercent) / 100) : 0;
  const finalTotal =
    order.totalAmount != null && items.length === 0
      ? Number(order.totalAmount)
      : Math.max(0, Math.round(subtotal - discountAmount));

  const itemRowsHtml =
    items.length > 0
      ? items
          .map((item, idx) => {
            const title = item.product?.title || item.product?.name || item.title || 'Dress';
            const qty = Number(item.quantity || 1);
            const price = Number(item.price || 0);
            const lineTotal = price * qty;
            return `
              <tr>
                <td>${idx + 1}</td>
                <td>${escapeHtml(title)}</td>
                <td class="num">${qty}</td>
                <td class="num">Rs. ${price.toLocaleString()}</td>
                <td class="num">Rs. ${lineTotal.toLocaleString()}</td>
              </tr>
            `;
          })
          .join('')
      : `
          <tr>
            <td>1</td>
            <td>Order #${escapeHtml(orderIdShort)} Summary</td>
            <td class="num">1</td>
            <td class="num">Rs. ${finalTotal.toLocaleString()}</td>
            <td class="num">Rs. ${finalTotal.toLocaleString()}</td>
          </tr>
        `;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice #${escapeHtml(orderIdShort)} - ShaAhm Collections</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1f2937; background: #fff; padding: 32px; }
    .invoice { max-width: 760px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #17090e, #2b0d18); color: #fff; padding: 28px 32px; display: flex; justify-content: space-between; align-items: center; }
    .brand h1 { font-size: 22px; letter-spacing: 1px; color: #e0a458; }
    .brand p { font-size: 12px; color: rgba(255,255,255,0.75); margin-top: 4px; }
    .meta { text-align: right; font-size: 12px; }
    .meta .inv-no { font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 4px; }
    .section { padding: 24px 32px; border-bottom: 1px solid #f3f4f6; display: flex; justify-content: space-between; gap: 24px; }
    .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280; font-weight: 700; margin-bottom: 6px; }
    .val { font-size: 13px; color: #111827; font-weight: 600; line-height: 1.5; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #fef3c7; color: #92400e; }
    .badge.paid { background: #dcfce7; color: #166534; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #f9fafb; text-align: left; padding: 12px 16px; font-size: 11px; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #e5e7eb; }
    td { padding: 14px 16px; font-size: 13px; border-bottom: 1px solid #f3f4f6; }
    .num { text-align: right; }
    .totals { padding: 20px 32px; display: flex; justify-content: flex-end; }
    .totals-box { width: 280px; }
    .row { display: flex; justify-content: space-between; font-size: 13px; padding: 5px 0; color: #4b5563; }
    .row.grand { border-top: 2px solid #17090e; margin-top: 8px; padding-top: 10px; font-size: 16px; font-weight: 800; color: #111827; }
    .footer { background: #fafafa; padding: 18px 32px; text-align: center; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; }
    @media print {
      body { padding: 0; }
      .invoice { border: none; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div class="brand">
        <h1>SHA AHM COLLECTIONS</h1>
        <p>Bridal, Party Wear &amp; Designer Dresses</p>
      </div>
      <div class="meta">
        <div class="inv-no">INVOICE #${escapeHtml(orderIdShort)}</div>
        <div>Date: ${escapeHtml(createdAt)}</div>
      </div>
    </div>

    <div class="section">
      <div>
        <div class="label">Billed To</div>
        <div class="val">${escapeHtml(customerName)}</div>
        ${customerEmail ? `<div style="font-size:12px;color:#6b7280;">${escapeHtml(customerEmail)}</div>` : ''}
      </div>
      <div style="text-align:right;">
        <div class="label">Order Status</div>
        <div style="display:flex;gap:6px;justify-content:flex-end;">
          <span class="badge">${escapeHtml(status)}</span>
          <span class="badge ${isPaid ? 'paid' : ''}">${isPaid ? 'PAID' : 'PAYMENT PENDING'}</span>
        </div>
      </div>
    </div>

    <div style="padding: 8px 16px;">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Item</th>
            <th class="num">Qty</th>
            <th class="num">Unit Price</th>
            <th class="num">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
        </tbody>
      </table>
    </div>

    <div class="totals">
      <div class="totals-box">
        <div class="row"><span>Subtotal</span><span>Rs. ${Math.round(subtotal).toLocaleString()}</span></div>
        ${
          discountAmount > 0
            ? `<div class="row" style="color:#ea580c;"><span>Promo (${escapeHtml(order.promoCode || '')} - ${discountPercent}%)</span><span>-Rs. ${discountAmount.toLocaleString()}</span></div>`
            : ''
        }
        <div class="row grand"><span>Total</span><span>Rs. ${finalTotal.toLocaleString()}</span></div>
      </div>
    </div>

    <div class="footer">
      Thank you for shopping with ShaAhm Collections! For support, WhatsApp +92 337 1527111.
    </div>
  </div>
  <script>
    window.onload = function () {
      setTimeout(function () { window.print(); }, 250);
    };
  </script>
</body>
</html>`;

  const printWindow = window.open('', '_blank', 'width=860,height=900');
  if (!printWindow) return false;
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  return true;
};
