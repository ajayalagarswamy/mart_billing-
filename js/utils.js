// Utility functions for the Egg Shop application

// LocalStorage helpers
function saveToStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        return false;
    }
}

function getFromStorage(key) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.error('Error reading from localStorage:', error);
        return null;
    }
}

function getSaleMode() {
    return getFromStorage('saleMode') === 'wholesale' ? 'wholesale' : 'retail';
}

function getSaleModeLabel(mode = 'retail') {
    if (mode === 'mixed') return 'Mixed';
    return mode === 'wholesale' ? 'Wholesale' : 'Retail';
}

function getCartSaleType(cart) {
    const saleTypes = new Set((cart || []).map(item =>
        item.saleType === 'wholesale' ? 'wholesale' : 'retail'
    ));
    if (saleTypes.size > 1) return 'mixed';
    return saleTypes.values().next().value || 'retail';
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function getDietTypeBadge(dietType) {
    if (dietType === 'veg') {
        return '<span class="diet-badge veg"><span class="diet-indicator" aria-hidden="true"></span>Veg</span>';
    }
    if (dietType === 'nonveg') {
        return '<span class="diet-badge nonveg"><span class="diet-indicator" aria-hidden="true"></span>Non-Veg</span>';
    }
    return '';
}

function getItemDisplayName(item) {
    return item.brand ? `${item.name} (${item.brand})` : item.name;
}

function getCartItemDisplayName(item, packSize = '', brand = item.brand) {
    const displayName = brand ? `${item.name} (${brand})` : item.name;
    const sizeLabel = String(packSize || '').toLowerCase() === 'standard' ? 'Standard' : packSize;
    return sizeLabel ? `${displayName} - ${sizeLabel}` : displayName;
}

function getItemPrice(item, mode = 'retail') {
    if (mode === 'wholesale' && item.wholesalePrice !== undefined && item.wholesalePrice !== null && item.wholesalePrice !== '') {
        const wholesalePrice = Number(item.wholesalePrice);
        if (Number.isFinite(wholesalePrice)) return wholesalePrice;
    }
    return Number(item.price) || 0;
}

function syncCartPricesForMode(mode) {
    const cart = getFromStorage('cart') || [];
    const menuItems = getFromStorage('menuItems') || [];
    cart.forEach(cartItem => {
        const saleType = mode || (cartItem.saleType === 'wholesale' ? 'wholesale' : 'retail');
        const menuItem = menuItems.find(item => item.id === cartItem.itemId);
        if (menuItem) {
            cartItem.brand = cartItem.brand ?? menuItem.brand ?? '';
            if (menuItem.packSize) cartItem.packSize = menuItem.packSize;
            cartItem.name = getCartItemDisplayName(menuItem, cartItem.packSize, cartItem.brand);
            cartItem.price = getItemPrice(menuItem, saleType);
        }
        cartItem.saleType = saleType;
    });
    saveToStorage('cart', cart);
}

// Generate unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Format currency
function formatCurrency(amount) {
    return '₹' + parseFloat(amount).toFixed(2);
}

// Format date
function formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Format date for input (YYYY-MM-DD)
function formatDateForInput(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Get current date in YYYY-MM-DD format
function getCurrentDate() {
    return formatDateForInput(new Date());
}

// Generate QR code for UPI payment
function generateQRCode(upiId, amount, containerId) {
    // UPI payment URL format: upi://pay?pa=<UPI_ID>&am=<AMOUNT>&cu=INR
    const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&am=${amount}&cu=INR`;
    
    // Get container
    const container = document.getElementById(containerId);
    if (!container) return;
    
    // Clear container
    container.innerHTML = '';
    
    // Use QRCode.js library (loaded via CDN)
    if (typeof QRCode !== 'undefined') {
        // Create canvas element
        const canvas = document.createElement('canvas');
        container.appendChild(canvas);
        
        QRCode.toCanvas(canvas, upiUrl, {
            width: 256,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        }, function (error) {
            if (error) {
                console.error('QR Code generation error:', error);
                container.innerHTML = `
                    <div style="padding: 20px; text-align: center;">
                        <p><strong>UPI ID:</strong> ${upiId}</p>
                        <p><strong>Amount:</strong> ${formatCurrency(amount)}</p>
                        <p style="font-size: 12px; color: #666;">Please scan with your UPI app</p>
                    </div>
                `;
            }
        });
    } else {
        // Fallback if QRCode library not loaded
        container.innerHTML = `
            <div style="padding: 20px; text-align: center;">
                <p><strong>UPI ID:</strong> ${upiId}</p>
                <p><strong>Amount:</strong> ${formatCurrency(amount)}</p>
                <p style="font-size: 12px; color: #666;">Please scan with your UPI app</p>
            </div>
        `;
    }
}

// Initialize default data if not exists
function initializeDefaultData() {
    // Initialize menu items if not exists
    if (!getFromStorage('menuItems')) {
        const defaultMenu = [
            {
                id: generateId(),
                name: 'White Eggs',
                price: 50,
                stock: 100,
                stockDate: getCurrentDate(),
                image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/White_chicken_eggs.jpg/500px-White_chicken_eggs.jpg',
                category: 'eggs'
            },
            {
                id: generateId(),
                name: 'Country Eggs',
                price: 60,
                stock: 80,
                stockDate: getCurrentDate(),
                image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Country_Eggs_in_Salem.jpg/500px-Country_Eggs_in_Salem.jpg',
                category: 'eggs'
            },
            {
                id: generateId(),
                name: 'Quail Eggs',
                price: 80,
                stock: 50,
                stockDate: getCurrentDate(),
                image: 'https://live.staticflickr.com/54/192717282_e1bd3012ae_b.jpg',
                category: 'eggs'
            },
            {
                id: generateId(),
                name: 'Milk',
                price: 30,
                stock: 200,
                stockDate: getCurrentDate(),
                image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=500&h=500&fit=crop&q=80',
                category: 'dairy'
            },
            {
                id: generateId(),
                name: 'Refined Oil',
                price: 120,
                stock: 60,
                stockDate: getCurrentDate(),
                image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&h=500&fit=crop&q=80',
                category: 'grocery'
            },
            {
                id: generateId(),
                name: 'Bread',
                price: 25,
                stock: 120,
                stockDate: getCurrentDate(),
                image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&h=500&fit=crop&q=80',
                category: 'bakery'
            },
            {
                id: generateId(),
                name: 'Biscuit',
                price: 20,
                stock: 160,
                stockDate: getCurrentDate(),
                image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=500&h=500&fit=crop&q=80',
                category: 'bakery'
            }
        ];
        saveToStorage('menuItems', defaultMenu);
    }

    const menuItems = getFromStorage('menuItems') || [];
    let menuItemsChanged = false;
    const oldDefaultImages = {
        'White Eggs': 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=500&h=500&fit=crop&q=80',
        'Country Eggs': 'https://images.unsplash.com/photo-1518568814500-bf0f8d125f46?w=500&h=500&fit=crop&q=80',
        'Quail Eggs': 'https://images.unsplash.com/photo-1606041008023-472dfb5e530f?w=500&h=500&fit=crop&q=80'
    };
    const correctedDefaultImages = {
        'White Eggs': 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/White_chicken_eggs.jpg/500px-White_chicken_eggs.jpg',
        'Country Eggs': 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Country_Eggs_in_Salem.jpg/500px-Country_Eggs_in_Salem.jpg',
        'Quail Eggs': 'https://live.staticflickr.com/54/192717282_e1bd3012ae_b.jpg'
    };
    menuItems.forEach(item => {
        if (item.wholesalePrice === undefined || item.wholesalePrice === null || item.wholesalePrice === '') {
            item.wholesalePrice = Number(item.price) || 0;
            menuItemsChanged = true;
        }
        if (item.mrp === undefined || item.mrp === null || item.mrp === '') {
            item.mrp = Number(item.price) || 0;
            menuItemsChanged = true;
        }
        if (item.brand === undefined || item.brand === null) {
            item.brand = '';
            menuItemsChanged = true;
        }
        if (item.dietType !== 'veg' && item.dietType !== 'nonveg') {
            const category = String(item.category || '').toLowerCase();
            const name = String(item.name || '').trim().toLowerCase();
            const defaultDietType = category === 'eggs'
                ? 'nonveg'
                : category === 'dairy' || (category === 'grocery' && name === 'refined oil')
                    || (category === 'bakery' && ['bread', 'biscuit'].includes(name))
                    ? 'veg'
                    : '';
            if (defaultDietType) {
                item.dietType = defaultDietType;
                menuItemsChanged = true;
            }
        }
        if (oldDefaultImages[item.name] && item.image === oldDefaultImages[item.name]) {
            item.image = correctedDefaultImages[item.name];
            menuItemsChanged = true;
        }
    });
    if (menuItemsChanged) saveToStorage('menuItems', menuItems);
    
    // Initialize cart if not exists
    if (!getFromStorage('cart')) {
        saveToStorage('cart', []);
    }
    
    // Initialize sales if not exists
    if (!getFromStorage('sales')) {
        saveToStorage('sales', []);
    }

    if (!getFromStorage('saleMode')) {
        saveToStorage('saleMode', 'retail');
    }
    
    // Initialize UPI ID if not exists
    if (!getFromStorage('upiId')) {
        saveToStorage('upiId', 'your-upi-id@paytm'); // Default, should be changed in admin
    }
}

// Export CSV
function exportToCSV(data, filename) {
    if (!data || data.length === 0) {
        alert('No data to export');
        return;
    }
    
    // Get headers from first object
    const headers = Object.keys(data[0]);
    
    // Create CSV content
    let csv = headers.join(',') + '\n';
    
    data.forEach(row => {
        const values = headers.map(header => {
            const value = row[header];
            // Handle arrays and objects
            if (Array.isArray(value)) {
                return JSON.stringify(value);
            } else if (typeof value === 'object') {
                return JSON.stringify(value);
            }
            return `"${String(value).replace(/"/g, '""')}"`;
        });
        csv += values.join(',') + '\n';
    });
    
    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Print a single stored sale object (sale)
function printSale(sale) {
    if (!sale) { console.error('No sale provided to printSale'); return; }

    const html = `
        <!doctype html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>${getSaleModeLabel(sale.saleType)} Bill - ${sale.id ? sale.id.substr(0,8).toUpperCase() : ''}</title>
            <style>
                @page { size: 80mm auto; margin: 0; }
                body { font-family: "Courier New", monospace; font-size:12px; width:72mm; padding:3mm; margin:0 auto; color:#222; position:relative; }
                .watermark { position:absolute; inset:0; display:flex; align-items:flex-end; justify-content:flex-end; padding:0 2mm 12mm; color:#4855b8; opacity:.22; pointer-events:none; z-index:0; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
                .watermark-mark { width:62mm; min-height:40mm; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; border:2px solid currentColor; border-radius:50%; text-align:center; transform:rotate(-24deg); }
                .watermark-emblem { width:18mm; height:22mm; display:grid; place-items:center; border:2px solid currentColor; border-radius:50% 50% 45% 45%; font-size:10px; font-weight:900; }
                .watermark-name { font-size:17px; font-weight:900; letter-spacing:1px; }
                body > :not(.watermark) { position:relative; z-index:1; }
                .header { text-align:center; border-bottom:1px dashed #222; padding-bottom:7px; margin-bottom:10px; }
                .header h1 { margin:0; color:#333; font-size:18px; }
                .items { margin-top:10px; }
                .item { display:flex; justify-content:space-between; gap:4px; padding:5px 0; border-bottom:1px dotted #aaa; }
                .totals { margin-top:10px; border-top:1px dashed #222; padding-top:7px; }
                .totals .row { display:flex; justify-content:space-between; font-weight:700; padding:4px 0; }
                .meta { margin-top:8px; font-size:10px; color:#333; }
                .disclaimer { margin-top:8px; padding:5px 2px; border-top:1px dashed #999; border-bottom:1px dashed #999; text-align:center; font-size:10px; font-weight:700; }
                .store-details { margin-top:10px; text-align:center; font-size:10px; line-height:1.5; }
                @media print { body { width:72mm; margin:0 auto; padding:3mm; } }
            </style>
        </head>
        <body>
            <div class="watermark" aria-hidden="true">
                <div class="watermark-mark">
                    <span class="watermark-emblem">K.A.N</span>
                    <span class="watermark-name">EGG MART</span>
                </div>
            </div>
            <div class="header">
                <h1>K.A.N EGG MART</h1>
                <div style="font-size:12px; font-weight:700;">${getSaleModeLabel(sale.saleType)} Sale</div>
                <div style="font-size:12px; color:#444;">Date: ${formatDate(new Date(sale.date))}</div>
                <div style="font-size:12px; color:#444;">Bill: ${sale.id ? sale.id.substr(0,8).toUpperCase() : ''}</div>
            </div>

            <div class="items">
                ${sale.items.map(it => `
                    <div class="item">
                        <div style="flex:1">${escapeHtml(it.name)} <small style="color:#666;">x${it.quantity}</small></div>
                        <div style="min-width:90px; text-align:right">${formatCurrency(it.price * it.quantity)}</div>
                    </div>
                `).join('')}
            </div>

            <div class="totals">
                <div class="row"><span>Subtotal</span><span>${formatCurrency(sale.subtotal || sale.total)}</span></div>
                <div class="row"><span>Tax</span><span>${formatCurrency(sale.tax || 0)}</span></div>
                <div class="row" style="font-size:18px"><span>Total</span><span>${formatCurrency(sale.total)}</span></div>
            </div>

            <div class="meta">Payment: ${sale.paymentMethod || 'Unknown'}${sale.status ? ' • ' + sale.status : ''}</div>
            <div class="disclaimer">No returns, refunds, or exchanges.</div>
            <div class="store-details">
                <div>Mobile: 9876543210</div>
                <div>Working days: All Days</div>
                <div>Timing: 6:00 to 22:00</div>
                <div style="margin-top:8px; color:#666; font-size:12px;">Thank you for shopping!</div>
            </div>
        </body>
        </html>
    `;

    const pw = window.open('', '_blank');
    if (!pw) { alert('Unable to open print window — please allow popups.'); return; }
    pw.document.write(html);
    pw.document.close();
    pw.focus();
    setTimeout(() => { try { pw.print(); } catch (e) { console.error('Print failed', e); } }, 300);
}

