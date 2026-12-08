
/* ==========================================
   SMART INVENTORY MANAGEMENT SYSTEM
   REST API Integration
========================================== */

/*
  Frontend is served from the same Spring Boot
  application, so relative API URLs are used.
*/

const API = {
    products: "/api/products",
    orders: "/api/orders",
    lowStock: "/api/products/low-stock"
};

const STOCK_THRESHOLD = 5;

let products = [];
let orders = [];
let lowStockProducts = [];
let orderItems = [];

let productModal;
let orderModal;
let orderDetailsModal;
let toastInstance;


/* ==========================================
   INITIALIZATION
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    productModal = new bootstrap.Modal(
        document.getElementById("productModal")
    );

    orderModal = new bootstrap.Modal(
        document.getElementById("orderModal")
    );

    orderDetailsModal = new bootstrap.Modal(
        document.getElementById("orderDetailsModal")
    );

    toastInstance = new bootstrap.Toast(
        document.getElementById("appToast")
    );

    initializeNavigation();
    initializeEvents();

    loadDashboard();
});


/* ==========================================
   COMMON API FUNCTION
========================================== */

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    if (!response.ok) {

        let errorMessage = `Request failed (${response.status})`;

        try {
            const errorData = await response.json();

            errorMessage =
                errorData.message ||
                errorData.error ||
                errorMessage;

            if (errorData.errors) {
                errorMessage = Object.values(errorData.errors).join(", ");
            }

        } catch (error) {
            // Keep the default error message.
        }

        throw new Error(errorMessage);
    }

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();

    return text ? JSON.parse(text) : null;
}


/* ==========================================
   RESPONSE NORMALIZATION
========================================== */

/*
  Handles both:
  1. List response: [...]
  2. Spring Page response: { content: [...] }
*/

function getArray(data) {

    if (Array.isArray(data)) {
        return data;
    }

    if (data && Array.isArray(data.content)) {
        return data.content;
    }

    return [];
}


/* ==========================================
   NAVIGATION
========================================== */

function initializeNavigation() {

    document.querySelectorAll("[data-section]").forEach(link => {

        link.addEventListener("click", event => {

            event.preventDefault();

            const section = link.dataset.section;

            showSection(section);

            document.getElementById("sidebar")
                .classList.remove("show");
        });
    });

    document.querySelectorAll("[data-go]").forEach(button => {

        button.addEventListener("click", () => {
            showSection(button.dataset.go);
        });
    });

    document.getElementById("menuToggle").addEventListener("click", () => {
        document.getElementById("sidebar").classList.toggle("show");
    });
}


function showSection(sectionName) {

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll("[data-section]").forEach(link => {
        link.classList.remove("active");
    });

    const targetSection = document.getElementById(sectionName);

    if (!targetSection) return;

    targetSection.classList.add("active");

    const activeLink = document.querySelector(
        `[data-section="${sectionName}"]`
    );

    if (activeLink) {
        activeLink.classList.add("active");
    }

    const titles = {
        dashboard: ["Dashboard", "Welcome to your inventory overview"],
        products: ["Products", "Manage your inventory products"],
        orders: ["Orders", "Manage customer orders"],
        stock: ["Stock Alerts", "Monitor low stock products"]
    };

    document.getElementById("pageTitle").textContent =
        titles[sectionName][0];

    document.getElementById("pageSubtitle").textContent =
        titles[sectionName][1];

    if (sectionName === "products") {
        loadProducts();
    }

    if (sectionName === "orders") {
        loadOrders();
    }

    if (sectionName === "stock") {
        loadLowStock();
    }
}


/* ==========================================
   EVENT LISTENERS
========================================== */

function initializeEvents() {

    document.getElementById("refreshBtn")
        .addEventListener("click", loadDashboard);

    document.getElementById("productRefresh")
        .addEventListener("click", loadProducts);

    document.getElementById("orderRefresh")
        .addEventListener("click", loadOrders);

    document.getElementById("stockRefresh")
        .addEventListener("click", loadLowStock);

    document.getElementById("addProductBtn")
        .addEventListener("click", openAddProductModal);

    document.getElementById("dashboardAddProduct")
        .addEventListener("click", openAddProductModal);

    document.getElementById("productForm")
        .addEventListener("submit", saveProduct);

    document.getElementById("createOrderBtn")
        .addEventListener("click", openCreateOrderModal);

    document.getElementById("addOrderItemBtn")
        .addEventListener("click", addOrderItem);

    document.getElementById("placeOrderBtn")
        .addEventListener("click", placeOrder);

    document.getElementById("productSearch")
        .addEventListener("input", filterProducts);

    document.getElementById("orderSearch")
        .addEventListener("input", filterOrders);
}


/* ==========================================
   DASHBOARD
========================================== */

async function loadDashboard() {

    try {

        await Promise.all([
            loadProducts(),
            loadOrders(),
            loadLowStock()
        ]);

        updateDashboardStatistics();
        renderRecentOrders();
        renderDashboardAlerts();

        showToast("Success", "Dashboard data loaded successfully.");

    } catch (error) {

        showToast("Error", error.message);

    }
}


function updateDashboardStatistics() {

    document.getElementById("totalProducts").textContent =
        products.length;

    document.getElementById("totalOrders").textContent =
        orders.length;

    document.getElementById("lowStockCount").textContent =
        lowStockProducts.length;

    const totalSales = orders
        .filter(order => order.status === "PLACED")
        .reduce((total, order) => {
            return total + Number(order.totalAmount || 0);
        }, 0);

    document.getElementById("totalSales").textContent =
        formatCurrency(totalSales);
}


/* ==========================================
   PRODUCT MANAGEMENT
========================================== */

async function loadProducts() {

    try {

        const data = await apiRequest(API.products);

        products = getArray(data);

        renderProducts(products);
        populateOrderProductDropdown();

        return products;

    } catch (error) {

        showToast("Product Error", error.message);

        document.getElementById("productsTableBody").innerHTML =
            emptyRow(7, "Unable to load products.");

        throw error;
    }
}


function renderProducts(list) {

    const tbody = document.getElementById("productsTableBody");

    if (!list.length) {

        tbody.innerHTML = emptyRow(7, "No products found.");

        document.getElementById("productCount").textContent =
            "0 products";

        return;
    }

    tbody.innerHTML = list.map(product => {

        const quantity = Number(product.quantity);

        const status = quantity <= STOCK_THRESHOLD
            ? `<span class="status-badge status-low">Low Stock</span>`
            : `<span class="status-badge status-good">In Stock</span>`;

        return `
            <tr>
                <td>#${product.id}</td>

                <td>
                    <strong>${escapeHTML(product.name)}</strong>
                </td>

                <td>${escapeHTML(product.category)}</td>

                <td>${formatCurrency(product.price)}</td>

                <td>${quantity}</td>

                <td>${status}</td>

                <td>
                    <button class="action-btn edit"
                            title="Edit"
                            onclick="editProduct(${Number(product.id)})">
                        <i class="bi bi-pencil-square"></i>
                    </button>

                    <button class="action-btn delete"
                            title="Delete"
                            onclick="deleteProduct(${Number(product.id)})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;

    }).join("");

    document.getElementById("productCount").textContent =
        `${list.length} products`;
}


function filterProducts() {

    const keyword = document.getElementById("productSearch")
        .value.toLowerCase().trim();

    const filtered = products.filter(product => {

        return (
            String(product.id).includes(keyword) ||
            String(product.name).toLowerCase().includes(keyword) ||
            String(product.category).toLowerCase().includes(keyword)
        );
    });

    renderProducts(filtered);
}


function openAddProductModal() {

    document.getElementById("productForm").reset();

    document.getElementById("productId").value = "";

    document.getElementById("productModalTitle").textContent =
        "Add New Product";

    productModal.show();
}


function editProduct(id) {

    const product = products.find(item => Number(item.id) === id);

    if (!product) {
        showToast("Error", "Product not found.");
        return;
    }

    document.getElementById("productId").value = product.id;
    document.getElementById("productName").value = product.name;
    document.getElementById("productDescription").value =
        product.description || "";
    document.getElementById("productCategory").value = product.category;
    document.getElementById("productPrice").value = product.price;
    document.getElementById("productQuantity").value = product.quantity;

    document.getElementById("productModalTitle").textContent =
        "Update Product";

    productModal.show();
}


async function saveProduct(event) {

    event.preventDefault();

    const id = document.getElementById("productId").value;

    const productData = {

        name: document.getElementById("productName").value.trim(),

        description:
            document.getElementById("productDescription").value.trim(),

        category:
            document.getElementById("productCategory").value.trim(),

        price:
            Number(document.getElementById("productPrice").value),

        quantity:
            Number(document.getElementById("productQuantity").value)
    };

    if (!productData.name || !productData.category) {
        showToast("Validation", "Name and category are required.");
        return;
    }

    if (!Number.isFinite(productData.price) || productData.price <= 0) {
        showToast("Validation", "Enter a valid product price.");
        return;
    }

    if (!Number.isInteger(productData.quantity) ||
        productData.quantity < 0) {

        showToast("Validation", "Quantity must be zero or greater.");
        return;
    }

    const button = document.getElementById("saveProductBtn");

    button.disabled = true;

    try {

        if (id) {

            await apiRequest(`${API.products}/${id}`, {
                method: "PUT",
                body: JSON.stringify(productData)
            });

            showToast("Success", "Product updated successfully.");

        } else {

            await apiRequest(API.products, {
                method: "POST",
                body: JSON.stringify(productData)
            });

            showToast("Success", "Product added successfully.");
        }

        productModal.hide();

        await loadDashboard();

        renderProducts(products);

    } catch (error) {

        showToast("Product Error", error.message);

    } finally {

        button.disabled = false;
    }
}


async function deleteProduct(id) {

    const confirmed = confirm(
        `Are you sure you want to delete product #${id}?`
    );

    if (!confirmed) return;

    try {

        await apiRequest(`${API.products}/${id}`, {
            method: "DELETE"
        });

        showToast("Success", "Product deleted successfully.");

        await loadDashboard();

        renderProducts(products);

    } catch (error) {

        showToast("Delete Error", error.message);
    }
}


/* ==========================================
   ORDER MANAGEMENT
========================================== */

async function loadOrders() {

    try {

        const data = await apiRequest(API.orders);

        orders = getArray(data);

        renderOrders(orders);

        return orders;

    } catch (error) {

        showToast("Order Error", error.message);

        document.getElementById("ordersTableBody").innerHTML =
            emptyRow(6, "Unable to load orders.");

        throw error;
    }
}


function renderOrders(list) {

    const tbody = document.getElementById("ordersTableBody");

    if (!list.length) {

        tbody.innerHTML = emptyRow(6, "No orders found.");

        return;
    }

    tbody.innerHTML = list.map(order => {

        const statusClass = order.status === "CANCELLED"
            ? "status-cancelled"
            : "status-placed";

        const itemCount = Array.isArray(order.items)
            ? order.items.length
            : 0;

        return `
            <tr>

                <td><strong>#${order.id}</strong></td>

                <td>${formatDate(order.orderDate)}</td>

                <td>${itemCount} item(s)</td>

                <td>${formatCurrency(order.totalAmount)}</td>

                <td>
                    <span class="status-badge ${statusClass}">
                        ${escapeHTML(order.status)}
                    </span>
                </td>

                <td>

                    <button class="action-btn view"
                            title="View details"
                            onclick="viewOrder(${Number(order.id)})">
                        <i class="bi bi-eye"></i>
                    </button>

                    ${
                        order.status === "PLACED"
                        ? `
                            <button class="action-btn delete"
                                    title="Cancel order"
                                    onclick="cancelOrder(${Number(order.id)})">
                                <i class="bi bi-x-circle"></i>
                            </button>
                          `
                        : ""
                    }

                </td>

            </tr>
        `;

    }).join("");
}


function filterOrders() {

    const keyword = document.getElementById("orderSearch")
        .value.trim();

    const filtered = orders.filter(order =>
        String(order.id).includes(keyword)
    );

    renderOrders(filtered);
}


function openCreateOrderModal() {

    orderItems = [];

    renderOrderItems();

    populateOrderProductDropdown();

    orderModal.show();
}


function populateOrderProductDropdown() {

    const select = document.getElementById("orderProductSelect");

    if (!select) return;

    select.innerHTML =
        `<option value="">Select a product</option>`;

    products.forEach(product => {

        if (Number(product.quantity) > 0) {

            const option = document.createElement("option");

            option.value = product.id;

            option.textContent =
                `${product.name} - ${formatCurrency(product.price)} ` +
                `(Available: ${product.quantity})`;

            select.appendChild(option);
        }
    });
}


function addOrderItem() {

    const productId = Number(
        document.getElementById("orderProductSelect").value
    );

    const quantity = Number(
        document.getElementById("orderQuantity").value
    );

    if (!productId) {
        showToast("Validation", "Please select a product.");
        return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        showToast("Validation", "Enter a valid quantity.");
        return;
    }

    const product = products.find(
        item => Number(item.id) === productId
    );

    if (!product) {
        showToast("Error", "Selected product not found.");
        return;
    }

    const existingItem = orderItems.find(
        item => item.productId === productId
    );

    const existingQuantity = existingItem
        ? existingItem.quantity
        : 0;

    if (existingQuantity + quantity > Number(product.quantity)) {

        showToast(
            "Insufficient Stock",
            `Available quantity is ${product.quantity}.`
        );

        return;
    }

    if (existingItem) {

        existingItem.quantity += quantity;

    } else {

        orderItems.push({
            productId: productId,
            productName: product.name,
            quantity: quantity,
            price: Number(product.price)
        });
    }

    document.getElementById("orderQuantity").value = 1;

    renderOrderItems();
}


function renderOrderItems() {

    const tbody = document.getElementById("orderItemsBody");

    if (!orderItems.length) {

        tbody.innerHTML = emptyRow(5, "No products added yet.");

        document.getElementById("orderTotal").textContent =
            formatCurrency(0);

        return;
    }

    let total = 0;

    tbody.innerHTML = orderItems.map((item, index) => {

        const subtotal = item.price * item.quantity;

        total += subtotal;

        return `
            <tr>

                <td>${escapeHTML(item.productName)}</td>

                <td>${item.quantity}</td>

                <td>${formatCurrency(item.price)}</td>

                <td>${formatCurrency(subtotal)}</td>

                <td>
                    <button class="action-btn delete"
                            onclick="removeOrderItem(${index})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>

            </tr>
        `;

    }).join("");

    document.getElementById("orderTotal").textContent =
        formatCurrency(total);
}


function removeOrderItem(index) {

    orderItems.splice(index, 1);

    renderOrderItems();
}


async function placeOrder() {

    if (!orderItems.length) {

        showToast("Validation", "Add at least one product.");

        return;
    }

    /*
      IMPORTANT:
      Backend calculates prices and total amount.
      Frontend sends only productId and quantity.
    */

    const orderData = {
        items: orderItems.map(item => ({
            productId: item.productId,
            quantity: item.quantity
        }))
    };

    const button = document.getElementById("placeOrderBtn");

    button.disabled = true;

    try {

        const result = await apiRequest(API.orders, {
            method: "POST",
            body: JSON.stringify(orderData)
        });

        orderModal.hide();

        orderItems = [];

        showToast(
            "Order Placed",
            `Order #${result.id} created successfully.`
        );

        await loadDashboard();

        renderOrders(orders);

    } catch (error) {

        showToast("Order Failed", error.message);

    } finally {

        button.disabled = false;
    }
}


async function cancelOrder(id) {

    const confirmed = confirm(
        `Are you sure you want to cancel order #${id}? Stock will be restored.`
    );

    if (!confirmed) return;

    try {

        await apiRequest(`${API.orders}/${id}/cancel`, {
            method: "POST"
        });

        showToast(
            "Success",
            "Order cancelled and stock restored."
        );

        await loadDashboard();

        renderOrders(orders);

    } catch (error) {

        showToast("Cancel Failed", error.message);
    }
}


async function viewOrder(id) {

    try {

        const order = await apiRequest(`${API.orders}/${id}`);

        const items = Array.isArray(order.items)
            ? order.items
            : [];

        const rows = items.map(item => `
            <tr>
                <td>${escapeHTML(item.productName)}</td>
                <td>${item.quantity}</td>
                <td>${formatCurrency(item.price)}</td>
                <td>${formatCurrency(item.subtotal)}</td>
            </tr>
        `).join("");

        document.getElementById("orderDetailsBody").innerHTML = `

            <div class="row mb-3">

                <div class="col-6">
                    <small class="text-muted">Order ID</small>
                    <h6>#${order.id}</h6>
                </div>

                <div class="col-6">
                    <small class="text-muted">Status</small>
                    <h6>${escapeHTML(order.status)}</h6>
                </div>

                <div class="col-12 mt-2">
                    <small class="text-muted">Order Date</small>
                    <h6>${formatDate(order.orderDate)}</h6>
                </div>

            </div>

            <div class="table-responsive">
                <table class="table">

                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Qty</th>
                            <th>Price</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>

                    <tbody>${rows}</tbody>

                </table>
            </div>

            <div class="text-end mt-3">
                <h5>Total: ${formatCurrency(order.totalAmount)}</h5>
            </div>
        `;

        orderDetailsModal.show();

    } catch (error) {

        showToast("Error", error.message);
    }
}


/* ==========================================
   LOW STOCK MANAGEMENT
========================================== */

async function loadLowStock() {

    try {

        const thresholdValue =
            document.getElementById("stockThreshold").value;

        const threshold = Number(thresholdValue);

        if (!Number.isInteger(threshold) || threshold < 0) {
            throw new Error("Threshold must be zero or greater.");
        }

        const data = await apiRequest(
            `${API.lowStock}?threshold=${threshold}`
        );

        lowStockProducts = getArray(data);

        renderLowStock(lowStockProducts);

        return lowStockProducts;

    } catch (error) {

        showToast("Stock Error", error.message);

        document.getElementById("stockTableBody").innerHTML =
            emptyRow(5, "Unable to load stock alerts.");

        throw error;
    }
}


function renderLowStock(list) {

    const tbody = document.getElementById("stockTableBody");

    if (!list.length) {

        tbody.innerHTML = emptyRow(5, "No low-stock products found.");

        return;
    }

    tbody.innerHTML = list.map(product => `

        <tr>

            <td>#${product.id}</td>

            <td><strong>${escapeHTML(product.name)}</strong></td>

            <td>${escapeHTML(product.category)}</td>

            <td>${product.quantity}</td>

            <td>
                <span class="status-badge status-low">
                    Low Stock
                </span>
            </td>

        </tr>

    `).join("");
}


function renderDashboardAlerts() {

    const container =
        document.getElementById("dashboardStockAlerts");

    if (!lowStockProducts.length) {

        container.innerHTML = `
            <div class="text-center text-muted py-4">
                <i class="bi bi-check-circle fs-3 text-success"></i>
                <p class="mt-2 mb-0">All products have sufficient stock.</p>
            </div>
        `;

        return;
    }

    container.innerHTML = lowStockProducts
        .slice(0, 5)
        .map(product => `

            <div class="stock-alert-item">

                <div>
                    <strong>${escapeHTML(product.name)}</strong>
                    <small>${escapeHTML(product.category)}</small>
                </div>

                <span class="status-badge status-low">
                    ${product.quantity} left
                </span>

            </div>

        `).join("");
}


/* ==========================================
   RECENT ORDERS
========================================== */

function renderRecentOrders() {

    const tbody = document.getElementById("recentOrdersBody");

    const recent = [...orders]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 5);

    if (!recent.length) {

        tbody.innerHTML = emptyRow(4, "No recent orders.");

        return;
    }

    tbody.innerHTML = recent.map(order => {

        const statusClass = order.status === "CANCELLED"
            ? "status-cancelled"
            : "status-placed";

        return `
            <tr>

                <td><strong>#${order.id}</strong></td>

                <td>${formatDate(order.orderDate)}</td>

                <td>${formatCurrency(order.totalAmount)}</td>

                <td>
                    <span class="status-badge ${statusClass}">
                        ${escapeHTML(order.status)}
                    </span>
                </td>

            </tr>
        `;

    }).join("");
}


/* ==========================================
   HELPER FUNCTIONS
========================================== */

function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount || 0));
}


function formatDate(dateValue) {

    if (!dateValue) return "-";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}


function emptyRow(columns, message) {

    return `
        <tr>
            <td colspan="${columns}"
                class="text-center text-muted py-4">
                ${escapeHTML(message)}
            </td>
        </tr>
    `;
}


function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return characters[character];
    });
}


function showToast(title, message) {

    document.getElementById("toastTitle").textContent = title;

    document.getElementById("toastMessage").textContent = message;

    toastInstance.show();
}
