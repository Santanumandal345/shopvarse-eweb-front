// ===== PAYMENT & CHECKOUT =====

const checkoutModal = document.getElementById('checkoutModal');
const closeCheckout = document.getElementById('closeCheckout');
const checkoutForm = document.getElementById('checkoutForm');
const placeOrderBtn = document.getElementById('placeOrderBtn');

// ===== MODAL CONTROLS =====
closeCheckout.addEventListener('click', () => closeModal(checkoutModal));

window.addEventListener('click', (e) => {
    if (e.target === checkoutModal) closeModal(checkoutModal);
});

// ===== CHECKOUT SUBMIT =====
checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!token) {
        showToast('Please login to checkout', 'error');
        return;
    }
    
    // Check if cart has items
    if (!cart.items || cart.items.length === 0) {
        showToast('Your cart is empty! Add items first.', 'error');
        return;
    }
    
    const shippingAddress = {
        street: document.getElementById('addressStreet').value.trim(),
        city: document.getElementById('addressCity').value.trim(),
        state: document.getElementById('addressState').value.trim(),
        zipCode: document.getElementById('addressZip').value.trim(),
        country: document.getElementById('addressCountry').value.trim()
    };
    
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    
    console.log('📦 Placing order with:', {
        shippingAddress,
        paymentMethod,
        cartItems: cart.items.length,
        total: cart.total
    });
    
    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = 'Processing...';
    
    try {
        // Confirm order directly
        const orderData = await confirmOrder({
            paymentId: `order_${Date.now()}`,
            paymentMethod: paymentMethod,
            paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
            shippingAddress: shippingAddress
        });
        
        showToast(`✅ Order confirmed! 🎉 Order #${orderData.orderId.slice(-6)}`);
        closeModal(checkoutModal);
        checkoutForm.reset();
        
        // Reset cart
        cart = { items: [], total: 0 };
        updateCartUI();
        
    } catch (error) {
        console.error('❌ Order failed:', error);
        showToast('Payment failed: ' + error.message, 'error');
    } finally {
        placeOrderBtn.disabled = false;
        placeOrderBtn.textContent = 'Place Order';
    }
});

// ===== CONFIRM ORDER =====
async function confirmOrder(orderData) {
    try {
        console.log('🔄 Confirming order with data:', orderData);
        
        const data = await apiCall('/payment/confirm-order', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
        
        console.log('✅ Order confirmed:', data);
        return data;
        
    } catch (error) {
        console.error('❌ Order confirmation failed:', error);
        throw new Error(error.message || 'Failed to confirm order');
    }
}

// ===== PAYMENT METHOD SWITCH =====
document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
    radio.addEventListener('change', function() {
        console.log('💳 Payment method selected:', this.value);
    });
});