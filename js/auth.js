


// ===== AUTHENTICATION WITH PROFILE DROPDOWN =====

// DOM Elements
const loginModal = document.getElementById('loginModal');
const registerModal = document.getElementById('registerModal');
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const closeLogin = document.getElementById('closeLogin');
const closeRegister = document.getElementById('closeRegister');
const switchToRegister = document.getElementById('switchToRegister');
const switchToLogin = document.getElementById('switchToLogin');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authLinks = document.getElementById('authLinks');

// ===== MODAL CONTROLS =====
function openModal(modal) {
    if (!modal) return;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// ===== RENDER AUTH LINKS =====
function renderAuthLinks(user = null) {
    if (!authLinks) return;
    
    if (user) {
        // User is logged in - Show profile dropdown
        const avatarUrl = user.profile?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=4A6CF7&color=fff&size=32`;
        const isAdmin = user.role === 'admin';
        
        authLinks.innerHTML = `
            <li class="nav-user-menu">
                <a href="#" class="user-dropdown-toggle" id="userDropdownToggle">
                    <img src="${avatarUrl}" alt="${user.name}" />
                    <span class="user-name">${user.name}</span>
                    ${isAdmin ? '<span class="admin-badge">Admin</span>' : ''}
                    <i class="fas fa-chevron-down dropdown-arrow"></i>
                </a>
                <div class="user-dropdown-menu" id="userDropdownMenu">
                    <div class="dropdown-header">Account</div>
                    <a href="profile.html" class="dropdown-item">
                        <i class="fas fa-user"></i> My Profile
                    </a>
                    <a href="orders.html" class="dropdown-item">
                        <i class="fas fa-box"></i> My Orders
                    </a>
                    <a href="profile.html#addresses" class="dropdown-item">
                        <i class="fas fa-map-marker-alt"></i> Addresses
                    </a>
                    ${isAdmin ? `
                        <div class="dropdown-divider"></div>
                        <a href="admin.html" class="dropdown-item admin-menu-item">
                            <i class="fas fa-shield-alt"></i> Admin Panel
                        </a>
                    ` : ''}
                    <div class="dropdown-divider"></div>
                    <a href="#" class="dropdown-item logout-item" onclick="logout()">
                        <i class="fas fa-sign-out-alt"></i> Logout
                    </a>
                </div>
            </li>
        `;

        // Initialize dropdown toggle
        setTimeout(() => {
            const toggle = document.getElementById('userDropdownToggle');
            const menu = document.getElementById('userDropdownMenu');
            
            if (toggle && menu) {
                const newToggle = toggle.cloneNode(true);
                toggle.parentNode.replaceChild(newToggle, toggle);
                
                newToggle.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const menuEl = document.getElementById('userDropdownMenu');
                    if (menuEl) {
                        menuEl.classList.toggle('show');
                        newToggle.classList.toggle('active');
                    }
                });

                document.addEventListener('click', (e) => {
                    const menuEl = document.getElementById('userDropdownMenu');
                    const toggleEl = document.getElementById('userDropdownToggle');
                    if (menuEl && toggleEl) {
                        if (!toggleEl.contains(e.target) && !menuEl.contains(e.target)) {
                            menuEl.classList.remove('show');
                            toggleEl.classList.remove('active');
                        }
                    }
                });
            }
        }, 100);

        // ✅ Load cart after rendering auth links
        if (typeof loadCart === 'function') {
            loadCart();
            // Force badge update after cart loads
            setTimeout(() => {
                if (typeof forceBadgeUpdate === 'function') {
                    forceBadgeUpdate();
                }
            }, 500);
        }

    } else {
        // User is not logged in - Show login/signup buttons
        authLinks.innerHTML = `
            <li><a href="#" id="loginBtn"><i class="fas fa-user"></i> Login</a></li>
            <li><a href="#" id="registerBtn" class="btn-primary">Sign Up</a></li>
        `;

        // Re-bind events
        setTimeout(() => {
            const loginBtnEl = document.getElementById('loginBtn');
            const registerBtnEl = document.getElementById('registerBtn');

            if (loginBtnEl) {
                loginBtnEl.addEventListener('click', (e) => {
                    e.preventDefault();
                    openModal(loginModal);
                });
            }

            if (registerBtnEl) {
                registerBtnEl.addEventListener('click', (e) => {
                    e.preventDefault();
                    openModal(registerModal);
                });
            }
        }, 100);
        
        // ✅ Load empty cart
        if (typeof loadCart === 'function') {
            loadCart();
        }
    }
}

// ===== REGISTER =====
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('registerName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = document.getElementById('registerPassword').value;
        
        if (password.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }
        
        try {
            const data = await apiCall('/auth/register', {
                method: 'POST',
                body: JSON.stringify({ name, email, password })
            });
            
            token = data.token;
            localStorage.setItem('token', token);
            currentUser = data.user;
            
            renderAuthLinks(currentUser);
            closeModal(registerModal);
            registerForm.reset();
            showToast('Account created successfully! 🎉');
            
            if (typeof loadCart === 'function') {
                loadCart();
                setTimeout(() => {
                    if (typeof forceBadgeUpdate === 'function') {
                        forceBadgeUpdate();
                    }
                }, 500);
            }
        } catch (error) {
            // Error handled by apiCall
        }
    });
}

// ===== LOGIN =====
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        
        try {
            const data = await apiCall('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });
            
            token = data.token;
            localStorage.setItem('token', token);
            currentUser = data.user;
            
            renderAuthLinks(currentUser);
            closeModal(loginModal);
            loginForm.reset();
            
            const roleText = currentUser.role === 'admin' ? '👑 Admin' : '👋';
            showToast(`Welcome back, ${currentUser.name}! ${roleText}`);
            
            if (typeof loadCart === 'function') {
                loadCart();
                setTimeout(() => {
                    if (typeof forceBadgeUpdate === 'function') {
                        forceBadgeUpdate();
                    }
                }, 500);
            }
        } catch (error) {
            // Error handled by apiCall
        }
    });
}

// ===== LOGOUT =====
function logout() {
    localStorage.removeItem('token');
    token = null;
    currentUser = null;
    renderAuthLinks(null);
    showToast('Logged out successfully');
    
    if (typeof loadCart === 'function') {
        loadCart();
    }
    
    const menu = document.getElementById('userDropdownMenu');
    const toggle = document.getElementById('userDropdownToggle');
    if (menu) menu.classList.remove('show');
    if (toggle) toggle.classList.remove('active');
    
    // Redirect to home if on protected page
    if (window.location.pathname.includes('admin.html') || 
        window.location.pathname.includes('profile.html') || 
        window.location.pathname.includes('orders.html')) {
        window.location.href = 'index.html';
    }
}

// ===== CHECK AUTH STATE =====
async function checkAuthState() {
    if (token) {
        try {
            const user = await apiCall('/auth/me');
            currentUser = user;
            renderAuthLinks(user);
            
            if (typeof loadCart === 'function') {
                loadCart();
                setTimeout(() => {
                    if (typeof forceBadgeUpdate === 'function') {
                        forceBadgeUpdate();
                    }
                }, 500);
            }
            return user;
        } catch (error) {
            localStorage.removeItem('token');
            token = null;
            currentUser = null;
            renderAuthLinks(null);
            
            if (typeof loadCart === 'function') {
                loadCart();
            }
        }
    } else {
        renderAuthLinks(null);
        
        if (typeof loadCart === 'function') {
            loadCart();
        }
    }
    return null;
}

// ===== MODAL EVENTS =====
window.addEventListener('click', (e) => {
    if (e.target === loginModal) closeModal(loginModal);
    if (e.target === registerModal) closeModal(registerModal);
    if (e.target === cartModal) closeModal(cartModal);
    if (e.target === checkoutModal) closeModal(checkoutModal);
});

if (switchToRegister) {
    switchToRegister.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal(loginModal);
        openModal(registerModal);
    });
}

if (switchToLogin) {
    switchToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal(registerModal);
        openModal(loginModal);
    });
}

if (closeLogin) {
    closeLogin.addEventListener('click', () => closeModal(loginModal));
}
if (closeRegister) {
    closeRegister.addEventListener('click', () => closeModal(registerModal));
}
if (closeCart) {
    closeCart.addEventListener('click', () => closeModal(cartModal));
}
if (closeCheckout) {
    closeCheckout.addEventListener('click', () => closeModal(checkoutModal));
}

// ===== EXPOSE FUNCTIONS GLOBALLY =====
window.logout = logout;
window.openModal = openModal;
window.closeModal = closeModal;
window.renderAuthLinks = renderAuthLinks;
window.checkAuthState = checkAuthState;

// ===== INITIALIZE =====
document.addEventListener('DOMContentLoaded', function() {
    checkAuthState();
});

// Also run immediately if DOM is already loaded
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    checkAuthState();
}