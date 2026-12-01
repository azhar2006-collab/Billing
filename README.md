# DINO CLUB — Cotton & Muslin Baby/Kids Billing Software

A complete, zero-backend, browser-based POS & GST Billing Software built for **DINO CLUB — Cotton & Muslin for Baby/Kids Clothing**, ready to host directly on **GitHub Pages**.

## Features

- **Demo Login Gate**: Branded login popup with username & password (`admin` / `dino2026` or `cashier` / `muslin123`), one-click demo credential auto-fill, password visibility toggle, and session lock/logout.
- **POS Billing Desk**: Searchable cotton & muslin catalog, category pills, custom line items, quantity stepper, flat/`%` discounts, automatic CGST+SGST vs. IGST state detection, gift-wrap/shipping fees, and payment tracking (`UPI`, `Cash`, `Card`, `Bank Transfer`, `Credit`).
- **Client-Side PDF Downloads (Zero Backend)**:
  - Instant **A4 Tax Invoice PDF** with embedded DINO CLUB logo, HSN codes, GST breakdown, and UPI/care notes.
  - **80mm Thermal POS Receipt PDF** & browser print support.
  - **Sales & GST Summary PDF** and CSV exports for Invoices & Catalog.
- **Inventory & Customers**: Add/edit/delete clothing SKUs with low-stock indicators, manage parent & B2B boutique buyers with GSTIN.
- **Analytics & JSON Backup**: Sales by category, collected vs. pending receivables, and full JSON export/import backup stored in `localStorage`.

## Hosting on GitHub Pages

1. Push all files (`index.html`, `styles.css`, `assets/`, `js/`) to a GitHub repository.
2. Go to **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch** → choose `main` (or `master`) and `/ (root)`.
4. Save and open the published `https://<username>.github.io/<repo-name>/` URL.

No Node.js server, database, or build step is required.
