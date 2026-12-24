import prisma from '../config/db.js';
import redis from '../config/redisClients.js';
import { fastCacheInvalidate } from '../utils/fastCache.js';
import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { GUMROAD_ACCESS_TOKEN } from '../config/gumroad.js';
import { generateOrderNumber } from './orderTrackingService.js';

const hasPerSizeStockEntries = (entries) =>
  Array.isArray(entries) &&
  entries.some((t) => t?.stock !== undefined && t?.stock !== null && t?.stock !== '');

const computeSyncedTotalStock = (entries, fallbackStock = 0) => {
  if (hasPerSizeStockEntries(entries)) {
    return entries.reduce(
      (sum, t) => sum + Math.max(0, Math.floor(Number(t?.stock) || 0)),
      0
    );
  }
  return Math.max(0, Math.floor(Number(fallbackStock) || 0));
};

const normalizeSizeEntries = (raw) => {
  if (!Array.isArray(raw)) return null;
  const cleaned = raw
    .map((row) => {
      const code = String(row?.code || row?.label || '').trim();
      if (!code) return null;
      const entry = {
        code,
        label: String(row?.label || code).trim(),
        hint: row?.hint ? String(row.hint).trim() : '',
      };
      if (row?.stock !== undefined && row?.stock !== null && row?.stock !== '') {
        entry.stock = Math.max(0, Math.floor(Number(row.stock) || 0));
      }
      if (Number(row?.originalPrice) > 0) {
        entry.originalPrice = Number(row.originalPrice);
      }
      if (Number(row?.finalPrice) > 0) {
        entry.finalPrice = Number(row.finalPrice);
      }
      return entry;
    })
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : null;
};

const extractSizeCodeFromVariant = (variant) => {
  const raw = String(variant || '').trim();
  if (!raw) return '';
  const sizePrefixMatch = raw.match(/size\s*:\s*(.+)$/i);
  if (sizePrefixMatch) return sizePrefixMatch[1].trim().toLowerCase();
  const dashMatch = raw.match(/[-–]\s*([^-–]+)$/);
  if (dashMatch) return dashMatch[1].trim().toLowerCase();
  const parenMatch = raw.match(/\(([^)]+)\)/);
  if (parenMatch) return parenMatch[1].trim().toLowerCase();
  return raw.toLowerCase();
};

export const findMatchingSizeIndex = (entries, variant) => {
  if (!Array.isArray(entries) || entries.length === 0) return -1;
  const extracted = extractSizeCodeFromVariant(variant);
  if (!extracted) return -1;
  const exactIdx = entries.findIndex((tier) => {
    const code = String(tier?.code || '').trim().toLowerCase();
    const label = String(tier?.label || '').trim().toLowerCase();
    return code === extracted || label === extracted;
  });
  if (exactIdx !== -1) return exactIdx;
  return -1;
};

const invalidateProductStockCaches = async (productIds = [], categoryIds = []) => {
  fastCacheInvalidate();
  const keys = ['products:all', 'storefront:home', 'products:new-arrivals', 'products:trending', 'products:top-discounted'];
  for (const pid of new Set(productIds.filter(Boolean))) {
    keys.push(`product:${pid}`);
  }
  for (const cid of new Set(categoryIds.filter(Boolean))) {
    keys.push(`products:category:${cid}`, `category:products:${cid}`);
  }
  try {
    await Promise.race([
      redis.del(...keys),
      new Promise((resolve) => setTimeout(resolve, 1000)),
    ]);
  } catch {
    // Graceful fallback when Redis is offline
  }
};


export const createCustomerService = async (name, email, password) => {
  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const customer = await prisma.customer.create({
      data: {
        name,
        email,
        password: hashedPassword
      }
    });

    return customer;
  } catch (error) {
    console.error('Error in createCustomerService:', error);
    throw error;
  }
};

export const createProductService = async (
  name,
  price,
  title,
  description,
  CategoryId,
  productImg,
  Discount,
  isTrending = false,
  images = [],
  stock = 100,
  extraFields = {}
) => {
  try {
    const { sizePricing = null, sizeChartImg = null, instructions = null } = extraFields || {};
    const normalizedSizePricing = normalizeSizeEntries(sizePricing);
    const parsedStock = normalizedSizePricing && hasPerSizeStockEntries(normalizedSizePricing)
      ? computeSyncedTotalStock(normalizedSizePricing, stock)
      : Number.isFinite(Number(stock))
      ? Math.max(0, Math.floor(Number(stock)))
      : 100;
    const product = await prisma.products.create({
      data: {
        name,
        price,
        title,
        description,
        CategoryId,
        productImg,
        images: Array.isArray(images) && images.length > 0 ? images : [productImg],
        Discount,
        stock: parsedStock,
        isTrending: Boolean(isTrending),
        sizePricing: normalizedSizePricing,
        sizeChartImg: sizeChartImg ? String(sizeChartImg).trim() : null,
        instructions: instructions ? String(instructions).trim() : null,
      }
    });

    return product;
  } catch (error) {
    console.error('Error in createProductService:', error);
    throw error;
  }
};



export const createCategoryService = async (name, description, CategoryImg) => {
  try {
    const category = await prisma.categories.create({
      data: {
        name,
        description,
        CategoryImg
      }
    });

    return category;
  } catch (error) {
    console.error('Error in createCategoryService:', error);
    throw error;
  }
};


export const getProductByIdService = async (productId) => {
  // Fetch product by ID and include category details
  const product = await prisma.products.findUnique({
    where: {
      id: productId, // Change to parseInt(productId) if your schema uses Int IDs
    },
    include: {
      category: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!product) {
    const error = new Error('Product not found');
    error.statusCode = 404;
    throw error;
  }

  return product;
};

export const createOrderItemService = async (orderId, productId, quantity, price) => {
  try {
    const orderItem = await prisma.orderItems.create({
      data: {
        orderId,
        productId,
        quantity,
        price
      }
    });

    return orderItem;
  } catch (error) {
    console.error('Error in createOrderItemService:', error);
    throw error;
  }
};


export const getOrderDetailsService = async (orderId) => {
  try {
    const order = await prisma.orders.findUnique({
      where: { id: orderId },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        orderItems: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                title: true,
                price: true,
                description: true,
                category: {
                  select: {
                    id: true,
                    name: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!order) {
      throw new Error('Order not found');
    }

    // Calculate total amount
    const totalAmount = order.orderItems.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);

    return {
      ...order,
      totalAmount
    };
  } catch (error) {
    console.error('Error in getOrderDetailsService:', error);
    throw error;
  }
};


export const findOrCreateGuestCustomerService = async ({ name, email, phone } = {}) => {
  let normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail && phone) {
    const cleanPhone = String(phone).replace(/\D/g, '');
    if (cleanPhone) {
      normalizedEmail = `guest-${cleanPhone}@shaahm.guest`;
    }
  }

  if (!normalizedEmail) {
    throw new Error('Customer email or phone is required for guest checkout.');
  }

  const existing = await prisma.customer.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, name: true, email: true, role: true },
  });
  if (existing) {
    return existing;
  }

  const hashedPassword = await bcrypt.hash(randomUUID(), 10);
  return prisma.customer.create({
    data: {
      name: (name || 'Guest Customer').trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'Customer',
      isVerified: false,
      isActive: true,
    },
    select: { id: true, name: true, email: true, role: true },
  });
};

export const createOrderService = async (
  customerId,
  items,
  role,
  promoCode = null,
  customerDetails = {},
  paymentMethod = 'COD',
  deliveryCharges = 0,
  loyaltyOptions = {}
) => {
  try {
    const productIds = [...new Set(items.map((i) => i.productId))];

    const [customer, products] = await Promise.all([
      prisma.customer.findUnique({
        where: { id: customerId },
        select: { id: true, name: true, email: true, phone: true, address: true, city: true, loyaltyPoints: true },
      }),
      prisma.products.findMany({
        where: { id: { in: productIds } },
        include: { category: { select: { name: true } } },
      }),
    ]);

    if (!customer) {
      throw new Error("Customer not found");
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    let rawSubtotal = 0;
    const baseItems = items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new Error(`Product with ID ${item.productId} not found`);
      }
      const discount = Number(product.Discount) || 0;
      let unitPrice = discount > 0 ? product.price * (1 - discount / 100) : product.price;

      const variantStr = String(item.variant || item.size || '').toLowerCase();
      const matchedSizeIdx = findMatchingSizeIndex(product.sizePricing, item.variant || item.size);
      const matchedTier =
        matchedSizeIdx !== -1 && Array.isArray(product.sizePricing)
          ? product.sizePricing[matchedSizeIdx]
          : null;

      if (matchedTier && Number(matchedTier.finalPrice) > 0) {
        unitPrice = Number(matchedTier.finalPrice);
      } else if (!Array.isArray(product.sizePricing) || product.sizePricing.length === 0) {
        const isSilicon =
          (product.category?.name || '').toLowerCase().includes('silicon') ||
          (product.title || '').toLowerCase().includes('silicone breast form');
        if (isSilicon) {
          if (variantStr.includes('large')) unitPrice = 15000;
          else if (variantStr.includes('medium')) unitPrice = 12000;
          else if (variantStr.includes('small')) unitPrice = 10000;
        }
      }

      const qty = Math.max(1, Number(item.quantity) || 1);
      if (
        matchedTier &&
        matchedTier.stock !== undefined &&
        matchedTier.stock !== null &&
        matchedTier.stock !== ''
      ) {
        const availableSizeStock = Math.max(0, Math.floor(Number(matchedTier.stock) || 0));
        if (availableSizeStock <= 0 || qty > availableSizeStock) {
          const err = new Error(
            availableSizeStock <= 0
              ? `Size ${matchedTier.label || matchedTier.code} for "${product.title || product.name}" is out of stock.`
              : `Only ${availableSizeStock} piece(s) left for "${product.title || product.name}" in size ${matchedTier.label || matchedTier.code}.`
          );
          err.statusCode = 400;
          throw err;
        }
      }

      rawSubtotal += unitPrice * qty;
      return {
        productId: item.productId,
        variant: item.variant || item.size || null,
        quantity: qty,
        unitPrice,
        categoryName: product.category?.name || '',
        matchedSizeIdx,
      };
    });

    let appliedPromoCode = null;
    let appliedDiscountPercent = 0;

    if (promoCode && String(promoCode).trim()) {
      const validated = await validatePromoCodeService(promoCode, rawSubtotal);
      appliedPromoCode = validated.promo.code;
      appliedDiscountPercent = validated.promo.discountPercent;
    }

    const subtotal = Math.round(rawSubtotal);
    const discountAmount =
      appliedDiscountPercent > 0 ? Math.round((subtotal * appliedDiscountPercent) / 100) : 0;

    // Validate points redemption (1 point = Rs. 1, up to 50% of discounted subtotal)
    const requestedPoints = Math.max(0, Math.floor(Number(loyaltyOptions?.pointsToRedeem) || 0));
    let loyaltyDiscount = 0;
    if (requestedPoints > 0) {
      const maxRedeemable = Math.floor(Math.max(0, subtotal - discountAmount) * 0.5);
      const availablePoints = Math.max(0, Number(customer.loyaltyPoints) || 0);
      loyaltyDiscount = Math.min(requestedPoints, availablePoints, maxRedeemable);
    }

    const totalDiscount = discountAmount + loyaltyDiscount;
    const cleanDelivery = Math.max(0, Number(deliveryCharges) || 0);
    const totalAmount = Math.max(0, Math.round(subtotal - totalDiscount + cleanDelivery));

    const orderItemsData = baseItems.map((item) => {
      const finalUnitPrice =
        appliedDiscountPercent > 0
          ? item.unitPrice * (1 - appliedDiscountPercent / 100)
          : item.unitPrice;
      return {
        productId: item.productId,
        ...(item.variant ? { variant: item.variant } : {}),
        quantity: item.quantity,
        price: Number(finalUnitPrice.toFixed(2)),
      };
    });

    const orderNumber = await generateOrderNumber();
    const shippingAddress = {
      fullName: String(customerDetails?.name || customer.name || 'Customer').trim(),
      phone: String(customerDetails?.phone || customer.phone || '').trim(),
      addressLine: String(customerDetails?.address || customer.address || '').trim(),
      city: String(customerDetails?.city || customer.city || '').trim(),
      province: String(customerDetails?.province || '').trim() || null,
      postalCode: String(customerDetails?.postalCode || '').trim() || null,
    };

    const createdOrder = await prisma.orders.create({
      data: {
        orderNumber,
        customerId,
        status: 'PENDING',
        paymentMethod: String(paymentMethod || 'COD').toUpperCase(),
        paymentStatus: 'UNPAID',
        subtotal,
        discountAmount: totalDiscount,
        deliveryCharges: cleanDelivery,
        loyaltyPointsRedeemed: loyaltyDiscount,
        totalAmount,
        shippingAddress,
        statusHistory: [
          {
            status: 'PENDING',
            changedAt: new Date(),
            changedBy: String(customerId),
            note: 'Order placed by customer',
          },
        ],
        ...(appliedPromoCode ? { promoCode: appliedPromoCode, discountPercent: appliedDiscountPercent } : {}),
        orderItems: {
          create: orderItemsData,
        },
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true, address: true, city: true, role: true },
        },
        orderItems: {
          include: {
            product: true,
          },
        },
      },
    });

    // Decrement product stock (per-size when configured, otherwise overall stock) & invalidate caches
    const touchedProductIds = [];
    const touchedCategoryIds = [];
    const pendingProductUpdates = new Map();

    for (const item of baseItems) {
      const prod = productMap.get(item.productId);
      if (!prod) continue;
      touchedProductIds.push(prod.id);
      if (prod.CategoryId) touchedCategoryIds.push(prod.CategoryId);

      const currentState = pendingProductUpdates.get(prod.id) || {
        stock: Math.max(0, Math.floor(Number(prod.stock) || 0)),
        sizePricing: Array.isArray(prod.sizePricing)
          ? prod.sizePricing.map((row) => ({ ...row }))
          : null,
      };

      if (
        currentState.sizePricing &&
        hasPerSizeStockEntries(currentState.sizePricing) &&
        item.matchedSizeIdx !== -1 &&
        currentState.sizePricing[item.matchedSizeIdx]
      ) {
        const row = currentState.sizePricing[item.matchedSizeIdx];
        row.stock = Math.max(0, Math.floor(Number(row.stock) || 0) - item.quantity);
        currentState.stock = computeSyncedTotalStock(currentState.sizePricing, currentState.stock);
      } else {
        currentState.stock = Math.max(0, currentState.stock - item.quantity);
      }

      pendingProductUpdates.set(prod.id, currentState);
    }

    await Promise.all(
      Array.from(pendingProductUpdates.entries()).map(([pid, nextState]) =>
        prisma.products
          .update({
            where: { id: pid },
            data: {
              stock: nextState.stock,
              ...(nextState.sizePricing ? { sizePricing: nextState.sizePricing } : {}),
            },
          })
          .catch(() => {})
      )
    );

    if (touchedProductIds.length > 0) {
      await invalidateProductStockCaches(touchedProductIds, touchedCategoryIds);
    }

    if (appliedPromoCode) {
      prisma.promoCode
        .update({
          where: { code: appliedPromoCode },
          data: { usageCount: { increment: 1 } },
        })
        .catch((err) => console.warn('Promo usage increment warning:', err.message));
    }

    // Clear customer's abandoned cart once order is completed
    prisma.abandonedCart
      .deleteMany({ where: { customerId } })
      .catch((err) => console.warn('Abandoned cart cleanup warning:', err.message));

    return createdOrder;
  } catch (error) {
    console.error('Error in createOrderService:', error);
    throw error;
  }
};

export const getAllProductsService = async () => {
  try {
    const products = await prisma.products.findMany({
      include: {
        category: {
          select: {
            id: true,
            name: true,
            description: true
          }
        }
      }
    });
    return products;
  } catch (error) {
    console.error('Error in getAllProductsService:', error);
    throw error;
  }
};



const getCategorySortRank = (name = '') => {
  const n = String(name || '').toLowerCase().trim();
  if (n.includes('casual')) return 0;
  if (n.includes('party')) return 1;
  if (n.includes('embroid')) return 2;
  if (n.includes('bridal')) return 3;
  if (n.includes('under garment') || n.includes('undergarment')) return 4;
  if (n.includes('silicon')) return 5;
  return 99;
};

export const getAllCategoriesService = async () => {
  try {
    const categories = await prisma.categories.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
    return categories.sort((a, b) => {
      const rankDiff = getCategorySortRank(a?.name) - getCategorySortRank(b?.name);
      if (rankDiff !== 0) return rankDiff;
      return new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime();
    });
  } catch (error) {
    console.error('Error in getAllCategoriesService:', error);
    throw error;
  }
};



export const getAllAdminsService = async () => {
  try {
    const admins = await prisma.customer.findMany({
      where: { role: 'Admin' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return admins;
  } catch (error) {
    console.error('Error in getAllAdminsService:', error);
    throw error;
  }
};


export const convertToAdminService = async (id) => {
  try {
    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new Error('Customer not found');
    if (customer.role === 'Admin') throw new Error('Customer is already an Admin');

    const updated = await prisma.customer.update({
      where: { id },
      data: { role: 'Admin' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
    return updated;
  } catch (error) {
    console.error('Error in convertToAdminService:', error);
    throw error;
  }
};


export const findCustomerByEmailService = async (email) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
    return customer;
  } catch (error) {
    console.error('Error in findCustomerByEmailService:', error);
    throw error;
  }
};


export const getOverviewService = async () => {
  try {
    // Run all queries in parallel for best performance
    const [
      totalOrders,
      totalProducts,
      totalCustomers,
      allOrders,
      allOrderItems,
      lowStockProducts,
    ] = await Promise.all([
      prisma.orders.count(),
      prisma.products.count(),
      prisma.customer.count({ where: { role: 'Customer' } }),
      prisma.orders.findMany({
        select: {
          id: true,
          status: true,
          isDelivered: true,
          discountPercent: true,
          createdAt: true,
          orderItems: {
            select: { price: true, quantity: true },
          },
        },
      }),
      prisma.orderItems.findMany({
        select: {
          productId: true,
          price: true,
          quantity: true,
          product: {
            select: { id: true, title: true, name: true, productImg: true },
          },
        },
      }),
      prisma.products.findMany({
        where: { stock: { lt: 5 } },
        orderBy: [{ stock: 'asc' }, { createdAt: 'desc' }],
        take: 20,
        select: {
          id: true,
          name: true,
          title: true,
          price: true,
          Discount: true,
          stock: true,
          productImg: true,
          category: { select: { id: true, name: true } },
        },
      }),
    ]);

    // Calculate total revenue from all order items (price * quantity)
    const totalRevenue = allOrderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // Orders by Status breakdown
    const ordersByStatus = {
      PENDING: 0,
      CONFIRMED: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };

    // Build last 6 months revenue buckets
    const now = new Date();
    const monthBuckets = [];
    const monthMap = new Map();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = {
        key,
        month: d.toLocaleString('en-US', { month: 'short' }),
        revenue: 0,
        orders: 0,
      };
      monthBuckets.push(bucket);
      monthMap.set(key, bucket);
    }

    for (const order of allOrders) {
      const st = String(order.status || (order.isDelivered ? 'DELIVERED' : 'PENDING')).toUpperCase();
      if (ordersByStatus[st] !== undefined) {
        ordersByStatus[st] += 1;
      } else {
        ordersByStatus.PENDING += 1;
      }

      if (st === 'CANCELLED') continue;
      const d = new Date(order.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthMap.get(key);
      if (bucket) {
        const orderSubtotal = (order.orderItems || []).reduce(
          (s, it) => s + Number(it.price || 0) * Number(it.quantity || 1),
          0
        );
        const disc = Number(order.discountPercent || 0);
        const net = disc > 0 ? orderSubtotal * (1 - disc / 100) : orderSubtotal;
        bucket.revenue += Math.round(net);
        bucket.orders += 1;
      }
    }

    // Top-selling dresses leaderboard
    const productSales = new Map();
    for (const item of allOrderItems) {
      const pid = item.productId;
      if (!pid) continue;
      const existing = productSales.get(pid) || {
        id: pid,
        title: item.product?.title || item.product?.name || 'Dress',
        productImg: item.product?.productImg || '',
        unitsSold: 0,
        revenue: 0,
      };
      existing.unitsSold += Number(item.quantity || 1);
      existing.revenue += Number(item.price || 0) * Number(item.quantity || 1);
      productSales.set(pid, existing);
    }

    const topSellingProducts = Array.from(productSales.values())
      .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
      .slice(0, 5)
      .map((p) => ({ ...p, revenue: Math.round(p.revenue) }));

    return {
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      totalOrders,
      totalProducts,
      totalCustomers,
      lowStockProducts,
      monthlyRevenue: monthBuckets,
      ordersByStatus,
      topSellingProducts,
    };
  } catch (error) {
    console.error('Error in getOverviewService:', error);
    throw error;
  }
};


export const getAllOrdersWithPagingService = async (page = 1, limit = 10) => {
  try {
    const skip = (page - 1) * limit;

    const [orders, totalOrders] = await Promise.all([
      prisma.orders.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: { id: true, name: true, email: true, phone: true, address: true, city: true },
          },
          orderItems: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  title: true,
                  price: true,
                  Discount: true,
                  productImg: true,
                },
              },
            },
          },
        },
      }),
      prisma.orders.count(),
    ]);

    const formattedOrders = orders.map((order) => {
      const computedSubtotal = order.orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const totalAmount =
        Number(order.totalAmount) > 0 ? Number(order.totalAmount) : computedSubtotal;
      return {
        ...order,
        status: order.status || (order.isDelivered ? 'DELIVERED' : 'PENDING'),
        totalAmount,
      };
    });

    return {
      orders: formattedOrders,
      pagination: {
        total: totalOrders,
        page,
        limit,
        totalPages: Math.ceil(totalOrders / limit),
      },
    };
  } catch (error) {
    console.error('Error in getAllOrdersWithPagingService:', error);
    throw error;
  }
};

export const toggleWishlistService = async (customerId, productId) => {
  try {
    // Check if the product exists
    const product = await prisma.products.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    // Check if the wishlist item already exists
    const existingWishlistItem = await prisma.whishlist.findFirst({
      where: {
        customerId,
        productId,
      },
    });

    if (existingWishlistItem) {
      // Remove from wishlist
      await prisma.whishlist.delete({
        where: { id: existingWishlistItem.id },
      });
      return { added: false, message: "Product removed from wishlist" };
    } else {
      // Add to wishlist
      const newWishlistItem = await prisma.whishlist.create({
        data: {
          customerId,
          productId,
        },
      });
      return { added: true, message: "Product added to wishlist", data: newWishlistItem };
    }
  } catch (error) {
    console.error('Error in toggleWishlistService:', error);
    throw error;
  }
};


const PRODUCT_CARD_SELECT = {
  id: true,
  name: true,
  title: true,
  price: true,
  Discount: true,
  stock: true,
  productImg: true,
  description: true,
  isTrending: true,
  sizePricing: true,
  CategoryId: true,
  createdAt: true,
  category: {
    select: {
      id: true,
      name: true,
    },
  },
};

export const getNewArrivalsService = async () => {
  try {
    const products = await prisma.products.findMany({
      take: 10,
      orderBy: {
        createdAt: 'desc',
      },
      select: PRODUCT_CARD_SELECT,
    });
    return products;
  } catch (error) {
    console.error('Error in getNewArrivalsService:', error);
    throw error;
  }
};

export const getProductsByCategoryIdService = async (CategoryId) => {
  if (!CategoryId) {
    throw new Error('Category ID is required');
  }


  const products = await prisma.products.findMany({
    where: {
      CategoryId
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return products;
};


export const getTrendingProductsService = async () => {
  try {
    // 1. Fetch ALL products manually marked as trending by Admin (safe upper cap 50)
    const adminTrending = await prisma.products.findMany({
      where: { isTrending: true },
      take: 50,
      orderBy: { createdAt: 'desc' },
      select: PRODUCT_CARD_SELECT,
    });

    if (adminTrending.length >= 6) {
      return adminTrending;
    }

    // 2. Supplement remaining slots from top ordered or latest products
    const excludeIds = adminTrending.map((p) => p.id);
    const remainingCount = 6 - adminTrending.length;

    const fallbackProducts = await prisma.products.findMany({
      where: {
        id: { notIn: excludeIds },
      },
      take: remainingCount,
      orderBy: {
        orderItems: {
          _count: 'desc',
        },
      },
      select: PRODUCT_CARD_SELECT,
    });

    return [...adminTrending, ...fallbackProducts];
  } catch (error) {
    console.error('Error in getTrendingProductsService:', error);
    throw error;
  }
};

export const getTopDiscountedProductsService = async () => {
  try {
    const products = await prisma.products.findMany({
      take: 6,
      orderBy: {
        Discount: 'desc',
      },
      select: PRODUCT_CARD_SELECT,
    });

    const formattedProducts = products.map((product) => {
      const finalPrice = product.price - (product.price * (product.Discount / 100));
      return {
        ...product,
        finalPrice,
      };
    });

    return formattedProducts;
  } catch (error) {
    console.error('Error in getTopDiscountedProductsService:', error);
    throw error;
  }
};


// ─── Gumroad Checkout ───────────────────────────────────────────────────────
// Gumroad does not support dynamic cart checkout via API.
// Flow: We generate a Gumroad product link with orderId as passthrough param.
// On successful payment, Gumroad sends a webhook (ping) to /webhook/gumroad.

export const createCheckoutSessionService = async ({ orderId, totalAmount, items }) => {
  if (!GUMROAD_ACCESS_TOKEN) {
    throw new Error("Gumroad is not configured. Please set GUMROAD_ACCESS_TOKEN in .env");
  }

  // Use GUMROAD_PRODUCT_PERMALINK from .env — this is your Gumroad product's short link
  const permalink = process.env.GUMROAD_PRODUCT_PERMALINK;
  if (!permalink) {
    throw new Error("GUMROAD_PRODUCT_PERMALINK not set in .env");
  }

  // Build Gumroad checkout URL with orderId as passthrough so we can track it in webhook
  const checkoutUrl = `https://gumroad.com/l/${permalink}?wanted=true&passthrough=${orderId}`;

  return {
    url: checkoutUrl,
    sessionId: `gumroad_${orderId}`,
  };
};

// ─── Gumroad Webhook (Ping) ──────────────────────────────────────────────────
// Gumroad sends a POST to your webhook URL after successful sale.
// Fields: sale_id, product_permalink, passthrough, price, email, etc.
// Docs: https://app.gumroad.com/api#ping

export const processGumroadWebhookService = async (body) => {
  const { passthrough, sale_id, product_permalink, price, email } = body;

  // passthrough = orderId we passed in the checkout URL
  const orderId = passthrough;

  if (!orderId) {
    console.warn("⚠️  Gumroad webhook received but no orderId in passthrough");
    return { received: true };
  }

  // Update order as PAID in database
  await prisma.orders.update({
    where: { id: orderId },
    data: { isPaid: true },
  });

  console.log(`✅ Order ${orderId} marked PAID via Gumroad sale ${sale_id} (email: ${email})`);

  return { received: true };
};

// ─── Admin Product Management ────────────────────────────────────────────────
export const updateProductService = async (id, data) => {
  try {
    const updatePayload = {};
    if (data.name !== undefined) updatePayload.name = data.name;
    if (data.price !== undefined) updatePayload.price = Number(data.price);
    if (data.title !== undefined) updatePayload.title = data.title;
    if (data.description !== undefined) updatePayload.description = data.description;
    if (data.CategoryId !== undefined) updatePayload.CategoryId = data.CategoryId;
    if (data.productImg !== undefined) updatePayload.productImg = data.productImg;
    if (Array.isArray(data.images) && data.images.length > 0) {
      updatePayload.images = data.images.slice(0, 10);
      updatePayload.productImg = updatePayload.images[0];
    }
    if (data.Discount !== undefined) updatePayload.Discount = Number(data.Discount);
    if (data.stock !== undefined && data.stock !== '') {
      updatePayload.stock = Math.max(0, Math.floor(Number(data.stock) || 0));
    }
    if (data.isTrending !== undefined) updatePayload.isTrending = Boolean(data.isTrending);
    if (data.sizePricing !== undefined) {
      const normalizedEntries = normalizeSizeEntries(data.sizePricing);
      updatePayload.sizePricing = normalizedEntries;
      if (normalizedEntries && hasPerSizeStockEntries(normalizedEntries)) {
        updatePayload.stock = computeSyncedTotalStock(normalizedEntries, updatePayload.stock ?? 0);
      }
    }
    if (data.sizeChartImg !== undefined) {
      updatePayload.sizeChartImg = data.sizeChartImg ? String(data.sizeChartImg).trim() : null;
    }
    if (data.instructions !== undefined) {
      updatePayload.instructions = data.instructions ? String(data.instructions).trim() : null;
    }

    const updated = await prisma.products.update({
      where: { id },
      data: updatePayload,
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });

    return updated;
  } catch (error) {
    console.error('Error in updateProductService:', error);
    throw error;
  }
};

export const deleteProductService = async (id) => {
  try {
    // Delete dependent wishlist and order items in parallel first
    await Promise.all([
      prisma.whishlist.deleteMany({ where: { productId: id } }),
      prisma.orderItems.deleteMany({ where: { productId: id } }),
    ]);

    const deleted = await prisma.products.delete({
      where: { id },
    });

    return deleted;
  } catch (error) {
    console.error('Error in deleteProductService:', error);
    throw error;
  }
};

export const toggleProductTrendingService = async (id) => {
  try {
    const existing = await prisma.products.findUnique({ where: { id } });
    if (!existing) {
      throw new Error("Product not found");
    }

    const updated = await prisma.products.update({
      where: { id },
      data: { isTrending: !existing.isTrending },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });

    return updated;
  } catch (error) {
    console.error('Error in toggleProductTrendingService:', error);
    throw error;
  }
};

// ─── Admin Category Management ───────────────────────────────────────────────
export const updateCategoryService = async (id, data) => {
  try {
    const updatePayload = {};
    if (data.name !== undefined) updatePayload.name = data.name;
    if (data.description !== undefined) updatePayload.description = data.description;
    if (data.CategoryImg !== undefined) updatePayload.CategoryImg = data.CategoryImg;

    const updated = await prisma.categories.update({
      where: { id },
      data: updatePayload,
    });

    return updated;
  } catch (error) {
    console.error('Error in updateCategoryService:', error);
    throw error;
  }
};

export const deleteCategoryService = async (id) => {
  try {
    // Check if category has associated products
    const productCount = await prisma.products.count({
      where: { CategoryId: id },
    });

    if (productCount > 0) {
      throw new Error(`Cannot delete category with ${productCount} active products. Reassign or delete products first.`);
    }

    const deleted = await prisma.categories.delete({
      where: { id },
    });

    return deleted;
  } catch (error) {
    console.error('Error in deleteCategoryService:', error);
    throw error;
  }
};

// ─── Admin User / Customer Management ────────────────────────────────────────
export const getAllCustomersService = async () => {
  try {
    const customers = await prisma.customer.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        orders: {
          where: {
            status: { not: 'CANCELLED' },
          },
          select: {
            totalAmount: true,
            discountPercent: true,
            orderItems: {
              select: {
                price: true,
                quantity: true,
              },
            },
          },
        },
        _count: {
          select: {
            orders: true,
            wishlist: true,
          },
        },
      },
    });

    return customers.map(({ orders = [], ...customer }) => {
      const totalSpend = orders.reduce((sum, order) => {
        if (Number(order.totalAmount) > 0) {
          return sum + Number(order.totalAmount);
        }
        const subtotal = (order.orderItems || []).reduce(
          (itemSum, item) => itemSum + Number(item.price || 0) * Number(item.quantity || 1),
          0
        );
        const disc = Number(order.discountPercent || 0);
        return sum + (disc > 0 ? subtotal * (1 - disc / 100) : subtotal);
      }, 0);

      return {
        ...customer,
        phone: customer.phone || null,
        totalSpend: Math.round(totalSpend),
      };
    });
  } catch (error) {
    console.error('Error in getAllCustomersService:', error);
    throw error;
  }
};

export const createCustomerByAdminService = async (name, email, password, role = 'Customer') => {
  try {
    const existing = await prisma.customer.findUnique({ where: { email } });
    if (existing) {
      throw new Error("Email is already registered.");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const customer = await prisma.customer.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role === 'Admin' ? 'Admin' : 'Customer',
        isVerified: true,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
      },
    });

    return customer;
  } catch (error) {
    console.error('Error in createCustomerByAdminService:', error);
    throw error;
  }
};

export const deleteCustomerService = async (id) => {
  try {
    // Delete required relations in parallel first so Prisma relation checks pass
    const [, customerOrders, customer] = await Promise.all([
      prisma.whishlist.deleteMany({ where: { customerId: id } }),
      prisma.orders.findMany({ where: { customerId: id }, select: { id: true } }),
      prisma.customer.findUnique({ where: { id }, select: { email: true } }),
    ]);

    if (customerOrders.length > 0) {
      const orderIds = customerOrders.map((o) => o.id);
      await prisma.orderItems.deleteMany({ where: { orderId: { in: orderIds } } });
      await prisma.orders.deleteMany({ where: { customerId: id } });
    }

    const deleted = await prisma.customer.delete({
      where: { id },
      select: { id: true, name: true, email: true },
    });

    if (customer?.email) {
      prisma.oTPVerification
        .deleteMany({ where: { email: customer.email } })
        .catch((err) => console.warn('OTP cleanup warning:', err.message));
    }

    return deleted;
  } catch (error) {
    console.error('Error in deleteCustomerService:', error);
    throw error;
  }
};

export const toggleCustomerRoleService = async (id) => {
  try {
    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new Error("Customer not found");
    }

    const newRole = customer.role === 'Admin' ? 'Customer' : 'Admin';
    const updated = await prisma.customer.update({
      where: { id },
      data: { role: newRole },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return updated;
  } catch (error) {
    console.error('Error in toggleCustomerRoleService:', error);
    throw error;
  }
};

// ─── Update Order Status Service ──────────────────────────────────────────────
export const updateOrderStatusService = async (orderId, status) => {
  try {
    const updateData = { status };

    if (status === 'DELIVERED') updateData.isDelivered = true;
    if (status === 'CONFIRMED') updateData.isPaid = true;

    const updatedOrder = await prisma.orders.update({
      where: { id: orderId },
      data: updateData,
      include: {
        customer: {
          select: { id: true, name: true, email: true },
        },
        orderItems: {
          include: {
            product: {
              select: { id: true, name: true, title: true, price: true, productImg: true },
            },
          },
        },
      },
    });

    return updatedOrder;
  } catch (error) {
    console.error('Error in updateOrderStatusService:', error);
    throw error;
  }
};

export const deleteOrderService = async (orderId) => {
  try {
    // Delete child OrderItems first to satisfy Prisma's required relation
    await prisma.orderItems.deleteMany({ where: { orderId } });

    const deleted = await prisma.orders.delete({
      where: { id: orderId },
      select: { id: true },
    });

    return deleted;
  } catch (error) {
    console.error('Error in deleteOrderService:', error);
    throw error;
  }
};

// ─── Promotion Codes Services ─────────────────────────────────────────────────
export const createPromoCodeService = async ({
  code,
  description,
  discountPercent,
  applicableFor = 'ALL',
  minOrderAmount = 0,
  expiresAt = null,
}) => {
  const normalizedCode = String(code || '').trim().toUpperCase();
  const discount = Number(discountPercent);

  if (!normalizedCode) throw new Error('Promo code is required.');
  if (!description || !String(description).trim()) throw new Error('Purpose / description is required.');
  if (Number.isNaN(discount) || discount < 1 || discount > 100) {
    throw new Error('Discount percent must be between 1 and 100.');
  }

  const existing = await prisma.promoCode.findUnique({ where: { code: normalizedCode } });
  if (existing) throw new Error(`Promo code "${normalizedCode}" already exists.`);

  return prisma.promoCode.create({
    data: {
      code: normalizedCode,
      description: String(description).trim(),
      discountPercent: discount,
      applicableFor: String(applicableFor || 'ALL').trim(),
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive: true,
    },
  });
};

export const getAllPromoCodesService = async () => {
  return prisma.promoCode.findMany({
    orderBy: { createdAt: 'desc' },
  });
};

export const togglePromoCodeService = async (id) => {
  const promo = await prisma.promoCode.findUnique({ where: { id } });
  if (!promo) throw new Error('Promo code not found.');
  return prisma.promoCode.update({
    where: { id },
    data: { isActive: !promo.isActive },
  });
};

export const deletePromoCodeService = async (id) => {
  return prisma.promoCode.delete({ where: { id } });
};

export const validatePromoCodeService = async (code, subtotal = 0) => {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) throw new Error('Please enter a promotion code.');

  const promo = await prisma.promoCode.findUnique({ where: { code: normalizedCode } });
  if (!promo) throw new Error('Invalid promotion code.');
  if (!promo.isActive) throw new Error('This promotion code is currently paused.');

  if (promo.expiresAt) {
    const expiryEnd = new Date(promo.expiresAt);
    expiryEnd.setHours(23, 59, 59, 999);
    if (new Date() > expiryEnd) {
      throw new Error('This promotion code has expired.');
    }
  }

  const numericSubtotal = Number(subtotal) || 0;
  if (promo.minOrderAmount > 0 && numericSubtotal < promo.minOrderAmount) {
    throw new Error(`Minimum order of Rs. ${promo.minOrderAmount.toLocaleString()} required for this promo code.`);
  }

  const discountAmount = Math.round((numericSubtotal * promo.discountPercent) / 100);
  const finalTotal = Math.max(0, numericSubtotal - discountAmount);

  return {
    promo: {
      id: promo.id,
      code: promo.code,
      description: promo.description,
      discountPercent: promo.discountPercent,
      applicableFor: promo.applicableFor,
      minOrderAmount: promo.minOrderAmount,
    },
    discountAmount,
    finalTotal,
  };
};
