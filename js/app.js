// ===== APP CONFIGURATION =====
// const API_URL = 'http://localhost:5000/api';
const API_URL = 'https://shopvarse-eweb.onrender.com/api';

// ===== DOM ELEMENTS =====
const productGrid = document.getElementById('productGrid');
const loading = document.getElementById('loading');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const cartCount = document.getElementById('cartCount');
const toast = document.getElementById('toast');

// ===== STATE =====
let currentUser = null;
let token = localStorage.getItem('token');

// ===== TOAST NOTIFICATION =====
function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = 'toast show ' + type;
    
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== API HELPERS =====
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

// ===== LOAD PRODUCTS =====
async function loadProducts(category = '', search = '') {
    try {
        loading.style.display = 'block';
        productGrid.innerHTML = '';
        
        let url = '/products?';
        if (category) url += `category=${category}&`;
        if (search) url += `search=${search}&`;
        url += 'limit=12';
        
        const data = await apiCall(url);
        
        if (data.products.length === 0) {
            productGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--gray);">
                    <i class="fas fa-search" style="font-size: 3rem; display: block; margin-bottom: 15px;"></i>
                    <p>No products found. Try a different search.</p>
                </div>
            `;
        } else {
            productGrid.innerHTML = data.products.map(product => `
                <div class="product-card" data-product-id="${product._id}">
                    <div class="product-image">
                        <img src="${product.images[0] || 'https://via.placeholder.com/300x300/e9ecef/6c757d?text=Product'}" 
                             alt="${product.name}" 
                             loading="lazy" />
                        <div class="product-actions">
                            <button class="btn-add-to-cart" onclick="addToCart('${product._id}')">
                                <i class="fas fa-cart-plus"></i> Add to Cart
                            </button>
                            <button class="btn-quick-view" onclick="quickView('${product._id}')">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                    </div>
                    <div class="product-info">
                        <h3>${product.name}</h3>
                        <p class="price">$${product.price.toFixed(2)}</p>
                        <span class="category-tag">${product.category}</span>
                    </div>
                </div>
            `).join('');
        }
        
        loading.style.display = 'none';
    } catch (error) {
        loading.style.display = 'none';
        productGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--danger);">
                <i class="fas fa-exclamation-circle" style="font-size: 3rem; display: block; margin-bottom: 15px;"></i>
                <p>Failed to load products. Please try again.</p>
            </div>
        `;
    }
}

// ===== QUICK VIEW =====
async function quickView(productId) {
    try {
        const product = await apiCall(`/products/${productId}`);
        alert(`📦 ${product.name}\n\n💰 Price: $${product.price}\n📂 Category: ${product.category}\n📝 Description: ${product.description}\n📊 Stock: ${product.stock} units`);
    } catch (error) {
        showToast('Failed to load product details', 'error');
    }
}

// ===== CATEGORY FILTER =====
document.querySelectorAll('.category-card').forEach(card => {
    card.addEventListener('click', () => {
        const category = card.dataset.category;
        loadProducts(category);
        document.querySelector('.section-title').textContent = category;
    });
});

// ===== SEARCH =====
searchBtn.addEventListener('click', () => {
    const query = searchInput.value.trim();
    if (query) {
        loadProducts('', query);
        document.querySelector('.section-title').textContent = `Results for "${query}"`;
    }
});

searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
        searchBtn.click();
    }
});

// ===== HAMBURGER MENU =====
document.getElementById('hamburger').addEventListener('click', () => {
    document.querySelector('.nav-links').classList.toggle('active');
});

// ===== INITIALIZE =====
loadProducts();

// Check auth state
if (token) {
    apiCall('/auth/me')
        .then(user => {
            currentUser = user;
            updateUIForUser(user);
            loadCart();
        })
        .catch(() => {
            localStorage.removeItem('token');
            token = null;
        });
}


// ===== HERO IMAGE SLIDER =====

let currentSlide = 0;
const slides = document.querySelectorAll('.slide');
const dots = document.querySelectorAll('.dot');
const totalSlides = slides.length;
let autoSlideInterval;

// Initialize slider
function initSlider() {
    if (slides.length === 0) return;
    
    // Show first slide
    goToSlide(0);
    
    // Start auto-sliding
    startAutoSlide();
    
    // Pause on hover
    const sliderContainer = document.querySelector('.slider-container');
    if (sliderContainer) {
        sliderContainer.addEventListener('mouseenter', stopAutoSlide);
        sliderContainer.addEventListener('mouseleave', startAutoSlide);
    }
}

// Go to specific slide
function goToSlide(index) {
    if (index < 0) {
        index = totalSlides - 1;
    } else if (index >= totalSlides) {
        index = 0;
    }
    
    currentSlide = index;
    
    // Update slides
    slides.forEach((slide, i) => {
        slide.style.display = i === currentSlide ? 'block' : 'none';
        slide.classList.toggle('active', i === currentSlide);
    });
    
    // Update dots
    dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentSlide);
    });
}

// Next slide
function nextSlide() {
    goToSlide(currentSlide + 1);
    resetAutoSlide();
}

// Previous slide
function prevSlide() {
    goToSlide(currentSlide - 1);
    resetAutoSlide();
}

// Auto slide
function startAutoSlide() {
    if (autoSlideInterval) {
        clearInterval(autoSlideInterval);
    }
    autoSlideInterval = setInterval(() => {
        nextSlide();
    }, 4000); // Change slide every 4 seconds
}

function stopAutoSlide() {
    if (autoSlideInterval) {
        clearInterval(autoSlideInterval);
        autoSlideInterval = null;
    }
}

function resetAutoSlide() {
    stopAutoSlide();
    startAutoSlide();
}

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
        prevSlide();
    } else if (e.key === 'ArrowRight') {
        nextSlide();
    }
});

// Touch support for mobile
let touchStartX = 0;
let touchEndX = 0;

const sliderContainer = document.querySelector('.slider-container');
if (sliderContainer) {
    sliderContainer.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    
    sliderContainer.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, { passive: true });
}

function handleSwipe() {
    const swipeThreshold = 50;
    const diff = touchStartX - touchEndX;
    
    if (Math.abs(diff) > swipeThreshold) {
        if (diff > 0) {
            nextSlide();
        } else {
            prevSlide();
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    // Hide all slides initially
    slides.forEach((slide, i) => {
        slide.style.display = i === 0 ? 'block' : 'none';
    });
    
    initSlider();
});

// ===== EXPOSE FUNCTIONS GLOBALLY =====
window.prevSlide = prevSlide;
window.nextSlide = nextSlide;
window.goToSlide = goToSlide;