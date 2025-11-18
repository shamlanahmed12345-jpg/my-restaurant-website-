function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

const LOCAL_IMAGE_MAP = {
  Idly: "images/idly.jpg", 

  Puttu: "images/puttu.jpg",
  Poori: "images/poori.jpg",
  Dosai: "images/dosai.jpg",
  Vada: "images/vada.jpg",
  "Chicken Biriyani": "images/Chicken Biriyani.jpg",
};

const DEFAULT_MENU = [
  {
    id: createId(),
    name: "Chicken Biriyani",
    price: 180,
    image: "images/Chicken Biriyani.jpg",
    category: "Main Course"
  },
  {
    id: createId(),
    name: "Dosai",
    price: 60,
    image: "images/dosai.jpg",
    category: "Breakfast"
  },
  {
    id: createId(),
    name: "Idly",
    price: 40,
    image: "images/idly.jpg",
    category: "Breakfast"
  },
  {
    id: createId(),
    name: "Poori",
    price: 50,
    image: "images/poori.jpg",
    category: "Breakfast"
  },
  {
    id: createId(),
    name: "Puttu",
    price: 45,
    image: "images/puttu.jpg",
    category: "Breakfast"
  },
  {
    id: createId(),
    name: "Vada",
    price: 35,
    image: "images/vada.jpg",
    category: "Snacks"
  }
];

const STORAGE_KEYS = {
  MENU: "spice-smile-menu",
  SALES: "spice-smile-sales",
};

const state = {
  menu: [],
  cart: new Map(),
  editingItemId: null,
};

const elements = {
  menuGrid: document.getElementById("menuGrid"),
  menuCardTemplate: document.getElementById("menuCardTemplate"),
  cartItemTemplate: document.getElementById("cartItemTemplate"),
  cartItems: document.getElementById("cartItems"),
  cartTotalItems: document.getElementById("cartTotalItems"),
  cartTotalAmount: document.getElementById("cartTotalAmount"),
  payNowBtn: document.getElementById("payNowBtn"),
  printBillBtn: document.getElementById("printBillBtn"),
  clearCartBtn: document.getElementById("clearCartBtn"),
  qrModal: document.getElementById("qrModal"),
  closeQrModal: document.getElementById("closeQrModal"),
  menuForm: document.getElementById("menuForm"),
  menuItemId: document.getElementById("menuItemId"),
  menuItemName: document.getElementById("menuItemName"),
  menuItemPrice: document.getElementById("menuItemPrice"),
  menuItemImage: document.getElementById("menuItemImage"),
  cancelEditBtn: document.getElementById("cancelEditBtn"),
  saveMenuItemBtn: document.getElementById("saveMenuItemBtn"),
  manageMenuTableBody: document.querySelector("#manageMenuTable tbody"),
  toggleManageMenu: document.getElementById("toggleManageMenu"),
  toggleAdminPanel: document.getElementById("toggleAdminPanel"),
  closeManageMenu: document.getElementById("closeManageMenu"),
  manageMenuPanel: document.getElementById("manageMenuPanel"),
  reportMonth: document.getElementById("reportMonth"),
  refreshReportBtn: document.getElementById("refreshReportBtn"),
  salesReportBody: document.getElementById("salesReportBody"),
  monthlyItems: document.getElementById("monthlyItems"),
  monthlyRevenue: document.getElementById("monthlyRevenue"),
  monthlyTransactions: document.getElementById("monthlyTransactions"),
  averageOrderValue: document.getElementById("averageOrderValue"),
};

// Initialize the application
function init() {
  loadMenu();
  hydrateCart();
  renderMenu();
  updateCartView();
  attachEventListeners();
  initializePaymentTabs();
  setDefaultReportMonth();
  renderSalesReport();
  loadSales();
  
  // Initialize admin panel
  if (document.getElementById('adminPanelModal')) {
    renderAdminProductList();
    setupAdminEventListeners();
  }
}

// Load menu from localStorage or initialize with default menu
function loadMenu() {
  const savedMenu = localStorage.getItem(STORAGE_KEYS.MENU);
  
  if (savedMenu) {
    try {
      const parsedMenu = JSON.parse(savedMenu);
      // Only use saved menu if it has items
      if (Array.isArray(parsedMenu) && parsedMenu.length > 0) {
        state.menu = parsedMenu;
      } else {
        // If saved menu is empty, use default menu
        state.menu = [...DEFAULT_MENU];
        saveMenu();
      }
    } catch (e) {
      console.error('Error parsing saved menu, using default menu', e);
      state.menu = [...DEFAULT_MENU];
      saveMenu();
    }
  } else {
    // If no saved menu, use default
    state.menu = [...DEFAULT_MENU];
    saveMenu();
  }
  
  // Make sure all menu items have an ID and required fields
  state.menu = state.menu.map(item => {
    const defaultItem = {
      id: createId(),
      name: 'New Item',
      price: 0,
      image: 'images/default-food.jpg',
      category: 'Uncategorized',
      ...item // Spread the existing item to override defaults
    };
    
    // Ensure price is a number
    if (typeof defaultItem.price === 'string') {
      defaultItem.price = parseFloat(defaultItem.price) || 0;
    }
    
    return defaultItem;
  });
  
  // Save the menu with any updates
  saveMenu();
}

// Save menu to localStorage
function saveMenu() {
  localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(state.menu));
  
  // Update the product list in admin panel when menu is saved
  renderAdminProductList();
  
  // Also update the main menu display
  renderMenu();
}

function renderMenu() {
  elements.menuGrid.innerHTML = "";

  if (!state.menu.length) {
    elements.menuGrid.innerHTML =
      '<p class="empty-state">No menu items yet. Add some from Manage Menu.</p>';
    return;
  }

  const fragment = document.createDocumentFragment();
  state.menu.forEach((item) => {
    const card = elements.menuCardTemplate.content.cloneNode(true);
    card.querySelector(".menu-card-image").src = item.image;
    card.querySelector(".menu-card-image").alt = item.name;
    card.querySelector(".menu-card-title").textContent = item.name;
    card.querySelector(
      ".menu-card-price"
    ).textContent = `₹${item.price.toFixed(2)}`;
    card
      .querySelector(".add-button")
      .addEventListener("click", () => addToCart(item.id));
    fragment.appendChild(card);
  });

  elements.menuGrid.appendChild(fragment);
}

function hydrateCart() {
  state.cart.clear();
  updateCartView();
}

function addToCart(itemId) {
  const item = state.menu.find((menuItem) => menuItem.id === itemId);
  if (!item) return;

  const existing = state.cart.get(itemId);
  const quantity = existing ? existing.quantity + 1 : 1;
  state.cart.set(itemId, { ...item, quantity });
  updateCartView();
}

function updateCartView() {
  elements.cartItems.innerHTML = "";
  let totalItems = 0;
  let totalAmount = 0;

  state.cart.forEach((item) => {
    totalItems += item.quantity;
    totalAmount += item.quantity * item.price;

    const cartNode = elements.cartItemTemplate.content.cloneNode(true);
    cartNode.querySelector(".cart-item-name").textContent = item.name;
    cartNode.querySelector(
      ".cart-item-price"
    ).textContent = `₹${item.price.toFixed(2)}`;
    const quantityElement = cartNode.querySelector(".cart-item-quantity");
    quantityElement.textContent = item.quantity;

    cartNode
      .querySelector('[data-action="increment"]')
      .addEventListener("click", () => incrementItem(item.id));

    cartNode
      .querySelector('[data-action="decrement"]')
      .addEventListener("click", () => decrementItem(item.id));

    cartNode
      .querySelector(".delete-btn")
      .addEventListener("click", () => removeItem(item.id));

    elements.cartItems.appendChild(cartNode);
  });

  if (!state.cart.size) {
    elements.cartItems.innerHTML =
      '<p class="empty-state">Cart is empty. Add items to start billing.</p>';
  }

  elements.cartTotalItems.textContent = totalItems;
  elements.cartTotalAmount.textContent = `₹${totalAmount.toFixed(2)}`;
}

function incrementItem(itemId) {
  const entry = state.cart.get(itemId);
  if (!entry) return;
  entry.quantity += 1;
  state.cart.set(itemId, entry);
  updateCartView();
}

function decrementItem(itemId) {
  const entry = state.cart.get(itemId);
  if (!entry) return;
  entry.quantity -= 1;
  if (entry.quantity <= 0) {
    state.cart.delete(itemId);
  } else {
    state.cart.set(itemId, entry);
  }
  updateCartView();
}

function removeItem(itemId) {
  state.cart.delete(itemId);
  updateCartView();
}

function clearCart() {
  state.cart.clear();
  updateCartView();
}

function attachEventListeners() {
  // Payment button
  if (elements.payNowBtn) {
    elements.payNowBtn.addEventListener('click', handlePayment);
  }
  
  // Clear cart button
  if (elements.clearCartBtn) {
    elements.clearCartBtn.addEventListener('click', clearCart);
  }
  
  // Close QR modal
  if (elements.closeQrModal) {
    elements.closeQrModal.addEventListener('click', () => {
      elements.qrModal.classList.add('hidden');
    });
  }
  
  // Close modal when clicking outside
  if (elements.qrModal) {
    elements.qrModal.addEventListener('click', (event) => {
      if (event.target === elements.qrModal) {
        elements.qrModal.classList.add('hidden');
      }
    });
  }
  
  // Toggle admin panel
  const toggleAdminPanel = document.getElementById('toggleAdminPanel');
  const adminPanelModal = document.getElementById('adminPanelModal');
  const closeAdminPanel = document.getElementById('closeAdminPanel');
  
  if (toggleAdminPanel) {
    toggleAdminPanel.addEventListener('click', (e) => {
      e.preventDefault();
      if (adminPanelModal) {
        adminPanelModal.classList.remove('hidden');
      }
    });
  }
  
  if (closeAdminPanel && adminPanelModal) {
    closeAdminPanel.addEventListener('click', () => {
      adminPanelModal.classList.add('hidden');
    });
  }
  
  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (adminPanelModal && e.target === adminPanelModal) {
      adminPanelModal.classList.add('hidden');
    }
  });
  
  // Menu form submission
  if (elements.menuForm) {
    elements.menuForm.addEventListener('submit', handleMenuFormSubmit);
  }
  
  // Cancel edit button
  if (elements.cancelEditBtn) {
    elements.cancelEditBtn.addEventListener('click', resetMenuForm);
  }
  
  // Toggle manage menu panel
  if (elements.toggleManageMenu) {
    elements.toggleManageMenu.addEventListener('click', () => {
      if (elements.manageMenuPanel) {
        elements.manageMenuPanel.classList.remove('hidden');
        elements.manageMenuPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }
  
  // Close manage menu panel
  if (elements.closeManageMenu && elements.manageMenuPanel) {
    elements.closeManageMenu.addEventListener('click', () => {
      elements.manageMenuPanel.classList.add('hidden');
      resetMenuForm();
    });
  }
  
  // Refresh report button
  if (elements.refreshReportBtn) {
    elements.refreshReportBtn.addEventListener('click', renderSalesReport);
  }
  
  // Report month change
  if (elements.reportMonth) {
    elements.reportMonth.addEventListener('change', renderSalesReport);
  }
}

// Handle payment
function handlePayment() {
  if (!state.cart.size) {
    alert('Please add items to the cart before proceeding to payment.');
    return;
  }
  
  // Calculate total amount
  let totalAmount = 0;
  state.cart.forEach(item => {
    totalAmount += item.quantity * item.price;
  });
  
  // Update payment amounts in QR modal
  updatePaymentAmounts(totalAmount);
  
  // Show QR modal
  if (elements.qrModal) {
    elements.qrModal.classList.remove('hidden');
  }

  // Record sale and clear cart after showing payment options
  // (In production, you'd wait for payment confirmation)
}

// Update payment amounts in all QR code options
function updatePaymentAmounts(amount) {
  const amountStr = amount.toFixed(2);
  const amountElements = document.querySelectorAll('#paymentAmount, #paymentAmountPhonePe, #paymentAmountGPay, #paymentAmountPaytm');
  amountElements.forEach(el => {
    if (el) el.textContent = `₹${amountStr}`;
  });

  // Update QR codes with amount
  updateQRCode('upi', amount);
  updateQRCode('phonepe', amount);
  updateQRCode('gpay', amount);
  updateQRCode('paytm', amount);
}

// Update QR code with amount
function updateQRCode(method, amount) {
  const amountStr = amount.toFixed(2);
  let qrData = '';
  let qrImage = null;

  switch(method) {
    case 'upi':
      qrData = `upi://pay?pa=spiceandsmile@upi&pn=Spice%20%26%20Smile&am=${amountStr}&cu=INR`;
      qrImage = document.querySelector('#upi-option .qr-code');
      break;
    case 'phonepe':
      qrData = `phonepe://pay?pa=spiceandsmile@ybl&pn=Spice%20%26%20Smile&am=${amountStr}&cu=INR`;
      qrImage = document.querySelector('#phonepe-option .qr-code');
      break;
    case 'gpay':
      qrData = `tez://pay?pa=spiceandsmile@okaxis&pn=Spice%20%26%20Smile&am=${amountStr}&cu=INR`;
      qrImage = document.querySelector('#gpay-option .qr-code');
      break;
    case 'paytm':
      qrData = `paytmmp://pay?pa=spiceandsmile@paytm&pn=Spice%20%26%20Smile&am=${amountStr}&cu=INR`;
      qrImage = document.querySelector('#paytm-option .qr-code');
      break;
  }

  if (qrImage) {
    qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrData)}`;
  }
}

// Initialize payment tabs (with flag to prevent duplicate listeners)
let paymentTabsInitialized = false;

function initializePaymentTabs() {
  if (paymentTabsInitialized) return;
  
  const paymentTabs = document.querySelectorAll('.payment-tab');
  if (paymentTabs.length === 0) return;
  
  paymentTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const method = tab.dataset.method;
      switchPaymentMethod(method);
    });
  });
  
  paymentTabsInitialized = true;
}

// Switch payment method
function switchPaymentMethod(method) {
  // Remove active class from all tabs and options
  document.querySelectorAll('.payment-tab').forEach(tab => tab.classList.remove('active'));
  document.querySelectorAll('.payment-option').forEach(option => option.classList.remove('active'));

  // Add active class to selected tab and option
  const selectedTab = document.querySelector(`[data-method="${method}"]`);
  const selectedOption = document.getElementById(`${method}-option`);

  if (selectedTab) selectedTab.classList.add('active');
  if (selectedOption) selectedOption.classList.add('active');
}

// Handle payment confirmation (called after user confirms payment)
function confirmPayment() {
  recordSale();
  clearCart();
  renderSalesReport();
  if (elements.qrModal) {
    elements.qrModal.classList.add("hidden");
  }
  showNotification("✅ Payment successful! Your order has been confirmed.");
}

function recordSale() {
  const saleItems = [];
  let totalAmount = 0;

  state.cart.forEach((item) => {
    saleItems.push({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      total: item.price * item.quantity,
    });
    totalAmount += item.price * item.quantity;
  });

  const saleRecord = {
    id: createId(),
    createdAt: new Date().toISOString(),
    items: saleItems,
    amount: totalAmount,
  };

  const salesStore = loadSales();
  salesStore.push(saleRecord);
  saveSales(salesStore);
}

function loadSales() {
  const stored = localStorage.getItem(STORAGE_KEYS.SALES);
  return stored ? JSON.parse(stored) : [];
}

function saveSales(sales) {
  localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));
}

function handleMenuFormSubmit(event) {
  event.preventDefault();
  const name = elements.menuItemName.value.trim();
  const price = Number(elements.menuItemPrice.value);
  const image = elements.menuItemImage.value.trim();

  if (!name || !price || !image) {
    alert("Please fill in all fields correctly.");
    return;
  }

  const isEditing = state.editingItemId;
  
  if (isEditing) {
    const index = state.menu.findIndex((item) => item.id === state.editingItemId);
    if (index >= 0) {
      state.menu[index] = {
        id: state.editingItemId,
        name,
        price,
        image,
      };
    }
  } else {
    state.menu.push({ id: createId(), name, price, image });
  }

  saveMenu();
  renderMenu();
  renderManageMenuTable();
  resetMenuForm();
  
  // Show success message
  showNotification(isEditing ? `✅ Product "${name}" updated successfully!` : `✅ Product "${name}" added successfully!`);
}

// Admin Panel Functions
function renderAdminProductList() {
  const productList = document.getElementById('adminProductList');
  if (!productList) return;
  
  productList.innerHTML = '';
  
  if (state.menu.length === 0) {
    productList.innerHTML = '<tr><td colspan="4" class="empty-state">No products found. Add a new product to get started.</td></tr>';
    return;
  }
  
  state.menu.forEach(product => {
    const row = document.createElement('tr');
    
    // Create image cell
    const imgCell = document.createElement('td');
    const img = document.createElement('img');
    img.src = product.image || 'images/default-food.jpg';
    img.alt = product.name;
    img.width = 50;
    img.height = 50;
    img.style.borderRadius = '4px';
    img.style.objectFit = 'cover';
    imgCell.appendChild(img);
    
    // Create name cell
    const nameCell = document.createElement('td');
    nameCell.textContent = product.name;
    
    // Create price cell
    const priceCell = document.createElement('td');
    priceCell.textContent = `₹${product.price.toFixed(2)}`;
    
    // Create actions cell
    const actionsCell = document.createElement('td');
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'action-buttons';
    
    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'action-btn edit';
    editBtn.innerHTML = '✏️';
    editBtn.title = 'Edit Product';
    editBtn.onclick = () => populateEditForm(product.id);
    
    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'action-btn delete';
    deleteBtn.innerHTML = '🗑️';
    deleteBtn.title = 'Delete Product';
    deleteBtn.onclick = () => confirmDeleteProduct(product.id, product.name);
    
    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);
    actionsCell.appendChild(actionsDiv);
    
    // Append all cells to row
    row.appendChild(imgCell);
    row.appendChild(nameCell);
    row.appendChild(priceCell);
    row.appendChild(actionsCell);
    
    productList.appendChild(row);
  });
}

function setupAdminEventListeners() {
  const adminProductForm = document.getElementById('adminProductForm');
  const cancelEditBtn = document.getElementById('cancelEditProductBtn');
  const adminTabs = document.querySelectorAll('.admin-tab');
  
  // Admin tab switching
  adminTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabId = tab.getAttribute('data-tab');
      
      // Update active tab
      adminTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      // Show corresponding tab content
      document.querySelectorAll('.admin-tab-content').forEach(content => {
        content.classList.remove('active');
      });
      document.getElementById(tabId).classList.add('active');
    });
  });
  
  // Form submission
  if (adminProductForm) {
    adminProductForm.addEventListener('submit', handleAdminProductSubmit);
  }
  
  // Cancel edit
  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', resetAdminProductForm);
  }
  
  // Report period change
  const reportPeriod = document.getElementById('reportPeriod');
  if (reportPeriod) {
    reportPeriod.addEventListener('change', handleReportPeriodChange);
  }
  
  // Generate report button
  const generateReportBtn = document.getElementById('generateReportBtn');
  if (generateReportBtn) {
    generateReportBtn.addEventListener('click', generateSalesReport);
  }
}

function handleAdminProductSubmit(e) {
  e.preventDefault();
  
  const productId = document.getElementById('adminProductId').value;
  const name = document.getElementById('adminProductName').value.trim();
  const price = parseFloat(document.getElementById('adminProductPrice').value);
  const image = document.getElementById('adminProductImage').value.trim();
  
  if (!name || isNaN(price) || price <= 0) {
    showNotification('❌ Please fill in all fields correctly');
    return;
  }
  
  // Use default image if none provided
  const productImage = image || 'images/default-food.jpg';
  
  if (productId) {
    // Update existing product
    const index = state.menu.findIndex(item => item.id === productId);
    if (index !== -1) {
      state.menu[index] = {
        ...state.menu[index],
        name,
        price,
        image: productImage
      };
      showNotification('✅ Product updated successfully!');
    }
  } else {
    // Add new product
    const newProduct = {
      id: createId(),
      name,
      price,
      image: productImage
    };
    state.menu.push(newProduct);
    showNotification('✅ Product added successfully!');
  }
  
  // Save and update UI
  saveMenu();
  resetAdminProductForm();
}

function populateEditForm(productId) {
  const product = state.menu.find(item => item.id === productId);
  if (!product) return;
  
  document.getElementById('adminProductId').value = product.id;
  document.getElementById('adminProductName').value = product.name;
  document.getElementById('adminProductPrice').value = product.price;
  document.getElementById('adminProductImage').value = product.image || '';
  
  // Update button text
  const saveBtn = document.getElementById('saveProductBtn');
  if (saveBtn) {
    saveBtn.textContent = 'Update Product';
  }
  
  // Scroll to form
  const form = document.getElementById('adminProductForm');
  if (form) {
    form.scrollIntoView({ behavior: 'smooth' });
  }
}

function resetAdminProductForm() {
  document.getElementById('adminProductForm').reset();
  document.getElementById('adminProductId').value = '';
  
  const saveBtn = document.getElementById('saveProductBtn');
  if (saveBtn) {
    saveBtn.textContent = 'Save Product';
  }
}

function confirmDeleteProduct(productId, productName) {
  if (confirm(`Are you sure you want to delete "${productName}"? This action cannot be undone.`)) {
    deleteProduct(productId);
  }
}

function deleteProduct(productId) {
  const initialLength = state.menu.length;
  state.menu = state.menu.filter(item => item.id !== productId);
  
  if (state.menu.length < initialLength) {
    saveMenu();
    showNotification('✅ Product deleted successfully!');
  }
}

function handleReportPeriodChange(e) {
  const period = e.target.value;
  const customDateRange = document.getElementById('customDateRange');
  
  if (period === 'custom') {
    customDateRange.classList.remove('hidden');
  } else {
    customDateRange.classList.add('hidden');
  }
}

function generateSalesReport() {
  const period = document.getElementById('reportPeriod').value;
  let startDate, endDate = new Date();
  
  switch (period) {
    case 'today':
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'week':
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      break;
    case 'month':
      startDate = new Date();
      startDate.setDate(1); // First day of current month
      break;
    case 'year':
      startDate = new Date();
      startDate.setMonth(0, 1); // January 1st of current year
      break;
    case 'custom':
      const startInput = document.getElementById('startDate').value;
      const endInput = document.getElementById('endDate').value;
      
      if (!startInput || !endInput) {
        showNotification('❌ Please select both start and end dates');
        return;
      }
      
      startDate = new Date(startInput);
      endDate = new Date(endInput);
      break;
    default:
      startDate = new Date(0); // Beginning of time
  }
  
  // Format dates for display
  const formatDate = (date) => {
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  // Filter sales by date range
  const sales = loadSales().filter(sale => {
    const saleDate = new Date(sale.createdAt);
    return saleDate >= startDate && saleDate <= endDate;
  });
  
  // Calculate report data
  const totalSales = sales.length;
  const totalRevenue = sales.reduce((sum, sale) => sum + sale.amount, 0);
  const totalItems = sales.reduce((sum, sale) => {
    return sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0);
  }, 0);
  
  const avgOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;
  
  // Update UI
  const reportResults = document.getElementById('reportResults');
  if (reportResults) {
    reportResults.innerHTML = `
      <div class="report-summary">
        <h4>Sales Report: ${formatDate(startDate)} to ${formatDate(endDate)}</h4>
        <div class="report-stats">
          <div class="stat-card">
            <span class="stat-value">${totalSales}</span>
            <span class="stat-label">Total Orders</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">₹${totalRevenue.toFixed(2)}</span>
            <span class="stat-label">Total Revenue</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">${totalItems}</span>
            <span class="stat-label">Items Sold</span>
          </div>
          <div class="stat-card">
            <span class="stat-value">₹${avgOrderValue.toFixed(2)}</span>
            <span class="stat-label">Avg. Order Value</span>
          </div>
        </div>
        <div class="report-details">
          <h5>Recent Orders</h5>
          ${
            sales.length > 0
              ? `
                <table class="report-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${sales.slice(0, 10).map(sale => `
                      <tr>
                        <td>${sale.id.substring(0, 8)}</td>
                        <td>${new Date(sale.createdAt).toLocaleDateString()}</td>
                        <td>${sale.items.length} items</td>
                        <td>₹${sale.amount.toFixed(2)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
                ${sales.length > 10 ? `<p class="text-center">+ ${sales.length - 10} more orders</p>` : ''}
              `
              : '<p class="empty-state">No sales data available for the selected period.</p>'
          }
        </div>
      </div>
    `;
  }
}

function showNotification(message) {
  // Create notification element
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 100px;
    right: 20px;
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    color: white;
    padding: 16px 24px;
    border-radius: 12px;
    box-shadow: 0 10px 30px rgba(16, 185, 129, 0.4);
    z-index: 1000;
    font-weight: 600;
    font-size: 0.95rem;
    animation: slideIn 0.3s ease;
    max-width: 350px;
  `;
  notification.textContent = message;
  
  // Add animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(400px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
  `;
  document.head.appendChild(style);
  
  document.body.appendChild(notification);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

function renderManageMenuTable() {
  elements.manageMenuTableBody.innerHTML = "";

  if (!state.menu.length) {
    const row = document.createElement("tr");
    row.innerHTML =
      '<td colspan="3" class="empty-state">No items yet. Add your first dish!</td>';
    elements.manageMenuTableBody.appendChild(row);
    return;
  }

  state.menu.forEach((item) => {
    const row = document.createElement("tr");
    row.setAttribute('data-product-id', item.id);
    row.innerHTML = `
      <td>${item.name}</td>
      <td class="price-cell">
        <span class="price-display">₹${item.price.toFixed(2)}</span>
        <div class="price-editor hidden">
          <input type="number" class="price-input" value="${item.price}" min="1" step="0.5">
          <button class="price-save-btn">✓</button>
          <button class="price-cancel-btn">✕</button>
        </div>
      </td>
      <td>
        <div class="manage-actions">
          <button class="secondary change-price-btn" data-action="change-price">💰 Change Price</button>
          <button class="secondary" data-action="edit">Edit</button>
          <button class="secondary" data-action="delete">Delete</button>
        </div>
      </td>
    `;

    row.querySelector('[data-action="change-price"]').addEventListener("click", () =>
      togglePriceEditor(item.id)
    );
    row.querySelector('[data-action="edit"]').addEventListener("click", () =>
      populateFormForEdit(item.id)
    );
    row.querySelector('[data-action="delete"]').addEventListener("click", () =>
      deleteMenuItem(item.id)
    );
    
    // Price editor event listeners
    const priceSaveBtn = row.querySelector('.price-save-btn');
    const priceCancelBtn = row.querySelector('.price-cancel-btn');
    const priceInput = row.querySelector('.price-input');
    
    if (priceSaveBtn) {
      priceSaveBtn.addEventListener("click", () => savePrice(item.id, row));
    }
    if (priceCancelBtn) {
      priceCancelBtn.addEventListener("click", () => togglePriceEditor(item.id));
    }
    if (priceInput) {
      priceInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
          savePrice(item.id, row);
        }
        if (e.key === "Escape") {
          togglePriceEditor(item.id);
        }
      });
    }

    elements.manageMenuTableBody.appendChild(row);
  });
}

function togglePriceEditor(itemId) {
  const row = elements.manageMenuTableBody.querySelector(`tr[data-product-id="${itemId}"]`);
  if (!row) return;
  
  const priceDisplay = row.querySelector('.price-display');
  const priceEditor = row.querySelector('.price-editor');
  const priceInput = row.querySelector('.price-input');
  
  if (priceDisplay && priceEditor && priceInput) {
    const isHidden = priceEditor.classList.contains('hidden');
    
    if (isHidden) {
      // Show editor
      priceDisplay.classList.add('hidden');
      priceEditor.classList.remove('hidden');
      priceInput.focus();
      priceInput.select();
    } else {
      // Hide editor
      priceDisplay.classList.remove('hidden');
      priceEditor.classList.add('hidden');
    }
  }
}

function savePrice(itemId, row) {
  const priceInput = row.querySelector('.price-input');
  const newPrice = Number(priceInput.value);
  
  if (!newPrice || newPrice < 1) {
    alert("Please enter a valid price (minimum ₹1).");
    return;
  }
  
  const item = state.menu.find((menuItem) => menuItem.id === itemId);
  if (!item) return;
  
  const oldPrice = item.price;
  item.price = newPrice;
  
  saveMenu();
  renderMenu();
  renderManageMenuTable();
  
  // Update cart if item is in cart
  if (state.cart.has(itemId)) {
    const cartItem = state.cart.get(itemId);
    cartItem.price = newPrice;
    state.cart.set(itemId, cartItem);
    updateCartView();
  }
  
  showNotification(`💰 Price updated for "${item.name}" from ₹${oldPrice.toFixed(2)} to ₹${newPrice.toFixed(2)}`);
}

function populateFormForEdit(itemId) {
  const item = state.menu.find((menuItem) => menuItem.id === itemId);
  if (!item) return;

  state.editingItemId = item.id;
  elements.menuItemId.value = item.id;
  elements.menuItemName.value = item.name;
  elements.menuItemPrice.value = item.price;
  elements.menuItemImage.value = item.image;
  elements.saveMenuItemBtn.textContent = "✏️ Update Product";
  
  // Scroll to form section
  const formSection = document.querySelector('.admin-form-section');
  if (formSection) {
    formSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function deleteMenuItem(itemId) {
  const item = state.menu.find((menuItem) => menuItem.id === itemId);
  const itemName = item ? item.name : "this product";
  const confirmDelete = confirm(`Are you sure you want to delete "${itemName}"?\n\nThis action cannot be undone.`);
  if (!confirmDelete) return;

  state.menu = state.menu.filter((item) => item.id !== itemId);
  saveMenu();
  renderMenu();
  renderManageMenuTable();
  if (state.cart.has(itemId)) {
    state.cart.delete(itemId);
    updateCartView();
  }
  
  // Show success notification
  showNotification(`🗑️ Product "${itemName}" deleted successfully!`);
}

function resetMenuForm() {
  state.editingItemId = null;
  elements.menuForm.reset();
  elements.menuItemId.value = "";
  elements.saveMenuItemBtn.textContent = "💾 Save Product";
}

function setDefaultReportMonth() {
  const today = new Date();
  elements.reportMonth.value = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}`;
}

function renderSalesReport() {
  const selectedMonth = elements.reportMonth.value;
  if (!selectedMonth) return;

  const [year, month] = selectedMonth.split("-");
  const sales = loadSales();
  const monthSales = sales.filter((sale) => {
    const date = new Date(sale.createdAt);
    return (
      date.getFullYear() === Number(year) &&
      date.getMonth() + 1 === Number(month)
    );
  });

  elements.salesReportBody.innerHTML = "";

  if (!monthSales.length) {
    elements.salesReportBody.innerHTML =
      '<tr><td colspan="4" class="empty-state">No sales recorded for this month.</td></tr>';
    elements.monthlyItems.textContent = 0;
    elements.monthlyRevenue.textContent = "₹0.00";
    elements.monthlyTransactions.textContent = 0;
    elements.averageOrderValue.textContent = "₹0.00";
    return;
  }

  const fragment = document.createDocumentFragment();
  let totalItems = 0;
  let totalRevenue = 0;
  const transactionCount = monthSales.length;

  monthSales.forEach((sale) => {
    const date = new Date(sale.createdAt);
    const itemCount = sale.items.reduce((sum, item) => sum + item.quantity, 0);
    totalItems += itemCount;
    totalRevenue += sale.amount;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
      <td>${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</td>
      <td>${itemCount}</td>
      <td>₹${sale.amount.toFixed(2)}</td>
    `;
    fragment.appendChild(row);
  });

  elements.salesReportBody.appendChild(fragment);
  
  // Update all statistics
  elements.monthlyItems.textContent = totalItems;
  elements.monthlyRevenue.textContent = `₹${totalRevenue.toFixed(2)}`;
  elements.monthlyTransactions.textContent = transactionCount;
  
  // Calculate average order value
  const avgOrderValue = transactionCount > 0 ? totalRevenue / transactionCount : 0;
  elements.averageOrderValue.textContent = `₹${avgOrderValue.toFixed(2)}`;
}

window.addEventListener("beforeprint", () => {
  document.body.classList.add("printing");
});

window.addEventListener("afterprint", () => {
  document.body.classList.remove("printing");
});

