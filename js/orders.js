// ===== Order Tracking Logic =====

// const API_URL = 'http://localhost:5000/api';
const API_URL = 'https://shopvarse-eweb.onrender.com/api';

let token = localStorage.getItem('token');

const ordersList = document.getElementById('ordersList');
const orderFilters = document.getElementById('orderFilters');
const orderDetailModal = document.getElementById('orderDetailModal');
const orderDetailContent = document.getElementById('orderDetailContent');
const closeOrderDetail = document.getElementById('closeOrderDetail');

// ===== Toast Notification =====
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast show ' + type;
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== API Helper =====
async function apiCall(endpoint, options = {}) {
    try {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Something went wrong');
        }
        return data;
    } catch (error) {
        showToast(error.message, 'error');
        throw error;
    }
}

// ===== Get Status Badge =====
function getStatusBadge(status) {
    const labels = {
        pending: 'Pending',
        confirmed: 'Confirmed',
        processing: 'Processing',
        shipped: 'Shipped',
        out_for_delivery: 'Out for Delivery',
        delivered: 'Delivered',
        cancelled: 'Cancelled'
    };
    return `<span class="order-status ${status}">${labels[status] || status}</span>`;
}

// ===== Format Date =====
function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// ===== Load Orders =====
async function loadOrders(status = 'all') {
    try {
        ordersList.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner"></i>
                <p>Loading your orders...</p>
            </div>
        `;

        const url = status === 'all' ? '/orders' : `/orders?status=${status}`;
        const data = await apiCall(url);

        if (data.orders.length === 0) {
            ordersList.innerHTML = `
                <div class="no-orders">
                    <i class="fas fa-box-open"></i>
                    <h3>No Orders Found</h3>
                    <p>You haven't placed any orders yet. Start shopping!</p>
                    <a href="index.html" class="btn-primary" style="display: inline-block; margin-top: 15px;">
                        Browse Products
                    </a>
                </div>
            `;
            return;
        }

        ordersList.innerHTML = data.orders.map(order => `
            <div class="order-card">
                <div class="order-header">
                    <div>
                        <div class="order-number">Order #${order.orderNumber}</div>
                        <div class="order-date">${formatDate(order.createdAt)}</div>
                    </div>
                    ${getStatusBadge(order.orderStatus)}
                </div>
                
                <div class="order-items">
                    ${order.items.slice(0, 3).map(item => `
                        <div class="order-item">
                            <img src="${item.image || 'https://via.placeholder.com/60x60/e9ecef/6c757d?text=Product'}" alt="${item.name}" />
                            <div class="item-info">
                                <div class="item-name">${item.name}</div>
                                <div class="item-meta">${item.quantity} × $${item.price.toFixed(2)}</div>
                            </div>
                            <div style="font-weight: 600;">$${(item.quantity * item.price).toFixed(2)}</div>
                        </div>
                    `).join('')}
                    ${order.items.length > 3 ? `<div style="color: var(--gray); font-size: 0.9rem; padding-left: 10px;">+ ${order.items.length - 3} more items</div>` : ''}
                </div>
                
                <div class="order-footer">
                    <div class="order-total">Total: $${order.totalAmount.toFixed(2)}</div>
                    <div class="order-actions">
                        <button class="btn-track" onclick="viewOrderDetail('${order._id}')">
                            <i class="fas fa-eye"></i> Track Order
                        </button>
                        ${['pending', 'confirmed', 'processing'].includes(order.orderStatus) ? `
                            <button class="btn-cancel" onclick="cancelOrder('${order._id}')">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `).join('');

    } catch (error) {
        ordersList.innerHTML = `
            <div class="no-orders">
                <i class="fas fa-exclamation-circle" style="color: var(--danger);"></i>
                <h3>Failed to Load Orders</h3>
                <p>${error.message}</p>
                <button onclick="loadOrders()" class="btn-primary" style="margin-top: 15px;">
                    <i class="fas fa-redo"></i> Retry
                </button>
            </div>
        `;
    }
}

// ===== View Order Detail =====
async function viewOrderDetail(orderId) {
    try {
        orderDetailContent.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner"></i>
                <p>Loading order details...</p>
            </div>
        `;
        orderDetailModal.classList.add('active');

        const order = await apiCall(`/orders/${orderId}`);

        const statusSteps = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];
        const currentStatusIndex = statusSteps.indexOf(order.orderStatus);
        const statusLabels = {
            pending: 'Order Placed',
            confirmed: 'Confirmed',
            processing: 'Processing',
            shipped: 'Shipped',
            out_for_delivery: 'Out for Delivery',
            delivered: 'Delivered'
        };

        orderDetailContent.innerHTML = `
            <div class="detail-header">
                <div>
                    <h2>Order #${order.orderNumber}</h2>
                    <div style="color: var(--gray);">${formatDate(order.createdAt)}</div>
                </div>
                ${getStatusBadge(order.orderStatus)}
            </div>

            <div style="margin-bottom: 20px;">
                <h4>Order Status</h4>
                <ul class="tracking-timeline">
                    ${statusSteps.map((status, index) => {
                        const isCompleted = index <= currentStatusIndex;
                        const isActive = index === currentStatusIndex;
                        const historyEntry = order.statusHistory.find(h => h.status === status);
                        return `
                            <li class="${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}">
                                <span class="status-label">${statusLabels[status] || status}</span>
                                ${historyEntry ? `
                                    <span class="status-date">${formatDate(historyEntry.timestamp)}</span>
                                    ${historyEntry.note ? `<div class="status-note">${historyEntry.note}</div>` : ''}
                                ` : '<span class="status-date">Pending</span>'}
                            </li>
                        `;
                    }).join('')}
                    ${order.orderStatus === 'cancelled' ? `
                        <li class="completed" style="color: var(--danger);">
                            <span class="status-label">Cancelled</span>
                            ${order.statusHistory.find(h => h.status === 'cancelled') ? `
                                <span class="status-date">${formatDate(order.statusHistory.find(h => h.status === 'cancelled').timestamp)}</span>
                                <div class="status-note">${order.statusHistory.find(h => h.status === 'cancelled').note || 'Order cancelled'}</div>
                            ` : ''}
                        </li>
                    ` : ''}
                </ul>
            </div>

            ${order.tracking && order.tracking.trackingNumber ? `
                <div style="background: var(--light); padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                    <h4>📦 Tracking Information</h4>
                    <p><strong>Courier:</strong> ${order.tracking.courier || 'N/A'}</p>
                    <p><strong>Tracking Number:</strong> ${order.tracking.trackingNumber}</p>
                    ${order.tracking.trackingUrl ? `<p><a href="${order.tracking.trackingUrl}" target="_blank" style="color: var(--primary);">Track Package →</a></p>` : ''}
                    ${order.tracking.estimatedDelivery ? `<p><strong>Estimated Delivery:</strong> ${formatDate(order.tracking.estimatedDelivery)}</p>` : ''}
                </div>
            ` : ''}

            <div class="detail-address">
                <h4>📬 Shipping Address</h4>
                <p>
                    ${order.shippingAddress.street}<br />
                    ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}<br />
                    ${order.shippingAddress.country}
                </p>
            </div>

            <div style="margin: 20px 0;">
                <h4>🛒 Items (${order.items.length})</h4>
                ${order.items.map(item => `
                    <div class="order-item">
                        <img src="${item.image || 'https://via.placeholder.com/60x60/e9ecef/6c757d?text=Product'}" alt="${item.name}" />
                        <div class="item-info">
                            <div class="item-name">${item.name}</div>
                            <div class="item-meta">${item.quantity} × $${item.price.toFixed(2)}</div>
                        </div>
                        <div style="font-weight: 600;">$${(item.quantity * item.price).toFixed(2)}</div>
                    </div>
                `).join('')}
            </div>

            <div style="border-top: 2px solid var(--gray-light); padding-top: 15px;">
                <div style="display: flex; justify-content: space-between; font-weight: 600;">
                    <span>Total</span>
                    <span style="font-size: 1.3rem; color: var(--primary);">$${order.totalAmount.toFixed(2)}</span>
                </div>
                <div style="display: flex; justify-content: space-between; color: var(--gray); font-size: 0.9rem; margin-top: 5px;">
                    <span>Payment Method</span>
                    <span>${order.paymentMethod.toUpperCase()}</span>
                </div>
                <div style="display: flex; justify-content: space-between; color: var(--gray); font-size: 0.9rem;">
                    <span>Payment Status</span>
                    <span>${order.paymentStatus}</span>
                </div>
            </div>

            <div style="margin-top: 20px; display: flex; gap: 10px; flex-wrap: wrap;">
                ${['pending', 'confirmed', 'processing'].includes(order.orderStatus) ? `
                    <button class="btn-cancel" onclick="cancelOrder('${order._id}')" style="padding: 10px 20px;">
                        <i class="fas fa-times"></i> Cancel Order
                    </button>
                ` : ''}
                <button onclick="closeModal(orderDetailModal)" class="btn-secondary" style="padding: 10px 20px;">
                    Close
                </button>
            </div>
        `;

    } catch (error) {
        orderDetailContent.innerHTML = `
            <div style="text-align: center; padding: 40px;">
                <i class="fas fa-exclamation-circle" style="font-size: 3rem; color: var(--danger);"></i>
                <h3>Failed to Load Order</h3>
                <p>${error.message}</p>
                <button onclick="viewOrderDetail('${orderId}')" class="btn-primary" style="margin-top: 15px;">Retry</button>
            </div>
        `;
    }
}

// ===== Cancel Order =====
async function cancelOrder(orderId) {
    const reason = prompt('Reason for cancellation (optional):');
    if (reason === null) return;

    try {
        const result = await apiCall(`/orders/${orderId}/cancel`, {
            method: 'POST',
            body: JSON.stringify({ reason: reason || 'Cancelled by user' })
        });
        
        showToast('Order cancelled successfully!');
        loadOrders(document.querySelector('.order-filters .active')?.dataset.status || 'all');
        closeModal(orderDetailModal);
    } catch (error) {
        showToast('Failed to cancel order: ' + error.message, 'error');
    }
}

// ===== Modal Controls =====
function closeModal(modal) {
    modal.classList.remove('active');
}

closeOrderDetail.addEventListener('click', () => closeModal(orderDetailModal));
window.addEventListener('click', (e) => {
    if (e.target === orderDetailModal) closeModal(orderDetailModal);
});

// ===== Filter Buttons =====
orderFilters.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON') {
        document.querySelectorAll('.order-filters button').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        loadOrders(e.target.dataset.status);
    }
});

// ===== Auth Check =====
async function checkAuth() {
    if (!token) {
        window.location.href = 'index.html';
        return;
    }
    try {
        const user = await apiCall('/auth/me');
        updateUIForUser(user);
    } catch (error) {
        localStorage.removeItem('token');
        token = null;
        window.location.href = 'index.html';
    }
}

function updateUIForUser(user) {
    const authLinks = document.querySelector('.auth-links');
    if (user) {
        authLinks.innerHTML = `
            <a href="#" style="font-weight: 600; color: var(--primary);">
                <i class="fas fa-user"></i> ${user.name}
            </a>
            <a href="#" onclick="logout()" style="color: var(--danger);">
                <i class="fas fa-sign-out-alt"></i> Logout
            </a>
        `;
    }
}

function logout() {
    localStorage.removeItem('token');
    token = null;
    window.location.href = 'index.html';
}

// ===== Initialize =====
checkAuth();
loadOrders();