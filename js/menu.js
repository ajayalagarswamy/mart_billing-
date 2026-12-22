// Menu display and cart functionality

function getDefaultImageCredit(imageUrl) {
    const credits = {
        'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/White_chicken_eggs.jpg/500px-White_chicken_eggs.jpg': {
            text: 'Photo: Santeri Viinamäki · CC BY-SA 4.0',
            url: 'https://commons.wikimedia.org/wiki/File:White_chicken_eggs.jpg'
        },
        'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Country_Eggs_in_Salem.jpg/500px-Country_Eggs_in_Salem.jpg': {
            text: 'Photo: Thamizhpparithi Maari · CC BY-SA 4.0',
            url: 'https://commons.wikimedia.org/wiki/File:Country_Eggs_in_Salem.jpg'
        },
        'https://live.staticflickr.com/54/192717282_e1bd3012ae_b.jpg': {
            text: 'Photo: RatRanch · CC BY 2.0',
            url: 'https://www.flickr.com/photos/31696772@N00/192717282'
        }
    };
    const credit = Object.prototype.hasOwnProperty.call(credits, imageUrl) ? credits[imageUrl] : null;
    return credit ? `<a class="photo-credit" href="${credit.url}" target="_blank" rel="noopener noreferrer">${credit.text}</a>` : '';
}

// Load and display menu items
function loadMenu() {
    const allMenuItems = getFromStorage('menuItems') || [];
    const menuContainer = document.getElementById('menu-container');
    
    if (!menuContainer) return;

    const category = normalizeMenuValue(menuContainer.dataset.category);
    const menuItems = category
        ? allMenuItems.filter(item => normalizeMenuValue(item.category) === category)
        : allMenuItems;
    
    if (category && menuItems.length === 0) {
        menuContainer.innerHTML = '<p class="no-items">No products in this category yet. <a href="index.html">Back to the Main Menu</a></p>';
        return;
    }
    
    const cart = getFromStorage('cart') || [];
    if (category) {
        menuContainer.innerHTML = menuItems.map(item => renderCategoryProductCard(item, cart)).join('');
        return;
    }

    const productCards = menuItems
        .filter(item => !requiresProductSelection(item))
        .map(item => {
        const currentQuantity = cart
            .filter(cartItem => cartItem.itemId === item.id)
            .reduce((sum, cartItem) => sum + cartItem.quantity, 0);

        const isWhiteEggs = normalizeMenuValue(item.name) === 'white eggs'
            && normalizeMenuValue(item.category) === 'eggs';
        const price = getItemPrice(item, 'retail');
        
        const availableStock = typeof item.stock === 'number' ? item.stock : Infinity;
        const outOfStock = availableStock <= 0;
        const remainingStock = Number.isFinite(availableStock)
            ? Math.max(0, availableStock - currentQuantity)
            : Infinity;

        if (isWhiteEggs) {
            return `
                <div class="menu-item-card">
                    <div class="item-image">
                        <img src="${item.image}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async">
                    </div>
                    <div class="item-info">
                        <h3>${escapeHtml(item.name)}</h3>
                        <span class="menu-item-category">${escapeHtml(item.category || 'Fresh picks')}</span>
                        ${getDietTypeBadge(item.dietType)}
                        ${getDefaultImageCredit(item.image)}
                        <div style="font-size:13px; color:${outOfStock ? '#d9534f' : '#666'}; font-weight:600;">
                            ${outOfStock ? 'Out of stock' : `Stock: ${availableStock}`}
                        </div>
                        <div class="menu-order-controls">
                            <label class="sr-only" for="menu-quantity-${item.id}">Quantity for ${escapeHtml(item.name)}</label>
                            <input id="menu-quantity-${item.id}" class="menu-quantity-input" type="number" min="1"
                                ${Number.isFinite(remainingStock) ? `max="${remainingStock}"` : ''}
                                value="1" step="1" ${remainingStock <= 0 ? 'disabled' : ''}>
                        </div>
                        <div class="white-egg-price-options" role="group" aria-label="Choose White Eggs price">
                            <button class="white-egg-price-btn" onclick="addToCartWithSaleMode('${item.id}', 'retail', this.closest('.item-info').querySelector('.menu-quantity-input').value)" ${remainingStock <= 0 ? 'disabled' : ''}>
                                <span>Add Retail to Cart</span><strong>${formatCurrency(getItemPrice(item, 'retail'))}</strong>
                            </button>
                            <button class="white-egg-price-btn" onclick="addToCartWithSaleMode('${item.id}', 'wholesale', this.closest('.item-info').querySelector('.menu-quantity-input').value)" ${remainingStock <= 0 ? 'disabled' : ''}>
                                <span>Add Wholesale to Cart</span><strong>${formatCurrency(getItemPrice(item, 'wholesale'))}</strong>
                            </button>
                        </div>
                        ${currentQuantity > 0 ? `<p class="menu-item-category">${currentQuantity} in cart</p>` : ''}
                    </div>
                </div>
            `;
        }

        return `
        <div class="menu-item-card">
            <div class="item-image">
                <img src="${item.image}" alt="${item.name}" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect fill=%22%23fff4d6%22 width=%22200%22 height=%22200%22/%3E%3Ctext fill=%22%23b45309%22 font-family=%22sans-serif%22 font-size=%2214%22 dy=%2210.5%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22%3E${encodeURIComponent(item.name)}%3C/text%3E%3C/svg%3E'">
            </div>
            <div class="item-info">
                <h3>${item.name}</h3>
                <span class="menu-item-category">${item.category || 'Fresh picks'}</span>
                ${getDietTypeBadge(item.dietType)}
                ${item.brand ? `<span class="menu-item-brand">${escapeHtml(item.brand)}</span>` : ''}
                ${getDefaultImageCredit(item.image)}
                <p class="item-price">${formatCurrency(price)}</p>
                <div style="font-size:13px; color:${outOfStock ? '#d9534f' : '#666'}; font-weight:600;">${outOfStock ? 'Out of stock' : 'Stock: ' + availableStock}</div>
                ${currentQuantity > 0 ? `<p class="menu-item-category">${currentQuantity} in cart</p>` : ''}
                <div class="menu-order-controls">
                    <label class="sr-only" for="menu-quantity-${item.id}">Quantity for ${escapeHtml(item.name)}</label>
                    <input id="menu-quantity-${item.id}" class="menu-quantity-input" type="number" min="1"
                        ${Number.isFinite(remainingStock) ? `max="${remainingStock}"` : ''}
                        value="1" step="1" ${remainingStock <= 0 ? 'disabled' : ''}>
                    <button class="add-to-cart-btn" onclick="event.stopPropagation(); addToCart('${item.id}', this.parentElement.querySelector('.menu-quantity-input').value)" ${remainingStock <= 0 ? 'disabled' : ''}>
                        ${remainingStock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                </div>
            </div>
        </div>
    `;
    });

    const categoryCards = Object.keys(CATEGORY_PAGE_DETAILS)
        .map(category => renderCategoryBrowseCard(category));
    menuContainer.innerHTML = [...productCards, ...categoryCards].join('');
}

function renderCategoryBrowseCard(category) {
    const details = CATEGORY_PAGE_DETAILS[category];
    const categoryIcons = { dairy: '🥛', bakery: '🍞', grocery: '🛒' };
    const categoryUrl = `category.html?category=${encodeURIComponent(category)}`;
    return `
        <div class="menu-item-card">
            <div class="item-image category-card-image" aria-hidden="true">
                <span>${categoryIcons[category]}</span>
            </div>
            <div class="item-info">
                <span class="menu-item-category">Shop by category</span>
                <h3>${escapeHtml(details.label)}</h3>
                <p class="category-card-description">Browse available brands, pack sizes, and prices.</p>
                <a class="add-to-cart-btn category-browse-link" href="${categoryUrl}">Shop ${escapeHtml(details.label)}</a>
            </div>
        </div>
    `;
}

function renderCategoryProductCard(item, cart) {
    const inCart = cart
        .filter(cartItem => cartItem.itemId === item.id)
        .reduce((sum, cartItem) => sum + cartItem.quantity, 0);
    const stock = typeof item.stock === 'number' ? item.stock : Infinity;
    const remainingStock = Number.isFinite(stock) ? Math.max(0, stock - inCart) : Infinity;
    const outOfStock = remainingStock <= 0;
    const price = getItemPrice(item, 'retail');
    const mrp = Number(item.mrp ?? item.price) || 0;
    const discounted = price < mrp;

    return `
        <div class="menu-item-card">
            <div class="item-image">
                <img src="${escapeHtml(item.image || 'images/kan-brand-mark.svg')}" alt="${escapeHtml(item.name)}"
                    loading="lazy" decoding="async" onerror="this.onerror=null; this.src='images/kan-brand-mark.svg';">
            </div>
            <div class="item-info">
                <h3>${escapeHtml(item.name)}</h3>
                <span class="menu-item-brand">${escapeHtml(item.brand || 'No brand')}</span>
                <span class="menu-item-brand">Pack: ${escapeHtml(getItemPackSize(item))}</span>
                ${getDietTypeBadge(item.dietType)}
                <p class="item-price">${formatCurrency(price)}</p>
                <p class="item-mrp">MRP: ${discounted ? `<s>${formatCurrency(mrp)}</s>` : formatCurrency(mrp)}</p>
                <div style="font-size:13px; color:${outOfStock ? '#d9534f' : '#666'}; font-weight:600;">
                    ${outOfStock ? 'Out of stock' : Number.isFinite(remainingStock) ? `Available: ${remainingStock} packs` : 'Stock not tracked'}
                </div>
                ${inCart > 0 ? `<p class="menu-item-category">${inCart} in cart</p>` : ''}
                <div class="menu-order-controls">
                    <label class="sr-only" for="menu-quantity-${escapeHtml(item.id)}">Quantity for ${escapeHtml(item.name)} ${escapeHtml(item.brand || '')}</label>
                    <input id="menu-quantity-${escapeHtml(item.id)}" class="menu-quantity-input" type="number" min="1"
                        ${Number.isFinite(remainingStock) ? `max="${remainingStock}"` : ''}
                        value="1" step="1" ${outOfStock ? 'disabled' : ''}>
                    <button class="add-to-cart-btn" onclick="addCategoryProductToCart('${escapeHtml(item.id)}', this.parentElement.querySelector('.menu-quantity-input').value)"
                        ${outOfStock ? 'disabled' : ''}>
                        ${outOfStock ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Add item to cart
function addToCart(itemId, requestedQuantity = 1) {
    const menuItems = getFromStorage('menuItems') || [];
    const item = menuItems.find(i => i.id === itemId);
    if (!item) {
        alert('Item not found');
        return;
    }
    if (requiresProductSelection(item)) {
        openProductSelection(item);
        return;
    }
    const quantity = Number(requestedQuantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
        alert('Please enter a valid whole-number quantity.');
        return;
    }
    if (typeof item.stock === 'number' && item.stock <= 0) {
        alert('Item is out of stock');
        return;
    }

    addMenuItemToCart(item, '', quantity);
}

function addCategoryProductToCart(itemId, requestedQuantity = 1) {
    const item = (getFromStorage('menuItems') || []).find(menuItem => menuItem.id === itemId);
    if (!item || !requiresProductSelection(item)) {
        alert('This product is not available in the selected category.');
        return;
    }

    const quantity = Number(requestedQuantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
        alert('Please enter a valid whole-number quantity.');
        return;
    }

    addMenuItemToCart(item, getItemPackSize(item), quantity, item.brand || '');
}

function addToCartWithSaleMode(itemId, saleType, requestedQuantity = 1) {
    if (saleType !== 'retail' && saleType !== 'wholesale') {
        alert('Please select a valid price type.');
        return;
    }

    const item = (getFromStorage('menuItems') || []).find(menuItem => menuItem.id === itemId);
    if (!item) {
        alert('Item not found');
        return;
    }
    const quantity = Number(requestedQuantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
        alert('Please enter a valid whole-number quantity.');
        return;
    }
    if (normalizeMenuValue(item.name) !== 'white eggs' || normalizeMenuValue(item.category) !== 'eggs') {
        alert('Retail and wholesale pricing is only available for White Eggs.');
        return;
    }
    if (typeof item.stock === 'number' && item.stock <= 0) {
        alert('Item is out of stock');
        return;
    }

    addMenuItemToCart(item, '', quantity, item.brand || '', saleType);
}

function requiresProductSelection(item) {
    return ['bakery', 'grocery', 'dairy'].includes(String(item.category || '').toLowerCase());
}

function openProductSelection(initialItem) {
    const dialog = document.getElementById('product-selection-dialog');
    const productSelect = document.getElementById('selection-product');
    const brandSelect = document.getElementById('selection-brand');
    const packSizeSelect = document.getElementById('selection-pack-size');
    const packCountInput = document.getElementById('selection-pack-count');
    if (!dialog || !productSelect || !brandSelect || !packSizeSelect || !packCountInput) {
        alert('Product selection is not available.');
        return;
    }

    const categoryItems = (getFromStorage('menuItems') || []).filter(item =>
        String(item.category || '').toLowerCase() === String(initialItem.category || '').toLowerCase()
    );
    const productsByKey = new Map();
    categoryItems.forEach(item => {
        const key = normalizeMenuValue(item.name);
        if (!productsByKey.has(key)) productsByKey.set(key, item.name);
    });
    const products = [...productsByKey.values()];
    productSelect.dataset.category = String(initialItem.category || '').toLowerCase();
    productSelect.replaceChildren(...products.map(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        return option;
    }));
    productSelect.value = initialItem.name;
    updateProductBrandOptions(initialItem.brand || '__no_brand__', initialItem.id);

    packCountInput.value = '1';
    updateProductSelectionDetails();
    dialog.showModal();
}

function getItemPackSize(item) {
    const packSize = String(item.packSize || '').trim();
    return !packSize || packSize.toLowerCase() === 'standard' ? 'Standard' : packSize;
}

function normalizeMenuValue(value) {
    return String(value || '').trim().toLowerCase();
}

function getSelectedProductVariants() {
    const productSelect = document.getElementById('selection-product');
    const brandSelect = document.getElementById('selection-brand');
    if (!productSelect || !brandSelect) return [];

    const category = productSelect.dataset.category || '';
    const selectedBrand = brandSelect.value === '__no_brand__' ? '' : brandSelect.value;
    return (getFromStorage('menuItems') || []).filter(item =>
        normalizeMenuValue(item.category) === category
        && normalizeMenuValue(item.name) === normalizeMenuValue(productSelect.value)
        && normalizeMenuValue(item.brand) === normalizeMenuValue(selectedBrand)
    );
}

function updateProductBrandOptions(preferredBrand = '', preferredItemId = '') {
    const productSelect = document.getElementById('selection-product');
    const brandSelect = document.getElementById('selection-brand');
    if (!productSelect || !brandSelect) return;

    const category = productSelect.dataset.category || '';
    const variants = (getFromStorage('menuItems') || []).filter(item =>
        normalizeMenuValue(item.category) === category
        && normalizeMenuValue(item.name) === normalizeMenuValue(productSelect.value)
    );
    const brandOptions = new Map();
    variants.forEach(item => {
        const brand = String(item.brand || '').trim();
        const key = brand ? normalizeMenuValue(brand) : '__no_brand__';
        if (!brandOptions.has(key)) brandOptions.set(key, brand || '__no_brand__');
    });
    const brands = [...brandOptions.values()];
    brandSelect.replaceChildren(...brands.map(brand => {
        const option = document.createElement('option');
        option.value = brand;
        option.textContent = brand === '__no_brand__' ? 'No brand set' : brand;
        return option;
    }));
    const preferredItem = variants.find(item => item.id === preferredItemId);
    const preferredValue = preferredItem ? String(preferredItem.brand || '').trim() || '__no_brand__' : preferredBrand;
    brandSelect.value = brands.find(brand =>
        brand === '__no_brand__'
            ? preferredValue === '__no_brand__'
            : normalizeMenuValue(brand) === normalizeMenuValue(preferredValue)
    ) || brands[0] || '';
    updateProductSizeOptions(preferredItemId);
}

function updateProductSizeOptions(preferredItemId = '') {
    const packSizeSelect = document.getElementById('selection-pack-size');
    if (!packSizeSelect) return;

    const variants = getSelectedProductVariants();
    packSizeSelect.replaceChildren(...variants.map(item => {
        const option = document.createElement('option');
        const stockLabel = typeof item.stock === 'number' ? `${item.stock} available` : 'stock not tracked';
        option.value = item.id;
        option.textContent = `${getItemPackSize(item)} - ${stockLabel}`;
        return option;
    }));
    packSizeSelect.value = variants.some(item => item.id === preferredItemId)
        ? preferredItemId
        : (variants[0] ? variants[0].id : '');
    updateProductSelectionDetails();
}

function getSelectedProductItem() {
    const packSizeSelect = document.getElementById('selection-pack-size');
    return (getFromStorage('menuItems') || []).find(item => item.id === packSizeSelect?.value) || null;
}

function updateProductSelectionDetails() {
    const priceElement = document.getElementById('selection-price');
    const availabilityElement = document.getElementById('selection-availability');
    const packCountInput = document.getElementById('selection-pack-count');
    const submitButton = document.querySelector('#product-selection-form button[type="submit"]');
    const item = getSelectedProductItem();
    if (!item) {
        if (priceElement) priceElement.textContent = 'No sizes configured for this product and brand.';
        if (availabilityElement) availabilityElement.textContent = '';
        if (packCountInput) packCountInput.removeAttribute('max');
        if (submitButton) submitButton.disabled = true;
        return;
    }

    if (priceElement) {
        priceElement.textContent = `Price per ${getItemPackSize(item)} pack: ${formatCurrency(getItemPrice(item, 'retail'))}`;
    }

    if (typeof item.stock === 'number') {
        const inCart = (getFromStorage('cart') || [])
            .filter(cartItem => cartItem.itemId === item.id)
            .reduce((sum, cartItem) => sum + cartItem.quantity, 0);
        const available = Math.max(0, item.stock - inCart);
        if (availabilityElement) {
            availabilityElement.textContent = available > 0
                ? `Available quantity: ${available} packs`
                : 'Out of stock';
        }
        if (packCountInput) {
            packCountInput.max = String(available);
            if (available > 0 && Number(packCountInput.value) > available) {
                packCountInput.value = String(available);
            }
        }
        if (submitButton) submitButton.disabled = available <= 0;
    } else {
        if (availabilityElement) availabilityElement.textContent = 'Stock availability not tracked';
        if (packCountInput) packCountInput.removeAttribute('max');
        if (submitButton) submitButton.disabled = false;
    }
}

function addMenuItemToCart(item, packSize, quantity, brand = item.brand || '', saleType = 'retail') {
    const cart = getFromStorage('cart') || [];
    if (typeof item.stock === 'number') {
        const inCart = cart
            .filter(cartItem => cartItem.itemId === item.id)
            .reduce((sum, cartItem) => sum + cartItem.quantity, 0);
        if (inCart + quantity > item.stock) {
            alert('Selected quantity exceeds available stock.');
            return false;
        }
    }

    const existingItem = cart.find(cartItem =>
        cartItem.itemId === item.id && (cartItem.packSize || '') === packSize
        && (cartItem.brand || '') === brand && (cartItem.saleType || 'retail') === saleType
    );
    if (existingItem) {
        existingItem.quantity += quantity;
        existingItem.name = getCartItemDisplayName(item, packSize, brand);
        existingItem.price = getItemPrice(item, saleType);
        existingItem.saleType = saleType;
    } else {
        cart.push({
            itemId: item.id,
            name: getCartItemDisplayName(item, packSize, brand),
            price: getItemPrice(item, saleType),
            quantity,
            ...(packSize ? { packSize } : {}),
            ...(brand ? { brand } : {}),
            saleType
        });
    }
    
    saveToStorage('cart', cart);
    updateCartCount();
    loadMenu();
    showNotification(`${getCartItemDisplayName(item, packSize, brand)} added to cart!`);
    return true;
}

function submitProductSelection(event) {
    event.preventDefault();
    const packCountInput = document.getElementById('selection-pack-count');
    const dialog = document.getElementById('product-selection-dialog');
    if (!packCountInput || !dialog) return;

    const item = getSelectedProductItem();
    const quantity = Number(packCountInput.value);
    if (!item || !Number.isInteger(quantity) || quantity < 1) {
        alert('Please select a product, brand, pack size, and valid number of packs.');
        return;
    }

    const cartBefore = getFromStorage('cart') || [];
    const alreadyInCart = cartBefore
        .filter(cartItem => cartItem.itemId === item.id)
        .reduce((sum, cartItem) => sum + cartItem.quantity, 0);
    if (typeof item.stock === 'number' && alreadyInCart + quantity > item.stock) {
        alert('Selected quantity exceeds available stock.');
        return;
    }

    if (addMenuItemToCart(item, getItemPackSize(item), quantity, item.brand || '')) dialog.close();
}

function updateMenuQuantity(itemId, change) {
    const cart = getFromStorage('cart') || [];
    const menuItems = getFromStorage('menuItems') || [];
    const menuItem = menuItems.find(item => item.id === itemId);

    if (!menuItem) return;
    if (change > 0) {
        addToCart(itemId);
        return;
    }

    const item = [...cart].reverse().find(cartItem => cartItem.itemId === itemId);
    if (!item) return;
    item.quantity += change;

    if (item.quantity <= 0) {
        cart.splice(cart.indexOf(item), 1);
        saveToStorage('cart', cart);
        showNotification('Item removed from cart');
    } else {
        saveToStorage('cart', cart);
        showNotification(`Quantity updated to ${item.quantity}`);
    }

    updateCartCount();
    loadMenu();
}

function updateProductMenuQuantity(itemId, change) {
    const menuItems = getFromStorage('menuItems') || [];
    const product = menuItems.find(item => item.id === itemId);
    if (!product) return;

    if (change > 0) {
        openProductSelection(product);
        return;
    }

    const productItemIds = new Set(menuItems
        .filter(item =>
            String(item.category || '').toLowerCase() === String(product.category || '').toLowerCase()
            && String(item.name || '').trim().toLowerCase() === String(product.name || '').trim().toLowerCase()
        )
        .map(item => item.id));
    const cart = getFromStorage('cart') || [];
    const cartItem = [...cart].reverse().find(item => productItemIds.has(item.itemId));
    if (!cartItem) return;

    cartItem.quantity += change;
    if (cartItem.quantity <= 0) {
        cart.splice(cart.indexOf(cartItem), 1);
        showNotification('Item removed from cart');
    } else {
        showNotification(`Quantity updated to ${cartItem.quantity}`);
    }
    saveToStorage('cart', cart);
    updateCartCount();
    loadMenu();
}

const CATEGORY_PAGE_DETAILS = {
    dairy: {
        label: 'Dairy',
        description: 'Choose a dairy product by brand and pack size, then add the quantity you need to your cart.'
    },
    bakery: {
        label: 'Bakery',
        description: 'Browse bakery products by brand and pack size, then add the quantity you need to your cart.'
    },
    grocery: {
        label: 'Grocery',
        description: 'Browse grocery products by brand and pack size, then add the quantity you need to your cart.'
    }
};

function initializeCategoryPage() {
    const menuContainer = document.getElementById('menu-container');
    if (!menuContainer || !menuContainer.hasAttribute('data-category-page')) return true;

    const category = normalizeMenuValue(new URLSearchParams(window.location.search).get('category'));
    const details = CATEGORY_PAGE_DETAILS[category];
    if (!details) {
        window.location.replace('index.html');
        return false;
    }

    menuContainer.dataset.category = category;
    document.title = `${details.label} - K.A.N EGG MART`;
    document.getElementById('category-page-title').textContent = `Shop ${details.label}`;
    document.getElementById('category-page-description').textContent = details.description;
    document.getElementById('category-products-title').textContent = `${details.label} Products`;
    return true;
}

// Update cart count and total in header
function updateCartCount() {
    const cart = getFromStorage('cart') || [];
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Update cart count
    const cartCountElements = document.querySelectorAll('.cart-count');
    cartCountElements.forEach(el => {
        el.textContent = totalItems;
        el.style.display = totalItems > 0 ? 'inline-flex' : 'none';
    });
    
    // Update cart total
    const cartTotalElements = document.querySelectorAll('.cart-total');
    cartTotalElements.forEach(el => {
        el.textContent = formatCurrency(totalAmount);
        el.style.display = totalAmount > 0 ? 'inline-block' : 'none';
    });
}

// Show notification
function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Hide and remove after 2 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 2000);
}

// Initialize menu page
document.addEventListener('DOMContentLoaded', function() {
    initializeDefaultData();
    if (!initializeCategoryPage()) return;
    const productSelect = document.getElementById('selection-product');
    const brandSelect = document.getElementById('selection-brand');
    const packSizeSelect = document.getElementById('selection-pack-size');
    const form = document.getElementById('product-selection-form');
    const dialog = document.getElementById('product-selection-dialog');
    if (productSelect) productSelect.addEventListener('change', () => updateProductBrandOptions());
    if (brandSelect) brandSelect.addEventListener('change', () => updateProductSizeOptions());
    if (packSizeSelect) packSizeSelect.addEventListener('change', updateProductSelectionDetails);
    if (form) form.addEventListener('submit', submitProductSelection);
    const cancelButton = document.getElementById('cancel-product-selection');
    if (cancelButton && dialog) cancelButton.addEventListener('click', () => dialog.close());
    loadMenu();
    updateCartCount();
});

