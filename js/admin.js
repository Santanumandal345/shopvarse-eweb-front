// ===== ADMIN PANEL LOGIC =====

// const API_URL = 'http://localhost:5000/api';
const API_URL = 'https://shopvarse-eweb.onrender.com/api';

let token = localStorage.getItem('token');
let currentUser = null;
let selectedOrders = new Set();

// ===== Toast =====
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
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

// ===== Check Admin Access =====
async function checkAdminAccess() {
    if (!token) {
        window.location.href = 'index.html';
        return false;
    }
    
    try {
        const user = await apiCall('/auth/me');
        currentUser = user;
        
        if (user.role !== 'admin') {
            showToast('Access denied. Admin only.', 'error');
            setTimeout(() => window.location.href = 'index.html', 1500);
            return false;
        }
        
        const adminName = document.getElementById('adminName');
        if (adminName) adminName.textContent = user.name;
        return true;
    } catch (error) {
        window.location.href = 'index.html';
        return false;
    }
}

// ===== Navigation =====
document.querySelectorAll('.admin-menu li[data-section]').forEach(item => {
    item.addEventListener('click', function() {
        const section = this.dataset.section;
        document.querySelectorAll('.admin-menu li').forEach(el => el.classList.remove('active'));
        this.classList.add('active');
        document.querySelectorAll('.admin-section').forEach(el => el.classList.remove('active'));
        const target = document.getElementById(`section-${section}`);
        if (target) target.classList.add('active');
        
        if (section === 'dashboard') loadDashboard();
        if (section === 'orders') loadOrders();
        if (section === 'pending-orders') loadPendingOrders();
        if (section === 'products') loadProducts();
        if (section === 'users') loadUsers();
    });
});

// ===== Dashboard =====
async function loadDashboard() {
    try {
        const data = await apiCall('/admin/dashboard/stats');
        const stats = data.stats;
        
        const statsGrid = document.getElementById('statsGrid');
        if (statsGrid) {
            statsGrid.innerHTML = `
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-shopping-cart"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.totalOrders}</span>
                        <span class="stat-label">Total Orders</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-dollar-sign"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">$${stats.totalRevenue.toFixed(2)}</span>
                        <span class="stat-label">Total Revenue</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-clock"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.pendingOrders}</span>
                        <span class="stat-label">Pending</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-check-circle"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.confirmedOrders || 0}</span>
                        <span class="stat-label">Approved</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-times-circle"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.rejectedOrders || 0}</span>
                        <span class="stat-label">Rejected</span>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-users"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${stats.totalUsers}</span>
                        <span class="stat-label">Users</span>
                    </div>
                </div>
            `;
        }
        
        // Update badges
        const orderBadge = document.getElementById('orderBadge');
        const pendingBadge = document.getElementById('pendingBadge');
        if (orderBadge) orderBadge.textContent = stats.totalOrders || 0;
        if (pendingBadge) pendingBadge.textContent = stats.pendingOrders || 0;
        
        // Recent Orders
        const container = document.getElementById('recentOrders');
        if (container) {
            if (data.recentOrders.length === 0) {
                container.innerHTML = '<div class="loading">No orders yet</div>';
                return;
            }
            
            container.innerHTML = `
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Order #</th>
                            <th>Customer</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Date</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.recentOrders.map(order => `
                            <tr>
                                <td><strong>${order.orderNumber}</strong></td>
                                <td>${order.user?.name || 'N/A'}</td>
                                <td>$${order.totalAmount.toFixed(2)}</td>
                                <td><span class="status-badge ${order.orderStatus}">${order.orderStatus}</span></td>
                                <td>${new Date(order.createdAt).toLocaleDateString()}</td>
                                <td>
                                    <button class="btn-action btn-view" onclick="viewOrder('${order._id}')">View</button>
                                    ${order.orderStatus === 'pending' ? `
                                        <button class="btn-action btn-approve" onclick="approveOrder('${order._id}')">Approve</button>
                                        <button class="btn-action btn-reject" onclick="rejectOrder('${order._id}')">Reject</button>
                                    ` : ''}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        }
    } catch (error) {
        console.error('Dashboard error:', error);
        showToast('Failed to load dashboard', 'error');
    }
}

// ===== Orders =====
async function loadOrders() {
    try {
        const statusFilter = document.getElementById('orderStatusFilter');
        const searchInput = document.getElementById('orderSearch');
        const status = statusFilter ? statusFilter.value : 'all';
        const search = searchInput ? searchInput.value : '';
        
        let url = `/admin/orders?limit=50`;
        if (status !== 'all') url += `&status=${status}`;
        if (search) url += `&search=${search}`;
        
        const data = await apiCall(url);
        const container = document.getElementById('ordersList');
        
        if (!container) return;
        
        if (data.orders.length === 0) {
            container.innerHTML = '<div class="loading">No orders found</div>';
            return;
        }
        
        container.innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th><input type="checkbox" id="selectAll" onchange="toggleSelectAll()" /></th>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.orders.map(order => `
                        <tr>
                            <td><input type="checkbox" class="order-checkbox" value="${order._id}" onchange="updateSelection()" /></td>
                            <td><strong>${order.orderNumber}</strong></td>
                            <td>${order.user?.name || 'N/A'}</td>
                            <td>${order.items.length}</td>
                            <td>$${order.totalAmount.toFixed(2)}</td>
                            <td><span class="status-badge ${order.orderStatus}">${order.orderStatus}</span></td>
                            <td>${new Date(order.createdAt).toLocaleDateString()}</td>
                            <td>
                                <div class="order-actions" style="display: flex; flex-wrap: wrap; gap: 3px;">
                                    <button class="btn-action btn-view" onclick="viewOrder('${order._id}')">View</button>
                                    ${order.orderStatus === 'pending' ? `
                                        <button class="btn-action btn-approve" onclick="approveOrder('${order._id}')">Approve</button>
                                        <button class="btn-action btn-reject" onclick="rejectOrder('${order._id}')">Reject</button>
                                    ` : ''}
                                    ${order.orderStatus === 'confirmed' ? `
                                        <button class="btn-action btn-process" onclick="updateOrderStatus('${order._id}', 'processing')">Process</button>
                                    ` : ''}
                                    ${order.orderStatus === 'processing' ? `
                                        <button class="btn-action btn-shipped" onclick="updateOrderStatus('${order._id}', 'shipped')">Ship</button>
                                    ` : ''}
                                    ${order.orderStatus === 'shipped' ? `
                                        <button class="btn-action btn-delivered" onclick="updateOrderStatus('${order._id}', 'delivered')">Deliver</button>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        console.error('Orders error:', error);
        showToast('Failed to load orders', 'error');
    }
}

// ===== Pending Orders =====
async function loadPendingOrders() {
    try {
        const data = await apiCall('/admin/orders?status=pending&limit=50');
        const container = document.getElementById('pendingOrdersList');
        const pendingCount = document.getElementById('pendingCount');
        
        if (!container) return;
        if (pendingCount) pendingCount.textContent = `(${data.total} pending)`;
        
        if (data.orders.length === 0) {
            container.innerHTML = '<div class="loading">No pending orders 🎉</div>';
            return;
        }
        
        container.innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.orders.map(order => `
                        <tr>
                            <td><strong>${order.orderNumber}</strong></td>
                            <td>${order.user?.name || 'N/A'}</td>
                            <td>${order.items.length}</td>
                            <td>$${order.totalAmount.toFixed(2)}</td>
                            <td>${new Date(order.createdAt).toLocaleDateString()}</td>
                            <td>
                                <div class="order-actions" style="display: flex; flex-wrap: wrap; gap: 3px;">
                                    <button class="btn-action btn-view" onclick="viewOrder('${order._id}')">View</button>
                                    <button class="btn-action btn-approve" onclick="approveOrder('${order._id}')">Approve</button>
                                    <button class="btn-action btn-reject" onclick="rejectOrder('${order._id}')">Reject</button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        console.error('Pending orders error:', error);
        showToast('Failed to load pending orders', 'error');
    }
}

// ===== Approve Order =====
async function approveOrder(orderId) {
    const note = prompt('Add approval note (optional):');
    if (note === null) return;
    
    try {
        await apiCall(`/admin/orders/${orderId}/approve`, {
            method: 'PUT',
            body: JSON.stringify({ note: note || 'Approved by admin' })
        });
        showToast('✅ Order approved successfully!');
        loadDashboard();
        loadOrders();
        loadPendingOrders();
        closeModal('orderDetailModal');
    } catch (error) {
        showToast('Failed to approve order', 'error');
    }
}

// ===== Reject Order =====
async function rejectOrder(orderId) {
    const reason = prompt('Enter rejection reason:');
    if (reason === null) return;
    if (!confirm('Reject this order? Stock will be restored.')) return;
    
    try {
        await apiCall(`/admin/orders/${orderId}/reject`, {
            method: 'PUT',
            body: JSON.stringify({ reason: reason || 'Rejected by admin' })
        });
        showToast('❌ Order rejected successfully!');
        loadDashboard();
        loadOrders();
        loadPendingOrders();
        closeModal('orderDetailModal');
    } catch (error) {
        showToast('Failed to reject order', 'error');
    }
}

// ===== Update Order Status =====
async function updateOrderStatus(orderId, newStatus) {
    const note = prompt(`Add a note for ${newStatus} (optional):`);
    if (note === null) return;
    
    try {
        await apiCall(`/admin/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ 
                status: newStatus,
                note: note || `Order ${newStatus} by admin`
            })
        });
        showToast(`✅ Order ${newStatus} successfully!`);
        loadDashboard();
        loadOrders();
        loadPendingOrders();
        closeModal('orderDetailModal');
    } catch (error) {
        showToast(`Failed to ${newStatus} order`, 'error');
    }
}

// ===== View Order Detail =====
async function viewOrder(orderId) {
    try {
        const order = await apiCall(`/admin/orders/${orderId}`);
        const content = document.getElementById('orderDetailContent');
        
        if (!content) return;
        
        content.innerHTML = `
            <h3>Order #${order.orderNumber}</h3>
            <p><strong>Customer:</strong> ${order.user?.name || 'N/A'} (${order.user?.email || 'N/A'})</p>
            <p><strong>Date:</strong> ${new Date(order.createdAt).toLocaleString()}</p>
            <p><strong>Status:</strong> <span class="status-badge ${order.orderStatus}">${order.orderStatus}</span></p>
            <p><strong>Payment:</strong> ${order.paymentMethod.toUpperCase()} - ${order.paymentStatus}</p>
            <p><strong>Total:</strong> <span style="font-size: 1.3rem; color: var(--primary); font-weight: 700;">$${order.totalAmount.toFixed(2)}</span></p>
            
            <h4 style="margin-top: 15px;">Items</h4>
            ${order.items.map(item => `
                <div style="display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #eee;">
                    <span>${item.name} × ${item.quantity}</span>
                    <span>$${(item.price * item.quantity).toFixed(2)}</span>
                </div>
            `).join('')}
            
            ${order.statusHistory && order.statusHistory.length > 0 ? `
                <h4 style="margin-top: 15px;">Status History</h4>
                ${order.statusHistory.map(entry => `
                    <div style="display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #f0f0f0; font-size: 0.9rem;">
                        <span><span class="status-badge ${entry.status}">${entry.status}</span></span>
                        <span>${new Date(entry.timestamp).toLocaleString()}</span>
                        ${entry.note ? `<span style="color: var(--gray);">${entry.note}</span>` : ''}
                    </div>
                `).join('')}
            ` : ''}
            
            <div class="detail-actions">
                ${order.orderStatus === 'pending' ? `
                    <button class="btn-approve" onclick="approveOrder('${order._id}')"><i class="fas fa-check"></i> Approve</button>
                    <button class="btn-reject" onclick="rejectOrder('${order._id}')"><i class="fas fa-times"></i> Reject</button>
                ` : ''}
                ${order.orderStatus === 'confirmed' ? `
                    <button class="btn-process" onclick="updateOrderStatus('${order._id}', 'processing')"><i class="fas fa-cogs"></i> Process</button>
                ` : ''}
                ${order.orderStatus === 'processing' ? `
                    <button class="btn-shipped" onclick="updateOrderStatus('${order._id}', 'shipped')"><i class="fas fa-truck"></i> Ship</button>
                ` : ''}
                ${order.orderStatus === 'shipped' ? `
                    <button class="btn-delivered" onclick="updateOrderStatus('${order._id}', 'delivered')"><i class="fas fa-check-circle"></i> Deliver</button>
                ` : ''}
                <button onclick="closeModal('orderDetailModal')" class="btn-secondary">Close</button>
            </div>
        `;
        
        const modal = document.getElementById('orderDetailModal');
        if (modal) modal.classList.add('active');
    } catch (error) {
        showToast('Failed to load order', 'error');
        console.error('View order error:', error);
    }
}

// ===== Bulk Actions =====
async function bulkAction(action) {
    const orderIds = Array.from(selectedOrders);
    if (orderIds.length === 0) {
        showToast('No orders selected', 'error');
        return;
    }
    
    if (!confirm(`${action} ${orderIds.length} orders?`)) return;
    
    try {
        const result = await apiCall('/admin/orders/bulk-action', {
            method: 'POST',
            body: JSON.stringify({
                orderIds,
                action,
                note: `Bulk ${action} by admin`
            })
        });
        showToast(`✅ ${result.message}`);
        clearSelection();
        loadDashboard();
        loadOrders();
        loadPendingOrders();
    } catch (error) {
        showToast('Bulk action failed', 'error');
    }
}

// ===== Selection =====
function toggleSelectAll() {
    const checkboxes = document.querySelectorAll('.order-checkbox');
    const selectAll = document.getElementById('selectAll');
    if (!selectAll) return;
    checkboxes.forEach(cb => cb.checked = selectAll.checked);
    updateSelection();
}

function updateSelection() {
    const checkboxes = document.querySelectorAll('.order-checkbox:checked');
    selectedOrders = new Set(Array.from(checkboxes).map(cb => cb.value));
    
    const bulkActions = document.getElementById('bulkActions');
    const selectedCount = document.getElementById('selectedCount');
    
    if (bulkActions) {
        if (selectedOrders.size > 0) {
            bulkActions.classList.add('show');
        } else {
            bulkActions.classList.remove('show');
        }
    }
    if (selectedCount) selectedCount.textContent = selectedOrders.size;
}

function clearSelection() {
    document.querySelectorAll('.order-checkbox').forEach(cb => cb.checked = false);
    selectedOrders.clear();
    const bulkActions = document.getElementById('bulkActions');
    if (bulkActions) bulkActions.classList.remove('show');
    const selectAll = document.getElementById('selectAll');
    if (selectAll) selectAll.checked = false;
}

// ===== Products =====
async function loadProducts() {
    try {
        const data = await apiCall('/admin/products?limit=50');
        const container = document.getElementById('productsList');
        
        if (!container) return;
        
        if (data.products.length === 0) {
            container.innerHTML = '<div class="loading">No products</div>';
            return;
        }
        
        container.innerHTML = data.products.map(product => `
            <div class="product-card-admin">
                <img src="${product.images[0] || 'https://via.placeholder.com/300x300/e9ecef/6c757d?text=Product'}" alt="${product.name}" />
                <div class="product-info">
                    <div class="product-name">${product.name}</div>
                    <div class="product-price">$${product.price.toFixed(2)}</div>
                    <div style="font-size: 0.85rem; color: var(--gray);">Stock: ${product.stock}</div>
                    <div style="font-size: 0.85rem; color: var(--gray);">${product.category}</div>
                    ${product.isFeatured ? '<span style="color: var(--primary);">★ Featured</span>' : ''}
                </div>
                <div class="product-actions">
                    <button class="btn-action btn-edit" onclick="editProduct('${product._id}')">Edit</button>
                    <button class="btn-action btn-delete" onclick="deleteProduct('${product._id}')">Delete</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Products error:', error);
        showToast('Failed to load products', 'error');
    }
}

// ===== Product CRUD =====
function showAddProduct() {
    const modal = document.getElementById('productModal');
    const title = document.getElementById('productModalTitle');
    const form = document.getElementById('productForm');
    const idField = document.getElementById('productId');
    
    if (title) title.textContent = 'Add Product';
    if (idField) idField.value = '';
    if (form) form.reset();
    if (modal) modal.classList.add('active');
}

async function editProduct(productId) {
    try {
        const data = await apiCall(`/admin/products?limit=100`);
        const product = data.products.find(p => p._id === productId);
        if (!product) {
            showToast('Product not found', 'error');
            return;
        }
        
        const title = document.getElementById('productModalTitle');
        const idField = document.getElementById('productId');
        const nameField = document.getElementById('productName');
        const descField = document.getElementById('productDescription');
        const priceField = document.getElementById('productPrice');
        const stockField = document.getElementById('productStock');
        const catField = document.getElementById('productCategory');
        const imgField = document.getElementById('productImages');
        const featuredField = document.getElementById('productFeatured');
        
        if (title) title.textContent = 'Edit Product';
        if (idField) idField.value = product._id;
        if (nameField) nameField.value = product.name;
        if (descField) descField.value = product.description;
        if (priceField) priceField.value = product.price;
        if (stockField) stockField.value = product.stock;
        if (catField) catField.value = product.category;
        if (imgField) imgField.value = product.images[0] || '';
        if (featuredField) featuredField.checked = product.isFeatured;
        
        const modal = document.getElementById('productModal');
        if (modal) modal.classList.add('active');
    } catch (error) {
        showToast('Failed to load product', 'error');
    }
}

// ===== Product Form Submit =====
const productForm = document.getElementById('productForm');
if (productForm) {
    productForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const productId = document.getElementById('productId')?.value || '';
        const nameField = document.getElementById('productName');
        const descField = document.getElementById('productDescription');
        const priceField = document.getElementById('productPrice');
        const stockField = document.getElementById('productStock');
        const catField = document.getElementById('productCategory');
        const imgField = document.getElementById('productImages');
        const featuredField = document.getElementById('productFeatured');
        
        const data = {
            name: nameField ? nameField.value.trim() : '',
            description: descField ? descField.value.trim() : '',
            price: priceField ? parseFloat(priceField.value) : 0,
            stock: stockField ? parseInt(stockField.value) : 0,
            category: catField ? catField.value : '',
            images: [imgField ? imgField.value.trim() : ''],
            isFeatured: featuredField ? featuredField.checked : false
        };
        
        try {
            if (productId) {
                await apiCall(`/admin/products/${productId}`, { method: 'PUT', body: JSON.stringify(data) });
                showToast('Product updated successfully!');
            } else {
                await apiCall('/admin/products', { method: 'POST', body: JSON.stringify(data) });
                showToast('Product created successfully!');
            }
            closeProductModal();
            loadProducts();
        } catch (error) {
            showToast('Failed to save product', 'error');
        }
    });
}

async function deleteProduct(productId) {
    if (!confirm('Delete this product?')) return;
    try {
        await apiCall(`/admin/products/${productId}`, { method: 'DELETE' });
        showToast('Product deleted successfully!');
        loadProducts();
    } catch (error) {
        showToast('Failed to delete product', 'error');
    }
}

// ===== Users =====
async function loadUsers() {
    try {
        const searchInput = document.getElementById('userSearch');
        const search = searchInput ? searchInput.value : '';
        let url = '/admin/users?limit=50';
        if (search) url += `&search=${search}`;
        
        const data = await apiCall(url);
        const container = document.getElementById('usersList');
        
        if (!container) return;
        
        if (data.users.length === 0) {
            container.innerHTML = '<div class="loading">No users</div>';
            return;
        }
        
        container.innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Joined</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.users.map(user => `
                        <tr>
                            <td><strong>${user.name}</strong></td>
                            <td>${user.email}</td>
                            <td><span class="status-badge ${user.role}">${user.role}</span></td>
                            <td>${user.isActive ? '✅ Active' : '❌ Inactive'}</td>
                            <td>${new Date(user.createdAt).toLocaleDateString()}</td>
                            <td>
                                <button class="btn-action btn-edit" onclick="toggleUserStatus('${user._id}', ${user.isActive})">
                                    ${user.isActive ? 'Deactivate' : 'Activate'}
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        console.error('Users error:', error);
        showToast('Failed to load users', 'error');
    }
}

async function toggleUserStatus(userId, isActive) {
    const action = isActive ? 'deactivate' : 'activate';
    if (!confirm(`${action} this user?`)) return;
    try {
        await apiCall(`/admin/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify({ isActive: !isActive })
        });
        showToast(`User ${action}d successfully!`);
        loadUsers();
    } catch (error) {
        showToast('Failed to update user', 'error');
    }
}

// ===== Modal Controls =====
function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('active');
}

function closeProductModal() {
    const modal = document.getElementById('productModal');
    if (modal) modal.classList.remove('active');
}

const closeOrderModal = document.getElementById('closeOrderModal');
if (closeOrderModal) {
    closeOrderModal.addEventListener('click', () => closeModal('orderDetailModal'));
}

const closeProductModalBtn = document.getElementById('closeProductModal');
if (closeProductModalBtn) {
    closeProductModalBtn.addEventListener('click', closeProductModal);
}

// ===== Event Listeners =====
const statusFilter = document.getElementById('orderStatusFilter');
if (statusFilter) statusFilter.addEventListener('change', loadOrders);

const orderSearch = document.getElementById('orderSearch');
if (orderSearch) orderSearch.addEventListener('input', loadOrders);

const userSearch = document.getElementById('userSearch');
if (userSearch) userSearch.addEventListener('input', loadUsers);

// ===== Logout =====
function logout() {
    localStorage.removeItem('token');
    token = null;
    window.location.href = 'index.html';
}

// ===== Initialize =====
(async function init() {
    const hasAccess = await checkAdminAccess();
    if (hasAccess) {
        loadDashboard();
        // Auto refresh every 30 seconds
        setInterval(loadDashboard, 30000);
    }
})();

// ===== EXPOSE FUNCTIONS GLOBALLY =====
window.approveOrder = approveOrder;
window.rejectOrder = rejectOrder;
window.updateOrderStatus = updateOrderStatus;
window.viewOrder = viewOrder;
window.bulkAction = bulkAction;
window.toggleSelectAll = toggleSelectAll;
window.updateSelection = updateSelection;
window.clearSelection = clearSelection;
window.showAddProduct = showAddProduct;
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
window.toggleUserStatus = toggleUserStatus;
window.closeModal = closeModal;
window.closeProductModal = closeProductModal;
window.logout = logout;
window.loadOrders = loadOrders;
window.loadPendingOrders = loadPendingOrders;
window.loadProducts = loadProducts;
window.loadUsers = loadUsers;
window.loadDashboard = loadDashboard;