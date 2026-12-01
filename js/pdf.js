/* ==========================================================================
   DINO CLUB - Client-Side PDF Generator (jsPDF + AutoTable)
   Works 100% offline / on GitHub Pages with embedded base64 logo
   ========================================================================== */

(function () {
  function pdfCurrencySymbol(sym) {
    if (!sym || sym === '₹') return 'Rs. ';
    if (sym === '€') return 'EUR ';
    return sym;
  }

  function fmtMoney(amount, currency) {
    const num = Number(amount || 0).toFixed(2);
    return `${pdfCurrencySymbol(currency)}${Number(num).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function ensureJsPDF() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error('PDF library is still loading or blocked. Please check internet connection or use Print -> Save as PDF.');
    }
    return window.jspdf.jsPDF;
  }

  function addLogoIfAvailable(doc, x, y, w, h) {
    try {
      if (window.DINO_LOGO_DATA_URL) {
        doc.addImage(window.DINO_LOGO_DATA_URL, 'PNG', x, y, w, h);
      }
    } catch (err) {
      console.warn('Could not embed logo into PDF:', err);
    }
  }

  function downloadInvoicePDF(invoice, settings) {
    const jsPDF = ensureJsPDF();
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 40;
    const cur = settings.currency || '₹';

    // Top Dino Yellow Accent Strip
    doc.setFillColor(245, 217, 26);
    doc.rect(0, 0, pageW, 10, 'F');

    // Logo + Store Header
    addLogoIfAvailable(doc, margin, 26, 54, 54);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(43, 33, 27);
    doc.text(settings.storeName || 'DINO CLUB', margin + 66, 46);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(104, 91, 82);
    doc.text(settings.storeTagline || 'Cotton & Muslin for Baby/Kids Clothing', margin + 66, 61);
    doc.text(`${settings.address || ''}`, margin + 66, 75);
    doc.text(`Ph: ${settings.phone || '-'}  |  Email: ${settings.email || '-'}`, margin + 66, 88);
    if (settings.gstin) {
      doc.setFont('helvetica', 'bold');
      doc.text(`GSTIN: ${settings.gstin}`, margin + 66, 101);
    }

    // Right Badge & Invoice Metadata
    doc.setFillColor(43, 33, 27);
    doc.roundedRect(pageW - margin - 150, 28, 150, 24, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text((invoice.docType || 'TAX INVOICE').toUpperCase(), pageW - margin - 75, 44, { align: 'center' });

    doc.setTextColor(36, 28, 23);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Invoice #: ${invoice.invoiceNumber}`, pageW - margin, 70, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Date: ${invoice.date}`, pageW - margin, 84, { align: 'right' });
    doc.text(`Status: ${invoice.paymentStatus || 'Paid'}`, pageW - margin, 98, { align: 'right' });

    // Divider
    doc.setDrawColor(230, 221, 208);
    doc.setLineWidth(1);
    doc.line(margin, 114, pageW - margin, 114);

    // Bill To Box
    doc.setFillColor(250, 247, 242);
    doc.roundedRect(margin, 126, pageW - margin * 2, 64, 6, 6, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(143, 109, 86);
    doc.text('BILL TO', margin + 12, 141);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(36, 28, 23);
    doc.text(invoice.customerName || 'Walk-in Customer', margin + 12, 156);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(90, 80, 74);
    const custLine2 = [invoice.customerAddress, invoice.customerState].filter(Boolean).join(', ');
    doc.text(custLine2 || 'Counter Sale', margin + 12, 170);
    const custLine3 = [
      invoice.customerPhone ? `Ph: ${invoice.customerPhone}` : '',
      invoice.customerGstin ? `GSTIN: ${invoice.customerGstin}` : ''
    ].filter(Boolean).join('   |   ');
    if (custLine3) {
      doc.text(custLine3, margin + 12, 182);
    }

    // Payment Mode on right side of Bill To box
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(143, 109, 86);
    doc.text('PAYMENT DETAILS', pageW - margin - 12, 141, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(36, 28, 23);
    doc.text(`Mode: ${invoice.paymentMethod || 'UPI'}`, pageW - margin - 12, 157, { align: 'right' });
    doc.text(`Paid: ${fmtMoney(invoice.amountPaid, cur)}`, pageW - margin - 12, 171, { align: 'right' });
    const balance = Math.max(0, Number(invoice.grandTotal || 0) - Number(invoice.amountPaid || 0));
    doc.text(`Balance: ${fmtMoney(balance, cur)}`, pageW - margin - 12, 183, { align: 'right' });

    // Line Items Table
    const tableBody = (invoice.items || []).map((item, idx) => {
      const desc = `${item.name}\n${item.size ? `Size: ${item.size}` : ''}${item.fabric ? ` | ${item.fabric}` : ''}`;
      return [
        String(idx + 1),
        item.sku || '-',
        desc,
        item.hsn || '6209',
        String(item.qty),
        fmtMoney(item.price, cur),
        fmtMoney(Number(item.qty) * Number(item.price), cur)
      ];
    });

    doc.autoTable({
      startY: 204,
      margin: { left: margin, right: margin },
      head: [['#', 'SKU', 'Item & Fabric Details', 'HSN', 'Qty', 'Rate', 'Amount']],
      body: tableBody,
      theme: 'grid',
      headStyles: {
        fillColor: [43, 33, 27],
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: 'bold',
        halign: 'left'
      },
      styles: {
        fontSize: 8.5,
        cellPadding: 6,
        textColor: [36, 28, 23],
        lineColor: [234, 226, 214],
        lineWidth: 0.6,
        valign: 'middle'
      },
      columnStyles: {
        0: { cellWidth: 24, halign: 'center' },
        1: { cellWidth: 64 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 42, halign: 'center' },
        4: { cellWidth: 34, halign: 'center' },
        5: { cellWidth: 70, halign: 'right' },
        6: { cellWidth: 76, halign: 'right', fontStyle: 'bold' }
      },
      alternateRowStyles: {
        fillColor: [253, 251, 247]
      }
    });

    let finalY = doc.lastAutoTable.finalY + 18;
    const pageH = doc.internal.pageSize.getHeight();
    if (finalY > pageH - 180) {
      doc.addPage();
      finalY = 40;
    }

    // Left Notes & Terms Box
    const notesX = margin;
    const notesW = 280;
    doc.setFillColor(254, 249, 215);
    doc.roundedRect(notesX, finalY, notesW, 92, 6, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(43, 33, 27);
    doc.text('NOTES, UPI & CARE INSTRUCTIONS', notesX + 10, finalY + 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(80, 70, 62);
    const noteLines = [];
    if (invoice.notes) noteLines.push(`Note: ${invoice.notes}`);
    if (settings.upiId) noteLines.push(`UPI Payment ID: ${settings.upiId}`);
    if (settings.terms) noteLines.push(settings.terms);
    const wrappedNotes = doc.splitTextToSize(noteLines.join('\n'), notesW - 20);
    doc.text(wrappedNotes, notesX + 10, finalY + 30);

    // Right Totals Summary
    const sumX = pageW - margin - 200;
    const valX = pageW - margin;
    let ty = finalY + 12;

    const addTotalRow = (label, value, bold = false) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(bold ? 10.5 : 9);
      doc.setTextColor(bold ? 43 : 90, bold ? 33 : 80, bold ? 27 : 74);
      doc.text(label, sumX, ty);
      doc.text(value, valX, ty, { align: 'right' });
      ty += bold ? 18 : 15;
    };

    addTotalRow('Subtotal', fmtMoney(invoice.subtotal, cur));
    if (Number(invoice.discountAmount) > 0) {
      addTotalRow('Discount', `- ${fmtMoney(invoice.discountAmount, cur)}`);
    }
    if (Number(invoice.tax1Amount) > 0) {
      addTotalRow(invoice.tax1Label || 'CGST', fmtMoney(invoice.tax1Amount, cur));
    }
    if (Number(invoice.tax2Amount) > 0) {
      addTotalRow(invoice.tax2Label || 'SGST', fmtMoney(invoice.tax2Amount, cur));
    }
    if (Number(invoice.shipping) > 0) {
      addTotalRow('Gift Wrap / Shipping', fmtMoney(invoice.shipping, cur));
    }

    doc.setDrawColor(43, 33, 27);
    doc.setLineWidth(1.2);
    doc.line(sumX, ty - 6, valX, ty - 6);
    ty += 6;
    addTotalRow('GRAND TOTAL', fmtMoney(invoice.grandTotal, cur), true);

    // Footer Signature
    const footerY = pageH - 46;
    doc.setDrawColor(230, 221, 208);
    doc.line(margin, footerY - 14, pageW - margin, footerY - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 110, 102);
    doc.text('Thank you for choosing DINO CLUB — Softest Cotton & Muslin for Little Ones!', margin, footerY);
    doc.setFont('helvetica', 'bold');
    doc.text(`For ${settings.storeName || 'DINO CLUB'}`, pageW - margin, footerY, { align: 'right' });

    const safeFile = (invoice.invoiceNumber || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`${safeFile}_DinoClub.pdf`);
  }

  function downloadThermalPDF(invoice, settings) {
    const jsPDF = ensureJsPDF();
    const cur = settings.currency || '₹';
    const items = invoice.items || [];
    const height = Math.max(360, 250 + items.length * 26);
    const doc = new jsPDF({ unit: 'pt', format: [226, height] }); // 80mm = ~226pt
    const w = 226;
    let y = 18;

    addLogoIfAvailable(doc, (w - 36) / 2, y, 36, 36);
    y += 46;

    doc.setFont('courier', 'bold');
    doc.setFontSize(12);
    doc.text(settings.storeName || 'DINO CLUB', w / 2, y, { align: 'center' });
    y += 12;

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.text('Cotton & Muslin Baby/Kids', w / 2, y, { align: 'center' });
    y += 10;
    if (settings.phone) {
      doc.text(`Ph: ${settings.phone}`, w / 2, y, { align: 'center' });
      y += 10;
    }
    if (settings.gstin) {
      doc.text(`GSTIN: ${settings.gstin}`, w / 2, y, { align: 'center' });
      y += 10;
    }

    doc.text('--------------------------------------', w / 2, y, { align: 'center' });
    y += 11;
    doc.text(`Bill: ${invoice.invoiceNumber}`, 12, y);
    doc.text(`${invoice.date}`, w - 12, y, { align: 'right' });
    y += 10;
    doc.text(`Cust: ${(invoice.customerName || 'Walk-in').slice(0, 26)}`, 12, y);
    y += 10;
    doc.text('--------------------------------------', w / 2, y, { align: 'center' });
    y += 12;

    items.forEach((it) => {
      doc.setFont('courier', 'bold');
      doc.text(`${it.name.slice(0, 32)}`, 12, y);
      y += 10;
      doc.setFont('courier', 'normal');
      doc.text(`  ${it.qty} x ${fmtMoney(it.price, cur)}`, 12, y);
      doc.text(fmtMoney(it.qty * it.price, cur), w - 12, y, { align: 'right' });
      y += 12;
    });

    doc.text('--------------------------------------', w / 2, y, { align: 'center' });
    y += 12;
    doc.text('Subtotal:', 12, y);
    doc.text(fmtMoney(invoice.subtotal, cur), w - 12, y, { align: 'right' });
    y += 10;
    if (Number(invoice.discountAmount) > 0) {
      doc.text('Discount:', 12, y);
      doc.text(`-${fmtMoney(invoice.discountAmount, cur)}`, w - 12, y, { align: 'right' });
      y += 10;
    }
    const taxTotal = Number(invoice.tax1Amount || 0) + Number(invoice.tax2Amount || 0);
    if (taxTotal > 0) {
      doc.text(`GST (${invoice.taxRate}%):`, 12, y);
      doc.text(fmtMoney(taxTotal, cur), w - 12, y, { align: 'right' });
      y += 10;
    }
    if (Number(invoice.shipping) > 0) {
      doc.text('Wrap/Ship:', 12, y);
      doc.text(fmtMoney(invoice.shipping, cur), w - 12, y, { align: 'right' });
      y += 10;
    }

    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.text('TOTAL:', 12, y + 3);
    doc.text(fmtMoney(invoice.grandTotal, cur), w - 12, y + 3, { align: 'right' });
    y += 16;

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.text(`Paid (${invoice.paymentMethod}): ${fmtMoney(invoice.amountPaid, cur)}`, 12, y);
    y += 16;
    doc.text('*** Thank You! Visit Again ***', w / 2, y, { align: 'center' });

    const safeFile = (invoice.invoiceNumber || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`${safeFile}_80mm_Receipt.pdf`);
  }

  function downloadSummaryReportPDF(invoices, settings) {
    const jsPDF = ensureJsPDF();
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 40;
    const cur = settings.currency || '₹';

    doc.setFillColor(245, 217, 26);
    doc.rect(0, 0, pageW, 10, 'F');
    addLogoIfAvailable(doc, margin, 24, 42, 42);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(43, 33, 27);
    doc.text(`${settings.storeName || 'DINO CLUB'} — Sales & GST Summary Report`, margin + 52, 42);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(104, 91, 82);
    doc.text(`Generated on ${new Date().toLocaleDateString()}  |  Total Bills: ${invoices.length}`, margin + 52, 57);

    let totalSales = 0;
    let totalTax = 0;
    let totalPaid = 0;

    const rows = invoices.map((inv) => {
      const tax = Number(inv.tax1Amount || 0) + Number(inv.tax2Amount || 0);
      totalSales += Number(inv.grandTotal || 0);
      totalTax += tax;
      totalPaid += Number(inv.amountPaid || 0);
      return [
        inv.invoiceNumber,
        inv.date,
        inv.customerName,
        inv.paymentMethod,
        inv.paymentStatus,
        fmtMoney(tax, cur),
        fmtMoney(inv.grandTotal, cur)
      ];
    });

    doc.autoTable({
      startY: 82,
      margin: { left: margin, right: margin },
      head: [['Invoice #', 'Date', 'Customer', 'Mode', 'Status', 'GST', 'Total']],
      body: rows,
      theme: 'striped',
      headStyles: { fillColor: [43, 33, 27], textColor: [255, 255, 255], fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 6 },
      columnStyles: {
        5: { halign: 'right' },
        6: { halign: 'right', fontStyle: 'bold' }
      }
    });

    const y = doc.lastAutoTable.finalY + 20;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`Total Sales: ${fmtMoney(totalSales, cur)}`, margin, y);
    doc.text(`Total GST Collected: ${fmtMoney(totalTax, cur)}`, margin, y + 16);
    doc.text(`Total Received: ${fmtMoney(totalPaid, cur)}`, margin, y + 32);

    doc.save('DinoClub_Sales_GST_Summary.pdf');
  }

  window.DinoPDF = {
    downloadInvoicePDF,
    downloadThermalPDF,
    downloadSummaryReportPDF
  };
})();
