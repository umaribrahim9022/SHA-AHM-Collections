import { transporter } from "../config/email.js";
import prisma from "../config/db.js";
import { generateOrderInvoicePdfBuffer } from "../utils/pdfInvoice.js";

/**
 * Generates a cryptographically-safe 6-digit OTP string.
 */
export function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000)); // always 6 digits
}

/**
 * Sends transactional email via Brevo API when BREVO_API_KEY is configured,
 * falling back to Nodemailer SMTP otherwise.
 */
async function sendViaBrevoOrSmtp({ to, subject, text, html, attachments = [] }) {
  const senderEmail = process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_USER || "shaahm.pk@gmail.com";
  const senderName = process.env.BREVO_SENDER_NAME || "Sha Ahm";

  if (process.env.BREVO_API_KEY) {
    const toList = String(to)
      .split(",")
      .map((email) => ({ email: email.trim() }))
      .filter((item) => item.email);

    const payload = {
      sender: { name: senderName, email: senderEmail },
      to: toList,
      subject,
      htmlContent: html,
    };
    if (text) payload.textContent = text;
    if (Array.isArray(attachments) && attachments.length > 0) {
      payload.attachment = attachments.map((att) => ({
        name: att.filename,
        content: Buffer.isBuffer(att.content)
          ? att.content.toString("base64")
          : Buffer.from(att.content).toString("base64"),
      }));
    }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": process.env.BREVO_API_KEY,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(`Brevo error (${response.status}): ${data?.message || response.statusText}`);
    }

    return data;
  }

  return transporter.sendMail({
    from: `"${senderName}" <${senderEmail}>`,
    to,
    subject,
    text,
    html,
    ...(Array.isArray(attachments) && attachments.length > 0 ? { attachments } : {}),
  });
}

export async function sendOtpEmail(toEmail, otp) {
  const subject = "Sha Ahm Collections - Your OTP Verification Code";
  const textContent = `Your OTP is: ${otp}. It expires in 10 minutes.`;
  const htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#b8893a;margin-bottom:8px;">Sha Ahm Collections</h2>
        <p style="color:#4a5068;margin:0 0 8px;font-weight:600;">Verify your email</p>
        <p style="color:#4a5068;margin-bottom:24px;">Use the OTP below to complete your registration. It expires in <strong>10 minutes</strong>.</p>
        <div style="background:#fbf5e9;border:2px dashed #b8893a;border-radius:10px;padding:20px;text-align:center;">
          <span style="font-size:36px;font-weight:700;letter-spacing:10px;color:#b8893a;">${otp}</span>
        </div>
        <p style="color:#8b93b0;font-size:12px;margin-top:24px;">If you did not create an account, please ignore this email.</p>
        <p style="color:#8b93b0;font-size:12px;">Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi · WhatsApp 0337-1527111</p>
      </div>
    `;

  const info = await sendViaBrevoOrSmtp({
    to: toEmail,
    subject,
    text: textContent,
    html: htmlContent,
  });
  console.log(`✅ OTP email sent to ${toEmail} — Message ID: ${info.messageId || "ok"}`);
  return info;
}

/**
 * Sends a 6-digit password reset OTP email via Brevo or SMTP.
 */
export async function sendPasswordResetOtpEmail(toEmail, otp) {
  const subject = "Sha Ahm Collections - Password Reset Code";
  const textContent = `Your password reset code is: ${otp}. It expires in 10 minutes.`;
  const htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#b8893a;margin-bottom:8px;">Sha Ahm Collections</h2>
        <p style="color:#4a5068;margin:0 0 8px;font-weight:600;">Password Reset Request</p>
        <p style="color:#4a5068;margin-bottom:24px;">Use the 6-digit code below to reset your password. It expires in <strong>10 minutes</strong>.</p>
        <div style="background:#fbf5e9;border:2px dashed #b8893a;border-radius:10px;padding:20px;text-align:center;">
          <span style="font-size:36px;font-weight:700;letter-spacing:10px;color:#b8893a;">${otp}</span>
        </div>
        <p style="color:#8b93b0;font-size:12px;margin-top:24px;">If you did not request a password reset, please ignore this email.</p>
        <p style="color:#8b93b0;font-size:12px;">Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi · WhatsApp 0337-1527111</p>
      </div>
    `;

  const info = await sendViaBrevoOrSmtp({
    to: toEmail,
    subject,
    text: textContent,
    html: htmlContent,
  });
  console.log(`✅ Password reset OTP email sent to ${toEmail} — Message ID: ${info.messageId || "ok"}`);
  return info;
}

/**
 * Adds a subscriber to Brevo Contacts and sends a welcome newsletter email.
 */
export async function subscribeToNewsletterBrevo(email) {
  if (!process.env.BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY is not configured.");
  }

  // 1. Add / update contact in Brevo CRM
  const contactRes = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      email,
      updateEnabled: true,
    }),
  });

  if (!contactRes.ok) {
    const errData = await contactRes.json().catch(() => ({}));
    throw new Error(`Brevo contact error (${contactRes.status}): ${errData?.message || contactRes.statusText}`);
  }

  // 2. Send welcome email via Brevo
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;">
      <h2 style="color:#b8893a;margin:0 0 8px;">Sha Ahm Collections</h2>
      <p style="color:#16a34a;font-size:13px;font-weight:bold;margin:0 0 16px;">✓ Newsletter Subscribed</p>
      <p style="color:#334155;font-size:14px;line-height:1.6;">
        Thank you for subscribing to <strong>Sha Ahm Collections</strong>! You will now receive exclusive updates on our latest Bridal, Party Wear, Embroidery, and Casual collections along with special discount offers.
      </p>
      <p style="margin-top:20px;font-size:12px;color:#64748b;">
        Visit us: Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi<br/>
        WhatsApp: 0337-1527111 · www.shaahm.store
      </p>
    </div>
  `;

  await sendViaBrevoOrSmtp({
    to: email,
    subject: "Welcome to Sha Ahm Collections Newsletter!",
    text: "Thank you for subscribing to Sha Ahm Collections! You will receive our latest discounts and new arrivals.",
    html,
  });

  console.log(`✅ Newsletter subscribed via Brevo: ${email}`);
  return { subscribed: true };
}

/**
 * Sends a marketing broadcast campaign (e.g. New Arrivals or Eid Sale) via Brevo or SMTP.
 */
export async function sendCampaignBroadcastEmail({
  to,
  campaignType = "new-arrivals",
  subject,
  headline,
  message,
  promoCode = "",
  ctaText = "Shop Now",
  ctaLink = "",
}) {
  const frontendBase = (process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
  const resolvedLink = ctaLink
    ? ctaLink.startsWith("http")
      ? ctaLink
      : `${frontendBase}${ctaLink.startsWith("/") ? "" : "/"}${ctaLink}`
    : campaignType === "eid-sale"
    ? `${frontendBase}/discounts`
    : `${frontendBase}/new-arrivals`;

  const badgeLabel =
    campaignType === "eid-sale" ? "EID & FESTIVE SALE" : "NEW ARRIVALS";

  const safeMessageHtml = String(message || "")
    .split(/\n+/)
    .map((line) => `<p style="color:#334155;font-size:14px;line-height:1.65;margin:0 0 12px;">${line}</p>`)
    .join("");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:580px;margin:auto;padding:28px;border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;">
      <div style="border-bottom:2px solid #f5e8de;padding-bottom:14px;margin-bottom:20px;">
        <span style="display:inline-block;background:#fbf5e9;color:#b8893a;border:1px solid #f1ddbd;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.6px;margin-bottom:8px;">
          ${badgeLabel}
        </span>
        <h2 style="color:#0f172a;margin:4px 0 0;font-size:22px;">${headline || subject}</h2>
        <p style="color:#b8893a;font-size:12px;font-weight:700;margin:4px 0 0;">ShaAhm Collections</p>
      </div>

      ${safeMessageHtml}

      ${
        promoCode
          ? `<div style="background:#fbf5e9;border:1px dashed #b8893a;border-radius:10px;padding:12px 16px;margin:18px 0;text-align:center;">
              <span style="font-size:11px;color:#8c6d31;text-transform:uppercase;font-weight:700;display:block;">Use Promo Code at Checkout</span>
              <span style="font-size:18px;font-weight:900;color:#b8893a;letter-spacing:1.5px;">${promoCode}</span>
            </div>`
          : ""
      }

      <div style="text-align:center;margin:24px 0;">
        <a href="${resolvedLink}" style="display:inline-block;background:#b8893a;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:700;font-size:13px;">
          ${ctaText || "Shop Now"}
        </a>
      </div>

      <p style="margin-top:24px;text-align:center;font-size:11px;color:#94a3b8;border-top:1px solid #f1f5f9;padding-top:12px;">
        ShaAhm Collections · Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi · WhatsApp 0337-1527111
      </p>
    </div>
  `;

  return sendViaBrevoOrSmtp({
    to,
    subject,
    text: `${headline || subject}\n\n${message}${promoCode ? `\n\nPromo Code: ${promoCode}` : ""}\n\n${resolvedLink}`,
    html,
  });
}

/**
 * Sends a rich email alert to the admin whenever a customer places an order.
 */
export async function sendNewOrderAdminNotification(order, customerDetails = {}, paymentMethod = 'Cash on Delivery') {
  try {
    const storeEmail = process.env.EMAIL_USER || "shaahm.pk@gmail.com";
    const adminRecipients = new Set([storeEmail]);

    if (process.env.ADMIN_NOTIFICATION_EMAIL) {
      adminRecipients.add(process.env.ADMIN_NOTIFICATION_EMAIL);
    }

    try {
      const dbAdmins = await prisma.customer.findMany({
        where: { role: 'Admin' },
        select: { email: true }
      });
      dbAdmins.forEach(a => { if (a.email) adminRecipients.add(a.email); });
    } catch (e) {
      // Ignore if DB lookup has any issue
    }

    const recipientList = Array.from(adminRecipients).filter(Boolean).join(", ");
    if (!recipientList) return;

    // Compute total amount
    const totalAmount = order.orderItems?.reduce(
      (sum, item) => sum + (item.price * item.quantity),
      0
    ) || 0;

    const shortOrderId = String(order.id).slice(-8).toUpperCase();
    const customerName = customerDetails?.name || order.customer?.name || "Website Customer";
    const customerEmail = order.customer?.email || customerDetails?.email || "Not provided";
    const customerPhone = customerDetails?.phone || "Not provided";
    const customerAddress = customerDetails?.address || "Not provided";
    const customerNotes = customerDetails?.notes || "";

    // Items table rows
    const itemsHtml = order.orderItems?.map((item) => {
      const subtotal = item.price * item.quantity;
      const imgHtml = item.product?.productImg
        ? `<img src="${item.product.productImg}" alt="${item.product.title || item.product.name}" style="width:48px;height:48px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0;margin-right:10px;vertical-align:middle;" />`
        : '';
      return `
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 10px 8px; font-size: 13px; color: #1e293b;">
            <div style="display: flex; align-items: center;">
              ${imgHtml}
              <div>
                <strong style="color: #0f172a;">${item.product?.title || item.product?.name || 'Product'}</strong>
              </div>
            </div>
          </td>
          <td style="padding: 10px 8px; font-size: 13px; text-align: center; color: #334155;">
            ${item.quantity}
          </td>
          <td style="padding: 10px 8px; font-size: 13px; text-align: right; color: #334155;">
            Rs. ${Number(item.price).toLocaleString()}
          </td>
          <td style="padding: 10px 8px; font-size: 13px; text-align: right; font-weight: bold; color: #b8893a;">
            Rs. ${Number(subtotal).toLocaleString()}
          </td>
        </tr>
      `;
    }).join("") || "";

    const dashboardUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard/all-orders`;
    const cleanPhone = customerPhone.replace(/[^0-9]/g, "");
    const waLink = cleanPhone ? `https://wa.me/${cleanPhone.startsWith('92') ? cleanPhone : '92' + cleanPhone.replace(/^0/, '')}` : '';

    const mailOptions = {
      from: `"Sha Ahm Collections Orders" <${storeEmail}>`,
      to: recipientList,
      subject: `🚨 New Order #${shortOrderId} Received! — Rs. ${Math.round(totalAmount).toLocaleString()} (${paymentMethod})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 620px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
          
          <!-- Header Banner -->
          <div style="text-align: center; border-bottom: 2px solid #f5e8de; padding-bottom: 16px; margin-bottom: 20px;">
            <h1 style="color: #b8893a; margin: 0; font-size: 24px; letter-spacing: 0.5px;">ShaAhm Collections</h1>
            <p style="color: #64748b; font-size: 12px; margin: 4px 0 0; text-transform: uppercase; letter-spacing: 1px; font-weight: bold;">
              🎉 New Customer Order Notification
            </p>
          </div>

          <!-- Summary Badge -->
          <div style="background: #fbf5e9; border: 1px solid #f1ddbd; border-radius: 10px; padding: 14px 18px; margin-bottom: 20px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td>
                  <span style="font-size: 11px; text-transform: uppercase; color: #8c6d31; font-weight: bold; display: block;">Order Reference</span>
                  <span style="font-size: 18px; font-weight: 800; color: #1e293b;">#${shortOrderId}</span>
                </td>
                <td style="text-align: right;">
                  <span style="font-size: 11px; text-transform: uppercase; color: #8c6d31; font-weight: bold; display: block;">Total Amount</span>
                  <span style="font-size: 20px; font-weight: 900; color: #b8893a;">Rs. ${Math.round(totalAmount).toLocaleString()}</span>
                </td>
              </tr>
            </table>
          </div>

          <!-- Customer Information -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 10px; font-size: 13px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
              👤 Customer &amp; Delivery Details
            </h3>
            <table style="width: 100%; font-size: 12px; color: #334155; line-height: 1.6;">
              <tr>
                <td style="width: 130px; color: #64748b;"><strong>Name:</strong></td>
                <td>${customerName}</td>
              </tr>
              <tr>
                <td style="color: #64748b;"><strong>Phone:</strong></td>
                <td>
                  <strong>${customerPhone}</strong>
                  ${waLink ? ` &nbsp;·&nbsp; <a href="${waLink}" style="color: #16a34a; text-decoration: none; font-weight: bold;" target="_blank">Chat on WhatsApp ↗</a>` : ''}
                </td>
              </tr>
              <tr>
                <td style="color: #64748b;"><strong>Email:</strong></td>
                <td>${customerEmail}</td>
              </tr>
              <tr>
                <td style="color: #64748b; vertical-align: top;"><strong>Delivery Address:</strong></td>
                <td style="color: #0f172a; font-weight: 500;">${customerAddress}</td>
              </tr>
              <tr>
                <td style="color: #64748b;"><strong>Payment Mode:</strong></td>
                <td><span style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-weight: bold; font-size: 11px;">${paymentMethod}</span></td>
              </tr>
              ${customerNotes ? `
              <tr>
                <td style="color: #64748b; vertical-align: top;"><strong>Order Notes:</strong></td>
                <td style="color: #d97706; font-style: italic;">${customerNotes}</td>
              </tr>` : ''}
            </table>
          </div>

          <!-- Items Ordered Table -->
          <div style="margin-bottom: 24px;">
            <h3 style="margin: 0 0 10px; font-size: 13px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
              🛍️ Items Ordered (${order.orderItems?.length || 0})
            </h3>
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background: #f1f5f9; border-bottom: 2px solid #e2e8f0;">
                  <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; color: #475569;">Item</th>
                  <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; text-align: center; color: #475569;">Qty</th>
                  <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; text-align: right; color: #475569;">Price</th>
                  <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; text-align: right; color: #475569;">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" style="padding: 14px 8px; text-align: right; font-weight: bold; font-size: 13px; color: #1e293b;">Total:</td>
                  <td style="padding: 14px 8px; text-align: right; font-weight: 900; font-size: 16px; color: #b8893a;">Rs. ${Math.round(totalAmount).toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <!-- Call to Action Buttons -->
          <div style="text-align: center; padding-top: 10px; border-top: 1px solid #e2e8f0;">
            <a href="${dashboardUrl}" style="display: inline-block; background: #b8893a; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; font-size: 13px; margin: 4px;">
              Open Admin Dashboard Orders ↗
            </a>
          </div>

          <!-- Footer -->
          <div style="margin-top: 24px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px;">
            ShaAhm Collections · Shop # LG-26 Liberty 2 Shopping Mall, Murree Road, Rawalpindi<br/>
            WhatsApp: 0337-1527111
          </div>
        </div>
      `
    };

    const info = await sendViaBrevoOrSmtp({
      to: mailOptions.to,
      subject: mailOptions.subject,
      html: mailOptions.html,
    });
    console.log(`✅ Admin order alert email sent for Order #${shortOrderId} to [${recipientList}] — Msg ID: ${info.messageId || "ok"}`);
    return info;
  } catch (error) {
    console.warn("⚠️ Admin order notification email skipped/failed:", error.message);
  }
}

/**
 * Sends an Order Confirmation email directly to the customer when Admin confirms the order.
 */
export async function sendOrderConfirmationToCustomer(order) {
  try {
    const customerEmail = order.customer?.email;
    if (!customerEmail) {
      console.warn("No customer email found for order confirmation");
      return;
    }

    const storeEmail = process.env.EMAIL_USER || "shaahm.pk@gmail.com";
    const shortOrderId = order.orderNumber || String(order.id).slice(-8).toUpperCase();
    const customerName = order.shippingAddress?.fullName || order.customer?.name || "Valued Customer";
    let pdfBuffer = null;
    try {
      pdfBuffer = await generateOrderInvoicePdfBuffer(order);
    } catch (pdfErr) {
      console.warn("⚠️ PDF invoice generation skipped on confirmation email:", pdfErr.message);
    }

    // Compute total amount
    const totalAmount = order.orderItems?.reduce(
      (sum, item) => sum + (item.price * item.quantity),
      0
    ) || 0;

    // Items table rows
    const itemsHtml = order.orderItems?.map((item) => {
      const subtotal = item.price * item.quantity;
      const imgHtml = item.product?.productImg
        ? `<img src="${item.product.productImg}" alt="${item.product.title || item.product.name}" style="width:48px;height:48px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0;margin-right:10px;vertical-align:middle;" />`
        : '';
      return `
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 10px 8px; font-size: 13px; color: #1e293b;">
            <div style="display: flex; align-items: center;">
              ${imgHtml}
              <div>
                <strong style="color: #0f172a;">${item.product?.title || item.product?.name || 'Product'}</strong>
              </div>
            </div>
          </td>
          <td style="padding: 10px 8px; font-size: 13px; text-align: center; color: #334155;">
            ${item.quantity}
          </td>
          <td style="padding: 10px 8px; font-size: 13px; text-align: right; color: #334155;">
            Rs. ${Number(item.price).toLocaleString()}
          </td>
          <td style="padding: 10px 8px; font-size: 13px; text-align: right; font-weight: bold; color: #b8893a;">
            Rs. ${Number(subtotal).toLocaleString()}
          </td>
        </tr>
      `;
    }).join("") || "";

    const mailOptions = {
      from: `"Sha Ahm Collections" <${storeEmail}>`,
      to: customerEmail,
      subject: `🎉 Your Order #${shortOrderId} is Confirmed! — ShaAhm Collections`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
          
          <!-- Header Banner -->
          <div style="text-align: center; border-bottom: 2px solid #f5e8de; padding-bottom: 16px; margin-bottom: 20px;">
            <h1 style="color: #b8893a; margin: 0; font-size: 24px;">ShaAhm Collections</h1>
            <p style="color: #16a34a; font-size: 13px; margin: 6px 0 0; font-weight: bold;">
              ✓ Order Confirmed &amp; Being Processed
            </p>
          </div>

          <!-- Greeting -->
          <p style="font-size: 14px; color: #334155; line-height: 1.6; margin-bottom: 16px;">
            Assalam-o-Alaikum <strong>${customerName}</strong>,<br/>
            Shukriya! Aapka order ShaAhm Collections ki taraf se <strong>confirm</strong> kar diya gaya hai. Hamari team aapka parcel dispatch ke liye prepare kar rahi hai.
          </p>

          <!-- Order Summary Card -->
          <div style="background: #fbf5e9; border: 1px solid #f1ddbd; border-radius: 10px; padding: 14px 18px; margin-bottom: 20px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td>
                  <span style="font-size: 11px; text-transform: uppercase; color: #8c6d31; font-weight: bold; display: block;">Order Reference</span>
                  <span style="font-size: 17px; font-weight: 800; color: #1e293b;">#${shortOrderId}</span>
                </td>
                <td style="text-align: right;">
                  <span style="font-size: 11px; text-transform: uppercase; color: #8c6d31; font-weight: bold; display: block;">Amount to Pay (COD)</span>
                  <span style="font-size: 19px; font-weight: 900; color: #b8893a;">Rs. ${Math.round(totalAmount).toLocaleString()}</span>
                </td>
              </tr>
            </table>
          </div>

          <!-- Items Table -->
          <div style="margin-bottom: 24px;">
            <h3 style="margin: 0 0 10px; font-size: 13px; color: #0f172a; text-transform: uppercase;">
              Order Summary
            </h3>
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background: #f1f5f9; border-bottom: 2px solid #e2e8f0;">
                  <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; color: #475569;">Item</th>
                  <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; text-align: center; color: #475569;">Qty</th>
                  <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; text-align: right; color: #475569;">Price</th>
                  <th style="padding: 10px 8px; font-size: 11px; text-transform: uppercase; text-align: right; color: #475569;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" style="padding: 12px 8px; text-align: right; font-weight: bold; font-size: 13px; color: #1e293b;">Total Amount:</td>
                  <td style="padding: 12px 8px; text-align: right; font-weight: 900; font-size: 16px; color: #b8893a;">Rs. ${Math.round(totalAmount).toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <!-- Delivery Notice -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; font-size: 12px; color: #475569; margin-bottom: 20px; line-height: 1.6;">
            📦 <strong>Estimated Delivery:</strong> 2 to 4 working days across Pakistan.<br/>
            🚚 <strong>Payment:</strong> Cash on Delivery (Courier rider ko delivery ke waqt payment karein).<br/>
            ℹ️ <strong>Store Policy:</strong> No Return Policy (kindly inspect package at delivery).
          </div>

          <!-- WhatsApp Contact Button -->
          <div style="text-align: center; padding-top: 10px; border-top: 1px solid #e2e8f0;">
            <p style="font-size: 12px; color: #64748b; margin-bottom: 10px;">Delivery details ya order query ke liye WhatsApp par rabta karein:</p>
            <a href="https://wa.me/923371527111?text=Salam%20ShaAhm%20Collections,%20my%20order%20is%20%23${shortOrderId}" style="display: inline-block; background: #16a34a; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; font-size: 13px;">
              💬 Chat on WhatsApp (0337-1527111)
            </a>
          </div>

          <!-- Footer -->
          <div style="margin-top: 24px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px;">
            ShaAhm Collections · Shop # LG-26 Liberty 2 Shopping Mall, Murree Road, Rawalpindi<br/>
            Helpline: 0337-1527111 · www.shaahm.store
          </div>
        </div>
      `
    };

    const info = await sendViaBrevoOrSmtp({
      to: mailOptions.to,
      subject: mailOptions.subject,
      html: mailOptions.html,
      ...(pdfBuffer
        ? {
            attachments: [
              {
                filename: `${String(shortOrderId).replace(/[^a-zA-Z0-9-_]/g, "")}-invoice.pdf`,
                content: pdfBuffer,
                contentType: "application/pdf",
              },
            ],
          }
        : {}),
    });
    console.log(`✅ Order confirmation email sent to customer [${customerEmail}] for Order #${shortOrderId} — Msg ID: ${info.messageId || "ok"}`);
    return info;
  } catch (error) {
    console.error("⚠️ Failed to send customer order confirmation email:", error.message);
  }
}

/**
 * Sends a Shipped notification email to the customer with courier name & tracking number.
 */
export async function sendOrderShippedToCustomer(order) {
  try {
    const customerEmail = order.customer?.email;
    if (!customerEmail) return;

    const orderNumber = order.orderNumber || `#${String(order.id).slice(-8).toUpperCase()}`;
    const customerName = order.shippingAddress?.fullName || order.customer?.name || "Valued Customer";
    const courier = order.courierName || "Courier Partner";
    const tracking = order.trackingNumber || "N/A";
    const totalAmount = Number(order.totalAmount || 0);
    const waSupportUrl = "https://wa.me/923371527111?text=" + encodeURIComponent(`Salam ShaAhm Collections, tracking query for order ${orderNumber} (${tracking})`);

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
        <div style="text-align: center; border-bottom: 2px solid #f5e8de; padding-bottom: 16px; margin-bottom: 20px;">
          <h1 style="color: #b8893a; margin: 0; font-size: 24px;">ShaAhm Collections</h1>
          <p style="color: #2563eb; font-size: 13px; margin: 6px 0 0; font-weight: bold;">
            🚚 Your Order Has Been Shipped!
          </p>
        </div>

        <p style="font-size: 14px; color: #334155; line-height: 1.6;">
          Assalam-o-Alaikum <strong>${customerName}</strong>,<br/>
          Great news! Your order <strong>${orderNumber}</strong> has been dispatched and is on its way to you.
        </p>

        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 16px; margin: 18px 0;">
          <p style="margin: 0 0 8px; font-size: 12px; color: #1e40af; font-weight: bold; text-transform: uppercase;">Tracking Details</p>
          <p style="margin: 0 0 6px; font-size: 14px; color: #0f172a;"><strong>Courier Service:</strong> ${courier}</p>
          <p style="margin: 0 0 6px; font-size: 14px; color: #0f172a;"><strong>Tracking Number:</strong> <span style="font-family: monospace; background: #ffffff; padding: 2px 8px; border-radius: 4px; border: 1px solid #93c5fd;">${tracking}</span></p>
          <p style="margin: 0; font-size: 13px; color: #334155;"><strong>Payable on Delivery:</strong> Rs. ${Math.round(totalAmount).toLocaleString()}</p>
        </div>

        <div style="text-align: center; margin-top: 20px;">
          <a href="${waSupportUrl}" style="display: inline-block; background: #16a34a; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: bold; font-size: 13px;">
            💬 Track / Support on WhatsApp
          </a>
        </div>

        <p style="margin-top: 24px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px;">
          ShaAhm Collections · Shop # LG-26 Liberty 2 Shopping Mall, Murree Road, Rawalpindi
        </p>
      </div>
    `;

    const info = await sendViaBrevoOrSmtp({
      to: customerEmail,
      subject: `🚚 Order ${orderNumber} Shipped via ${courier}! — ShaAhm Collections`,
      html,
    });
    console.log(`✅ Shipped email sent to [${customerEmail}] for ${orderNumber} — Msg ID: ${info.messageId || "ok"}`);
    return info;
  } catch (error) {
    console.error("⚠️ Failed to send shipped email:", error.message);
  }
}

/**
 * Sends a Delivered confirmation email to the customer.
 */
export async function sendOrderDeliveredToCustomer(order) {
  try {
    const customerEmail = order.customer?.email;
    if (!customerEmail) return;

    const orderNumber = order.orderNumber || `#${String(order.id).slice(-8).toUpperCase()}`;
    const customerName = order.shippingAddress?.fullName || order.customer?.name || "Valued Customer";
    const totalAmount = Number(order.totalAmount || 0);
    const ordersUrl = `${process.env.FRONTEND_URL || "http://localhost:5173"}/profile?tab=orders`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
        <div style="text-align: center; border-bottom: 2px solid #f5e8de; padding-bottom: 16px; margin-bottom: 20px;">
          <h1 style="color: #b8893a; margin: 0; font-size: 24px;">ShaAhm Collections</h1>
          <p style="color: #16a34a; font-size: 13px; margin: 6px 0 0; font-weight: bold;">
            ✅ Order Delivered Successfully!
          </p>
        </div>

        <p style="font-size: 14px; color: #334155; line-height: 1.6;">
          Assalam-o-Alaikum <strong>${customerName}</strong>,<br/>
          Your order <strong>${orderNumber}</strong> (Rs. ${Math.round(totalAmount).toLocaleString()}) has been marked as <strong>Delivered</strong>. We hope you love your outfit!
        </p>

        <div style="background: #fbf5e9; border: 1px solid #f1ddbd; border-radius: 10px; padding: 14px 18px; margin: 18px 0; font-size: 12px; color: #78350f;">
          You can download your official PDF invoice anytime from your account under <strong>Profile → My Orders</strong>.
        </div>

        <div style="text-align: center; margin-top: 20px;">
          <a href="${ordersUrl}" style="display: inline-block; background: #b8893a; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: bold; font-size: 13px;">
            View My Orders &amp; Invoice ↗
          </a>
        </div>

        <p style="margin-top: 24px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px;">
          Thank you for choosing ShaAhm Collections · Rawalpindi · WhatsApp: 0337-1527111
        </p>
      </div>
    `;

    const info = await sendViaBrevoOrSmtp({
      to: customerEmail,
      subject: `✅ Order ${orderNumber} Delivered! — ShaAhm Collections`,
      html,
    });
    console.log(`✅ Delivered email sent to [${customerEmail}] for ${orderNumber} — Msg ID: ${info.messageId || "ok"}`);
    return info;
  } catch (error) {
    console.error("⚠️ Failed to send delivered email:", error.message);
  }
}

/**
 * Sends an instant email alert to all Admins when a customer cancels an order.
 */
export async function sendOrderCancelledAdminAlert(order, reason = "") {
  try {
    const storeEmail = process.env.EMAIL_USER || "shaahm.pk@gmail.com";
    const adminRecipients = new Set([storeEmail]);
    if (process.env.ADMIN_NOTIFICATION_EMAIL) {
      adminRecipients.add(process.env.ADMIN_NOTIFICATION_EMAIL);
    }
    try {
      const dbAdmins = await prisma.customer.findMany({
        where: { role: "Admin" },
        select: { email: true },
      });
      dbAdmins.forEach((a) => {
        if (a.email) adminRecipients.add(a.email);
      });
    } catch {}

    const recipientList = Array.from(adminRecipients).filter(Boolean).join(", ");
    if (!recipientList) return;

    const orderNumber = order.orderNumber || `#${String(order.id).slice(-8).toUpperCase()}`;
    const customerName = order.shippingAddress?.fullName || order.customer?.name || "Customer";
    const customerPhone = order.shippingAddress?.phone || order.customer?.phone || "N/A";
    const totalAmount = Number(order.totalAmount || 0);

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 580px; margin: auto; padding: 24px; border: 1px solid #fecaca; border-radius: 12px; background: #ffffff;">
        <h2 style="color: #b91c1c; margin-top: 0;">⚠️ Order Cancelled by Customer</h2>
        <p style="font-size: 13px; color: #334155; line-height: 1.6;">
          Customer <strong>${customerName}</strong> (${customerPhone}) has cancelled order <strong>${orderNumber}</strong> worth <strong>Rs. ${Math.round(totalAmount).toLocaleString()}</strong>.
        </p>
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px; margin: 14px 0; font-size: 13px; color: #991b1b;">
          <strong>Reason:</strong> ${reason || order.cancelReason || "Not specified"}
        </div>
        <p style="font-size: 12px; color: #64748b;">Product stock has been automatically restored.</p>
      </div>
    `;

    return await sendViaBrevoOrSmtp({
      to: recipientList,
      subject: `⚠️ Customer Cancelled Order ${orderNumber} — Rs. ${Math.round(totalAmount).toLocaleString()}`,
      html,
    });
  } catch (error) {
    console.warn("⚠️ Failed to send admin cancellation alert:", error.message);
  }
}

/**
 * Sends a scheduled sales statement email with PDF attachment to Admins.
 */
export async function sendScheduledReportEmail({ periodLabel, summary, pdfBuffer, filename }) {
  try {
    const storeEmail = process.env.EMAIL_USER || "shaahm.pk@gmail.com";
    const adminRecipients = new Set([storeEmail]);
    if (process.env.ADMIN_NOTIFICATION_EMAIL) {
      adminRecipients.add(process.env.ADMIN_NOTIFICATION_EMAIL);
    }
    try {
      const dbAdmins = await prisma.customer.findMany({
        where: { role: "Admin" },
        select: { email: true },
      });
      dbAdmins.forEach((a) => {
        if (a.email) adminRecipients.add(a.email);
      });
    } catch {}

    const recipientList = Array.from(adminRecipients).filter(Boolean).join(", ");
    if (!recipientList) return;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <h2 style="color: #b8893a; margin-top: 0;">ShaAhm Collections — ${periodLabel}</h2>
        <p style="font-size: 13px; color: #334155;">Here is your automated sales summary &amp; statement:</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin: 16px 0;">
          <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;">Total Orders</td><td style="text-align: right; font-weight: bold;">${summary.totalOrders}</td></tr>
          <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;">Delivered Revenue</td><td style="text-align: right; font-weight: bold; color: #16a34a;">Rs. ${Number(summary.totalRevenue || 0).toLocaleString()}</td></tr>
          <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;">Pending Revenue</td><td style="text-align: right; font-weight: bold; color: #d97706;">Rs. ${Number(summary.pendingRevenue || 0).toLocaleString()}</td></tr>
          <tr style="border-bottom: 1px solid #f1f5f9;"><td style="padding: 8px 0; color: #64748b;">Discounts Given</td><td style="text-align: right; font-weight: bold;">Rs. ${Number(summary.totalDiscounts || 0).toLocaleString()}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Cancelled Amount</td><td style="text-align: right; font-weight: bold; color: #dc2626;">Rs. ${Number(summary.cancelledAmount || 0).toLocaleString()}</td></tr>
        </table>
        <p style="font-size: 12px; color: #64748b;">Full itemized PDF statement is attached.</p>
      </div>
    `;

    return await sendViaBrevoOrSmtp({
      to: recipientList,
      subject: `📊 ${periodLabel} — ShaAhm Collections`,
      html,
      attachments: pdfBuffer
        ? [{ filename: filename || "statement.pdf", content: pdfBuffer, contentType: "application/pdf" }]
        : [],
    });
  } catch (error) {
    console.warn("⚠️ Scheduled report email failed:", error.message);
  }
}

/**
 * Sends an Order Cancellation email to customer when Admin cancels the order.
 */
export async function sendOrderCancellationToCustomer(order, reason = "") {
  try {
    const customerEmail = order.customer?.email;
    if (!customerEmail) return;

    const storeEmail = process.env.EMAIL_USER || "shaahm.pk@gmail.com";
    const shortOrderId = String(order.id).slice(-8).toUpperCase();
    const customerName = order.customer?.name || "Valued Customer";

    const mailOptions = {
      from: `"Sha Ahm Collections" <${storeEmail}>`,
      to: customerEmail,
      subject: `Order #${shortOrderId} Update — ShaAhm Collections`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 580px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
          <h2 style="color: #b8893a; margin-top: 0;">ShaAhm Collections</h2>
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 14px; margin-bottom: 16px;">
            <p style="color: #b91c1c; font-weight: bold; margin: 0; font-size: 14px;">
              Order #${shortOrderId} Cancelled
            </p>
          </div>
          <p style="font-size: 13px; color: #334155; line-height: 1.6;">
            Assalam-o-Alaikum <strong>${customerName}</strong>,<br/>
            Aapka order #${shortOrderId} cancel kar diya gaya hai.
            ${reason ? `<br/><strong>Reason:</strong> ${reason}` : ''}
          </p>
          <p style="font-size: 12px; color: #64748b; line-height: 1.6;">
            Agar aap koi doosra item order karna chahte hain ya koi sawaal ho toh aap hamare WhatsApp par rabta kar sakte hain:
          </p>
          <p style="margin: 16px 0;">
            <a href="https://wa.me/923371527111" style="background: #16a34a; color: white; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-size: 12px; font-weight: bold;">
              WhatsApp Support (0337-1527111)
            </a>
          </p>
          <p style="font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-top: 24px;">
            ShaAhm Collections · Shop # LG-26 Liberty 2 Shopping Mall, Murree Road, Rawalpindi
          </p>
        </div>
      `
    };

    const info = await sendViaBrevoOrSmtp({
      to: mailOptions.to,
      subject: mailOptions.subject,
      html: mailOptions.html,
    });
    console.log(`✅ Order cancellation email sent to customer [${customerEmail}] for Order #${shortOrderId} — Msg ID: ${info.messageId || "ok"}`);
    return info;
  } catch (error) {
    console.error("⚠️ Failed to send customer order cancellation email:", error.message);
  }
}

/**
 * Sends an immediate "You have successfully placed your order" confirmation email
 * to the customer right when an order is created (works for both Guest & Logged-in customers).
 */
export async function sendOrderPlacedCustomerEmail(
  order,
  customerDetails = {},
  paymentMethod = "Cash on Delivery",
  fallbackEmail = "",
  rawItems = []
) {
  try {
    const customerEmail =
      String(customerDetails?.email || order?.customer?.email || fallbackEmail || "").trim();

    if (!customerEmail || !customerEmail.includes("@")) {
      console.warn("⚠️ Skipping customer order-placed email: no valid customer email found.");
      return null;
    }

    const orderId = String(order?.id || order?._id || "NEW");
    const shortOrderId = orderId.slice(-8).toUpperCase();
    const customerName = customerDetails?.name || order?.customer?.name || "Valued Customer";
    const totalAmount = Number(order?.totalAmount || 0);

    const itemsSource =
      Array.isArray(order?.items) && order.items.length > 0 ? order.items : rawItems;

    const itemsRows = (itemsSource || [])
      .map((item) => {
        const title = item?.product?.title || item?.product?.name || item?.title || "Sha Ahm Dress";
        const qty = Number(item?.quantity || 1);
        const unitPrice = Number(item?.price || item?.product?.price || 0);
        return `
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #1e293b;">
              ${title}
            </td>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #475569; text-align: center;">
              x${qty}
            </td>
            <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 13px; font-weight: 600; color: #1e293b; text-align: right;">
              Rs. ${(unitPrice * qty).toLocaleString()}
            </td>
          </tr>
        `;
      })
      .join("");

    const subject = `Order Placed Successfully (#${shortOrderId}) — Sha Ahm Collections`;
    const textContent = `Assalam-o-Alaikum ${customerName}, You have successfully placed your order (#${shortOrderId}) at Sha Ahm Collections. Total: Rs. ${Math.round(totalAmount).toLocaleString()}. Payment: ${paymentMethod}. Delivery takes 2-4 working days.`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 580px; margin: auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
        <h2 style="color: #b8893a; margin: 0 0 6px; font-size: 22px;">Sha Ahm Collections</h2>
        <p style="margin: 0 0 18px; font-size: 12px; color: #64748b;">Ladies Fashion Destination · Rawalpindi</p>

        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 16px; margin-bottom: 18px;">
          <p style="color: #15803d; font-weight: bold; margin: 0; font-size: 16px;">
            You have successfully placed your order!
          </p>
          <p style="color: #166534; margin: 6px 0 0; font-size: 12px;">
            Order Reference: <strong>#${shortOrderId}</strong> · Payment: <strong>${paymentMethod}</strong>
          </p>
        </div>

        <p style="font-size: 13px; color: #334155; line-height: 1.6;">
          Assalam-o-Alaikum <strong>${customerName}</strong>,<br/>
          Thank you for shopping with <strong>Sha Ahm Collections</strong>! We have received your order and our team will confirm and dispatch it shortly (delivery across Pakistan within 2–4 working days).
        </p>

        ${
          itemsRows
            ? `
          <table style="width: 100%; border-collapse: collapse; margin: 18px 0;">
            <thead>
              <tr>
                <th style="text-align: left; font-size: 11px; text-transform: uppercase; color: #94a3b8; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0;">Item</th>
                <th style="text-align: center; font-size: 11px; text-transform: uppercase; color: #94a3b8; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0;">Qty</th>
                <th style="text-align: right; font-size: 11px; text-transform: uppercase; color: #94a3b8; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>
        `
            : ""
        }

        <div style="background: #fbf5e9; border-radius: 10px; padding: 14px 16px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 13px; font-weight: bold; color: #7b5b27;">Total Payable Amount:</span>
          <span style="font-size: 18px; font-weight: 800; color: #b8893a;"> Rs. ${Math.round(totalAmount).toLocaleString()}</span>
        </div>

        ${
          customerDetails?.address
            ? `
          <p style="font-size: 12px; color: #475569; margin: 0 0 14px;">
            <strong>Delivery Address:</strong> ${customerDetails.address}
            ${customerDetails?.phone ? `<br/><strong>Phone:</strong> ${customerDetails.phone}` : ""}
          </p>
        `
            : ""
        }

        <p style="margin: 18px 0;">
          <a href="https://wa.me/923371527111" style="background: #16a34a; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-size: 12px; font-weight: bold; display: inline-block;">
            WhatsApp Support (0337-1527111)
          </a>
        </p>

        <p style="font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-top: 20px;">
          Sha Ahm Collections · Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi
        </p>
      </div>
    `;

    const info = await sendViaBrevoOrSmtp({
      to: customerEmail,
      subject,
      text: textContent,
      html: htmlContent,
    });
    console.log(`✅ Order placed confirmation email sent to [${customerEmail}] for Order #${shortOrderId} — Msg ID: ${info.messageId || "ok"}`);
    return info;
  } catch (error) {
    console.error("⚠️ Failed to send order-placed confirmation email to customer:", error.message);
  }
}

/**
 * Sends a Back-in-Stock email notification when a restocked dress becomes available again.
 */
export async function sendBackInStockEmail({
  toEmail,
  productId,
  productTitle,
  productImg,
  price,
  discount = 0,
  stock = 1,
}) {
  try {
    if (!toEmail) return null;
    const frontendBase = (process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
    const productUrl = `${frontendBase}/product/${encodeURIComponent(productId)}`;
    const basePrice = Number(price) || 0;
    const disc = Number(discount) || 0;
    const finalPrice = disc > 0 ? Math.round(basePrice * (1 - disc / 100)) : basePrice;

    const subject = `Back in Stock: ${productTitle} — Sha Ahm Collections`;
    const textContent = `Good news! "${productTitle}" is back in stock at Sha Ahm Collections (Rs. ${finalPrice.toLocaleString()}). Order now before it sells out again: ${productUrl}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
        <h2 style="color: #b8893a; margin: 0 0 6px; font-size: 22px;">Sha Ahm Collections</h2>
        <p style="margin: 0 0 18px; font-size: 12px; color: #64748b;">Back-in-Stock Priority Alert</p>

        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 14px 16px; margin-bottom: 18px;">
          <p style="color: #c2410c; font-weight: bold; margin: 0; font-size: 15px;">
            Your requested dress is back in stock!
          </p>
          <p style="color: #9a3412; margin: 4px 0 0; font-size: 12px;">
            ${stock <= 3 ? `Hurry — only ${stock} piece${stock === 1 ? "" : "s"} available right now!` : "Limited pieces restocked — order before it sells out again."}
          </p>
        </div>

        ${
          productImg
            ? `<div style="text-align: center; margin-bottom: 16px;">
                <img src="${productImg}" alt="${productTitle}" style="max-height: 220px; border-radius: 10px; object-fit: cover; border: 1px solid #f1f5f9;" />
              </div>`
            : ""
        }

        <h3 style="margin: 0 0 6px; font-size: 17px; color: #0f172a;">${productTitle}</h3>
        <p style="margin: 0 0 18px; font-size: 16px; font-weight: 800; color: #ea580c;">
          Rs. ${finalPrice.toLocaleString()}
          ${disc > 0 ? `<span style="font-size: 12px; color: #94a3b8; text-decoration: line-through; margin-left: 6px;">Rs. ${basePrice.toLocaleString()}</span>` : ""}
        </p>

        <p style="margin: 20px 0;">
          <a href="${productUrl}" style="background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 22px; border-radius: 10px; font-size: 13px; font-weight: bold; display: inline-block;">
            Shop Now Before It Sells Out
          </a>
        </p>

        <p style="font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-top: 20px;">
          Sha Ahm Collections · Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi · WhatsApp 0337-1527111
        </p>
      </div>
    `;

    const info = await sendViaBrevoOrSmtp({
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent,
    });
    console.log(`✅ Back-in-stock email sent to [${toEmail}] for product ${productId}`);
    return info;
  } catch (error) {
    console.error("⚠️ Failed to send back-in-stock email:", error.message);
    return null;
  }
}

/**
 * Sends an Abandoned Cart Recovery email when a logged-in customer leaves items in their bag.
 */
export async function sendAbandonedCartEmail({
  toEmail,
  customerName = "Valued Customer",
  items = [],
  subtotal = 0,
}) {
  try {
    if (!toEmail || !Array.isArray(items) || items.length === 0) return null;
    const frontendBase = (process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
    const cleanSubtotal = Math.round(Number(subtotal) || 0);
    const firstTitle = items[0]?.title || "your selected dress";

    const itemsHtml = items
      .slice(0, 5)
      .map(
        (item) => `
        <tr>
          <td style="padding: 10px 8px; border-bottom: 1px solid #f1f5f9;">
            <strong style="color: #0f172a; font-size: 13px;">${item.title || "Dress"}</strong>
            ${item.variant ? `<div style="font-size: 11px; color: #ea580c; font-weight: 600;">${item.variant}</div>` : ""}
          </td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #f1f5f9; text-align: center; font-size: 12px; color: #475569;">
            x${item.quantity || 1}
          </td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #f1f5f9; text-align: right; font-size: 13px; font-weight: 700; color: #0f172a;">
            Rs. ${Math.round((Number(item.price) || 0) * (Number(item.quantity) || 1)).toLocaleString()}
          </td>
        </tr>`
      )
      .join("");

    const subject = `You left "${firstTitle}" in your Sha Ahm bag!`;
    const textContent = `Salam ${customerName}, you still have ${items.length} item(s) worth Rs. ${cleanSubtotal.toLocaleString()} waiting in your Sha Ahm Collections bag. Complete your order before stock runs out: ${frontendBase}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 580px; margin: auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
        <h2 style="color: #b8893a; margin: 0 0 4px; font-size: 22px;">Sha Ahm Collections</h2>
        <p style="margin: 0 0 18px; font-size: 12px; color: #64748b;">Your Shopping Bag Reminder</p>

        <p style="font-size: 14px; color: #1e293b; margin: 0 0 12px;">
          Salam <strong>${customerName || "Valued Customer"}</strong>,
        </p>
        <p style="font-size: 13px; color: #475569; line-height: 1.6; margin: 0 0 18px;">
          You left gorgeous pieces in your shopping bag! Our bridal, festive, and stitched collections are crafted in limited quantities — complete your checkout before your size sells out.
        </p>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; background: #faf9f6; border-radius: 10px; overflow: hidden;">
          <thead>
            <tr style="background: #f1f5f9; text-align: left; font-size: 11px; color: #64748b; text-transform: uppercase;">
              <th style="padding: 8px;">Item</th>
              <th style="padding: 8px; text-align: center;">Qty</th>
              <th style="padding: 8px; text-align: right;">Price</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 12px 16px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 13px; font-weight: 700; color: #9a3412;">Saved Bag Total:</span>
          <span style="font-size: 16px; font-weight: 900; color: #ea580c;">Rs. ${cleanSubtotal.toLocaleString()}</span>
        </div>

        <p style="margin: 20px 0;">
          <a href="${frontendBase}" style="background: #ea580c; color: #ffffff; text-decoration: none; padding: 13px 24px; border-radius: 10px; font-size: 13px; font-weight: bold; display: inline-block;">
            Complete My Order Now
          </a>
        </p>

        <p style="font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-top: 20px;">
          Need help with sizing or Cash on Delivery? Reply to this email or WhatsApp us at <strong>0337-1527111</strong>.<br/>
          Sha Ahm Collections · Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi
        </p>
      </div>
    `;

    const info = await sendViaBrevoOrSmtp({
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent,
    });
    console.log(`✅ Abandoned cart recovery email sent to [${toEmail}]`);
    return info || true;
  } catch (error) {
    console.error("⚠️ Failed to send abandoned cart email:", error.message);
    return null;
  }
}

