const fs = require('fs');
const http = require('http');
const path = require('path');
const express = require('express');

/**
 * Load key=value pairs from .env without overriding already-set environment variables.
 */
function loadEnvFile(envFilePath) {
  if (!fs.existsSync(envFilePath)) return;
  const lines = fs.readFileSync(envFilePath, 'utf-8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const { initDatabase, all, get, run, saveDb, upsertCustomer, insertOrderItems } = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;
const IS_PROD = process.env.NODE_ENV === 'production';
const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || '').trim();
const DIST_DIR = path.join(__dirname, 'frontend', 'dist');
const INDEX_HTML_PATH = path.join(__dirname, 'frontend', 'index.html');

let viteServer = null;
let frontendMiddleware = (req, res, next) => next();

app.use(express.json());
if (ALLOWED_ORIGIN) {
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && (ALLOWED_ORIGIN === '*' || ALLOWED_ORIGIN.split(',').map((s) => s.trim()).includes(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-Session-Id');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });
}
app.use((req, res, next) => {
  if (req.path === '/' || req.path.endsWith('.html') || req.path.endsWith('.js') || req.path.endsWith('.jsx') || req.path.endsWith('.css') || !req.path.includes('.')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});
app.use('/images', express.static(path.join(__dirname, 'frontend', 'public', 'images')));
if (IS_PROD) {
  app.use(express.static(DIST_DIR));
} else {
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return frontendMiddleware(req, res, next);
  });
}

function getSessionId(req) {
  const header = req.headers['x-session-id'];
  if (typeof header === 'string' && header.trim().length > 0 && header.length <= 80) {
    return header.trim();
  }
  return 'guest-default';
}

function hydrateProduct(row) {
  const variants = all(
    'SELECT id, product_id, weight_label, price, mrp, stock FROM product_variants WHERE product_id = ? ORDER BY price ASC',
    [row.id]
  );
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    category: row.category,
    origin: row.origin,
    badge: row.badge,
    description: row.description,
    healthBenefits: JSON.parse(row.health_benefits || '[]'),
    nutritionPer100g: JSON.parse(row.nutrition_per_100g || '{}'),
    dietaryTags: JSON.parse(row.dietary_tags || '[]'),
    imageUrl: row.image_url,
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    isFeatured: Boolean(row.is_featured),
    variants
  };
}

function buildCartResponse(sessionId) {
  const rows = all(
    `SELECT
      c.id AS itemId,
      c.quantity,
      p.id AS productId,
      p.slug,
      p.name,
      p.category,
      p.image_url AS imageUrl,
      v.id AS variantId,
      v.weight_label AS weightLabel,
      v.price,
      v.mrp,
      v.stock
    FROM cart_items c
    JOIN products p ON p.id = c.product_id
    JOIN product_variants v ON v.id = c.variant_id
    WHERE c.session_id = ?
    ORDER BY c.id DESC`,
    [sessionId]
  );

  let subtotal = 0;
  let itemCount = 0;

  const items = rows.map((r) => {
    const lineTotal = r.price * r.quantity;
    subtotal += lineTotal;
    itemCount += r.quantity;
    return {
      ...r,
      lineTotal
    };
  });

  const freeShippingThreshold = 999;
  const shipping = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 69;
  const total = subtotal + shipping;

  return {
    items,
    itemCount,
    subtotal,
    shipping,
    freeShippingThreshold,
    amountForFreeShipping: Math.max(0, freeShippingThreshold - subtotal),
    total
  };
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, brand: 'Orchley', timestamp: new Date().toISOString() });
});

app.get('/api/products', (req, res) => {
  const { category, search, tag, sort } = req.query;
  let rows = all('SELECT * FROM products ORDER BY id ASC').map(hydrateProduct);

  if (category && category !== 'All') {
    rows = rows.filter((p) => p.category.toLowerCase() === String(category).toLowerCase());
  }

  if (tag && tag !== 'All') {
    const targetTag = String(tag).toLowerCase();
    rows = rows.filter((p) => p.dietaryTags.some((t) => t.toLowerCase() === targetTag));
  }

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    rows = rows.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q) ||
        p.dietaryTags.some((t) => t.toLowerCase().includes(q)) ||
        p.healthBenefits.some((b) => b.toLowerCase().includes(q))
    );
  }

  if (sort === 'price_asc') {
    rows.sort((a, b) => (a.variants[0]?.price || 0) - (b.variants[0]?.price || 0));
  } else if (sort === 'price_desc') {
    rows.sort((a, b) => (b.variants[0]?.price || 0) - (a.variants[0]?.price || 0));
  } else if (sort === 'rating') {
    rows.sort((a, b) => b.rating - a.rating);
  }

  res.json({ products: rows, total: rows.length });
});

app.get('/api/products/:id', (req, res) => {
  const idParam = Number(req.params.id);
  const row = Number.isInteger(idParam)
    ? get('SELECT * FROM products WHERE id = ?', [idParam])
    : get('SELECT * FROM products WHERE slug = ?', [req.params.id]);

  if (!row) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const product = hydrateProduct(row);
  const reviews = all(
    'SELECT id, author_name AS authorName, city, rating, comment, verified, created_at AS createdAt FROM reviews WHERE product_id = ? ORDER BY id DESC',
    [product.id]
  );

  res.json({ product, reviews });
});

app.post('/api/products/:id/reviews', (req, res) => {
  const productId = Number(req.params.id);
  const product = get('SELECT * FROM products WHERE id = ?', [productId]);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const { authorName, city, rating, comment } = req.body || {};
  const cleanName = String(authorName || '').trim();
  const cleanCity = String(city || '').trim() || 'India';
  const cleanComment = String(comment || '').trim();
  const numericRating = Number(rating);

  if (!cleanName || !cleanComment || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: 'Please provide your name, a rating (1-5), and a short review.' });
  }

  run(
    'INSERT INTO reviews (product_id, author_name, city, rating, comment, verified, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)',
    [productId, cleanName.slice(0, 60), cleanCity.slice(0, 40), numericRating, cleanComment.slice(0, 500), new Date().toISOString()],
    false
  );

  const stats = get('SELECT COUNT(*) AS count, AVG(rating) AS avgRating FROM reviews WHERE product_id = ?', [productId]);
  const updatedRating = Math.round((stats.avgRating || 5) * 10) / 10;
  run('UPDATE products SET rating = ?, review_count = ? WHERE id = ?', [updatedRating, stats.count, productId], true);

  const reviews = all(
    'SELECT id, author_name AS authorName, city, rating, comment, verified, created_at AS createdAt FROM reviews WHERE product_id = ? ORDER BY id DESC',
    [productId]
  );

  res.status(201).json({ rating: updatedRating, reviewCount: stats.count, reviews });
});

app.get('/api/cart', (req, res) => {
  const sessionId = getSessionId(req);
  res.json(buildCartResponse(sessionId));
});

app.post('/api/cart', (req, res) => {
  const sessionId = getSessionId(req);
  const { productId, variantId, quantity = 1 } = req.body || {};
  const qty = Math.max(1, Math.min(20, Number(quantity) || 1));

  const variant = get('SELECT * FROM product_variants WHERE id = ? AND product_id = ?', [Number(variantId), Number(productId)]);
  if (!variant) {
    return res.status(404).json({ error: 'Selected product pack not found.' });
  }
  if (variant.stock < 1) {
    return res.status(400).json({ error: 'This pack size is currently out of stock.' });
  }

  const existing = get('SELECT * FROM cart_items WHERE session_id = ? AND variant_id = ?', [sessionId, variant.id]);
  if (existing) {
    const nextQty = Math.min(variant.stock, existing.quantity + qty);
    run('UPDATE cart_items SET quantity = ? WHERE id = ?', [nextQty, existing.id]);
  } else {
    run(
      'INSERT INTO cart_items (session_id, product_id, variant_id, quantity, created_at) VALUES (?, ?, ?, ?, ?)',
      [sessionId, Number(productId), variant.id, Math.min(variant.stock, qty), new Date().toISOString()]
    );
  }

  res.status(201).json(buildCartResponse(sessionId));
});

app.patch('/api/cart/:itemId', (req, res) => {
  const sessionId = getSessionId(req);
  const itemId = Number(req.params.itemId);
  const { quantity } = req.body || {};

  const existing = get('SELECT * FROM cart_items WHERE id = ? AND session_id = ?', [itemId, sessionId]);
  if (!existing) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }

  const nextQty = Number(quantity);
  if (!Number.isFinite(nextQty) || nextQty <= 0) {
    run('DELETE FROM cart_items WHERE id = ? AND session_id = ?', [itemId, sessionId]);
  } else {
    const variant = get('SELECT stock FROM product_variants WHERE id = ?', [existing.variant_id]);
    const capped = Math.min(variant ? variant.stock : 20, Math.round(nextQty));
    run('UPDATE cart_items SET quantity = ? WHERE id = ? AND session_id = ?', [capped, itemId, sessionId]);
  }

  res.json(buildCartResponse(sessionId));
});

app.delete('/api/cart/:itemId', (req, res) => {
  const sessionId = getSessionId(req);
  const itemId = Number(req.params.itemId);
  run('DELETE FROM cart_items WHERE id = ? AND session_id = ?', [itemId, sessionId]);
  res.json(buildCartResponse(sessionId));
});

const paymentIntents = new Map();

function validateCustomerDetails(body = {}) {
  const customerName = String(body.customerName || '').trim();
  const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
  const customerPhone = String(body.customerPhone || '').trim();
  const shippingAddress = String(body.shippingAddress || '').trim();
  const city = String(body.city || '').trim();
  const pincode = String(body.pincode || '').trim();

  if (!customerName || !customerEmail || !customerPhone || !shippingAddress || !city || !pincode) {
    return { error: 'Please complete all shipping and contact fields.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (customerPhone.replace(/\D/g, '').length < 7) {
    return { error: 'Please enter a valid phone number.' };
  }
  return {
    data: { customerName, customerEmail, customerPhone, shippingAddress, city, pincode }
  };
}

function getOrderItemsForOrder(orderId, fallbackJson) {
  const rows = all(
    `SELECT
      product_id AS productId,
      variant_id AS variantId,
      product_name AS name,
      weight_label AS weightLabel,
      unit_price AS price,
      quantity,
      line_total AS lineTotal
    FROM order_items
    WHERE order_id = ?
    ORDER BY id ASC`,
    [orderId]
  );
  if (rows.length > 0) return rows;
  return JSON.parse(fallbackJson || '[]');
}

function finalizeOrder(sessionId, shippingDetails, paymentInfo) {
  const {
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    city,
    pincode
  } = shippingDetails;

  const cart = buildCartResponse(sessionId);
  if (cart.items.length === 0) {
    const err = new Error('Your cart is empty.');
    err.statusCode = 400;
    throw err;
  }

  for (const item of cart.items) {
    if (item.stock < item.quantity) {
      const err = new Error(`Only ${item.stock} units left for ${item.name} (${item.weightLabel}).`);
      err.statusCode = 400;
      throw err;
    }
  }

  for (const item of cart.items) {
    run('UPDATE product_variants SET stock = stock - ? WHERE id = ?', [item.quantity, item.variantId], false);
  }

  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `ORC-2026-${randomSuffix}`;
  const createdAt = new Date().toISOString();
  const transactionId =
    paymentInfo.transactionId || `TXN-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  const customerId = upsertCustomer(
    { customerName, customerEmail, customerPhone, shippingAddress, city, pincode },
    cart.total,
    createdAt,
    false
  );

  const orderId = run(
    `INSERT INTO orders (
      order_number, customer_id, session_id, customer_name, customer_email, customer_phone,
      shipping_address, city, pincode, payment_method,
      subtotal, discount, shipping, total, coupon_code, status, items_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NULL, 'Confirmed', ?, ?)`,
    [
      orderNumber,
      customerId,
      sessionId,
      String(customerName).trim(),
      String(customerEmail).trim().toLowerCase(),
      String(customerPhone).trim(),
      String(shippingAddress).trim(),
      String(city).trim(),
      String(pincode).trim(),
      paymentInfo.method,
      cart.subtotal,
      cart.shipping,
      cart.total,
      JSON.stringify(cart.items),
      createdAt
    ],
    false
  );

  insertOrderItems(orderId, orderNumber, cart.items, false);

  run(
    `INSERT INTO payments (
      transaction_id, order_number, session_id, method, amount, status, details_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      transactionId,
      orderNumber,
      sessionId,
      paymentInfo.method,
      cart.total,
      paymentInfo.paymentStatus,
      JSON.stringify(paymentInfo.details || {}),
      createdAt
    ],
    false
  );

  run('DELETE FROM cart_items WHERE session_id = ?', [sessionId], false);
  saveDb();

  const customer = get(
    `SELECT id, full_name AS fullName, email, phone, default_address AS defaultAddress,
            city, pincode, total_orders AS totalOrders, total_spent AS totalSpent
     FROM customers WHERE id = ?`,
    [customerId]
  );

  return {
    order: {
      id: orderId,
      orderNumber,
      customerId,
      customerName: String(customerName).trim(),
      city: String(city).trim(),
      paymentMethod: paymentInfo.method,
      paymentStatus: paymentInfo.paymentStatus,
      transactionId,
      subtotal: cart.subtotal,
      discount: 0,
      shipping: cart.shipping,
      total: cart.total,
      status: 'Confirmed',
      items: cart.items,
      createdAt
    },
    customer,
    payment: {
      transactionId,
      method: paymentInfo.method,
      status: paymentInfo.paymentStatus,
      amount: cart.total,
      details: paymentInfo.details || {},
      createdAt
    }
  };
}

app.post('/api/payments/create-intent', (req, res) => {
  const sessionId = getSessionId(req);
  const validation = validateCustomerDetails(req.body);
  if (validation.error) {
    return res.status(400).json({ error: validation.error });
  }

  const cart = buildCartResponse(sessionId);
  if (cart.items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  for (const item of cart.items) {
    if (item.stock < item.quantity) {
      return res.status(400).json({ error: `Only ${item.stock} units left for ${item.name} (${item.weightLabel}).` });
    }
  }

  const intentId = `INT-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
  paymentIntents.set(intentId, {
    intentId,
    sessionId,
    amount: cart.total,
    shippingDetails: validation.data,
    createdAt: Date.now()
  });

  const upiUri = `upi://pay?pa=orchley@okaxis&pn=Orchley%20Harvest&am=${cart.total}&cu=INR&tn=${intentId}`;
  res.status(201).json({
    intentId,
    amount: cart.total,
    currency: 'INR',
    merchantVpa: 'orchley@okaxis',
    upiUri
  });
});

app.post('/api/payments/confirm', (req, res) => {
  const sessionId = getSessionId(req);
  const {
    intentId,
    paymentMethod = 'UPI',
    upiMode = 'qr',
    upiId = '',
    cardNumber = '',
    cardExpiry = '',
    cardCvv = '',
    cardName = '',
    simulateOutcome = 'success'
  } = req.body || {};

  const intent = paymentIntents.get(intentId);
  if (!intent || intent.sessionId !== sessionId) {
    return res.status(404).json({ error: 'Payment session expired. Please return to shipping details and try again.' });
  }

  if (simulateOutcome === 'fail') {
    return res.status(402).json({
      error: 'Bank declined this test transaction (Demo Simulation). Your cart is safe—switch to "Simulate Success" or try another method.'
    });
  }

  let paymentStatus = 'Paid';
  let details = {};

  if (paymentMethod === 'UPI') {
    if (upiMode === 'id') {
      const cleanUpi = String(upiId).trim();
      if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(cleanUpi)) {
        return res.status(400).json({ error: 'Enter a valid UPI ID (for example: name@okicici or 9876543210@ybl).' });
      }
      details = { channel: 'UPI Collect', vpa: cleanUpi };
    } else {
      details = { channel: 'UPI QR Scan', merchantVpa: 'orchley@okaxis' };
    }
  } else if (paymentMethod === 'Card') {
    const digits = String(cardNumber).replace(/\D/g, '');
    const cvv = String(cardCvv).replace(/\D/g, '');
    const expiry = String(cardExpiry).trim();
    if (digits.length < 13 || digits.length > 19) {
      return res.status(400).json({ error: 'Please enter a valid 16-digit card number.' });
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      return res.status(400).json({ error: 'Enter card expiry in MM/YY format.' });
    }
    if (cvv.length < 3 || cvv.length > 4) {
      return res.status(400).json({ error: 'Enter a valid 3- or 4-digit CVV.' });
    }
    if (!String(cardName).trim()) {
      return res.status(400).json({ error: 'Enter the cardholder name.' });
    }
    const network = digits.startsWith('4') ? 'Visa' : digits.startsWith('5') ? 'Mastercard' : 'RuPay';
    details = { network, last4: digits.slice(-4), holder: String(cardName).trim() };
  } else if (paymentMethod === 'Cash on Delivery') {
    paymentStatus = 'Pay on Delivery';
    details = { channel: 'Cash / UPI on Doorstep' };
  } else {
    return res.status(400).json({ error: 'Unsupported payment method.' });
  }

  try {
    const result = finalizeOrder(sessionId, intent.shippingDetails, {
      method: paymentMethod,
      paymentStatus,
      details
    });
    paymentIntents.delete(intentId);
    res.status(201).json(result);
  } catch (err) {
    res.status(err.statusCode || 400).json({ error: err.message });
  }
});

app.post('/api/orders', (req, res) => {
  const sessionId = getSessionId(req);
  const paymentMethod = req.body?.paymentMethod || 'UPI';
  const validation = validateCustomerDetails(req.body);
  if (validation.error) {
    return res.status(400).json({ error: validation.error });
  }

  try {
    const paymentStatus = paymentMethod === 'Cash on Delivery' ? 'Pay on Delivery' : 'Paid';
    const result = finalizeOrder(
      sessionId,
      validation.data,
      { method: paymentMethod, paymentStatus, details: { channel: 'Direct Checkout' } }
    );
    res.status(201).json(result);
  } catch (err) {
    res.status(err.statusCode || 400).json({ error: err.message });
  }
});

app.get('/api/orders', (req, res) => {
  const statusFilter = req.query.status ? String(req.query.status).trim() : '';
  const search = req.query.search ? String(req.query.search).trim().toLowerCase() : '';

  const rows = all(
    `SELECT
      o.*,
      p.transaction_id AS transaction_id,
      p.status AS payment_status,
      p.details_json AS payment_details_json
    FROM orders o
    LEFT JOIN payments p ON p.order_number = o.order_number
    ORDER BY o.id DESC`
  );

  let orders = rows.map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    customerId: row.customer_id || null,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    shippingAddress: row.shipping_address,
    city: row.city,
    pincode: row.pincode,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status || (row.payment_method === 'Cash on Delivery' ? 'Pay on Delivery' : 'Paid'),
    transactionId: row.transaction_id || null,
    paymentDetails: JSON.parse(row.payment_details_json || '{}'),
    subtotal: row.subtotal,
    discount: row.discount,
    shipping: row.shipping,
    total: row.total,
    couponCode: row.coupon_code,
    status: row.status,
    items: getOrderItemsForOrder(row.id, row.items_json),
    createdAt: row.created_at
  }));

  if (statusFilter && statusFilter !== 'All') {
    orders = orders.filter((o) => o.status.toLowerCase() === statusFilter.toLowerCase());
  }

  if (search) {
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(search) ||
        o.customerName.toLowerCase().includes(search) ||
        o.customerPhone.toLowerCase().includes(search) ||
        o.city.toLowerCase().includes(search)
    );
  }

  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const paidOrders = orders.filter((o) => o.paymentStatus === 'Paid').length;

  res.json({
    orders,
    summary: {
      totalOrders: orders.length,
      totalRevenue,
      paidOrders
    }
  });
});

app.patch('/api/orders/:orderNumber/status', (req, res) => {
  const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
  const allowed = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
  const nextStatus = String(req.body?.status || '').trim();
  if (!allowed.includes(nextStatus)) {
    return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}` });
  }

  const existing = get('SELECT id FROM orders WHERE order_number = ?', [orderNumber]);
  if (!existing) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  run('UPDATE orders SET status = ? WHERE order_number = ?', [nextStatus, orderNumber], true);
  res.json({ ok: true, orderNumber, status: nextStatus });
});

app.get('/api/orders/:orderNumber', (req, res) => {
  const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
  const row = get('SELECT * FROM orders WHERE order_number = ?', [orderNumber]);
  if (!row) {
    return res.status(404).json({ error: 'Order not found. Check your order ID (e.g. ORC-2026-XXXX).' });
  }
  const payment = get('SELECT transaction_id, status, details_json FROM payments WHERE order_number = ?', [orderNumber]);
  res.json({
    order: {
      id: row.id,
      orderNumber: row.order_number,
      customerId: row.customer_id || null,
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      customerPhone: row.customer_phone,
      shippingAddress: row.shipping_address,
      city: row.city,
      pincode: row.pincode,
      paymentMethod: row.payment_method,
      paymentStatus: payment ? payment.status : 'Paid',
      transactionId: payment ? payment.transaction_id : null,
      subtotal: row.subtotal,
      discount: row.discount,
      shipping: row.shipping,
      total: row.total,
      couponCode: row.coupon_code,
      status: row.status,
      items: getOrderItemsForOrder(row.id, row.items_json),
      createdAt: row.created_at
    }
  });
});

app.get('/api/customers', (req, res) => {
  const search = req.query.search ? String(req.query.search).trim().toLowerCase() : '';
  let customers = all(
    `SELECT
      id,
      full_name AS fullName,
      email,
      phone,
      default_address AS defaultAddress,
      city,
      pincode,
      total_orders AS totalOrders,
      total_spent AS totalSpent,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM customers
    ORDER BY updated_at DESC, id DESC`
  );

  if (search) {
    customers = customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(search) ||
        c.email.toLowerCase().includes(search) ||
        c.phone.toLowerCase().includes(search) ||
        c.city.toLowerCase().includes(search)
    );
  }

  res.json({ customers, total: customers.length });
});

app.get('/api/customers/:id', (req, res) => {
  const customerId = Number(req.params.id);
  const customer = get(
    `SELECT
      id,
      full_name AS fullName,
      email,
      phone,
      default_address AS defaultAddress,
      city,
      pincode,
      total_orders AS totalOrders,
      total_spent AS totalSpent,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM customers
    WHERE id = ?`,
    [customerId]
  );

  if (!customer) {
    return res.status(404).json({ error: 'Customer not found.' });
  }

  const orderRows = all('SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC', [customerId]);
  const orders = orderRows.map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    total: row.total,
    paymentMethod: row.payment_method,
    status: row.status,
    items: getOrderItemsForOrder(row.id, row.items_json),
    createdAt: row.created_at
  }));

  res.json({ customer, orders });
});

app.post('/api/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const existing = get('SELECT id FROM newsletter_subscribers WHERE email = ?', [email]);
  if (existing) {
    return res.json({
      subscribed: true,
      alreadySubscribed: true,
      message: 'You are already part of the Orchley Harvest Club!'
    });
  }

  run('INSERT INTO newsletter_subscribers (email, created_at) VALUES (?, ?)', [email, new Date().toISOString()]);
  res.status(201).json({
    subscribed: true,
    alreadySubscribed: false,
    message: 'Welcome to Orchley Harvest Club! Watch your inbox for seasonal harvest drops.'
  });
});

app.post('/api/contact', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim();
  const subject = String(req.body?.subject || 'General Inquiry').trim();
  const message = String(req.body?.message || '').trim();

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Please fill in your name, email, and message.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  run(
    'INSERT INTO contact_inquiries (name, email, phone, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [name.slice(0, 80), email.slice(0, 120), phone.slice(0, 30), subject.slice(0, 100), message.slice(0, 1500), new Date().toISOString()]
  );

  res.status(201).json({
    ok: true,
    message: 'Thank you for reaching out! Our Orchley support team will reply within 24 business hours.'
  });
});

app.use(async (req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api')) {
    return next();
  }
  if (IS_PROD || !viteServer) {
    return res.sendFile(path.join(DIST_DIR, 'index.html'));
  }
  try {
    const template = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');
    const html = await viteServer.transformIndexHtml(req.originalUrl, template);
    return res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
  } catch (err) {
    viteServer.ssrFixStacktrace(err);
    return next(err);
  }
});

async function start() {
  await initDatabase();
  const server = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    viteServer = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server }
      },
      appType: 'custom'
    });
    frontendMiddleware = viteServer.middlewares;
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Orchley Dry Fruits & Seeds server running at http://localhost:${PORT}`);
    console.log(`Seller Orders Dashboard: http://localhost:${PORT}/orders`);
    console.log(IS_PROD ? 'Mode: production (frontend/dist)' : 'Mode: live dev middleware (edits reflect automatically)');
    console.log('Press Ctrl+C to stop the server.');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Run with another port: $env:PORT=3002; node server.js`);
    } else {
      console.error('Server error:', err);
    }
    process.exit(1);
  });
}

if (require.main === module) {
  process.on('uncaughtException', (err) => {
    console.error('Uncaught error:', err);
    process.exit(1);
  });

  process.on('unhandledRejection', (err) => {
    console.error('Unhandled rejection:', err);
    process.exit(1);
  });

  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app };
