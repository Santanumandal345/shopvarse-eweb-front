


// ===== CART FUNCTIONALITY =====

const cartModal = document.getElementById('cartModal');
const cartBtn = document.getElementById('cartBtn');
const closeCart = document.getElementById('closeCart');
const cartItems = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');

// ===== CART STATE =====
let cart = { items: [], total: 0 };

// ===== MODAL CONTROLS =====
if (cartBtn) {
    cartBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (!token) {
            showToast('Please login first', 'error');
            if (typeof openModal === 'function') {
                openModal(loginModal);
            }
            return;
        }
        if (typeof openModal === 'function') {
            openModal(cartModal);
        }
        renderCart();
    });
}

if (closeCart) {
    closeCart.addEventListener('click', () => {
        if (typeof closeModal === 'function') {
            closeModal(cartModal);
        }
    });
}

window.addEventListener('click', (e) => {
    if (e.target === cartModal && typeof closeModal === 'function') {
        closeModal(cartModal);
    }
});

// ===== LOAD CART =====
async function loadCart() {
    try {
        if (!token) {
            cart = { items: [], total: 0 };
            updateCartUI();
            console.log('📦 Cart: No token, empty cart');
            return;
        }
        
        console.log('🔄 Loading cart...');
        const data = await apiCall('/cart');
        cart = data;
        console.log('✅ Cart loaded:', cart);
        updateCartUI();
        return cart;
    } catch (error) {
        console.error('❌ Failed to load cart:', error);
        cart = { items: [], total: 0 };
        updateCartUI();
        return cart;
    }
}

// ===== ADD TO CART =====
async function addToCart(productId) {
    if (!token) {
        showToast('Please login to add items to cart', 'error');
        if (typeof openModal === 'function') {
            openModal(loginModal);
        }
        return;
    }
    
    try {
        console.log(`🛒 Adding product ${productId} to cart...`);
        const data = await apiCall('/cart/add', {
            method: 'POST',
            body: JSON.stringify({ productId, quantity: 1 })
        });
        
        cart = data.cart;
        updateCartUI();
        showToast('✅ Item added to cart! 🛒');
        console.log('✅ Cart after add:', cart);
        
        // Play notification sound
        playNotificationSound();
        
        // Force badge update after a short delay
        setTimeout(() => {
            forceBadgeUpdate();
        }, 100);
        
    } catch (error) {
        console.error('❌ Failed to add to cart:', error);
        showToast('Failed to add to cart', 'error');
    }
}

// ===== FORCE BADGE UPDATE =====
function forceBadgeUpdate() {
    const count = cart.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
    
    console.log(`🔔 Force updating badges to count: ${count}`);
    
    // Update all cart badges on the page
    const badges = document.querySelectorAll('#cartCount');
    badges.forEach(badge => {
        if (badge) {
            badge.textContent = count;
            if (count > 0) {
                badge.style.display = 'inline';
                badge.style.visibility = 'visible';
                badge.style.opacity = '1';
                badge.classList.add('show');
            } else {
                badge.style.display = 'none';
                badge.style.visibility = 'hidden';
                badge.style.opacity = '0';
                badge.classList.remove('show');
            }
        }
    });
    
    // Also update any elements with cart-count class
    const cartCounts = document.querySelectorAll('.cart-count, .cart-badge');
    cartCounts.forEach(el => {
        if (el && el.id !== 'cartCount') {
            el.textContent = count;
            el.style.display = count > 0 ? 'inline' : 'none';
        }
    });
}

// ===== PLAY NOTIFICATION SOUND =====
function playNotificationSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.3);
    } catch (e) {
        if (navigator.vibrate) {
            navigator.vibrate(50);
        }
    }
}

// ===== UPDATE CART ITEM =====
async function updateCartItem(productId, quantity) {
    if (quantity < 1) {
        await removeFromCart(productId);
        return;
    }
    
    try {
        console.log(`🔄 Updating cart item ${productId} to quantity ${quantity}`);
        const data = await apiCall('/cart/update', {
            method: 'PUT',
            body: JSON.stringify({ productId, quantity })
        });
        
        cart = data.cart;
        updateCartUI();
        renderCart();
        forceBadgeUpdate();
        console.log('✅ Cart after update:', cart);
    } catch (error) {
        console.error('❌ Failed to update cart:', error);
        showToast('Failed to update cart', 'error');
    }
}

// ===== REMOVE FROM CART =====
async function removeFromCart(productId) {
    try {
        console.log(`🗑️ Removing product ${productId} from cart`);
        const data = await apiCall(`/cart/remove/${productId}`, {
            method: 'DELETE'
        });
        
        cart = data.cart;
        updateCartUI();
        renderCart();
        forceBadgeUpdate();
        showToast('Item removed from cart');
        console.log('✅ Cart after removal:', cart);
    } catch (error) {
        console.error('❌ Failed to remove from cart:', error);
        showToast('Failed to remove item', 'error');
    }
}

// ===== RENDER CART =====
function renderCart() {
    if (!cartItems) return;
    
    if (!cart.items || cart.items.length === 0) {
        cartItems.innerHTML = `
            <div style="text-align: center; padding: 40px 0;">
                <i class="fas fa-shopping-cart" style="font-size: 4rem; color: #ccc; display: block; margin-bottom: 15px;"></i>
                <p class="empty-cart">Your cart is empty</p>
                <p style="color: #999; font-size: 0.9rem;">Browse products and add items to get started!</p>
            </div>
        `;
        if (cartTotal) cartTotal.textContent = '$0.00';
        if (checkoutBtn) checkoutBtn.style.display = 'none';
        return;
    }
    
    if (checkoutBtn) checkoutBtn.style.display = 'block';
    if (cartTotal) cartTotal.textContent = `$${cart.total.toFixed(2)}`;
    
    cartItems.innerHTML = cart.items.map(item => `
        <div class="cart-item" data-product-id="${item.productId}">
            <img src="${item.image || 'https://via.placeholder.com/60x60/e9ecef/6c757d?text=Product'}" 
                 alt="${item.name}" 
                 onerror="this.src='https://via.placeholder.com/60x60/e9ecef/6c757d?text=Product'" />
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p>$${item.price.toFixed(2)}</p>
            </div>
            <div class="cart-item-quantity">
                <button onclick="updateCartItem('${item.productId}', ${item.quantity - 1})">-</button>
                <span>${item.quantity}</span>
                <button onclick="updateCartItem('${item.productId}', ${item.quantity + 1})">+</button>
            </div>
            <span class="cart-item-remove" onclick="removeFromCart('${item.productId}')">
                <i class="fas fa-trash"></i>
            </span>
        </div>
    `).join('');
}

// ===== UPDATE UI - Cart Badge =====
function updateCartUI() {
    const count = cart.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
    
    console.log(`🛒 Updating cart badges to: ${count}`);
    
    // Update all cart badges on the page
    const badges = document.querySelectorAll('#cartCount');
    badges.forEach(badge => {
        if (badge) {
            badge.textContent = count;
            if (count > 0) {
                badge.style.display = 'inline';
                badge.style.visibility = 'visible';
                badge.style.opacity = '1';
                badge.classList.add('show');
            } else {
                badge.style.display = 'none';
                badge.style.visibility = 'hidden';
                badge.style.opacity = '0';
                badge.classList.remove('show');
            }
        }
    });
    
    // Also update any elements with cart-count class
    const cartCounts = document.querySelectorAll('.cart-count');
    cartCounts.forEach(el => {
        if (el) {
            el.textContent = count;
            el.style.display = count > 0 ? 'inline' : 'none';
        }
    });
}

// ===== CHECKOUT =====
if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
        if (!cart.items || cart.items.length === 0) {
            showToast('Your cart is empty! Add items first.', 'error');
            return;
        }
        console.log('🔄 Proceeding to checkout with cart:', cart);
        if (typeof closeModal === 'function') {
            closeModal(cartModal);
        }
        if (typeof openModal === 'function') {
            openModal(document.getElementById('checkoutModal'));
        }
    });
}

// ===== EXPOSE FUNCTIONS GLOBALLY =====
window.addToCart = addToCart;
window.updateCartItem = updateCartItem;
window.removeFromCart = removeFromCart;
window.loadCart = loadCart;
window.renderCart = renderCart;
window.updateCartUI = updateCartUI;
window.forceBadgeUpdate = forceBadgeUpdate;

// ===== INITIALIZE =====
// Load cart on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log('📦 Initializing cart...');
    // Wait a bit for auth to initialize
    setTimeout(() => {
        loadCart();
        // Force badge update after 1 second
        setTimeout(forceBadgeUpdate, 1000);
    }, 500);
});

// Also try to load when auth state changes
const originalCheckAuth = window.checkAuthState;
if (originalCheckAuth) {
    window.checkAuthState = async function() {
        const result = await originalCheckAuth();
        if (typeof loadCart === 'function') {
            loadCart();
            setTimeout(forceBadgeUpdate, 500);
        }
        return result;
    };
}

// Listen for cart updates from other pages
window.addEventListener('storage', function(e) {
    if (e.key === 'cartUpdated') {
        console.log('📦 Cart updated from another tab, reloading...');
        loadCart();
        setTimeout(forceBadgeUpdate, 500);
    }
});

// Function to notify other tabs about cart updates
function notifyCartUpdate() {
    localStorage.setItem('cartUpdated', Date.now().toString());
}