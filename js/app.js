/* ==========================================================================
   DINO CLUB - Main Application Controller (No Backend, Pure Client-Side)
   ========================================================================== */

(function () {
  let state = window.DinoStore.loadState();
  let currentUser = window.DinoStore.getSession();
  let activeCategory = 'All';
  let cart = [];
  let previewInvoiceObj = null;
  let previewMode = 'a4';

  const CATEGORIES = [
    'All',
    'Muslin Swaddles',
    'Rompers & Onesies',
    'Jhablas & Sets',
    'Sleepwear',
    'Gift Hampers',
    'Accessories'
  ];

  // ---------------- HELPERS ----------------
  const $ = (id) => document.getElementById(id);

  function fmt(num) {
    const cur = state.settings.currency || '₹';
    return `${cur}${Number(num || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(message, type = 'info') {
    const container = $('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(16px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  function openModal(id) {
    $(id).classList.remove('hidden');
  }

  function closeModal(id) {
    $(id).classList.add('hidden');
  }

  function persist() {
    window.DinoStore.saveState(state);
    updateTopbarMetrics();
  }

  // ---------------- LOGIN / AUTH GATE ----------------
  function applyAuthUI() {
    const loginModal = $('login-modal');
    const shell = $('app-shell');

    if (currentUser) {
      loginModal.classList.add('hidden');
      shell.classList.remove('app-locked');
      $('sidebar-user-name').textContent = currentUser.name;
      $('sidebar-user-role').textContent = currentUser.role;
      $('sidebar-user-avatar').textContent = currentUser.avatar || currentUser.name[0];
    } else {
      loginModal.classList.remove('hidden');
      shell.classList.add('app-locked');
      $('login-password').value = '';
      $('login-error').classList.add('hidden');
    }
  }

  function initAuth() {
    applyAuthUI();

    document.querySelectorAll('.demo-pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('login-username').value = btn.dataset.user;
        $('login-password').value = btn.dataset.pass;
        $('login-error').classList.add('hidden');
        showToast(`Filled ${btn.dataset.user} demo credentials`, 'info');
      });
    });

    $('toggle-password-btn').addEventListener('click', () => {
      const inp = $('login-password');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });

    $('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const uname = $('login-username').value.trim().toLowerCase();
      const pass = $('login-password').value;
      const remember = $('remember-session').checked;

      const match = window.DinoStore.DEMO_ACCOUNTS.find(
        (acc) => acc.username === uname && acc.password === pass
      );

      if (!match) {
        const err = $('login-error');
        err.textContent = 'Invalid username or password. Click a demo account below to auto-fill.';
        err.classList.remove('hidden');
        return;
      }

      currentUser = {
        username: match.username,
        name: match.name,
        role: match.role,
        avatar: match.avatar
      };
      window.DinoStore.setSession(currentUser, remember);
      applyAuthUI();
      showToast(`Welcome back to DINO CLUB, ${currentUser.name}!`, 'success');
    });

    $('logout-btn').addEventListener('click', () => {
      window.DinoStore.clearSession();
      currentUser = null;
      applyAuthUI();
      showToast('Session locked. Sign in to resume.', 'info');
    });
  }

  // ---------------- NAVIGATION ----------------
  const VIEW_META = {
    pos: ['Billing POS', 'Create GST invoices & downloadable PDF receipts for DINO CLUB'],
    invoices: ['Invoices & Receipts', 'Search bills, update payments, and re-download PDFs'],
    catalog: ['Catalog & Inventory', 'Manage Cotton & Muslin baby/kids apparel SKUs and stock'],
    customers: ['Customers Directory', 'Parents & boutique buyers with GSTIN and spend history'],
    reports: ['Sales & GST Reports', 'Revenue analytics, category breakdown, and tax summaries'],
    settings: ['Store Settings & Backup', 'Customize invoice details and export/restore local JSON data']
  };

  function switchView(viewName) {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    const [title, sub] = VIEW_META[viewName] || ['DINO CLUB', ''];
    $('page-title').textContent = title;
    $('page-subtitle').textContent = sub;

    // Close mobile sidebar
    $('sidebar').classList.remove('open');
    $('sidebar-backdrop').classList.remove('open');

    if (viewName === 'invoices') renderInvoicesTable();
    if (viewName === 'catalog') renderCatalogTable();
    if (viewName === 'customers') renderCustomersTable();
    if (viewName === 'reports') renderReports();
    if (viewName === 'settings') populateSettingsForm();
  }

  function initNavigation() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    $('open-sidebar-btn').addEventListener('click', () => {
      $('sidebar').classList.add('open');
      $('sidebar-backdrop').classList.add('open');
    });
    $('close-sidebar-btn').addEventListener('click', () => {
      $('sidebar').classList.remove('open');
      $('sidebar-backdrop').classList.remove('open');
    });
    $('sidebar-backdrop').addEventListener('click', () => {
      $('sidebar').classList.remove('open');
      $('sidebar-backdrop').classList.remove('open');
    });

    $('topbar-new-bill-btn').addEventListener('click', () => {
      switchView('pos');
      resetBillForm();
    });
  }

  function updateTopbarMetrics() {
    const today = window.DinoStore.todayISO(0);
    const todaySum = state.invoices
      .filter((inv) => inv.date === today)
      .reduce((acc, inv) => acc + Number(inv.grandTotal || 0), 0);
    $('topbar-today-sales').textContent = fmt(todaySum);
    $('nav-invoice-count').textContent = String(state.invoices.length);
  }

  // ---------------- POS BILLING WORKSPACE ----------------
  function generateNextInvoiceNumber() {
    const prefix = state.settings.invoicePrefix || 'DC-2026-';
    const seq = String(state.settings.nextInvoiceSeq || 104).padStart(4, '0');
    return `${prefix}${seq}`;
  }

  function resetBillForm() {
    cart = [];
    $('bill-invoice-number').value = generateNextInvoiceNumber();
    $('bill-date').value = window.DinoStore.todayISO(0);
    $('bill-doc-type').value = 'Tax Invoice';
    $('bill-discount-value').value = '0';
    $('bill-discount-type').value = 'percent';
    $('bill-shipping').value = '0';
    $('bill-tax-mode').value = 'intra';
    $('bill-tax-rate').value = '5';
    $('bill-payment-method').value = 'UPI';
    $('bill-payment-status').value = 'Paid';
    $('bill-amount-paid').value = '0';
    $('bill-notes').value = '';
    populateCustomerDropdown();
    renderCart();
  }

  function populateCustomerDropdown(selectedId) {
    const sel = $('bill-customer-select');
    sel.innerHTML = state.customers
      .map((c) => `<option value="${c.id}">${escapeHTML(c.name)} ${c.phone ? `(${escapeHTML(c.phone)})` : ''}</option>`)
      .join('');
    if (selectedId) sel.value = selectedId;
  }

  function renderCategoryPills() {
    const wrap = $('pos-category-tabs');
    wrap.innerHTML = CATEGORIES.map(
      (cat) => `<button type="button" class="cat-pill ${cat === activeCategory ? 'active' : ''}" data-cat="${escapeHTML(cat)}">${escapeHTML(cat)}</button>`
    ).join('');

    wrap.querySelectorAll('.cat-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        renderCategoryPills();
        renderPOSCatalog();
      });
    });
  }

  function renderPOSCatalog() {
    const q = $('pos-search-input').value.trim().toLowerCase();
    const grid = $('pos-product-grid');

    const filtered = state.products.filter((p) => {
      const catMatch = activeCategory === 'All' || p.category === activeCategory;
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        p.fabric.toLowerCase().includes(q) ||
        p.size.toLowerCase().includes(q);
      return catMatch && qMatch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="cart-empty" style="grid-column: 1 / -1;">No clothing items match "${escapeHTML(q)}". Try adding a custom item!</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((p) => {
        const stockClass = p.stock <= 0 ? 'stock-zero' : p.stock <= 8 ? 'stock-low' : 'stock-ok';
        const stockLabel = p.stock <= 0 ? 'Out of stock' : `${p.stock} left`;
        return `
          <button type="button" class="product-card ${p.stock <= 0 ? 'out-of-stock' : ''}" data-prod-id="${p.id}">
            <div class="prod-top-row">
              <span class="prod-sku">${escapeHTML(p.sku)}</span>
              <span class="stock-pill ${stockClass}">${stockLabel}</span>
            </div>
            <div class="prod-name">${escapeHTML(p.name)}</div>
            <div class="prod-meta">${escapeHTML(p.fabric)} &bull; <strong>${escapeHTML(p.size)}</strong></div>
            <div class="prod-bottom-row">
              <span class="prod-price">${fmt(p.price)}</span>
              <span class="prod-add-chip">+ Add</span>
            </div>
          </button>
        `;
      })
      .join('');

    grid.querySelectorAll('.product-card').forEach((card) => {
      card.addEventListener('click', () => addProductToCart(card.dataset.prodId));
    });
  }

  function addProductToCart(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;

    const existing = cart.find((item) => item.productId === prod.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        productId: prod.id,
        sku: prod.sku,
        name: prod.name,
        category: prod.category,
        size: prod.size,
        fabric: prod.fabric,
        hsn: prod.hsn || '6209',
        qty: 1,
        price: Number(prod.price)
      });
    }
    renderCart();
  }

  function calculateBillTotals() {
    const subtotal = cart.reduce((sum, item) => sum + Number(item.qty) * Number(item.price), 0);
    const discVal = Math.max(0, Number($('bill-discount-value').value || 0));
    const discType = $('bill-discount-type').value;
    let discountAmount = discType === 'percent' ? (subtotal * discVal) / 100 : discVal;
    discountAmount = Math.min(subtotal, discountAmount);

    const taxable = Math.max(0, subtotal - discountAmount);
    const taxMode = $('bill-tax-mode').value;
    const taxRate = taxMode === 'none' ? 0 : Number($('bill-tax-rate').value || 0);
    const shipping = Math.max(0, Number($('bill-shipping').value || 0));

    let tax1Label = '';
    let tax1Amount = 0;
    let tax2Label = '';
    let tax2Amount = 0;

    if (taxMode === 'intra' && taxRate > 0) {
      const halfRate = taxRate / 2;
      tax1Label = `CGST (${halfRate}%)`;
      tax2Label = `SGST (${halfRate}%)`;
      tax1Amount = (taxable * halfRate) / 100;
      tax2Amount = (taxable * halfRate) / 100;
    } else if (taxMode === 'inter' && taxRate > 0) {
      tax1Label = `IGST (${taxRate}%)`;
      tax1Amount = (taxable * taxRate) / 100;
    }

    const grandTotal = taxable + tax1Amount + tax2Amount + shipping;
    return {
      subtotal,
      discountValue: discVal,
      discountType: discType,
      discountAmount,
      taxMode,
      taxRate,
      tax1Label,
      tax1Amount,
      tax2Label,
      tax2Amount,
      shipping,
      grandTotal
    };
  }

  function renderCart() {
    const list = $('cart-items-list');
    if (cart.length === 0) {
      list.innerHTML = `<div class="cart-empty">Tap any cotton or muslin item on the left to start billing.</div>`;
    } else {
      list.innerHTML = cart
        .map(
          (item, idx) => `
          <div class="cart-item-row">
            <div class="cart-item-info">
              <div class="cart-item-name" title="${escapeHTML(item.name)}">${escapeHTML(item.name)}</div>
              <div class="cart-item-sub">${escapeHTML(item.size)} &bull; ${fmt(item.price)} each</div>
            </div>
            <div class="qty-stepper">
              <button type="button" data-cart-dec="${idx}" aria-label="Decrease quantity">-</button>
              <span>${item.qty}</span>
              <button type="button" data-cart-inc="${idx}" aria-label="Increase quantity">+</button>
            </div>
            <div class="cart-item-price-col">
              <span class="cart-item-total">${fmt(item.qty * item.price)}</span>
              <button type="button" class="icon-btn text-danger" data-cart-del="${idx}" title="Remove">&times;</button>
            </div>
          </div>
        `
        )
        .join('');

      list.querySelectorAll('[data-cart-dec]').forEach((b) =>
        b.addEventListener('click', () => {
          const i = Number(b.dataset.cartDec);
          if (cart[i].qty > 1) cart[i].qty -= 1;
          else cart.splice(i, 1);
          renderCart();
        })
      );
      list.querySelectorAll('[data-cart-inc]').forEach((b) =>
        b.addEventListener('click', () => {
          const i = Number(b.dataset.cartInc);
          cart[i].qty += 1;
          renderCart();
        })
      );
      list.querySelectorAll('[data-cart-del]').forEach((b) =>
        b.addEventListener('click', () => {
          cart.splice(Number(b.dataset.cartDel), 1);
          renderCart();
        })
      );
    }

    const t = calculateBillTotals();
    $('sum-subtotal').textContent = fmt(t.subtotal);
    $('sum-discount').textContent = `-${fmt(t.discountAmount)}`;
    $('sum-shipping').textContent = fmt(t.shipping);
    $('sum-grand-total').textContent = fmt(t.grandTotal);

    $('row-tax-1').classList.toggle('hidden', t.tax1Amount <= 0);
    $('row-tax-2').classList.toggle('hidden', t.tax2Amount <= 0);
    if (t.tax1Amount > 0) {
      $('label-tax-1').textContent = t.tax1Label;
      $('sum-tax-1').textContent = fmt(t.tax1Amount);
    }
    if (t.tax2Amount > 0) {
      $('label-tax-2').textContent = t.tax2Label;
      $('sum-tax-2').textContent = fmt(t.tax2Amount);
    }

    // Auto-sync received amount when status is Paid
    const status = $('bill-payment-status').value;
    if (status === 'Paid') {
      $('bill-amount-paid').value = t.grandTotal.toFixed(2);
    } else if (status === 'Unpaid') {
      $('bill-amount-paid').value = '0';
    }
  }

  function buildInvoiceObjectFromPOS() {
    const cust = state.customers.find((c) => c.id === $('bill-customer-select').value) || {
      id: 'c_walkin',
      name: 'Walk-in Retail Parent',
      phone: '',
      state: state.settings.state,
      gstin: '',
      address: 'Counter Sale'
    };
    const totals = calculateBillTotals();
    const status = $('bill-payment-status').value;
    const paidInput = Number($('bill-amount-paid').value || 0);

    return {
      id: `inv_${Date.now()}`,
      invoiceNumber: $('bill-invoice-number').value.trim() || generateNextInvoiceNumber(),
      docType: $('bill-doc-type').value,
      date: $('bill-date').value || window.DinoStore.todayISO(0),
      customerId: cust.id,
      customerName: cust.name,
      customerPhone: cust.phone || '',
      customerState: cust.state || '',
      customerGstin: cust.gstin || '',
      customerAddress: cust.address || '',
      items: cart.map((i) => ({ ...i })),
      ...totals,
      paymentMethod: $('bill-payment-method').value,
      paymentStatus: status,
      amountPaid: status === 'Paid' ? totals.grandTotal : status === 'Unpaid' ? 0 : paidInput,
      notes: $('bill-notes').value.trim()
    };
  }

  function saveCurrentBill({ downloadPdf = false } = {}) {
    if (cart.length === 0) {
      showToast('Add at least one clothing item to create a bill.', 'error');
      return null;
    }
    const invoice = buildInvoiceObjectFromPOS();

    // Deduct stock for catalog items if not an Estimate
    if (invoice.docType !== 'Estimate') {
      invoice.items.forEach((item) => {
        if (item.productId) {
          const prod = state.products.find((p) => p.id === item.productId);
          if (prod) {
            prod.stock = Math.max(0, Number(prod.stock) - Number(item.qty));
          }
        }
      });
    }

    state.invoices.unshift(invoice);
    state.settings.nextInvoiceSeq = Number(state.settings.nextInvoiceSeq || 104) + 1;
    persist();
    renderPOSCatalog();

    if (downloadPdf) {
      try {
        window.DinoPDF.downloadInvoicePDF(invoice, state.settings);
        showToast(`Saved ${invoice.invoiceNumber} & downloaded PDF!`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    } else {
      showToast(`Invoice ${invoice.invoiceNumber} saved!`, 'success');
    }

    resetBillForm();
    return invoice;
  }

  // ---------------- BARCODE SCANNER (USB + MOBILE CAMERA) ----------------
  let html5QrScanner = null;
  let lastScannedCode = '';
  let lastScannedAt = 0;

  function playScanBeep() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {
      // Ignore audio restrictions
    }
  }

  function findProductByCode(rawCode) {
    const code = String(rawCode || '').trim().toLowerCase();
    if (!code) return null;
    return state.products.find(
      (p) => (p.barcode && p.barcode.toLowerCase() === code) || (p.sku && p.sku.toLowerCase() === code)
    );
  }

  function handleScannedCode(rawCode, { fromCamera = false } = {}) {
    const code = String(rawCode || '').trim();
    if (!code) return false;

    const prod = findProductByCode(code);
    const statusBar = $('scanner-status-bar');
    const lastBox = $('scanner-last-added');

    if (!prod) {
      if (fromCamera && statusBar) {
        statusBar.className = 'scanner-status-bar status-warn';
        statusBar.textContent = `No product matches barcode "${code}". Add this barcode in Catalog first.`;
      } else {
        showToast(`No product found for code "${code}"`, 'error');
      }
      return false;
    }

    addProductToCart(prod.id);
    if (!fromCamera || $('scanner-beep-toggle').checked) {
      playScanBeep();
    }
    showToast(`Added ${prod.name} (${prod.size})`, 'success');

    if (fromCamera && statusBar && lastBox) {
      statusBar.className = 'scanner-status-bar status-ok';
      statusBar.textContent = `Scanned: ${code}`;
      lastBox.classList.remove('hidden');
      lastBox.textContent = `+1 Added: ${prod.name} (${prod.size}) — ${fmt(prod.price)}`;
    }
    return true;
  }

  async function stopCameraScanner() {
    if (html5QrScanner) {
      try {
        if (html5QrScanner.isScanning) {
          await html5QrScanner.stop();
        }
        await html5QrScanner.clear();
      } catch {
        // Safe cleanup
      }
      html5QrScanner = null;
    }
  }

  async function closeCameraScanner() {
    await stopCameraScanner();
    closeModal('scanner-modal');
  }

  async function openCameraScanner() {
    openModal('scanner-modal');
    const statusBar = $('scanner-status-bar');
    const lastBox = $('scanner-last-added');
    lastBox.classList.add('hidden');
    statusBar.className = 'scanner-status-bar';
    statusBar.textContent = 'Starting rear camera... please allow camera access.';

    if (typeof window.Html5Qrcode === 'undefined') {
      statusBar.className = 'scanner-status-bar status-warn';
      statusBar.textContent = 'Camera scanner library did not load (check internet). You can test barcodes below.';
      return;
    }

    await stopCameraScanner();
    html5QrScanner = new window.Html5Qrcode('camera-reader');

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 140 },
      aspectRatio: 1.333
    };

    try {
      await html5QrScanner.start(
        { facingMode: 'environment' },
        config,
        (decodedText) => {
          const now = Date.now();
          if (decodedText === lastScannedCode && now - lastScannedAt < 1400) {
            return; // Cooldown prevents accidental rapid double-adds
          }
          lastScannedCode = decodedText;
          lastScannedAt = now;

          const matched = handleScannedCode(decodedText, { fromCamera: true });
          if (matched && !$('scanner-continuous-toggle').checked) {
            closeCameraScanner();
          }
        },
        () => {
          // Per-frame scan miss (expected while aiming)
        }
      );
      statusBar.textContent = 'Camera active — aim at any garment barcode or QR tag.';
    } catch (err) {
      statusBar.className = 'scanner-status-bar status-warn';
      statusBar.textContent =
        'Camera access unavailable (requires HTTPS like GitHub Pages & camera permission). Use manual test below.';
    }
  }

  function initPOS() {
    renderCategoryPills();
    renderPOSCatalog();
    resetBillForm();

    $('pos-search-input').addEventListener('input', renderPOSCatalog);
    $('pos-search-input').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const val = $('pos-search-input').value.trim();
      if (!val) return;

      const exact = findProductByCode(val);
      if (exact) {
        handleScannedCode(val, { fromCamera: false });
        $('pos-search-input').value = '';
        renderPOSCatalog();
        return;
      }

      // If search narrows down to 1 matching item, Enter adds it cleanly
      const q = val.toLowerCase();
      const matches = state.products.filter(
        (p) =>
          (activeCategory === 'All' || p.category === activeCategory) &&
          (p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            (p.barcode && p.barcode.toLowerCase().includes(q)))
      );
      if (matches.length === 1) {
        addProductToCart(matches[0].id);
        playScanBeep();
        showToast(`Added ${matches[0].name} (${matches[0].size})`, 'success');
        $('pos-search-input').value = '';
        renderPOSCatalog();
      }
    });

    $('btn-open-camera-scan').addEventListener('click', openCameraScanner);
    $('close-scanner-btn').addEventListener('click', closeCameraScanner);
    $('scanner-manual-add-btn').addEventListener('click', () => {
      const code = $('scanner-manual-code').value.trim();
      if (handleScannedCode(code, { fromCamera: true })) {
        $('scanner-manual-code').value = '';
      }
    });
    $('scanner-manual-code').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('scanner-manual-add-btn').click();
      }
    });

    // Auto switch CGST+SGST vs IGST based on customer state
    $('bill-customer-select').addEventListener('change', () => {
      const cust = state.customers.find((c) => c.id === $('bill-customer-select').value);
      if (cust && cust.state && state.settings.state) {
        const sameState = cust.state.trim().toLowerCase() === state.settings.state.trim().toLowerCase();
        $('bill-tax-mode').value = sameState ? 'intra' : 'inter';
        renderCart();
      }
    });

    ['bill-discount-value', 'bill-discount-type', 'bill-shipping', 'bill-tax-mode', 'bill-tax-rate', 'bill-payment-status'].forEach((id) => {
      $(id).addEventListener('change', renderCart);
      $(id).addEventListener('input', renderCart);
    });

    $('btn-save-download-pdf').addEventListener('click', () => saveCurrentBill({ downloadPdf: true }));
    $('btn-save-only').addEventListener('click', () => saveCurrentBill({ downloadPdf: false }));
    $('btn-clear-cart').addEventListener('click', () => {
      cart = [];
      renderCart();
    });

    $('btn-preview-bill').addEventListener('click', () => {
      if (cart.length === 0) {
        showToast('Add items to preview the invoice.', 'error');
        return;
      }
      openInvoicePreview(buildInvoiceObjectFromPOS());
    });

    // Quick Add Customer from POS
    $('pos-quick-customer-btn').addEventListener('click', () => openCustomerModal());

    // Custom Line Item
    $('add-custom-item-btn').addEventListener('click', () => {
      $('custom-item-form').reset();
      $('custom-item-qty').value = '1';
      openModal('custom-item-modal');
    });

    $('custom-item-form').addEventListener('submit', (e) => {
      e.preventDefault();
      cart.push({
        productId: null,
        sku: 'CUSTOM',
        name: $('custom-item-name').value.trim(),
        category: 'Custom',
        size: $('custom-item-size').value.trim() || 'Custom',
        fabric: 'Bespoke / Service',
        hsn: '6209',
        qty: Math.max(1, Number($('custom-item-qty').value || 1)),
        price: Math.max(0, Number($('custom-item-price').value || 0))
      });
      closeModal('custom-item-modal');
      renderCart();
      showToast('Custom item added to bill', 'success');
    });
  }

  // ---------------- PREVIEW MODAL (A4 & 80mm THERMAL) ----------------
  function renderInvoicePreviewCanvas() {
    const paper = $('invoice-preview-canvas');
    const inv = previewInvoiceObj;
    const s = state.settings;
    if (!inv) return;

    if (previewMode === 'thermal') {
      paper.className = 'invoice-preview-paper thermal-mode';
      const taxTotal = Number(inv.tax1Amount || 0) + Number(inv.tax2Amount || 0);
      paper.innerHTML = `
        <div style="text-align:center; margin-bottom:10px;">
          <img src="assets/dino-logo.png" alt="Logo" style="width:44px;height:44px;object-fit:contain;" />
          <div style="font-weight:700;font-size:15px;">${escapeHTML(s.storeName)}</div>
          <div>${escapeHTML(s.storeTagline)}</div>
          <div>Ph: ${escapeHTML(s.phone)}</div>
          ${s.gstin ? `<div>GSTIN: ${escapeHTML(s.gstin)}</div>` : ''}
        </div>
        <div style="border-top:1px dashed #333;border-bottom:1px dashed #333;padding:6px 0;margin-bottom:8px;">
          <div>Bill: <strong>${escapeHTML(inv.invoiceNumber)}</strong> | ${escapeHTML(inv.date)}</div>
          <div>Cust: ${escapeHTML(inv.customerName)}</div>
        </div>
        ${inv.items
          .map(
            (it) => `
            <div style="margin-bottom:6px;">
              <div style="font-weight:700;">${escapeHTML(it.name)}</div>
              <div style="display:flex;justify-content:space-between;">
                <span>${it.qty} x ${fmt(it.price)}</span>
                <span>${fmt(it.qty * it.price)}</span>
              </div>
            </div>`
          )
          .join('')}
        <div style="border-top:1px dashed #333;padding-top:6px;margin-top:8px;">
          <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>${fmt(inv.subtotal)}</span></div>
          ${inv.discountAmount > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Discount</span><span>-${fmt(inv.discountAmount)}</span></div>` : ''}
          ${taxTotal > 0 ? `<div style="display:flex;justify-content:space-between;"><span>GST (${inv.taxRate}%)</span><span>${fmt(taxTotal)}</span></div>` : ''}
          ${inv.shipping > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Wrap/Ship</span><span>${fmt(inv.shipping)}</span></div>` : ''}
          <div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px;margin-top:4px;border-top:1px solid #333;padding-top:4px;">
            <span>TOTAL</span><span>${fmt(inv.grandTotal)}</span>
          </div>
          <div style="margin-top:6px;">Paid (${escapeHTML(inv.paymentMethod)}): ${fmt(inv.amountPaid)}</div>
        </div>
        <div style="text-align:center;margin-top:12px;">*** Thank You! Visit Again ***</div>
      `;
      return;
    }

    // A4 Mode
    paper.className = 'invoice-preview-paper';
    const balance = Math.max(0, Number(inv.grandTotal) - Number(inv.amountPaid));
    paper.innerHTML = `
      <div class="inv-header">
        <div class="inv-brand-block">
          <img src="assets/dino-logo.png" alt="DINO CLUB Logo" />
          <div>
            <h2>${escapeHTML(s.storeName)}</h2>
            <div style="font-size:0.84rem;color:#685B52;">${escapeHTML(s.storeTagline)}</div>
            <div style="font-size:0.8rem;color:#685B52;margin-top:2px;">${escapeHTML(s.address)}</div>
            <div style="font-size:0.8rem;color:#685B52;">Ph: ${escapeHTML(s.phone)} &bull; ${escapeHTML(s.email)}</div>
            ${s.gstin ? `<div style="font-size:0.8rem;font-weight:700;margin-top:2px;">GSTIN: ${escapeHTML(s.gstin)}</div>` : ''}
          </div>
        </div>
        <div class="inv-meta-right">
          <div class="doc-badge">${escapeHTML(inv.docType)}</div>
          <div><strong>Invoice #:</strong> ${escapeHTML(inv.invoiceNumber)}</div>
          <div><strong>Date:</strong> ${escapeHTML(inv.date)}</div>
          <div><strong>Status:</strong> ${escapeHTML(inv.paymentStatus)}</div>
        </div>
      </div>

      <div class="inv-parties">
        <div>
          <div style="font-size:0.75rem;font-weight:700;color:#8F6D56;text-transform:uppercase;margin-bottom:4px;">Bill To</div>
          <div style="font-weight:700;font-size:0.98rem;">${escapeHTML(inv.customerName)}</div>
          <div>${escapeHTML(inv.customerAddress || 'Counter Sale')}</div>
          ${inv.customerState ? `<div>State: ${escapeHTML(inv.customerState)}</div>` : ''}
          ${inv.customerPhone ? `<div>Phone: ${escapeHTML(inv.customerPhone)}</div>` : ''}
          ${inv.customerGstin ? `<div><strong>GSTIN:</strong> ${escapeHTML(inv.customerGstin)}</div>` : ''}
        </div>
        <div style="text-align:right;">
          <div style="font-size:0.75rem;font-weight:700;color:#8F6D56;text-transform:uppercase;margin-bottom:4px;">Payment Info</div>
          <div>Mode: <strong>${escapeHTML(inv.paymentMethod)}</strong></div>
          <div>Amount Paid: <strong>${fmt(inv.amountPaid)}</strong></div>
          <div>Balance Due: <strong>${fmt(balance)}</strong></div>
        </div>
      </div>

      <table class="inv-table">
        <thead>
          <tr>
            <th>#</th>
            <th>SKU</th>
            <th>Item &amp; Fabric</th>
            <th>HSN</th>
            <th class="text-right">Qty</th>
            <th class="text-right">Rate</th>
            <th class="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${inv.items
            .map(
              (it, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${escapeHTML(it.sku)}</td>
                <td>
                  <strong>${escapeHTML(it.name)}</strong><br />
                  <span style="font-size:0.76rem;color:#685B52;">${escapeHTML(it.size)}${it.fabric ? ` &bull; ${escapeHTML(it.fabric)}` : ''}</span>
                </td>
                <td>${escapeHTML(it.hsn || '6209')}</td>
                <td class="text-right">${it.qty}</td>
                <td class="text-right">${fmt(it.price)}</td>
                <td class="text-right"><strong>${fmt(it.qty * it.price)}</strong></td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>

      <div class="inv-totals-wrap">
        <div class="inv-notes-box">
          <strong>Notes &amp; Care Instructions</strong><br />
          ${inv.notes ? `<div style="margin-top:4px;">${escapeHTML(inv.notes)}</div>` : ''}
          ${s.upiId ? `<div style="margin-top:4px;"><strong>UPI ID:</strong> ${escapeHTML(s.upiId)}</div>` : ''}
          <div style="margin-top:4px;">${escapeHTML(s.terms)}</div>
        </div>
        <div class="inv-totals-box">
          <div><span>Subtotal</span><span>${fmt(inv.subtotal)}</span></div>
          ${inv.discountAmount > 0 ? `<div><span>Discount</span><span>-${fmt(inv.discountAmount)}</span></div>` : ''}
          ${inv.tax1Amount > 0 ? `<div><span>${escapeHTML(inv.tax1Label)}</span><span>${fmt(inv.tax1Amount)}</span></div>` : ''}
          ${inv.tax2Amount > 0 ? `<div><span>${escapeHTML(inv.tax2Label)}</span><span>${fmt(inv.tax2Amount)}</span></div>` : ''}
          ${inv.shipping > 0 ? `<div><span>Gift Wrap / Shipping</span><span>${fmt(inv.shipping)}</span></div>` : ''}
          <div class="inv-grand"><span>Grand Total</span><span>${fmt(inv.grandTotal)}</span></div>
        </div>
      </div>
    `;
  }

  function openInvoicePreview(inv) {
    previewInvoiceObj = inv;
    previewMode = 'a4';
    document.querySelectorAll('.preview-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.previewMode === 'a4');
    });
    renderInvoicePreviewCanvas();
    openModal('preview-modal');
  }

  function initPreviewModal() {
    document.querySelectorAll('.preview-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        previewMode = tab.dataset.previewMode;
        document.querySelectorAll('.preview-tab').forEach((t) => t.classList.toggle('active', t === tab));
        renderInvoicePreviewCanvas();
      });
    });

    $('modal-download-pdf-btn').addEventListener('click', () => {
      if (!previewInvoiceObj) return;
      try {
        window.DinoPDF.downloadInvoicePDF(previewInvoiceObj, state.settings);
        showToast('A4 PDF downloaded!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    $('modal-download-thermal-pdf-btn').addEventListener('click', () => {
      if (!previewInvoiceObj) return;
      try {
        window.DinoPDF.downloadThermalPDF(previewInvoiceObj, state.settings);
        showToast('80mm Thermal Receipt PDF downloaded!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    $('modal-print-btn').addEventListener('click', () => window.print());
  }

  // ---------------- INVOICES VIEW ----------------
  function renderInvoicesTable() {
    const q = $('invoice-search-input').value.trim().toLowerCase();
    const st = $('invoice-status-filter').value;
    const tbody = $('invoices-table-body');

    const filtered = state.invoices.filter((inv) => {
      const qMatch =
        !q ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        (inv.customerPhone || '').toLowerCase().includes(q);
      const stMatch = st === 'all' || inv.paymentStatus === st;
      return qMatch && stMatch;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:28px;color:#93857B;">No invoices found.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((inv) => {
        const badgeClass =
          inv.paymentStatus === 'Paid' ? 'status-paid' : inv.paymentStatus === 'Partial' ? 'status-partial' : 'status-unpaid';
        const qtyTotal = (inv.items || []).reduce((s, i) => s + Number(i.qty), 0);
        return `
          <tr>
            <td><strong>${escapeHTML(inv.invoiceNumber)}</strong><br /><span style="font-size:0.73rem;color:#93857B;">${escapeHTML(inv.docType)}</span></td>
            <td>${escapeHTML(inv.date)}</td>
            <td><strong>${escapeHTML(inv.customerName)}</strong><br /><span style="font-size:0.74rem;color:#685B52;">${escapeHTML(inv.customerPhone)}</span></td>
            <td>${qtyTotal} pcs</td>
            <td>${escapeHTML(inv.paymentMethod)}</td>
            <td><span class="status-badge ${badgeClass}">${escapeHTML(inv.paymentStatus)}</span></td>
            <td class="text-right"><strong>${fmt(inv.grandTotal)}</strong></td>
            <td class="text-right">
              <div class="table-actions">
                <button class="btn btn-secondary btn-sm" data-inv-pdf="${inv.id}">PDF</button>
                <button class="btn btn-ghost btn-sm" data-inv-view="${inv.id}">View</button>
                ${inv.paymentStatus !== 'Paid' ? `<button class="btn btn-ghost btn-sm" data-inv-markpaid="${inv.id}">Mark Paid</button>` : ''}
                <button class="btn btn-ghost btn-sm text-danger" data-inv-del="${inv.id}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-inv-pdf]').forEach((b) =>
      b.addEventListener('click', () => {
        const inv = state.invoices.find((x) => x.id === b.dataset.invPdf);
        if (inv) {
          try {
            window.DinoPDF.downloadInvoicePDF(inv, state.settings);
            showToast(`Downloaded ${inv.invoiceNumber}.pdf`, 'success');
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      })
    );

    tbody.querySelectorAll('[data-inv-view]').forEach((b) =>
      b.addEventListener('click', () => {
        const inv = state.invoices.find((x) => x.id === b.dataset.invView);
        if (inv) openInvoicePreview(inv);
      })
    );

    tbody.querySelectorAll('[data-inv-markpaid]').forEach((b) =>
      b.addEventListener('click', () => {
        const inv = state.invoices.find((x) => x.id === b.dataset.invMarkpaid);
        if (inv) {
          inv.paymentStatus = 'Paid';
          inv.amountPaid = inv.grandTotal;
          persist();
          renderInvoicesTable();
          showToast(`${inv.invoiceNumber} marked as Paid`, 'success');
        }
      })
    );

    tbody.querySelectorAll('[data-inv-del]').forEach((b) =>
      b.addEventListener('click', () => {
        if (!confirm('Delete this invoice permanently?')) return;
        state.invoices = state.invoices.filter((x) => x.id !== b.dataset.invDel);
        persist();
        renderInvoicesTable();
        showToast('Invoice deleted', 'info');
      })
    );
  }

  function downloadCSV(filename, rows) {
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function initInvoicesView() {
    $('invoice-search-input').addEventListener('input', renderInvoicesTable);
    $('invoice-status-filter').addEventListener('change', renderInvoicesTable);

    $('export-invoices-csv-btn').addEventListener('click', () => {
      const rows = [['Invoice #', 'Type', 'Date', 'Customer', 'Phone', 'Payment Mode', 'Status', 'Subtotal', 'Discount', 'GST', 'Total', 'Paid']];
      state.invoices.forEach((inv) => {
        const gst = Number(inv.tax1Amount || 0) + Number(inv.tax2Amount || 0);
        rows.push([
          inv.invoiceNumber,
          inv.docType,
          inv.date,
          inv.customerName,
          inv.customerPhone,
          inv.paymentMethod,
          inv.paymentStatus,
          inv.subtotal.toFixed(2),
          inv.discountAmount.toFixed(2),
          gst.toFixed(2),
          inv.grandTotal.toFixed(2),
          inv.amountPaid.toFixed(2)
        ]);
      });
      downloadCSV('DinoClub_Invoices.csv', rows);
      showToast('Invoices CSV exported!', 'success');
    });

    $('download-all-summary-pdf-btn').addEventListener('click', () => {
      try {
        window.DinoPDF.downloadSummaryReportPDF(state.invoices, state.settings);
        showToast('Sales Summary PDF downloaded!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // ---------------- CATALOG & STOCK VIEW ----------------
  function renderCatalogTable() {
    const q = $('catalog-search-input').value.trim().toLowerCase();
    const cat = $('catalog-category-filter').value;
    const tbody = $('catalog-table-body');

    const filtered = state.products.filter((p) => {
      const cMatch = cat === 'All' || p.category === cat;
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        p.fabric.toLowerCase().includes(q);
      return cMatch && qMatch;
    });

    tbody.innerHTML = filtered
      .map((p) => {
        const stClass = p.stock <= 0 ? 'status-unpaid' : p.stock <= 8 ? 'status-partial' : 'status-paid';
        return `
          <tr>
            <td><strong>${escapeHTML(p.sku)}</strong><br /><span style="font-size:0.72rem;color:#93857B;">${p.barcode ? `Tag: ${escapeHTML(p.barcode)}` : `HSN ${escapeHTML(p.hsn || '6209')}`}</span></td>
            <td><strong>${escapeHTML(p.name)}</strong><br /><span style="font-size:0.76rem;color:#685B52;">${escapeHTML(p.fabric)}</span></td>
            <td>${escapeHTML(p.category)}</td>
            <td>${escapeHTML(p.size)}</td>
            <td class="text-right"><strong>${fmt(p.price)}</strong></td>
            <td class="text-right">${p.gst}%</td>
            <td class="text-right"><span class="status-badge ${stClass}">${p.stock}</span></td>
            <td class="text-right">
              <div class="table-actions">
                <button class="btn btn-secondary btn-sm" data-prod-edit="${p.id}">Edit</button>
                <button class="btn btn-ghost btn-sm text-danger" data-prod-del="${p.id}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-prod-edit]').forEach((b) =>
      b.addEventListener('click', () => {
        const p = state.products.find((x) => x.id === b.dataset.prodEdit);
        if (p) openProductModal(p);
      })
    );

    tbody.querySelectorAll('[data-prod-del]').forEach((b) =>
      b.addEventListener('click', () => {
        if (!confirm('Remove this product from catalog?')) return;
        state.products = state.products.filter((x) => x.id !== b.dataset.prodDel);
        persist();
        renderCatalogTable();
        renderPOSCatalog();
        showToast('Product deleted', 'info');
      })
    );
  }

  function openProductModal(prod = null) {
    $('product-modal-title').textContent = prod ? 'Edit Clothing Item' : 'Add Clothing Item';
    $('prod-id').value = prod ? prod.id : '';
    $('prod-name').value = prod ? prod.name : '';
    $('prod-sku').value = prod ? prod.sku : `DC-NEW-${String(state.products.length + 1).padStart(2, '0')}`;
    $('prod-barcode').value = prod ? prod.barcode || '' : `890600${String(100101 + state.products.length)}`;
    $('prod-category').value = prod ? prod.category : 'Muslin Swaddles';
    $('prod-fabric').value = prod ? prod.fabric : '100% Organic Cotton Muslin';
    $('prod-size').value = prod ? prod.size : '0-6M';
    $('prod-price').value = prod ? prod.price : '';
    $('prod-gst').value = prod ? String(prod.gst) : '5';
    $('prod-stock').value = prod ? prod.stock : '20';
    $('prod-hsn').value = prod ? prod.hsn || '6209' : '6209';
    openModal('product-modal');
  }

  function initCatalogView() {
    const filterSel = $('catalog-category-filter');
    filterSel.innerHTML = CATEGORIES.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');

    $('catalog-search-input').addEventListener('input', renderCatalogTable);
    $('catalog-category-filter').addEventListener('change', renderCatalogTable);
    $('add-product-btn').addEventListener('click', () => openProductModal());

    $('export-catalog-csv-btn').addEventListener('click', () => {
      const rows = [['SKU', 'Barcode', 'Name', 'Category', 'Fabric', 'Size', 'HSN', 'Price', 'GST%', 'Stock']];
      state.products.forEach((p) => rows.push([p.sku, p.barcode || '', p.name, p.category, p.fabric, p.size, p.hsn, p.price, p.gst, p.stock]));
      downloadCSV('DinoClub_Catalog.csv', rows);
      showToast('Catalog CSV exported!', 'success');
    });

    $('product-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('prod-id').value;
      const payload = {
        id: id || `p_${Date.now()}`,
        sku: $('prod-sku').value.trim(),
        barcode: $('prod-barcode').value.trim() || `890600${Date.now().toString().slice(-6)}`,
        name: $('prod-name').value.trim(),
        category: $('prod-category').value,
        fabric: $('prod-fabric').value.trim(),
        size: $('prod-size').value.trim(),
        price: Number($('prod-price').value || 0),
        gst: Number($('prod-gst').value || 5),
        stock: Number($('prod-stock').value || 0),
        hsn: $('prod-hsn').value.trim() || '6209'
      };

      if (id) {
        const idx = state.products.findIndex((p) => p.id === id);
        if (idx >= 0) state.products[idx] = payload;
      } else {
        state.products.unshift(payload);
      }

      persist();
      closeModal('product-modal');
      renderCatalogTable();
      renderPOSCatalog();
      showToast('Product saved to catalog!', 'success');
    });
  }

  // ---------------- CUSTOMERS VIEW ----------------
  function renderCustomersTable() {
    const q = $('customer-search-input').value.trim().toLowerCase();
    const tbody = $('customers-table-body');

    const filtered = state.customers.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q)
    );

    tbody.innerHTML = filtered
      .map((c) => {
        const custInvs = state.invoices.filter((i) => i.customerId === c.id);
        const totalSpend = custInvs.reduce((s, i) => s + Number(i.grandTotal || 0), 0);
        return `
          <tr>
            <td><strong>${escapeHTML(c.name)}</strong><br /><span style="font-size:0.74rem;color:#685B52;">${escapeHTML(c.email || c.address)}</span></td>
            <td>${escapeHTML(c.phone)}</td>
            <td>${escapeHTML([c.city, c.state].filter(Boolean).join(', '))}</td>
            <td>${escapeHTML(c.gstin || '-')}</td>
            <td class="text-right">${custInvs.length}</td>
            <td class="text-right"><strong>${fmt(totalSpend)}</strong></td>
            <td class="text-right">
              <div class="table-actions">
                <button class="btn btn-secondary btn-sm" data-cust-bill="${c.id}">New Bill</button>
                <button class="btn btn-ghost btn-sm" data-cust-edit="${c.id}">Edit</button>
                ${c.id !== 'c_walkin' ? `<button class="btn btn-ghost btn-sm text-danger" data-cust-del="${c.id}">Delete</button>` : ''}
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-cust-bill]').forEach((b) =>
      b.addEventListener('click', () => {
        switchView('pos');
        populateCustomerDropdown(b.dataset.custBill);
        $('bill-customer-select').dispatchEvent(new Event('change'));
      })
    );

    tbody.querySelectorAll('[data-cust-edit]').forEach((b) =>
      b.addEventListener('click', () => {
        const c = state.customers.find((x) => x.id === b.dataset.custEdit);
        if (c) openCustomerModal(c);
      })
    );

    tbody.querySelectorAll('[data-cust-del]').forEach((b) =>
      b.addEventListener('click', () => {
        if (!confirm('Delete this customer?')) return;
        state.customers = state.customers.filter((x) => x.id !== b.dataset.custDel);
        persist();
        renderCustomersTable();
        populateCustomerDropdown();
        showToast('Customer removed', 'info');
      })
    );
  }

  function openCustomerModal(cust = null) {
    $('customer-modal-title').textContent = cust ? 'Edit Customer' : 'Add New Customer';
    $('cust-id').value = cust ? cust.id : '';
    $('cust-name').value = cust ? cust.name : '';
    $('cust-phone').value = cust ? cust.phone : '';
    $('cust-email').value = cust ? cust.email || '' : '';
    $('cust-city').value = cust ? cust.city || '' : '';
    $('cust-state').value = cust ? cust.state || '' : state.settings.state || '';
    $('cust-gstin').value = cust ? cust.gstin || '' : '';
    $('cust-address').value = cust ? cust.address || '' : '';
    openModal('customer-modal');
  }

  function initCustomersView() {
    $('customer-search-input').addEventListener('input', renderCustomersTable);
    $('add-customer-btn').addEventListener('click', () => openCustomerModal());

    $('customer-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('cust-id').value;
      const payload = {
        id: id || `c_${Date.now()}`,
        name: $('cust-name').value.trim(),
        phone: $('cust-phone').value.trim(),
        email: $('cust-email').value.trim(),
        city: $('cust-city').value.trim(),
        state: $('cust-state').value.trim(),
        gstin: $('cust-gstin').value.trim().toUpperCase(),
        address: $('cust-address').value.trim()
      };

      if (id) {
        const idx = state.customers.findIndex((c) => c.id === id);
        if (idx >= 0) state.customers[idx] = payload;
      } else {
        state.customers.push(payload);
      }

      persist();
      closeModal('customer-modal');
      populateCustomerDropdown(payload.id);
      renderCustomersTable();
      showToast('Customer saved!', 'success');
    });
  }

  // ---------------- REPORTS VIEW ----------------
  function renderReports() {
    const totalRevenue = state.invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0);
    const totalCollected = state.invoices.reduce((s, i) => s + Number(i.amountPaid || 0), 0);
    const totalGST = state.invoices.reduce((s, i) => s + Number(i.tax1Amount || 0) + Number(i.tax2Amount || 0), 0);
    const receivables = Math.max(0, totalRevenue - totalCollected);

    $('reports-kpi-grid').innerHTML = `
      <div class="card kpi-card">
        <span class="kpi-title">Total Billed Revenue</span>
        <span class="kpi-val">${fmt(totalRevenue)}</span>
        <span class="kpi-sub">Across ${state.invoices.length} invoices</span>
      </div>
      <div class="card kpi-card">
        <span class="kpi-title">Collected Payments</span>
        <span class="kpi-val">${fmt(totalCollected)}</span>
        <span class="kpi-sub">Received in cash, UPI, card &amp; bank</span>
      </div>
      <div class="card kpi-card">
        <span class="kpi-title">Total GST Collected</span>
        <span class="kpi-val">${fmt(totalGST)}</span>
        <span class="kpi-sub">CGST + SGST + IGST</span>
      </div>
      <div class="card kpi-card">
        <span class="kpi-title">Pending Receivables</span>
        <span class="kpi-val">${fmt(receivables)}</span>
        <span class="kpi-sub">Partial / Unpaid bills</span>
      </div>
    `;

    // Category Breakdown
    const catTotals = {};
    state.invoices.forEach((inv) => {
      (inv.items || []).forEach((it) => {
        const cat = it.category || 'Other';
        catTotals[cat] = (catTotals[cat] || 0) + Number(it.qty) * Number(it.price);
      });
    });

    const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
    const maxVal = entries.length ? entries[0][1] : 1;
    $('category-chart-container').innerHTML = entries.length
      ? entries
          .map(
            ([cat, val]) => `
            <div>
              <div class="chart-row-head"><span>${escapeHTML(cat)}</span><span>${fmt(val)}</span></div>
              <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${Math.round((val / maxVal) * 100)}%"></div></div>
            </div>`
          )
          .join('')
      : '<p class="muted-text">No sales data yet.</p>';

    // Payment mode summary
    const modeTotals = {};
    state.invoices.forEach((inv) => {
      const m = inv.paymentMethod || 'UPI';
      modeTotals[m] = (modeTotals[m] || 0) + Number(inv.amountPaid || 0);
    });
    $('payment-tax-summary').innerHTML = Object.entries(modeTotals)
      .map(
        ([mode, amt]) => `
        <div class="summary-stat-row">
          <span>${escapeHTML(mode)}</span>
          <strong>${fmt(amt)}</strong>
        </div>`
      )
      .join('');

    // Low stock
    const lowStock = state.products.filter((p) => p.stock <= 8);
    $('low-stock-list').innerHTML = lowStock.length
      ? lowStock
          .map(
            (p) => `
            <div class="low-stock-item">
              <div>
                <div style="font-weight:700;font-size:0.85rem;">${escapeHTML(p.name)}</div>
                <div style="font-size:0.74rem;color:#685B52;">${escapeHTML(p.sku)} &bull; ${escapeHTML(p.size)}</div>
              </div>
              <span class="status-badge ${p.stock <= 0 ? 'status-unpaid' : 'status-partial'}">${p.stock} left</span>
            </div>`
          )
          .join('')
      : '<p class="muted-text">All cotton &amp; muslin SKUs are well stocked!</p>';
  }

  function initReportsView() {
    $('download-gst-report-pdf-btn').addEventListener('click', () => {
      try {
        window.DinoPDF.downloadSummaryReportPDF(state.invoices, state.settings);
        showToast('GST & Sales Summary PDF downloaded!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // ---------------- SETTINGS & BACKUP ----------------
  function populateSettingsForm() {
    const s = state.settings;
    $('set-store-name').value = s.storeName || '';
    $('set-store-tagline').value = s.storeTagline || '';
    $('set-store-phone').value = s.phone || '';
    $('set-store-email').value = s.email || '';
    $('set-store-gstin').value = s.gstin || '';
    $('set-store-state').value = s.state || '';
    $('set-store-address').value = s.address || '';
    $('set-currency').value = s.currency || '₹';
    $('set-invoice-prefix').value = s.invoicePrefix || 'DC-2026-';
    $('set-upi-id').value = s.upiId || '';
    $('set-terms').value = s.terms || '';
  }

  function initSettingsView() {
    $('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings = {
        ...state.settings,
        storeName: $('set-store-name').value.trim() || 'DINO CLUB',
        storeTagline: $('set-store-tagline').value.trim(),
        phone: $('set-store-phone').value.trim(),
        email: $('set-store-email').value.trim(),
        gstin: $('set-store-gstin').value.trim().toUpperCase(),
        state: $('set-store-state').value.trim(),
        address: $('set-store-address').value.trim(),
        currency: $('set-currency').value,
        invoicePrefix: $('set-invoice-prefix').value.trim() || 'DC-2026-',
        upiId: $('set-upi-id').value.trim(),
        terms: $('set-terms').value.trim()
      };
      persist();
      renderPOSCatalog();
      renderCart();
      showToast('Store settings saved!', 'success');
    });

    $('backup-export-btn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DinoClub_Backup_${window.DinoStore.todayISO(0)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Full JSON backup downloaded!', 'success');
    });

    $('backup-import-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.settings || !Array.isArray(parsed.products) || !Array.isArray(parsed.invoices)) {
            throw new Error('Invalid DINO CLUB backup file.');
          }
          state = parsed;
          persist();
          renderPOSCatalog();
          resetBillForm();
          populateSettingsForm();
          showToast('Backup restored successfully!', 'success');
        } catch (err) {
          showToast(err.message || 'Failed to parse backup JSON', 'error');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    $('reset-demo-data-btn').addEventListener('click', () => {
      if (!confirm('Reset all invoices, products, and customers back to fresh DINO CLUB demo data?')) return;
      state = window.DinoStore.resetState();
      updateTopbarMetrics();
      renderPOSCatalog();
      resetBillForm();
      populateSettingsForm();
      showToast('Demo data restored!', 'info');
    });
  }

  // ---------------- GLOBAL MODAL CLOSE ----------------
  function initModals() {
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          if (overlay.id === 'scanner-modal') {
            closeCameraScanner();
          } else {
            overlay.classList.add('hidden');
          }
        }
      });
    });
  }

  // ---------------- BOOTSTRAP ----------------
  document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initNavigation();
    initModals();
    initPOS();
    initPreviewModal();
    initInvoicesView();
    initCatalogView();
    initCustomersView();
    initReportsView();
    initSettingsView();
    updateTopbarMetrics();
  });
})();
