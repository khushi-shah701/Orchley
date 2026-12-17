const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DEFAULT_DATA_DIR = process.env.VERCEL ? '/tmp' : path.join(__dirname, 'data');
const DB_PATH = process.env.DB_PATH
  ? path.resolve(__dirname, process.env.DB_PATH)
  : path.join(DEFAULT_DATA_DIR, 'orchley.sqlite');
const DATA_DIR = path.dirname(DB_PATH);

let db = null;

/**
 * Persist the in-memory SQLite database buffer to disk atomically.
 */
function saveDb() {
  if (!db) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const data = db.export();
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, Buffer.from(data));
  fs.renameSync(tempPath, DB_PATH);
}

/**
 * Run a parameterized query and return all matching rows as plain objects.
 */
function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

/**
 * Run a parameterized query and return the first matching row or null.
 */
function get(sql, params = []) {
  const rows = all(sql, params);
  return rows.length ? rows[0] : null;
}

/**
 * Execute a write statement (INSERT/UPDATE/DELETE) and optionally persist.
 */
function run(sql, params = [], persist = true) {
  const stmt = db.prepare(sql);
  stmt.run(params);
  stmt.free();
  const row = get('SELECT last_insert_rowid() AS id');
  if (persist) saveDb();
  return row ? row.id : null;
}

function createSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      category TEXT NOT NULL,
      origin TEXT NOT NULL,
      badge TEXT,
      description TEXT NOT NULL,
      health_benefits TEXT NOT NULL,
      nutrition_per_100g TEXT NOT NULL,
      dietary_tags TEXT NOT NULL,
      image_url TEXT NOT NULL,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      weight_label TEXT NOT NULL,
      price INTEGER NOT NULL,
      mrp INTEGER NOT NULL,
      stock INTEGER NOT NULL DEFAULT 50,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      variant_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      session_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL,
      shipping INTEGER NOT NULL,
      total INTEGER NOT NULL,
      coupon_code TEXT,
      status TEXT NOT NULL DEFAULT 'Confirmed',
      items_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      city TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id TEXT UNIQUE NOT NULL,
      order_number TEXT NOT NULL,
      session_id TEXT NOT NULL,
      method TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL,
      details_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      default_address TEXT NOT NULL,
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      total_orders INTEGER NOT NULL DEFAULT 0,
      total_spent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      order_number TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      variant_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      weight_label TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

function seedCatalogIfEmpty() {
  const existing = get('SELECT COUNT(*) AS count FROM products');
  if (existing && existing.count > 0) return;

  const catalog = [
    {
      slug: 'california-nonpareil-almonds',
      name: 'California Nonpareil Almonds',
      subtitle: 'Hand-graded extra-crunchy raw whole kernels',
      category: 'Nuts',
      origin: 'Central Valley, California',
      badge: 'Bestseller',
      description:
        'Sourced directly from sun-drenched orchards, our Grade-A Nonpareil almonds feature sweet, creamy kernels with zero oil coating or artificial polishing. Ideal for daily soaking, snacking, and homemade almond milk.',
      health_benefits: ['Heart Health', 'Vitamin E Rich', 'Brain & Memory', 'Zero Cholesterol'],
      nutrition_per_100g: {
        energy: '579 kcal',
        protein: '21.2g',
        fiber: '12.5g',
        healthyFats: '49.9g',
        vitaminE: '25.6mg'
      },
      dietary_tags: ['Raw', 'Vegan', 'Gluten-Free', 'Keto'],
      image_url: '/images/almonds.jpg',
      rating: 4.9,
      variants: [
        { weight_label: '200g', price: 299, mrp: 360, stock: 85 },
        { weight_label: '500g', price: 679, mrp: 820, stock: 60 },
        { weight_label: '1kg', price: 1249, mrp: 1550, stock: 42 }
      ],
      reviews: [
        {
          author_name: 'Ananya Deshmukh',
          city: 'Pune',
          rating: 5,
          comment: 'Every almond is uniform, sweet, and super crunchy after overnight soaking. Much fresher than supermarket packs.'
        },
        {
          author_name: 'Rohan Malhotra',
          city: 'New Delhi',
          rating: 5,
          comment: 'Zero bitter pieces and great airtight zip pouch. Reordered the 1kg pack for my parents.'
        }
      ]
    },
    {
      slug: 'jumbo-w240-roasted-cashews',
      name: 'Jumbo W240 Roasted Cashews',
      subtitle: 'Slow dry-roasted whole white Konkan & Goa kernels',
      category: 'Nuts',
      origin: 'Konkan Coast, India',
      badge: 'Bestseller',
      description:
        'Plump, creamy W240 grade whole cashews slowly dry-roasted in small batches without a drop of palm oil. Naturally sweet with an irresistible buttery snap.',
      health_benefits: ['Plant Protein', 'Magnesium Boost', 'Bone Strength', 'Oil-Free Roast'],
      nutrition_per_100g: {
        energy: '553 kcal',
        protein: '18.2g',
        fiber: '3.3g',
        healthyFats: '43.8g',
        iron: '6.7mg'
      },
      dietary_tags: ['Vegan', 'Gluten-Free', 'Oil-Free'],
      image_url: '/images/cashews.jpg',
      rating: 4.8,
      variants: [
        { weight_label: '200g', price: 349, mrp: 420, stock: 74 },
        { weight_label: '500g', price: 799, mrp: 960, stock: 50 },
        { weight_label: '1kg', price: 1499, mrp: 1850, stock: 30 }
      ],
      reviews: [
        {
          author_name: 'Meera Nair',
          city: 'Bengaluru',
          rating: 5,
          comment: 'Truly jumbo whole pieces—not broken bits. Lightly roasted and naturally sweet.'
        }
      ]
    },
    {
      slug: 'kashmiri-snow-walnut-kernels',
      name: 'Kashmiri Snow-White Walnuts',
      subtitle: 'Cold-cracked light-amber akhrot giri halves',
      category: 'Nuts',
      origin: 'Pampore & Shopian, Kashmir',
      badge: 'New Harvest',
      description:
        'Harvested from high-altitude Kashmiri orchards, these extra-light butterfly halves are rich in plant-based Omega-3s with a mild, non-astringent finish.',
      health_benefits: ['Omega-3 Rich', 'Brain Fuel', 'Antioxidants', 'Fresh Harvest'],
      nutrition_per_100g: {
        energy: '654 kcal',
        protein: '15.2g',
        fiber: '6.7g',
        healthyFats: '65.2g',
        omega3: '9.1g'
      },
      dietary_tags: ['Raw', 'Vegan', 'Keto', 'Gluten-Free'],
      image_url: '/images/walnuts.jpg',
      rating: 4.9,
      variants: [
        { weight_label: '200g', price: 399, mrp: 490, stock: 55 },
        { weight_label: '500g', price: 899, mrp: 1120, stock: 40 },
        { weight_label: '1kg', price: 1699, mrp: 2100, stock: 25 }
      ],
      reviews: [
        {
          author_name: 'Vikramjit Singh',
          city: 'Chandigarh',
          rating: 5,
          comment: 'Clean light-golden halves with zero rancid smell. Authentic Kashmiri taste.'
        }
      ]
    },
    {
      slug: 'iranian-salted-pistachios',
      name: 'Roasted & Sea-Salted Pistachios',
      subtitle: 'Naturally open emerald kernels kissed with Himalayan salt',
      category: 'Nuts',
      origin: 'Rafsanjan Valley',
      badge: 'Value Pack',
      description:
        'Vibrant green pistachio kernels roasted crisp in their shells and lightly dusted with mineral-rich pink Himalayan salt. Naturally open shells for effortless snacking.',
      health_benefits: ['High Fiber', 'Eye Health', 'Low Calorie Nut', 'Gut Friendly'],
      nutrition_per_100g: {
        energy: '562 kcal',
        protein: '20.2g',
        fiber: '10.6g',
        healthyFats: '45.3g',
        potassium: '1025mg'
      },
      dietary_tags: ['Vegan', 'Gluten-Free', 'High-Protein'],
      image_url: '/images/pistachios.jpg',
      rating: 4.8,
      variants: [
        { weight_label: '200g', price: 389, mrp: 460, stock: 68 },
        { weight_label: '500g', price: 899, mrp: 1090, stock: 45 },
        { weight_label: '1kg', price: 1649, mrp: 1990, stock: 22 }
      ],
      reviews: [
        {
          author_name: 'Priya Krishnan',
          city: 'Chennai',
          rating: 5,
          comment: 'Almost every shell is nicely open and the kernels are bright green and crunchy.'
        }
      ]
    },
    {
      slug: 'superfood-5-seed-wellness-mix',
      name: '5-in-1 Superfood Roasted Seeds',
      subtitle: 'Pumpkin, Sunflower, Flax, Chia & Black Sesame blend',
      category: 'Mixes & Combos',
      origin: 'Certified Organic Farms, Rajasthan',
      badge: 'Bestseller',
      description:
        'A nutritionist-formulated daily crunch combining five powerhouse seeds—dry-roasted for instant snacking or sprinkling over smoothie bowls, salads, and overnight oats.',
      health_benefits: ['Hormone Balance', 'Immunity Shield', 'Digestive Fiber', 'Zinc & Iron'],
      nutrition_per_100g: {
        energy: '534 kcal',
        protein: '23.4g',
        fiber: '14.8g',
        healthyFats: '42.1g',
        zinc: '6.4mg'
      },
      dietary_tags: ['Vegan', 'Keto', 'Gluten-Free', 'Sugar-Free'],
      image_url: '/images/seeds-mix.jpg',
      rating: 4.9,
      variants: [
        { weight_label: '200g', price: 249, mrp: 320, stock: 95 },
        { weight_label: '500g', price: 549, mrp: 690, stock: 70 },
        { weight_label: '1kg', price: 999, mrp: 1290, stock: 40 }
      ],
      reviews: [
        {
          author_name: 'Dr. Kavita Rao',
          city: 'Hyderabad',
          rating: 5,
          comment: 'Love the balanced ratio of pumpkin and flax seeds. No stale aftertaste at all.'
        }
      ]
    },
    {
      slug: 'organic-chia-pumpkin-seeds-duo',
      name: 'Organic Chia & Raw Pumpkin Seeds',
      subtitle: 'Unroasted clean hydration & plant-protein pantry combo',
      category: 'Seeds',
      origin: 'Indore & Malwa Organic Co-op',
      badge: 'Organic',
      description:
        'Two everyday superfood staples packed in moisture-locked pouches: high-gel black chia seeds for morning detox drinks and raw AAA green pepitas rich in zinc and magnesium.',
      health_benefits: ['Daily Hydration', 'Metabolism Support', 'Plant Omega-3', 'Zero Additives'],
      nutrition_per_100g: {
        energy: '512 kcal',
        protein: '24.6g',
        fiber: '21.2g',
        healthyFats: '38.5g',
        calcium: '340mg'
      },
      dietary_tags: ['Raw', 'Organic', 'Vegan', 'Keto'],
      image_url: '/images/chia-pumpkin.jpg',
      rating: 4.7,
      variants: [
        { weight_label: '250g', price: 279, mrp: 350, stock: 80 },
        { weight_label: '500g', price: 499, mrp: 640, stock: 65 },
        { weight_label: '1kg', price: 899, mrp: 1150, stock: 38 }
      ],
      reviews: [
        {
          author_name: 'Sana Merchant',
          city: 'Mumbai',
          rating: 5,
          comment: 'Super clean seeds with zero dust at the bottom of the pack. Great value for daily smoothies.'
        }
      ]
    },
    {
      slug: 'royal-medjool-dates-golden-raisins',
      name: 'Royal Medjool Dates & Raisins',
      subtitle: 'Caramel-soft sun-cured dates with golden Afghani kishmish',
      category: 'Dried Fruits',
      origin: 'Al-Ula Oasis & Kandahar',
      badge: 'New Harvest',
      description:
        'Naturally sweet, melt-in-the-mouth Medjool dates paired with plump sun-dried golden raisins. Zero added sugar or glucose syrup—nature’s wholesome energy booster.',
      health_benefits: ['Natural Energy', 'Iron Rich', 'No Added Sugar', 'Pre-Workout Fuel'],
      nutrition_per_100g: {
        energy: '288 kcal',
        protein: '2.4g',
        fiber: '6.9g',
        healthyFats: '0.3g',
        potassium: '710mg'
      },
      dietary_tags: ['Raw', 'Vegan', 'No Added Sugar', 'Gluten-Free'],
      image_url: '/images/medjool-dates.jpg',
      rating: 4.9,
      variants: [
        { weight_label: '250g', price: 359, mrp: 440, stock: 64 },
        { weight_label: '500g', price: 669, mrp: 820, stock: 48 },
        { weight_label: '1kg', price: 1249, mrp: 1550, stock: 28 }
      ],
      reviews: [
        {
          author_name: 'Farhan Siddiqui',
          city: 'Lucknow',
          rating: 5,
          comment: 'Soft, fleshy, and tastes like natural caramel. My kids eat them instead of candy.'
        }
      ]
    },
    {
      slug: 'orchley-heritage-royal-gift-hamper',
      name: 'Orchley Heritage Royal Gift Box',
      subtitle: '4 reusable glass jars of Almonds, Cashews, Pistachios & Trail Mix',
      category: 'Gift Hampers',
      origin: 'Curated in India',
      badge: 'Festive',
      description:
        'Crafted for weddings, corporate appreciation, and festive celebrations. Presented in our signature emerald-and-gold embossed keepsake chest with four vacuum-sealed glass jars.',
      health_benefits: ['Zero Plastic Jars', 'Custom Gift Card', 'Freshly Packed', 'Bulk Discounts'],
      nutrition_per_100g: {
        energy: '568 kcal',
        protein: '19.5g',
        fiber: '9.4g',
        healthyFats: '46.0g',
        antioxidants: 'High'
      },
      dietary_tags: ['Vegan', 'Gluten-Free', 'Gift Ready'],
      image_url: '/images/gift-hamper.jpg',
      rating: 5.0,
      variants: [
        { weight_label: '800g Box', price: 1499, mrp: 1899, stock: 34 },
        { weight_label: '1.6kg Grand', price: 2799, mrp: 3499, stock: 20 }
      ],
      reviews: [
        {
          author_name: 'Neha Kapoor',
          city: 'Gurugram',
          rating: 5,
          comment: 'Ordered 12 boxes for family gifting—the emerald packaging and glass jars look ultra-premium.'
        }
      ]
    }
  ];

  for (const item of catalog) {
    const productId = run(
      `INSERT INTO products (
        slug, name, subtitle, category, origin, badge, description,
        health_benefits, nutrition_per_100g, dietary_tags, image_url, rating, review_count, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        item.slug,
        item.name,
        item.subtitle,
        item.category,
        item.origin,
        item.badge,
        item.description,
        JSON.stringify(item.health_benefits),
        JSON.stringify(item.nutrition_per_100g),
        JSON.stringify(item.dietary_tags),
        item.image_url,
        item.rating,
        item.reviews.length
      ],
      false
    );

    for (const v of item.variants) {
      run(
        `INSERT INTO product_variants (product_id, weight_label, price, mrp, stock) VALUES (?, ?, ?, ?, ?)`,
        [productId, v.weight_label, v.price, v.mrp, v.stock],
        false
      );
    }

    for (const r of item.reviews) {
      run(
        `INSERT INTO reviews (product_id, author_name, city, rating, comment, verified, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`,
        [productId, r.author_name, r.city, r.rating, r.comment, new Date().toISOString()],
        false
      );
    }
  }

  saveDb();
}

/**
 * Insert or update a customer profile by email and accumulate order totals.
 */
function upsertCustomer(details, orderTotal = 0, timestamp = new Date().toISOString(), persist = false) {
  const email = String(details.customerEmail || '').trim().toLowerCase();
  const fullName = String(details.customerName || '').trim();
  const phone = String(details.customerPhone || '').trim();
  const address = String(details.shippingAddress || '').trim();
  const city = String(details.city || '').trim();
  const pincode = String(details.pincode || '').trim();

  const existing = get('SELECT id FROM customers WHERE email = ?', [email]);
  if (existing) {
    run(
      `UPDATE customers
       SET full_name = ?, phone = ?, default_address = ?, city = ?, pincode = ?,
           total_orders = total_orders + 1, total_spent = total_spent + ?, updated_at = ?
       WHERE id = ?`,
      [fullName, phone, address, city, pincode, Number(orderTotal) || 0, timestamp, existing.id],
      persist
    );
    return existing.id;
  }

  return run(
    `INSERT INTO customers (
      full_name, email, phone, default_address, city, pincode,
      total_orders, total_spent, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
    [fullName, email, phone, address, city, pincode, Number(orderTotal) || 0, timestamp, timestamp],
    persist
  );
}

/**
 * Store normalized line items for an order in order_items.
 */
function insertOrderItems(orderId, orderNumber, items, persist = false) {
  for (const item of items) {
    run(
      `INSERT INTO order_items (
        order_id, order_number, product_id, variant_id,
        product_name, weight_label, unit_price, quantity, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        orderNumber,
        Number(item.productId),
        Number(item.variantId),
        String(item.name),
        String(item.weightLabel),
        Number(item.price),
        Number(item.quantity),
        Number(item.lineTotal)
      ],
      persist
    );
  }
}

/**
 * Safely migrate existing orders into normalized customers & order_items tables.
 */
function migrateExistingOrders() {
  const cols = all('PRAGMA table_info(orders)');
  if (!cols.some((c) => c.name === 'customer_id')) {
    db.run('ALTER TABLE orders ADD COLUMN customer_id INTEGER');
  }

  let changed = false;
  const unlinked = all('SELECT * FROM orders WHERE customer_id IS NULL ORDER BY id ASC');
  for (const row of unlinked) {
    const customerId = upsertCustomer(
      {
        customerName: row.customer_name,
        customerEmail: row.customer_email,
        customerPhone: row.customer_phone,
        shippingAddress: row.shipping_address,
        city: row.city,
        pincode: row.pincode
      },
      row.total,
      row.created_at,
      false
    );
    run('UPDATE orders SET customer_id = ? WHERE id = ?', [customerId, row.id], false);
    changed = true;
  }

  const allOrders = all('SELECT id, order_number, items_json FROM orders');
  for (const row of allOrders) {
    const itemCount = get('SELECT COUNT(*) AS count FROM order_items WHERE order_id = ?', [row.id]);
    if (!itemCount || itemCount.count === 0) {
      const items = JSON.parse(row.items_json || '[]');
      if (items.length > 0) {
        insertOrderItems(row.id, row.order_number, items, false);
        changed = true;
      }
    }
  }

  if (changed) saveDb();
}

/**
 * Initialize SQLite (via sql.js), load existing file if present, ensure schema and seed data.
 */
async function initDatabase() {
  if (db) return db;
  const SQL = await initSqlJs({
    locateFile: (file) => path.join(path.dirname(require.resolve('sql.js')), file)
  });
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  createSchema();
  seedCatalogIfEmpty();
  migrateExistingOrders();
  return db;
}

module.exports = {
  initDatabase,
  all,
  get,
  run,
  saveDb,
  upsertCustomer,
  insertOrderItems
};
