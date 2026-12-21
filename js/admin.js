// Admin menu management (CRUD operations)

let editingItemId = null;

const DEFAULT_PRODUCT_BRANDS = {
    dairy: ['Aavin', 'Arokya'],
    bakery: ['Hot Breads', 'A2B'],
    grocery: ['Aachi', 'Sakthi', 'Idhayam', 'GRB', 'Anil']
};

function seedDefaultProductBrands() {
    const storedBrands = getFromStorage('productBrands');
    const savedByCategory = storedBrands && typeof storedBrands === 'object' && !Array.isArray(storedBrands)
        ? storedBrands
        : {};
    let changed = savedByCategory !== storedBrands;

    Object.entries(DEFAULT_PRODUCT_BRANDS).forEach(([category, defaults]) => {
        const existing = Array.isArray(savedByCategory[category]) ? [...savedByCategory[category]] : [];
        const seen = new Set(existing.map(brand => String(brand || '').trim().toLowerCase()).filter(Boolean));
        const merged = [...existing];
        defaults.forEach(brand => {
            if (!seen.has(brand.toLowerCase())) {
                merged.push(brand);
                seen.add(brand.toLowerCase());
            }
        });
        if (!Array.isArray(savedByCategory[category]) || merged.length !== existing.length) {
            savedByCategory[category] = merged;
            changed = true;
        }
    });

    return !changed || saveToStorage('productBrands', savedByCategory);
}

// Load menu items for admin
function loadMenuItems() {
    const menuItems = getFromStorage('menuItems') || [];
    const itemsContainer = document.getElementById('menu-items-list');
    
    if (!itemsContainer) return;
    
    if (menuItems.length === 0) {
        itemsContainer.innerHTML = '<p class="no-items">No menu items. Add your first item below.</p>';
        return;
    }
    
    itemsContainer.innerHTML = menuItems.map(item => `
        <div class="admin-item-card">
            <div class="admin-item-image">
                <img src="${item.image}" alt="${item.name}" loading="lazy" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22100%22 height=%22100%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2212%22 dy=%2210.5%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22%3E${encodeURIComponent(item.name)}%3C/text%3E%3C/svg%3E'">
            </div>
            <div class="admin-item-details">
                <h3>${item.name}</h3>
                ${getDietTypeBadge(item.dietType)}
                ${item.brand ? `<p><strong>Brand:</strong> ${escapeHtml(item.brand)}</p>` : ''}
                ${isBrandRequiredForCategory(item.category) ? `<p><strong>Pack size:</strong> ${escapeHtml(getItemPackSize(item))}</p>` : ''}
                ${isBrandRequiredForCategory(item.category) ? `<p><strong>MRP:</strong> ${formatCurrency(item.mrp ?? item.price)}</p>` : ''}
                <div class="price-edit-container">
                    <label style="font-size: 12px; color: #666; margin-bottom: 5px; display: block;">Retail price:</label>
                    <div class="price-input-group">
                        <span class="currency-symbol">₹</span>
                        <input type="number" 
                               class="quick-price-input" 
                               value="${item.price}" 
                               min="0" 
                               step="0.01"
                               data-item-id="${item.id}"
                               onchange="updateItemPrice('${item.id}', this.value)"
                               style="width: 100px; padding: 8px 10px; border: 2px solid #e2e8f0; border-radius: 8px; font-size: 16px; font-weight: 600;">
                    </div>
                </div>
                <div class="price-edit-container">
                    <label style="font-size: 12px; color: #666; margin-bottom: 5px; display: block;">Wholesale price:</label>
                    <div class="price-input-group">
                        <span class="currency-symbol">₹</span>
                        <input type="number"
                               class="quick-price-input"
                               value="${item.wholesalePrice ?? item.price}"
                               min="0"
                               step="0.01"
                               onchange="updateItemWholesalePrice('${item.id}', this.value)"
                               style="width: 100px; padding: 8px 10px; border: 2px solid #e2e8f0; border-radius: 8px; font-size: 16px; font-weight: 600;">
                    </div>
                </div>
                <p style="margin-top: 8px; font-size: 13px; color: #666;">Category: ${item.category || 'N/A'}</p>
                <div style="margin-top:8px;">
                    <label style="font-size:12px; color:#666; display:block; margin-bottom:6px;">${isBrandRequiredForCategory(item.category) ? 'Available stock (packs)' : 'Stock (units)'}</label>
                    <input type="number" min="0" value="${item.stock || 0}" style="width:100px; padding:8px; border-radius:8px; border:1px solid #e2e8f0;" onchange="updateItemStock('${item.id}', this.value)">
                    <div style="font-size:12px; color:#888; margin-top:6px;">Last updated: ${item.stockDate || 'N/A'}</div>
                </div>
            </div>
            <div class="admin-item-actions">
                <button class="btn-edit" onclick="editMenuItem('${item.id}')">Edit Full</button>
                ${item.brand && isBrandRequiredForCategory(item.category) ? `<button class="btn-delete" onclick="removeProductBrand('${item.id}')">Remove Brand</button>` : ''}
                <button class="btn-delete" onclick="deleteMenuItem('${item.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

// Update stock value for an item (owner action)
function updateItemStock(itemId, newStock) {
    const stockVal = Number(newStock);
    if (!Number.isInteger(stockVal) || stockVal < 0) {
        alert('Please enter a valid stock number');
        loadMenuItems();
        return;
    }
    const menuItems = getFromStorage('menuItems') || [];
    const idx = menuItems.findIndex(i => i.id === itemId);
    if (idx === -1) return;
    menuItems[idx].stock = stockVal;
    menuItems[idx].stockDate = getCurrentDate();
    saveToStorage('menuItems', menuItems);
    showNotification('Stock updated');
    loadMenuItems();
}

// Add new menu item
function addMenuItem(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    const name = formData.get('name')?.trim();
    const price = parseFloat(formData.get('price'));
    let mrp = parseFloat(formData.get('mrp'));
    const dietType = formData.get('diet-type')?.trim() || '';
    const selectedBrand = formData.get('brand')?.trim() || '';
    let brand = selectedBrand === '__new_brand__'
        ? formData.get('new-brand')?.trim() || ''
        : selectedBrand;
    const wholesalePriceValue = formData.get('wholesale-price');
    const wholesalePrice = wholesalePriceValue === '' ? price : parseFloat(wholesalePriceValue);
    const category = formData.get('category')?.trim() || 'other';
    const selectedPackSize = formData.get('pack-size')?.trim() || '';
    const customPackSize = formData.get('custom-pack-size')?.trim() || '';
    const packSize = isBrandRequiredForCategory(category)
        ? (selectedPackSize === 'custom' ? customPackSize : selectedPackSize)
        : '';
    const stock = Number(formData.get('stock'));
    const imageInput = form.querySelector('#item-image');
    
    // Validation
    if (!name || name.length === 0) {
        alert('Please enter item name');
        return;
    }
    
    if (!price || price <= 0 || isNaN(price)) {
        alert('Please enter a valid retail selling price');
        return;
    }

    if (dietType !== 'veg' && dietType !== 'nonveg') {
        alert('Please select whether this product is Vegetarian or Non-Vegetarian.');
        return;
    }

    if (isBrandRequiredForCategory(category) && !brand) {
        alert('Please enter or select a brand for this category');
        return;
    }

    if (isBrandRequiredForCategory(category)) {
        if (!packSize) {
            alert('Please select or enter a pack size for this product');
            return;
        }
        if (!mrp || mrp <= 0 || isNaN(mrp)) {
            alert('Please enter a valid MRP');
            return;
        }
        if (price > mrp) {
            alert('Retail selling price cannot be higher than MRP');
            return;
        }
    } else {
        mrp = price;
    }

    if (isNaN(wholesalePrice) || wholesalePrice < 0) {
        alert('Please enter a valid wholesale price');
        return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
        alert('Please enter a whole number for available stock');
        return;
    }

    if (isBrandRequiredForCategory(category)) {
        const normalized = value => String(value || '').trim().toLowerCase();
        const duplicate = (getFromStorage('menuItems') || []).some(item =>
            item.id !== editingItemId
            && normalized(item.category) === normalized(category)
            && normalized(item.name) === normalized(name)
            && normalized(item.brand) === normalized(brand)
            && normalized(item.packSize || 'standard') === normalized(packSize)
        );
        if (duplicate) {
            alert('This product, brand, and pack size already exists. Edit the existing entry instead.');
            return;
        }
    }
    
    // Handle image
    let imageUrl = formData.get('image-url')?.trim();
    
    if (imageInput && imageInput.files && imageInput.files[0]) {
        // Convert image to base64
        const file = imageInput.files[0];
        const reader = new FileReader();
        
        reader.onload = function(e) {
            imageUrl = e.target.result;
            saveMenuItem(name, brand, dietType, mrp, price, wholesalePrice, category, imageUrl, packSize, stock);
        };
        
        reader.readAsDataURL(file);
    } else {
        // Use URL or default image
        if (!imageUrl) {
            imageUrl = 'images/default-item.jpg';
        }
        saveMenuItem(name, brand, dietType, mrp, price, wholesalePrice, category, imageUrl, packSize, stock);
    }
}

// Save menu item (add or update)
function saveMenuItem(name, brand, dietType, mrp, price, wholesalePrice, category, imageUrl, packSize, stock) {
    const menuItems = getFromStorage('menuItems') || [];
    
    if (editingItemId) {
        // Update existing item
        const itemIndex = menuItems.findIndex(i => i.id === editingItemId);
        if (itemIndex !== -1) {
            const stockDate = Number(menuItems[itemIndex].stock) === stock
                ? menuItems[itemIndex].stockDate
                : getCurrentDate();
            menuItems[itemIndex] = ensureStockFieldsOnSave({
                ...menuItems[itemIndex],
                name,
                brand,
                dietType,
                mrp,
                price,
                wholesalePrice,
                category,
                image: imageUrl,
                packSize,
                stock,
                stockDate
            });
            saveToStorage('menuItems', menuItems);
        }
        editingItemId = null;
    } else {
        // Add new item
        const newItem = {
            id: generateId(),
            name,
            brand,
            dietType,
            mrp,
            price,
            wholesalePrice,
            category,
            image: imageUrl,
            packSize,
            stock,
            stockDate: getCurrentDate()
        };
        menuItems.push(ensureStockFieldsOnSave(newItem));
        saveToStorage('menuItems', menuItems);
    }
    
    const brandSaved = !brand || saveProductBrand(String(category).toLowerCase(), brand);
    if (brand && !brandSaved) {
        alert('Product was saved, but the brand could not be added to the saved brand list. Check browser storage and try again.');
    } else {
        showNotification(brand ? 'Product and brand saved for future entries' : 'Product saved');
    }

    // Reset form
    resetForm(true);
    syncCartPricesForMode();
    loadMenuItems();
}

// Edit menu item
function editMenuItem(itemId) {
    const menuItems = getFromStorage('menuItems') || [];
    const item = menuItems.find(i => i.id === itemId);
    
    if (!item) {
        alert('Item not found');
        return;
    }
    
    editingItemId = itemId;
    
    // Populate form
    document.getElementById('item-name').value = item.name;
    document.getElementById('item-mrp').value = item.mrp ?? item.price;
    document.getElementById('item-price').value = item.price;
    document.getElementById('item-wholesale-price').value = item.wholesalePrice ?? item.price;
    document.getElementById('item-category').value = item.category || 'other';
    document.getElementById('item-diet-type').value = item.dietType || '';
    document.getElementById('item-stock').value = item.stock ?? 0;
    document.getElementById('image-url').value = item.image.startsWith('data:') ? '' : item.image;
    document.getElementById('item-mrp').dataset.manual = 'false';
    document.getElementById('item-price').dataset.manual = Number(item.price) !== Number(item.mrp ?? item.price) ? 'true' : 'false';
    updateProductCategoryFields();
    const brandSelect = document.getElementById('item-brand');
    if (brandSelect) {
        brandSelect.value = item.brand || '';
        syncBrandSelection();
    }
    const packSizeSelect = document.getElementById('item-pack-size');
    const customPackSizeInput = document.getElementById('item-custom-pack-size');
    const packSize = item.packSize || 'standard';
    if (packSizeSelect) {
        const hasOption = [...packSizeSelect.options].some(option => option.value === packSize);
        packSizeSelect.value = hasOption ? packSize : 'custom';
        if (!hasOption && customPackSizeInput) customPackSizeInput.value = packSize;
    }
    syncPackSizeFields();
    
    // Change form button text
    const submitBtn = document.querySelector('#menu-form button[type="submit"]');
    if (submitBtn) {
        submitBtn.textContent = 'Update Item';
    }
    
    // Scroll to form
    document.getElementById('menu-form').scrollIntoView({ behavior: 'smooth' });
}

// Quick price update
function updateItemPrice(itemId, newPrice) {
    const price = parseFloat(newPrice);
    
    if (isNaN(price) || price < 0) {
        alert('Please enter a valid price');
        loadMenuItems(); // Reload to reset input
        return;
    }
    
    const menuItems = getFromStorage('menuItems') || [];
    const itemIndex = menuItems.findIndex(i => i.id === itemId);
    
    if (itemIndex !== -1) {
        const item = menuItems[itemIndex];
        const mrp = Number(item.mrp ?? item.price);
        if (isBrandRequiredForCategory(item.category) && price > mrp) {
            alert('Retail selling price cannot be higher than MRP');
            loadMenuItems();
            return;
        }
        menuItems[itemIndex].price = price;
        saveToStorage('menuItems', menuItems);
        syncCartPricesForMode();
        updateCartCount();
        showNotification(`Price updated to ${formatCurrency(price)}`);
        loadMenuItems();
    }
}

function updateItemWholesalePrice(itemId, newPrice) {
    const price = parseFloat(newPrice);
    if (isNaN(price) || price < 0) {
        alert('Please enter a valid wholesale price');
        loadMenuItems();
        return;
    }

    const menuItems = getFromStorage('menuItems') || [];
    const itemIndex = menuItems.findIndex(item => item.id === itemId);
    if (itemIndex === -1) return;

    menuItems[itemIndex].wholesalePrice = price;
    saveToStorage('menuItems', menuItems);
    syncCartPricesForMode();
    updateCartCount();
    showNotification(`Wholesale price updated to ${formatCurrency(price)}`);
    loadMenuItems();
}

// Delete menu item
function deleteMenuItem(itemId) {
    if (!confirm('Are you sure you want to delete this item?')) {
        return;
    }
    
    const menuItems = getFromStorage('menuItems') || [];
    const filteredItems = menuItems.filter(i => i.id !== itemId);
    
    saveToStorage('menuItems', filteredItems);
    loadMenuItems();
    showNotification('Item deleted successfully');
    
    // Also remove from cart if present
    const cart = getFromStorage('cart') || [];
    const filteredCart = cart.filter(c => c.itemId !== itemId);
    saveToStorage('cart', filteredCart);
}

function removeProductBrand(itemId) {
    const menuItems = getFromStorage('menuItems') || [];
    const item = menuItems.find(menuItem => menuItem.id === itemId);
    if (!item || !item.brand) return;

    const normalized = value => String(value || '').trim().toLowerCase();
    const removedItems = menuItems.filter(menuItem =>
        normalized(menuItem.category) === normalized(item.category)
        && normalized(menuItem.name) === normalized(item.name)
        && normalized(menuItem.brand) === normalized(item.brand)
    );
    if (!confirm(`Remove ${item.brand} from ${item.name} and delete all of its pack sizes and stock?`)) return;

    const removedIds = new Set(removedItems.map(menuItem => menuItem.id));
    saveToStorage('menuItems', menuItems.filter(menuItem => !removedIds.has(menuItem.id)));
    const cart = getFromStorage('cart') || [];
    saveToStorage('cart', cart.filter(cartItem => !removedIds.has(cartItem.itemId)));
    updateCartCount();
    loadMenuItems();
    updateBrandOptions();
    showNotification('Brand removed from this product');
}

// When saving/updating menu item, ensure stock fields are preserved or defaulted
function ensureStockFieldsOnSave(item) {
    if (typeof item.stock === 'undefined') item.stock = 0;
    if (!item.stockDate) item.stockDate = getCurrentDate();
    return item;
}

// Reset form
function resetForm(preserveCategory = false) {
    const form = document.getElementById('menu-form');
    if (form) {
        const categoryInput = document.getElementById('item-category');
        const category = preserveCategory && categoryInput ? categoryInput.value : '';
        form.reset();
        if (preserveCategory && categoryInput) categoryInput.value = category;
        editingItemId = null;
        document.getElementById('item-mrp').dataset.manual = 'false';
        document.getElementById('item-price').dataset.manual = 'false';
        updateProductCategoryFields();
        
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.textContent = 'Add Item';
        }
        
        const imageInput = form.querySelector('#item-image');
        if (imageInput) {
            imageInput.value = '';
        }
    }
}

function isBrandRequiredForCategory(category) {
    return ['bakery', 'grocery', 'dairy'].includes(category);
}

function updateProductCategoryFields() {
    const category = document.getElementById('item-category')?.value || 'other';
    const brandSelect = document.getElementById('item-brand');
    const mrpInput = document.getElementById('item-mrp');
    const brandGroup = document.getElementById('brand-group');
    const mrpGroup = document.getElementById('mrp-group');
    const packSizeGroup = document.getElementById('pack-size-group');
    const packSizeSelect = document.getElementById('item-pack-size');
    const newBrandInput = document.getElementById('item-new-brand');
    const brandHint = document.getElementById('brand-hint');
    const categoryUsesBrandAndMrp = isBrandRequiredForCategory(category);
    if (brandGroup) brandGroup.hidden = false;
    if (mrpGroup) mrpGroup.hidden = !categoryUsesBrandAndMrp;
    if (packSizeGroup) packSizeGroup.hidden = !categoryUsesBrandAndMrp;
    if (packSizeSelect) {
        packSizeSelect.required = categoryUsesBrandAndMrp;
        if (!categoryUsesBrandAndMrp) packSizeSelect.value = '';
    }
    if (brandSelect) brandSelect.required = categoryUsesBrandAndMrp;
    if (mrpInput) mrpInput.required = categoryUsesBrandAndMrp;
    if (brandHint) {
        brandHint.textContent = categoryUsesBrandAndMrp
            ? 'Required for this category. Select a saved brand or add a new one. Add each size as a separate entry.'
            : 'Optional for this category. Saved brands remain available for future entries.';
    }
    syncPackSizeFields();
    updateBrandOptions(category);
    if (newBrandInput) newBrandInput.required = false;
    syncBrandSelection();
}

function syncPackSizeFields() {
    const category = document.getElementById('item-category')?.value || 'other';
    const packSizeSelect = document.getElementById('item-pack-size');
    const customPackSizeGroup = document.getElementById('custom-pack-size-group');
    const customPackSizeInput = document.getElementById('item-custom-pack-size');
    if (!packSizeSelect || !customPackSizeGroup || !customPackSizeInput) return;
    const isCustomSize = isBrandRequiredForCategory(category) && packSizeSelect.value === 'custom';
    customPackSizeGroup.hidden = !isCustomSize;
    customPackSizeInput.required = isCustomSize;
}

function getSavedBrands(category) {
    const savedByCategory = getFromStorage('productBrands') || {};
    const savedBrands = Array.isArray(savedByCategory[category]) ? savedByCategory[category] : [];
    const defaultBrands = DEFAULT_PRODUCT_BRANDS[category] || [];
    const menuBrands = (getFromStorage('menuItems') || [])
        .filter(item => String(item.category || '').toLowerCase() === category && item.brand)
        .map(item => item.brand.trim());
    const brandsByKey = new Map();
    [...savedBrands, ...menuBrands, ...defaultBrands].forEach(brand => {
        const value = String(brand || '').trim();
        if (value && !brandsByKey.has(value.toLowerCase())) brandsByKey.set(value.toLowerCase(), value);
    });
    return [...brandsByKey.values()].sort((a, b) => a.localeCompare(b));
}

function updateBrandOptions(category = document.getElementById('item-category')?.value || 'other', preferredBrand = '') {
    const brandSelect = document.getElementById('item-brand');
    if (!brandSelect) return;
    const selectedBrand = preferredBrand || brandSelect.value;
    const brands = getSavedBrands(category);
    brandSelect.replaceChildren(
        new Option('Select a saved brand', ''),
        ...brands.map(brand => {
        const option = document.createElement('option');
        option.value = brand;
        return option;
        }),
        new Option('Add a new brand...', '__new_brand__')
    );
    brandSelect.value = brands.find(brand => brand.toLowerCase() === selectedBrand.toLowerCase())
        || (selectedBrand === '__new_brand__' ? '__new_brand__' : '');
    syncBrandSelection();
}

function syncBrandSelection() {
    const brandSelect = document.getElementById('item-brand');
    const newBrandGroup = document.getElementById('new-brand-group');
    const newBrandInput = document.getElementById('item-new-brand');
    if (!brandSelect || !newBrandGroup || !newBrandInput) return;
    const addingNewBrand = brandSelect.value === '__new_brand__';
    newBrandGroup.hidden = !addingNewBrand;
    newBrandInput.required = addingNewBrand;
}

function saveProductBrand(category, brand) {
    const savedByCategory = getFromStorage('productBrands') || {};
    const brands = Array.isArray(savedByCategory[category]) ? savedByCategory[category] : [];
    if (brands.some(savedBrand => String(savedBrand).trim().toLowerCase() === brand.toLowerCase())) return true;
    savedByCategory[category] = [...brands, brand];
    return saveToStorage('productBrands', savedByCategory);
}

function saveNewProductBrand() {
    const category = document.getElementById('item-category')?.value || 'other';
    const brandInput = document.getElementById('item-new-brand');
    const brand = brandInput?.value.trim() || '';
    if (!brandInput || !brand) {
        alert('Enter a brand name before saving it.');
        brandInput?.focus();
        return;
    }

    const existingBrand = getSavedBrands(category).find(
        savedBrand => savedBrand.toLowerCase() === brand.toLowerCase()
    );
    const brandToSave = existingBrand || brand;
    if (!saveProductBrand(category, brandToSave)) {
        alert('Unable to save the brand. Check browser storage and try again.');
        return;
    }

    updateBrandOptions(category, brandToSave);
    brandInput.value = '';
    showNotification(existingBrand
        ? 'Brand already exists and is selected'
        : 'Brand saved in the dropdown for future use');
}

function syncRetailPriceFromMrp() {
    const mrpInput = document.getElementById('item-mrp');
    const priceInput = document.getElementById('item-price');
    if (!mrpInput || !priceInput) return;
    mrpInput.dataset.manual = 'true';
    if (priceInput.dataset.manual !== 'true') priceInput.value = mrpInput.value;
}

function markRetailPriceManual() {
    const mrpInput = document.getElementById('item-mrp');
    const priceInput = document.getElementById('item-price');
    if (!priceInput || !mrpInput) return;
    priceInput.dataset.manual = priceInput.value === '' ? 'false' : 'true';
    if (mrpInput.dataset.manual !== 'true') mrpInput.value = priceInput.value;
}

// Manage UPI ID
function saveUPIId() {
    const upiInput = document.getElementById('upi-id-input');
    if (!upiInput) return;
    
    const upiId = upiInput.value.trim();
    if (!upiId) {
        alert('Please enter UPI ID');
        return;
    }
    
    saveToStorage('upiId', upiId);
    showNotification('UPI ID saved successfully');
}

// Load UPI ID
function loadUPIId() {
    const upiId = getFromStorage('upiId') || 'your-upi-id@paytm';
    const upiInput = document.getElementById('upi-id-input');
    if (upiInput) {
        upiInput.value = upiId;
    }
    
    // Load QR code if exists
    loadQRCodePreview();
}

// Handle QR code upload
function handleQRCodeUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        alert('Please upload an image file');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const qrCodeData = e.target.result;
        saveToStorage('staticQRCode', qrCodeData);
        showQRCodePreview(qrCodeData);
        showNotification('QR Code uploaded successfully');
    };
    
    reader.readAsDataURL(file);
}

// Show QR code preview
function showQRCodePreview(imageData) {
    const previewDiv = document.getElementById('qr-code-preview');
    const previewImg = document.getElementById('qr-code-preview-img');
    
    if (previewDiv && previewImg) {
        previewImg.src = imageData;
        previewDiv.style.display = 'block';
    }
}

// Load QR code preview
function loadQRCodePreview() {
    const qrCodeData = getFromStorage('staticQRCode');
    if (qrCodeData) {
        showQRCodePreview(qrCodeData);
    }
}

// Remove QR code
function removeQRCode() {
    if (confirm('Are you sure you want to remove the static QR code?')) {
        localStorage.removeItem('staticQRCode');
        const previewDiv = document.getElementById('qr-code-preview');
        const uploadInput = document.getElementById('qr-code-upload');
        
        if (previewDiv) previewDiv.style.display = 'none';
        if (uploadInput) uploadInput.value = '';
        
        showNotification('QR Code removed');
    }
}

// Initialize admin page
document.addEventListener('DOMContentLoaded', function() {
    initializeDefaultData();
    if (!seedDefaultProductBrands()) {
        alert('Starter brands could not be saved. Check browser storage and try again.');
    }
    loadMenuItems();
    loadUPIId();
    updateProductCategoryFields();
    
    const form = document.getElementById('menu-form');
    if (form) {
        form.addEventListener('submit', addMenuItem);
    }
    const categoryInput = document.getElementById('item-category');
    if (categoryInput) categoryInput.addEventListener('change', updateProductCategoryFields);
    const brandInput = document.getElementById('item-brand');
    if (brandInput) brandInput.addEventListener('change', syncBrandSelection);
    const packSizeInput = document.getElementById('item-pack-size');
    if (packSizeInput) packSizeInput.addEventListener('change', syncPackSizeFields);
});

