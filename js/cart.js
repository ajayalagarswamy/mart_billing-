// Cart management and billing functionality

let currentBill = null;
let currentPaymentMode = 'UPI';

// Load and display cart
function loadCart() {
    syncCartPricesForMode();
    const cart = getFromStorage('cart') || [];
    const cartContainer = document.getElementById('cart-items');
    const emptyCartMsg = document.getElementById('empty-cart-msg');
    const cartContent = document.getElementById('cart-content');
    const billSection = document.getElementById('bill-section');
    
    if (!cartContainer) return;
    
    if (cart.length === 0) {
        if (emptyCartMsg) emptyCartMsg.style.display = 'block';
        if (cartContent) cartContent.style.display = 'none';
        if (billSection) billSection.style.display = 'none';
        return;
    }
    
    if (emptyCartMsg) emptyCartMsg.style.display = 'none';
    if (cartContent) cartContent.style.display = 'block';
    if (billSection) billSection.style.display = 'block';
    const saleTypeEl = document.getElementById('bill-sale-type');
    const saleType = getCartSaleType(cart);
    if (saleTypeEl) saleTypeEl.textContent = `${getSaleModeLabel(saleType)} Sale`;
    
    cartContainer.innerHTML = cart.map(item => `
        <div class="cart-item" data-pack-size="${escapeHtml(item.packSize || '')}" data-brand="${escapeHtml(item.brand || '')}" data-sale-type="${escapeHtml(item.saleType || 'retail')}">
            <div class="cart-item-info">
                <h4>${escapeHtml(item.name)}</h4>
                <p class="item-price">${formatCurrency(item.price)} each · ${getSaleModeLabel(item.saleType || 'retail')}</p>
            </div>
            <div class="cart-item-controls">
                <div class="quantity-controls">
                    <button class="qty-btn decrease" onclick="updateQuantity('${item.itemId}', -1, this.closest('.cart-item').dataset.packSize, this.closest('.cart-item').dataset.brand, this.closest('.cart-item').dataset.saleType)" title="Decrease quantity">−</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity('${item.itemId}', 1, this.closest('.cart-item').dataset.packSize, this.closest('.cart-item').dataset.brand, this.closest('.cart-item').dataset.saleType)" title="Increase quantity">+</button>
                </div>
                <button class="remove-btn" onclick="removeFromCart('${item.itemId}', this.closest('.cart-item').dataset.packSize, this.closest('.cart-item').dataset.brand, this.closest('.cart-item').dataset.saleType)">🗑️ Remove</button>
            </div>
            <div class="cart-item-total">
                <strong>${formatCurrency(item.price * item.quantity)}</strong>
            </div>
        </div>
    `).join('');
    
    calculateTotal();
}

// Update item quantity
function updateQuantity(itemId, change, packSize = '', brand = '', saleType = 'retail') {
    const cart = getFromStorage('cart') || [];
    const item = cart.find(c =>
        c.itemId === itemId && (c.packSize || '') === packSize && (c.brand || '') === brand
        && (c.saleType || 'retail') === saleType
    );
    
    if (!item) return;

    if (change > 0) {
        const menuItem = (getFromStorage('menuItems') || []).find(menuEntry => menuEntry.id === itemId);
        const totalQuantity = cart
            .filter(cartItem => cartItem.itemId === itemId)
            .reduce((sum, cartItem) => sum + cartItem.quantity, 0);
        if (typeof menuItem?.stock === 'number' && totalQuantity + change > menuItem.stock) {
            showNotification('Reached available stock limit');
            return;
        }
    }
    
    item.quantity += change;
    
    if (item.quantity <= 0) {
        removeFromCart(itemId, packSize, brand, saleType);
    } else {
        saveToStorage('cart', cart);
        loadCart();
        updateCartCount();
    }
}

// Remove item from cart
function removeFromCart(itemId, packSize = '', brand = '', saleType = 'retail') {
    const cart = getFromStorage('cart') || [];
    const filteredCart = cart.filter(c =>
        c.itemId !== itemId || (c.packSize || '') !== packSize || (c.brand || '') !== brand
        || (c.saleType || 'retail') !== saleType
    );
    
    saveToStorage('cart', filteredCart);
    loadCart();
    updateCartCount();
}

// Clear entire cart
function clearCart() {
    if (confirm('Are you sure you want to clear the cart?')) {
        saveToStorage('cart', []);
        loadCart();
        updateCartCount();
        showNotification('Cart cleared');
    }
}

// Calculate total
function calculateTotal() {
    const cart = getFromStorage('cart') || [];
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // You can add tax here if needed
    const tax = 0;
    const total = subtotal + tax;
    
    const subtotalEl = document.getElementById('subtotal');
    const taxEl = document.getElementById('tax');
    const totalEl = document.getElementById('total');
    
    if (subtotalEl) subtotalEl.textContent = formatCurrency(subtotal);
    if (taxEl) taxEl.textContent = formatCurrency(tax);
    if (totalEl) totalEl.textContent = formatCurrency(total);
    
    return { subtotal, tax, total };
}

// Process payment
function processPayment() {
    syncCartPricesForMode();
    const cart = getFromStorage('cart') || [];
    
    if (cart.length === 0) {
        alert('Cart is empty');
        return;
    }
    
    const totals = calculateTotal();
    const upiId = getFromStorage('upiId') || 'your-upi-id@paytm';
    
    // Create bill
    currentBill = {
        id: generateId(),
        date: getCurrentDate(),
        saleType: getCartSaleType(cart),
        items: cart.map(item => ({ ...item })),
        subtotal: totals.subtotal,
        tax: totals.tax,
        total: totals.total,
        paymentMethod: currentPaymentMode || 'UPI'
    };
    
    // Show payment modal
    showPaymentModal(upiId, totals.total);
}

// Show payment modal with QR code
function showPaymentModal(upiId, amount) {
    const modal = document.getElementById('payment-modal');
    if (!modal) return;

    // Default to UPI each time modal opens
    currentPaymentMode = 'UPI';
    const upiRadio = document.querySelector('input[name="payment-mode"][value="UPI"]');
    if (upiRadio) upiRadio.checked = true;
    setPaymentMode('UPI', upiId, amount);
    
    // Update modal content
    const amountEl = document.getElementById('payment-amount');
    if (amountEl) amountEl.textContent = formatCurrency(amount);
    
    // Show modal
    modal.style.display = 'flex';
}

// Close payment modal
function closePaymentModal() {
    const modal = document.getElementById('payment-modal');
    if (modal) modal.style.display = 'none';
}

function isDemoPaymentMode() {
    const storedUpiId = getFromStorage('upiId');
    return !getFromStorage('staticQRCode')
        && (!storedUpiId || storedUpiId === 'your-upi-id@paytm');
}

// Set payment mode (UPI or Cash)
function setPaymentMode(mode, upiId, amount) {
    currentPaymentMode = mode;
    const effectiveAmount = amount !== undefined ? amount : (currentBill ? currentBill.total : 0);
    const effectiveUpi = upiId || getFromStorage('upiId') || 'your-upi-id@paytm';
    const qrContainer = document.getElementById('qr-code-container');
    const upiInfo = document.getElementById('upi-info');
    const qrHint = document.getElementById('qr-hint');
    const cashHint = document.getElementById('cash-hint');
    const cashPaymentArt = document.getElementById('cash-payment-art');
    const cashInputRow = document.getElementById('cash-input-row');
    const cashReceivedInput = document.getElementById('payment-cash-received');
    const cashWarning = document.getElementById('payment-cash-warning');
    const changeDisplay = document.getElementById('payment-change-due');
    const upiIdText = document.getElementById('payment-upi-id');
    const staticQRCode = getFromStorage('staticQRCode');
    const isDemoPayment = isDemoPaymentMode();
    const confirmPaymentButton = document.getElementById('confirm-payment-btn');
    if (confirmPaymentButton) {
        confirmPaymentButton.disabled = mode !== 'Cash' && isDemoPayment;
    }
    
    if (mode === 'Cash') {
        if (qrContainer) {
            qrContainer.innerHTML = '';
            qrContainer.style.display = 'none';
        }
        if (upiInfo) upiInfo.style.display = 'none';
        if (qrHint) qrHint.style.display = 'none';
        if (cashPaymentArt) cashPaymentArt.hidden = false;
        if (cashHint) cashHint.style.display = 'block';
        if (cashInputRow) cashInputRow.style.display = 'block';
        if (cashReceivedInput) cashReceivedInput.value = '';
        if (cashWarning) cashWarning.style.display = 'none';
        if (changeDisplay) changeDisplay.style.display = 'none';
    } else {
        if (qrContainer) qrContainer.style.display = 'flex';
        if (upiInfo) upiInfo.style.display = 'block';
        if (qrHint) qrHint.style.display = 'block';
        if (cashPaymentArt) cashPaymentArt.hidden = true;
        if (cashHint) cashHint.style.display = 'none';
        if (cashInputRow) cashInputRow.style.display = 'none';
        if (changeDisplay) changeDisplay.style.display = 'none';
        if (cashWarning) cashWarning.style.display = 'none';
        if (qrContainer) {
            if (staticQRCode) {
                qrContainer.innerHTML = `<img src="${staticQRCode}" alt="Payment QR Code" style="max-width: 100%; border-radius: 10px; border: 2px solid #e2e8f0;">`;
                // show amount under QR
                const amtHtml = `<div class="qr-amount" style="text-align:center; margin-top:8px; font-weight:700; color:#2d3748">Amount: ${formatCurrency(effectiveAmount || 0)}</div>`;
                qrContainer.insertAdjacentHTML('beforeend', amtHtml);
            } else if (isDemoPayment) {
                qrContainer.innerHTML = `
                    <img class="demo-payment-qr" src="images/demo-payment-qr.svg" alt="Demo QR code that cannot be used to make a payment">
                    <p class="demo-qr-warning">DEMO ONLY — NOT A REAL PAYMENT QR</p>
                    <div class="qr-amount">Demo total: ${formatCurrency(effectiveAmount || 0)}</div>
                `;
            } else {
                generateQRCode(effectiveUpi, effectiveAmount || 0, 'qr-code-container');
                // append visible amount text under qr
                const amtHtml = `<div class="qr-amount" style="text-align:center; margin-top:8px; font-weight:700; color:#2d3748">Amount: ${formatCurrency(effectiveAmount || 0)}</div>`;
                // small timeout to ensure QR canvas exists
                setTimeout(()=>{
                    const c = document.getElementById('qr-code-container');
                    if (c) c.insertAdjacentHTML('beforeend', amtHtml);
                }, 80);
            }
        }
        if (upiIdText) {
            if (staticQRCode) {
                upiIdText.textContent = effectiveUpi + ' (Static QR Code)';
            } else if (isDemoPayment) {
                upiIdText.textContent = 'Demo mode — no payment ID configured';
            } else {
                upiIdText.textContent = effectiveUpi;
            }
        }
        if (qrHint) {
            qrHint.textContent = isDemoPayment
                ? 'Demo only. Configure a real UPI ID or upload your QR before recording a UPI payment.'
                : 'Scan the QR code below to pay';
        }
    }
}

// Handle cash input changes: compute change and show/hide warning
function onCashInputChange() {
    const input = document.getElementById('payment-cash-received');
    const warning = document.getElementById('payment-cash-warning');
    const changeEl = document.getElementById('payment-change-due');
    if (!input) return;
    const raw = input.value;
    const val = parseFloat(raw);
    const total = currentBill ? Number(currentBill.total || 0) : 0;
    if (isNaN(val)) {
        if (warning) warning.style.display = 'block';
        if (changeEl) changeEl.style.display = 'none';
        return;
    }
    const change = Math.round((val - total) * 100) / 100;
    if (change < 0) {
        if (warning) warning.style.display = 'block';
        if (changeEl) changeEl.style.display = 'none';
    } else {
        if (warning) warning.style.display = 'none';
        if (changeEl) { changeEl.style.display = 'block'; changeEl.textContent = 'Change due: ' + formatCurrency(change); }
    }
}

// Confirm payment
function confirmPayment() {
    if (!currentBill) return;
    if (currentPaymentMode === 'UPI' && isDemoPaymentMode()) {
        alert('UPI payment is disabled in demo mode. Configure a real UPI ID or upload your payment QR in Manage Menu.');
        return;
    }

    // Ensure payment method stored
    currentBill.paymentMethod = currentPaymentMode || 'UPI';
    currentBill.status = 'paid';

    // If payment is cash, validate received amount and compute change
    if ((currentBill.paymentMethod || '').toLowerCase() === 'cash') {
        const receivedEl = document.getElementById('payment-cash-received');
        const warning = document.getElementById('payment-cash-warning');
        const total = Number(currentBill.total || 0);
        const received = receivedEl ? parseFloat(receivedEl.value) : NaN;
        if (isNaN(received) || received < total) {
            if (warning) warning.style.display = 'block';
            alert('Received amount is less than total. Please enter sufficient cash.');
            return;
        }
        currentBill.received = Math.round(received * 100) / 100;
        currentBill.changeDue = Math.round((received - total) * 100) / 100;
    }

    // Save sale to localStorage
    const sales = getFromStorage('sales') || [];
    const savedSale = { ...currentBill };
    sales.push(savedSale);
    saveToStorage('sales', sales);

    // Deduct stock quantities for sold items
    try {
        const menuItems = getFromStorage('menuItems') || [];
        savedSale.items.forEach(soldItem => {
            const miIdx = menuItems.findIndex(m => m.id === soldItem.itemId);
            if (miIdx !== -1 && typeof menuItems[miIdx].stock === 'number') {
                menuItems[miIdx].stock = Math.max(0, (menuItems[miIdx].stock || 0) - (soldItem.quantity || 0));
                menuItems[miIdx].stockDate = getCurrentDate();
            }
        });
        saveToStorage('menuItems', menuItems);
    } catch (e) { console.error('Stock update failed', e); }
    // refresh menu so stock status (Out of stock) shows immediately
    try { if (typeof loadMenu === 'function') loadMenu(); } catch (e) { /* ignore */ }

    // Update header badge
    setLastPaymentBadge('Paid', savedSale.paymentMethod || '');

    // If payment was cash, show payment status and print receipt automatically
    if ((savedSale.paymentMethod || '').toLowerCase() === 'cash') {
        const status = document.getElementById('payment-status');
        if (status) status.style.display = 'flex';
        const statusText = document.getElementById('payment-status-text');
        if (statusText) {
            if (typeof savedSale.changeDue !== 'undefined') {
                statusText.textContent = `Paid in Cash • Change: ${formatCurrency(savedSale.changeDue)}`;
            } else {
                statusText.textContent = 'Paid in Cash';
            }
        }
        try { printSale(savedSale); } catch (e) { console.error('printSale error', e); }
    }

    // Close modal
    closePaymentModal();

    // Show success modal with print option
    try { showPaymentSuccess(savedSale); } catch (e) { console.error(e); }

    // Clear cart and refresh
    saveToStorage('cart', []);
    loadCart();
    updateCartCount();

    // Notification
    showNotification('Payment confirmed! Sale recorded.');

    // Reset bill
    currentBill = null;
}

// ----------------- Payment status badge & success modal helpers -----------------
function setLastPaymentBadge(status, method) {
    // status: 'Paid' | 'Declined' | other
    const el = document.getElementById('last-payment-badge');
    if (!el) return;
    if (!status) { el.style.display = 'none'; el.textContent = ''; return; }
    const color = (status.toLowerCase() === 'paid') ? '#2e7d32' : (status.toLowerCase() === 'declined' ? '#d9534f' : '#6b7280');
    el.style.display = 'inline-block';
    el.style.color = color;
    el.textContent = `${status}${method ? ' • ' + method : ''}`;
}

function showPaymentSuccess(sale) {
    const modal = document.getElementById('payment-success-modal');
    if (!modal) return;
    modal.style.display = 'flex';
    const saleType = document.getElementById('success-sale-type');
    const paymentMethod = document.getElementById('success-payment-method');
    const amount = document.getElementById('success-payment-amount');
    if (saleType) saleType.textContent = getSaleModeLabel(sale.saleType);
    if (paymentMethod) paymentMethod.textContent = sale.paymentMethod || 'Payment';
    if (amount) amount.textContent = formatCurrency(sale.total);

    launchPaymentConfetti();

    const printBtn = document.getElementById('print-success-bill');
    if (printBtn) {
        printBtn.onclick = function() {
            try { printSale(sale); } catch (e) { console.error(e); }
            setTimeout(closePaymentSuccess, 600);
        }
    }
}

function launchPaymentConfetti() {
    const container = document.getElementById('payment-confetti');
    if (!container) return;
    container.innerHTML = '';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const colors = ['#ff4d6d', '#ffbe0b', '#00b894', '#4d96ff', '#9b5de5', '#ff7b00'];
    for (let index = 0; index < 60; index += 1) {
        const piece = document.createElement('span');
        piece.className = 'confetti-piece';
        piece.style.setProperty('--left', `${Math.random() * 100}%`);
        piece.style.setProperty('--drift', `${Math.random() * 180 - 90}px`);
        piece.style.setProperty('--duration', `${2.2 + Math.random() * 1.5}s`);
        piece.style.setProperty('--delay', `${Math.random() * 0.7}s`);
        piece.style.setProperty('--color', colors[index % colors.length]);
        piece.style.borderRadius = Math.random() > 0.65 ? '50%' : '2px';
        container.appendChild(piece);
    }

    setTimeout(() => { container.innerHTML = ''; }, 4500);
}

function closePaymentSuccess() {
    const modal = document.getElementById('payment-success-modal');
    const confetti = document.getElementById('payment-confetti');
    if (modal) modal.style.display = 'none';
    if (confetti) confetti.innerHTML = '';
}

// Cancel payment (record as declined) - also update header badge
function cancelPayment() {
    if (!currentBill) { closePaymentModal(); return; }
    currentBill.status = 'declined';
    const sales = getFromStorage('sales') || [];
    const saved = { ...currentBill };
    sales.push(saved);
    saveToStorage('sales', sales);

    // update UI
    setLastPaymentBadge('Declined', saved.paymentMethod || '');
    closePaymentModal();
    saveToStorage('cart', []);
    loadCart();
    updateCartCount();
    showNotification('Payment cancelled and recorded as declined.');
    currentBill = null;
}

// Print bill
function printBill() {
    syncCartPricesForMode();
    const cart = getFromStorage('cart') || [];
    
    if (cart.length === 0) {
        alert('Cart is empty');
        return;
    }
    
    const saleType = getCartSaleType(cart);
    const totals = calculateTotal();
    const printWindow = window.open('', '_blank');
    
    const billHtml = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>${getSaleModeLabel(saleType)} Bill - K.A.N EGG MART</title>
            <style>
                @page { size: 80mm auto; margin: 0; }
                body {
                    font-family: "Courier New", monospace;
                    font-size: 12px;
                    padding: 3mm;
                    width: 72mm;
                    margin: 0 auto;
                    position: relative;
                }
                .watermark { position: absolute; inset: 0; display: flex; align-items: flex-end; justify-content: flex-end; padding: 0 2mm 12mm; color: #4855b8; opacity: .22; pointer-events: none; z-index: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .watermark-mark { width: 62mm; min-height: 40mm; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 2px solid currentColor; border-radius: 50%; text-align: center; transform: rotate(-24deg); }
                .watermark-emblem { width: 18mm; height: 22mm; display: grid; place-items: center; border: 2px solid currentColor; border-radius: 50% 50% 45% 45%; font-size: 10px; font-weight: 900; }
                .watermark-name { font-size: 17px; font-weight: 900; letter-spacing: 1px; }
                body > :not(.watermark) { position: relative; z-index: 1; }
                .bill-header {
                    text-align: center;
                    border-bottom: 1px dashed #000;
                    padding-bottom: 7px;
                    margin-bottom: 10px;
                }
                .bill-header h1 {
                    margin: 0;
                    font-size: 18px;
                }
                .bill-header p {
                    margin: 5px 0;
                    font-size: 12px;
                }
                .bill-item {
                    display: flex;
                    justify-content: space-between;
                    gap: 4px;
                    padding: 5px 0;
                    border-bottom: 1px dotted #bbb;
                }
                .bill-item-name {
                    flex: 1;
                    overflow-wrap: anywhere;
                }
                .bill-item-qty {
                    margin: 0 3px;
                    white-space: nowrap;
                }
                .bill-totals {
                    margin-top: 10px;
                    border-top: 1px dashed #000;
                    padding-top: 7px;
                }
                .bill-total-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 5px 0;
                }
                .bill-total-row.final {
                    font-weight: bold;
                    font-size: 15px;
                }
                .bill-footer {
                    margin-top: 12px;
                    text-align: center;
                    font-size: 10px;
                    color: #666;
                }
                .disclaimer { margin-top: 8px; padding: 5px 2px; border-top: 1px dashed #999; border-bottom: 1px dashed #999; color: #222; font-weight: 700; }
                @media print {
                    body { width: 72mm; margin: 0 auto; padding: 3mm; }
                }
            </style>
        </head>
        <body>
            <div class="watermark" aria-hidden="true">
                <div class="watermark-mark">
                    <span class="watermark-emblem">K.A.N</span>
                    <span class="watermark-name">EGG MART</span>
                </div>
            </div>
            <div class="bill-header">
                <h1>K.A.N EGG MART</h1>
                <p>${getSaleModeLabel(saleType)} Sale</p>
                <p>Date: ${formatDate(new Date())}</p>
                <p>Bill No: ${generateId().substr(0, 8).toUpperCase()}</p>
            </div>
            
            <div class="bill-items">
                ${cart.map(item => `
                    <div class="bill-item">
                        <span class="bill-item-name">${escapeHtml(item.name)}<br><small>${getSaleModeLabel(item.saleType || 'retail')}</small></span>
                        <span class="bill-item-qty">${item.quantity} x ${formatCurrency(item.price)}</span>
                        <span>${formatCurrency(item.price * item.quantity)}</span>
                    </div>
                `).join('')}
            </div>
            
            <div class="bill-totals">
                <div class="bill-total-row">
                    <span>Subtotal:</span>
                    <span>${formatCurrency(totals.subtotal)}</span>
                </div>
                <div class="bill-total-row">
                    <span>Tax:</span>
                    <span>${formatCurrency(totals.tax)}</span>
                </div>
                <div class="bill-total-row final">
                    <span>Total:</span>
                    <span>${formatCurrency(totals.total)}</span>
                </div>
            </div>
            
            <div class="bill-footer">
                <p class="disclaimer">No returns, refunds, or exchanges.</p>
                <p>Thank you for your purchase!</p>
                <p>Visit us again</p>
            </div>
        </body>
        </html>
    `;
    
    printWindow.document.write(billHtml);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
        printWindow.print();
    }, 250);
}

// Initialize cart page
document.addEventListener('DOMContentLoaded', function() {
    initializeDefaultData();
    loadCart();
    updateCartCount();
});

