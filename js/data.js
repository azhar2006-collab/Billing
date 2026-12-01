/* ==========================================================================
   DINO CLUB - Data Store & Seed Catalog (100% Client-Side localStorage)
   Supports 1,000+ retail SKUs with Barcode indexing & Bulk CSV import
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'dinoclub_billing_v1';
  const SESSION_KEY = 'dinoclub_session_v1';

  const DEMO_ACCOUNTS = [
    { username: 'admin', password: 'dino2026', name: 'Aarav Mehta', role: 'Owner • Full Access', avatar: 'A' },
    { username: 'cashier', password: 'muslin123', name: 'Priya Nair', role: 'POS Cashier', avatar: 'P' }
  ];

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function createSeedState() {
    const settings = {
      storeName: 'DINO CLUB',
      storeTagline: 'Cotton & Muslin for Baby/Kids Clothing',
      phone: '+91 98450 22190',
      email: 'billing@dinoclubkids.in',
      gstin: '29AABCD4821K1Z8',
      state: 'Karnataka',
      address: '42 Indiranagar 100ft Road, Bengaluru 560038',
      currency: '₹',
      invoicePrefix: 'DC-2026-',
      nextInvoiceSeq: 104,
      upiId: 'dinoclub@okicici',
      terms: 'Gentle machine wash or hand wash cold. Exchanges accepted within 7 days with original tags intact.'
    };

    const products = [
      { id: 'p1', sku: 'DC-MSW-01', barcode: '890600100101', name: 'Starry Dino Muslin Swaddle Wrap', category: 'Muslin Swaddles', fabric: '100% Organic Cotton Muslin (3-Layer)', size: '0-12M', price: 599, gst: 5, stock: 34, hsn: '6304' },
      { id: 'p2', sku: 'DC-MSW-02', barcode: '890600100102', name: 'Sunshine Meadow Muslin Receiving Blanket', category: 'Muslin Swaddles', fabric: '100% GOTS Organic Muslin', size: 'NB', price: 499, gst: 5, stock: 22, hsn: '6304' },
      { id: 'p3', sku: 'DC-RMP-01', barcode: '890600100103', name: 'Cloud Soft Dino Snap Romper', category: 'Rompers & Onesies', fabric: '100% Combed Jersey Cotton', size: '3-6M', price: 649, gst: 5, stock: 19, hsn: '6111' },
      { id: 'p4', sku: 'DC-RMP-02', barcode: '890600100104', name: 'Bamboo-Cotton Sleeveless Summer Onesie', category: 'Rompers & Onesies', fabric: '70% Bamboo / 30% Organic Cotton', size: '6-12M', price: 549, gst: 5, stock: 7, hsn: '6111' },
      { id: 'p5', sku: 'DC-JHB-01', barcode: '890600100105', name: 'Handblock Muslin Jhabla & Nappy Set (Pack of 3)', category: 'Jhablas & Sets', fabric: '100% Breathable Mulmul Muslin', size: '0-3M', price: 799, gst: 5, stock: 26, hsn: '6209' },
      { id: 'p6', sku: 'DC-JHB-02', barcode: '890600100106', name: 'Little Explorer Cotton Kurta & Pajama Set', category: 'Jhablas & Sets', fabric: '100% Slub Khadi Cotton', size: '1-2Y', price: 1149, gst: 12, stock: 14, hsn: '6209' },
      { id: 'p7', sku: 'DC-SLP-01', barcode: '890600100107', name: 'Dreamy Stars Muslin Sleeping Bag (0.5 TOG)', category: 'Sleepwear', fabric: 'Double-Gauze Organic Muslin', size: '6-18M', price: 1299, gst: 12, stock: 6, hsn: '6209' },
      { id: 'p8', sku: 'DC-SLP-02', barcode: '890600100108', name: 'Dino Print Full-Sleeve Cotton Nightsuit', category: 'Sleepwear', fabric: '100% Interlock Cotton', size: '2-4Y', price: 899, gst: 5, stock: 18, hsn: '6111' },
      { id: 'p9', sku: 'DC-GFT-01', barcode: '890600100109', name: 'Welcome Baby Dino Deluxe Muslin Hamper (6 Pcs)', category: 'Gift Hampers', fabric: '100% Organic Cotton & Muslin', size: '0-6M Box', price: 2199, gst: 12, stock: 11, hsn: '6209' },
      { id: 'p10', sku: 'DC-ACC-01', barcode: '890600100110', name: 'Dino Hooded Muslin Bath Towel', category: 'Accessories', fabric: '6-Layer Ultra Soft Muslin Terry', size: 'Free Size', price: 749, gst: 5, stock: 21, hsn: '6302' },
      { id: 'p11', sku: 'DC-ACC-02', barcode: '890600100111', name: 'Muslin Drool Bibs & Washcloth Trio', category: 'Accessories', fabric: '4-Layer Organic Muslin', size: '0-24M', price: 399, gst: 5, stock: 42, hsn: '6209' },
      { id: 'p12', sku: 'DC-JHB-03', barcode: '890600100112', name: 'Pastel Stripes Cotton Co-ord Shorts Set', category: 'Jhablas & Sets', fabric: '100% Waffle Weave Cotton', size: '2-4Y', price: 849, gst: 5, stock: 5, hsn: '6209' }
    ];

    const customers = [
      { id: 'c_walkin', name: 'Walk-in Retail Parent', phone: '+91 90000 00000', email: '', city: 'Bengaluru', state: 'Karnataka', gstin: '', address: 'Counter Sale' },
      { id: 'c1', name: 'Ananya Deshmukh', phone: '+91 98801 44512', email: 'ananya.d@example.com', city: 'Bengaluru', state: 'Karnataka', gstin: '', address: 'HSR Layout Sector 2, Bengaluru' },
      { id: 'c2', name: 'Little Sprouts Baby Boutique', phone: '+91 98204 77890', email: 'orders@littlesprouts.in', city: 'Mumbai', state: 'Maharashtra', gstin: '27AADCL9821P1Z2', address: 'Bandra West, Mumbai 400050' },
      { id: 'c3', name: 'Rohan & Meera Kapoor', phone: '+91 97400 12938', email: 'rohan.k@example.com', city: 'Mysuru', state: 'Karnataka', gstin: '', address: 'Vijayanagar 2nd Stage, Mysuru' }
    ];

    const invoices = [
      {
        id: 'inv_101',
        invoiceNumber: 'DC-2026-0101',
        docType: 'Tax Invoice',
        date: todayISO(-2),
        customerId: 'c1',
        customerName: 'Ananya Deshmukh',
        customerPhone: '+91 98801 44512',
        customerState: 'Karnataka',
        customerGstin: '',
        customerAddress: 'HSR Layout Sector 2, Bengaluru',
        items: [
          { productId: 'p1', sku: 'DC-MSW-01', name: 'Starry Dino Muslin Swaddle Wrap', category: 'Muslin Swaddles', size: '0-12M', fabric: '100% Organic Cotton Muslin', hsn: '6304', qty: 2, price: 599 },
          { productId: 'p5', sku: 'DC-JHB-01', name: 'Handblock Muslin Jhabla & Nappy Set (Pack of 3)', category: 'Jhablas & Sets', size: '0-3M', fabric: '100% Mulmul Muslin', hsn: '6209', qty: 1, price: 799 }
        ],
        discountValue: 5,
        discountType: 'percent',
        discountAmount: 99.85,
        taxMode: 'intra',
        taxRate: 5,
        tax1Label: 'CGST (2.5%)',
        tax1Amount: 47.43,
        tax2Label: 'SGST (2.5%)',
        tax2Amount: 47.43,
        shipping: 0,
        subtotal: 1997,
        grandTotal: 1992,
        paymentMethod: 'UPI',
        paymentStatus: 'Paid',
        amountPaid: 1992,
        notes: 'Gift packed with Dino Club ribbon.'
      },
      {
        id: 'inv_102',
        invoiceNumber: 'DC-2026-0102',
        docType: 'Tax Invoice',
        date: todayISO(-1),
        customerId: 'c2',
        customerName: 'Little Sprouts Baby Boutique',
        customerPhone: '+91 98204 77890',
        customerState: 'Maharashtra',
        customerGstin: '27AADCL9821P1Z2',
        customerAddress: 'Bandra West, Mumbai 400050',
        items: [
          { productId: 'p9', sku: 'DC-GFT-01', name: 'Welcome Baby Dino Deluxe Muslin Hamper (6 Pcs)', category: 'Gift Hampers', size: '0-6M Box', fabric: '100% Organic Cotton & Muslin', hsn: '6209', qty: 3, price: 2199 },
          { productId: 'p10', sku: 'DC-ACC-01', name: 'Dino Hooded Muslin Bath Towel', category: 'Accessories', size: 'Free Size', fabric: '6-Layer Muslin Terry', hsn: '6302', qty: 4, price: 749 }
        ],
        discountValue: 500,
        discountType: 'flat',
        discountAmount: 500,
        taxMode: 'inter',
        taxRate: 12,
        tax1Label: 'IGST (12%)',
        tax1Amount: 1091.16,
        tax2Label: '',
        tax2Amount: 0,
        shipping: 250,
        subtotal: 9593,
        grandTotal: 10434.16,
        paymentMethod: 'Bank Transfer',
        paymentStatus: 'Partial',
        amountPaid: 6000,
        notes: 'Wholesale dispatch via BlueDart.'
      },
      {
        id: 'inv_103',
        invoiceNumber: 'DC-2026-0103',
        docType: 'Retail Bill',
        date: todayISO(0),
        customerId: 'c3',
        customerName: 'Rohan & Meera Kapoor',
        customerPhone: '+91 97400 12938',
        customerState: 'Karnataka',
        customerGstin: '',
        customerAddress: 'Vijayanagar 2nd Stage, Mysuru',
        items: [
          { productId: 'p3', sku: 'DC-RMP-01', name: 'Cloud Soft Dino Snap Romper', category: 'Rompers & Onesies', size: '3-6M', fabric: '100% Combed Jersey Cotton', hsn: '6111', qty: 2, price: 649 },
          { productId: 'p11', sku: 'DC-ACC-02', name: 'Muslin Drool Bibs & Washcloth Trio', category: 'Accessories', size: '0-24M', fabric: '4-Layer Organic Muslin', hsn: '6209', qty: 1, price: 399 }
        ],
        discountValue: 0,
        discountType: 'percent',
        discountAmount: 0,
        taxMode: 'intra',
        taxRate: 5,
        tax1Label: 'CGST (2.5%)',
        tax1Amount: 42.43,
        tax2Label: 'SGST (2.5%)',
        tax2Amount: 42.43,
        shipping: 0,
        subtotal: 1697,
        grandTotal: 1781.85,
        paymentMethod: 'Card',
        paymentStatus: 'Paid',
        amountPaid: 1781.85,
        notes: 'Thank you for shopping at Dino Club!'
      }
    ];

    return { settings, products, customers, invoices };
  }

  // Generate 1,200 realistic Cotton & Muslin retail SKUs for scale testing
  function generateBulkDemoProducts(count = 1200) {
    const styles = [
      ['Starry Dino Muslin Swaddle', 'Muslin Swaddles', '100% Organic Muslin', 549, 5, '6304'],
      ['Cloud Soft Cotton Romper', 'Rompers & Onesies', '100% Combed Cotton', 599, 5, '6111'],
      ['Buttercup Mulmul Jhabla', 'Jhablas & Sets', '100% Mulmul Muslin', 449, 5, '6209'],
      ['Little Explorer Kurta Set', 'Jhablas & Sets', 'Slub Khadi Cotton', 1099, 12, '6209'],
      ['Dreamy Stars Sleep Sack', 'Sleepwear', 'Double-Gauze Muslin', 1249, 12, '6209'],
      ['Dino Ears Hooded Towel', 'Accessories', '6-Layer Muslin Terry', 749, 5, '6302'],
      ['Organic Ribbed Bodysuit', 'Rompers & Onesies', '95% Cotton / 5% Elastane', 499, 5, '6111'],
      ['Meadow Print Nightsuit', 'Sleepwear', '100% Interlock Cotton', 849, 5, '6111'],
      ['Welcome Baby Muslin Box', 'Gift Hampers', 'Organic Cotton & Muslin', 1999, 12, '6209'],
      ['Drool Bib & Burp Cloth Set', 'Accessories', '4-Layer Muslin', 349, 5, '6209']
    ];
    const prints = ['Sunny Dino', 'Sage Leaf', 'Oatmeal Star', 'Sky Cloud', 'Terracotta Moon', 'Ivory Stripe', 'Mint Safari', 'Cocoa Bear', 'Peach Blossom', 'Mustard Dot', 'Lemon Check', 'Indigo Whale'];
    const sizes = ['NB', '0-3M', '3-6M', '6-12M', '1-2Y', '2-4Y'];

    const list = [];
    let num = 1;
    for (let s = 0; s < styles.length && list.length < count; s++) {
      const [baseName, cat, fabric, basePrice, gst, hsn] = styles[s];
      for (let p = 0; p < prints.length && list.length < count; p++) {
        for (let z = 0; z < sizes.length && list.length < count; z++) {
          for (let batch = 1; batch <= 2 && list.length < count; batch++) {
            const skuNum = String(num).padStart(4, '0');
            const size = sizes[z];
            const sizeBump = z >= 4 ? 100 : z >= 2 ? 50 : 0;
            list.push({
              id: `bulk_${num}`,
              sku: `DC-${skuNum}-${size.replace(/[^A-Z0-9]/g, '')}`,
              barcode: `890600${String(100000 + num)}`,
              name: `${prints[p]} ${baseName}${batch > 1 ? ' (Ed.2)' : ''}`,
              category: cat,
              fabric,
              size,
              price: basePrice + sizeBump,
              gst,
              stock: (num % 25) + 2,
              hsn
            });
            num++;
          }
        }
      }
    }
    return list;
  }

  // RFC-4180 style CSV parser (handles quoted commas)
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let val = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          val += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          val += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(val.trim());
          val = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(val.trim());
          rows.push(row);
          row = [];
          val = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          row.push(val.trim());
          rows.push(row);
          row = [];
          val = '';
        } else {
          val += ch;
        }
      }
    }
    if (val.length > 0 || row.length > 0) {
      row.push(val.trim());
      rows.push(row);
    }
    return rows.filter((r) => r.some((cell) => cell !== ''));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedState();
        saveState(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed.settings || !Array.isArray(parsed.products)) {
        const seed = createSeedState();
        saveState(seed);
        return seed;
      }
      // Backfill barcode if upgrading from v1 seed
      parsed.products.forEach((p, idx) => {
        if (!p.barcode) p.barcode = `890600${String(100101 + idx)}`;
      });
      return parsed;
    } catch (e) {
      return createSeedState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  function resetState() {
    const seed = createSeedState();
    saveState(seed);
    return seed;
  }

  function getStorageBytes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || '';
      return new Blob([raw]).size;
    } catch {
      return 0;
    }
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(user, remember) {
    const payload = JSON.stringify(user);
    if (remember) {
      localStorage.setItem(SESSION_KEY, payload);
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, payload);
      localStorage.removeItem(SESSION_KEY);
    }
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  window.DinoStore = {
    DEMO_ACCOUNTS,
    todayISO,
    loadState,
    saveState,
    resetState,
    generateBulkDemoProducts,
    parseCSV,
    getStorageBytes,
    getSession,
    setSession,
    clearSession
  };
})();
