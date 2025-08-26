let currentUser = null;
let token = localStorage.getItem('token');
let cart = [];

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', async () => {
    if (token) {
        await loadUserProfile();
    }
    await loadProducts();
    await loadCart();
    updateUI();
});

// API функции
const apiRequest = async (url, options = {}) => {
    try {
        const fullUrl = url.startsWith('http') ? url : `/api${url}`;
        const response = await fetch(fullUrl, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token ? `Bearer ${token}` : '',
                ...options.headers
            },
            ...options
        });

        if (response.status === 401) {
            logout();
            throw new Error('Необходима авторизация');
        }

        // Проверяем content-type перед попыткой парсить JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            throw new Error('Invalid response format');
        }

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'Ошибка сервера');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        alert(error.message);
        throw error;
    }
};

// Функции авторизации
async function login(event) {
    event.preventDefault();
    const formData = new FormData(event.target);
    
    try {
        const data = await apiRequest('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: formData.get('email'),
                password: formData.get('password')
            })
        });

        token = data.token;
        localStorage.setItem('token', token);
        currentUser = data.user;
        
        hideModals();
        updateUI();
        await loadCart();
    } catch (error) {
        console.error('Login failed:', error);
    }
}

async function register(event) {
    event.preventDefault();
    const formData = new FormData(event.target);
    
    try {
        const data = await apiRequest('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                name: formData.get('name'),
                email: formData.get('email'),
                password: formData.get('password'),
                phone: formData.get('phone')
            })
        });

        token = data.token;
        localStorage.setItem('token', token);
        currentUser = data.user;
        
        hideModals();
        updateUI();
    } catch (error) {
        console.error('Registration failed:', error);
    }
}

function logout() {
    token = null;
    currentUser = null;
    cart = [];
    localStorage.removeItem('token');
    updateUI();
}

async function loadUserProfile() {
    try {
        // В реальном приложении здесь был бы endpoint /api/profile
        // Пока просто проверяем токен
        if (token) {
            // Парсим данные из JWT токена
            const payload = JSON.parse(atob(token.split('.')[1]));
            currentUser = { id: payload.userId, role: 'user' };
        }
    } catch (error) {
        console.error('Failed to load user profile:', error);
    }
}

// Функции товаров
async function loadProducts() {
    try {
        const products = await apiRequest('/api/products');
        displayProducts(products);
    } catch (error) {
        console.error('Failed to load products:', error);
    }
}

function displayProducts(products) {
    const grid = document.getElementById('products-grid');
    grid.innerHTML = products.map(product => `
        <div class="product-card">
            <h3>${product.name}</h3>
            <p>${product.description}</p>
            <p class="product-price">${product.price} руб.</p>
            <p>В наличии: ${product.stock} шт.</p>
            <button onclick="addToCart(${product.id})">В корзину</button>
        </div>
    `).join('');
}

// Функции корзины
async function addToCart(productId) {
    if (!token) {
        showModal('login');
        return;
    }

    try {
        await apiRequest('/api/cart', {
            method: 'POST',
            body: JSON.stringify({ productId, quantity: 1 })
        });
        
        await loadCart();
        alert('Товар добавлен в корзину!');
    } catch (error) {
        console.error('Failed to add to cart:', error);
    }
}

async function loadCart() {
    if (!token) return;

    try {
        const cartData = await apiRequest('/api/cart');
        cart = cartData.items || [];
        updateCartDisplay();
    } catch (error) {
        console.error('Failed to load cart:', error);
    }
}

function updateCartDisplay() {
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p>Корзина пуста</p>';
        cartTotal.textContent = '0';
        return;
    }

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div>
                <h4>${item.name}</h4>
                <p>${item.price} руб. × ${item.quantity} = ${item.price * item.quantity} руб.</p>
            </div>
            <div class="quantity-controls">
                <button onclick="updateCartItem(${item.productId}, ${item.quantity - 1})">-</button>
                <span>${item.quantity}</span>
                <button onclick="updateCartItem(${item.productId}, ${item.quantity + 1})">+</button>
            </div>
        </div>
    `).join('');

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.textContent = total;
}

async function updateCartItem(productId, quantity) {
    if (quantity < 1) {
        await removeFromCart(productId);
        return;
    }

    try {
        await apiRequest(`/api/cart/${productId}`, {
            method: 'PUT',
            body: JSON.stringify({ quantity })
        });
        
        await loadCart();
    } catch (error) {
        console.error('Failed to update cart:', error);
    }
}

async function removeFromCart(productId) {
    try {
        await apiRequest(`/api/cart/${productId}`, {
            method: 'DELETE'
        });
        
        await loadCart();
    } catch (error) {
        console.error('Failed to remove from cart:', error);
    }
}

// Функции заказов
async function checkout() {
    if (cart.length === 0) {
        alert('Корзина пуста!');
        return;
    }
    showModal('checkout');
}

async function placeOrder(event) {
    event.preventDefault();
    const formData = new FormData(event.target);

    try {
        const order = await apiRequest('/api/order', {
            method: 'POST',
            body: JSON.stringify({
                name: formData.get('name'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                address: formData.get('address'),
                postalCode: formData.get('postalCode'),
                postOffice: formData.get('postOffice'),
                items: cart
            })
        });

        hideModals();
        alert('Заказ успешно оформлен!');
        await loadCart();
        showSection('orders');
    } catch (error) {
        console.error('Failed to place order:', error);
    }
}

// Вспомогательные функции
function showModal(type) {
    document.querySelectorAll('.modal').forEach(modal => modal.classList.add('hidden'));
    document.getElementById(`${type}-modal`).classList.remove('hidden');
}

function hideModals() {
    document.querySelectorAll('.modal').forEach(modal => modal.classList.add('hidden'));
}

function showSection(section) {
    document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`${section}-section`).classList.remove('hidden');
    
    if (section === 'orders') {
        loadUserOrders();
    } else if (section === 'admin' && currentUser?.role === 'admin') {
        loadAdminData();
    }
}

function updateUI() {
    const authButtons = document.getElementById('auth-buttons');
    const userInfo = document.getElementById('user-info');
    const adminBtn = document.getElementById('admin-btn');

    if (currentUser) {
        authButtons.classList.add('hidden');
        userInfo.classList.remove('hidden');
        document.getElementById('user-name').textContent = currentUser.name || currentUser.email;
        
        if (currentUser.role === 'admin') {
            adminBtn.classList.remove('hidden');
        } else {
            adminBtn.classList.add('hidden');
        }
    } else {
        authButtons.classList.remove('hidden');
        userInfo.classList.add('hidden');
        adminBtn.classList.add('hidden');
    }
}

// Закрытие модалок по клику вне области
document.addEventListener('click', (event) => {
    if (event.target.classList.contains('modal')) {
        hideModals();
    }
});