# K.A.N EGG MART - Egg Shop Website

A simple, modern website for managing an egg shop with menu management, cart functionality, billing, QR code payments, and sales reporting.

## Features

- **Menu Display**: Browse available items with images
- **Shopping Cart**: Add items to cart, adjust quantities, and manage items
- **Billing**: Automatic bill calculation with print functionality
- **Retail and Wholesale Sales**: Select a sales mode, maintain separate wholesale prices, and create mode-labeled bills
- **QR Code Payment**: Generate UPI QR codes for payments
- **Menu Management**: Full CRUD operations for menu items (Add, Edit, Delete)
- **Branded Products and MRP Pricing**: Maintain reusable brand lists for Bakery, Grocery, and Dairy products; retail price defaults to MRP and wholesale price remains separately editable
- **Sales Reports**: Monthly sales reports with statistics and CSV export
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Setup Instructions

1. **Open the Website**
   - Simply open `index.html` in a web browser
   - No server setup required - works with file:// protocol

2. **Initial Setup**
   - Go to "Manage Menu" page
   - Configure your UPI ID in the Payment Settings section
   - Add product images to the `images/` folder or use image URLs

3. **Adding Product Images**
   - Place product images in the `images/` folder
   - Recommended image names:
     - `white-eggs.jpg`
     - `country-eggs.jpg`
     - `quail-eggs.jpg`
     - `milk.jpg`
     - `oil.jpg`
     - `bread.jpg`
     - `biscuit.jpg`
   - Or use image URLs when adding items through the admin panel

## Default Menu Items

The application comes pre-loaded with:
- White Eggs (₹50)
- Country Eggs (₹60)
- Quail Eggs (₹80)
- Milk (₹30)
- Refined Oil (₹120)
- Bread (₹25)
- Biscuit (₹20)

## How to Use

### For Customers:
1. On the Menu page, choose Retail or Wholesale before adding products; the cart updates to the selected prices
2. Enter a quantity on the Menu page before adding an item; Bakery, Grocery, and Dairy quantities are entered after selecting the product, brand, and pack size
3. Go to Cart page to review items
4. Adjust quantities or remove items
5. Click "Pay Now" to see QR code
6. Scan QR code with UPI app to pay
7. Click "Payment Done" after payment
8. Use "Print Bill" to print receipt

### For Admin:
1. **Manage Menu**: Add, edit, or delete menu items
2. **Set Products and Prices**: Select a saved brand or add a new one for Bakery, Grocery, and Dairy products. Saved brands remain available for future entries. Retail price defaults to MRP and can be edited; wholesale price is separate.
3. **Set UPI ID**: Configure your UPI ID for payments
4. **View Sales**: Check monthly sales reports and filter by retail or wholesale
5. **Export Data**: Export sales data to CSV

## File Structure

```
K.A.N EGG MART/
├── index.html              # Home page with menu
├── cart.html               # Cart and billing page
├── admin.html              # Menu management
├── sales-report.html       # Sales reports
├── css/
│   └── style.css           # Main stylesheet
├── js/
│   ├── utils.js            # Utility functions
│   ├── menu.js             # Menu display logic
│   ├── cart.js             # Cart management
│   ├── admin.js            # Admin CRUD operations
│   └── sales.js            # Sales report logic
└── images/                 # Product images folder
```

## Data Storage

All data is stored in browser's localStorage:
- Menu items
- Cart contents
- Sales records
- UPI ID configuration

**Note**: Data is stored locally in the browser. Clearing browser data will remove all stored information.

## Browser Compatibility

Works on all modern browsers:
- Chrome/Edge (recommended)
- Firefox
- Safari
- Opera

## Technologies Used

- HTML5
- CSS3 (with Flexbox and Grid)
- Vanilla JavaScript (ES6+)
- QRCode.js library (via CDN)
- localStorage API

## Notes

- Product images are optional - the app will show a placeholder if image is missing
- UPI QR codes are generated dynamically based on the configured UPI ID
- Sales reports filter by month and year
- Bills can be printed directly from the browser
- Wholesale prices default to the retail price until changed in Manage Menu; both sale types use the shared inventory
- Printed bills include a watermark and a no-returns, no-refunds, or no-exchanges notice
- Receipts are formatted for an 80mm thermal printer; select an 80mm receipt roll in the browser print dialog
- Sales reports can show all sales, retail only, or wholesale only
- All prices are in Indian Rupees (₹)

## Support

For issues or questions, check the browser console for error messages.

