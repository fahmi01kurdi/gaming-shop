const CFG = window.STORE_CONFIG;

const state = {
  products: [],
  categories: [],
  brands: [],
  currency: localStorage.getItem('nexa_currency') || CFG.currency || 'IQD',
  cart: JSON.parse(localStorage.getItem('nexa_cart') || '[]'),
  compare: JSON.parse(localStorage.getItem('nexa_compare') || '[]'),
  token: localStorage.getItem('nexa_token') || null,
  user: JSON.parse(localStorage.getItem('nexa_user') || 'null'),
  filters: {
    search: '',
    category: 'All',
    brand: 'All',
    blackFriday: false,
    sort: 'featured'
  },
  appliedCoupon: null
};

const SHIPPING_RATES = {
  Erbil: 3000, Soran: 5000, Sulaymaniyah: 5000, Duhok: 5000,
  Zakho: 6000, Kirkuk: 6000, Baghdad: 8000, Basra: 10000
};

function formatPrice(iqdAmount) {
  if (state.currency === 'USD') {
    const usd = iqdAmount / (CFG.usdExchangeRate || 1500);
    return `$${usd.toFixed(2)}`;
  }
  return `${Number(iqdAmount).toLocaleString('en-US')} د.ع`;
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function applyWhiteLabelConfig() {
  document.title = `${CFG.brandName} | Premier Gaming Store`;
  document.getElementById('top-tagline').textContent = CFG.tagline;
  document.getElementById('top-shipping').textContent = CFG.shippingNotice;
  document.getElementById('brand-short').textContent = CFG.brandShort;
  document.getElementById('brand-name').textContent = CFG.brandName;
  document.getElementById('brand-phone').textContent = CFG.phone;
  document.getElementById('call-link').href = `tel:${CFG.phone}`;
  document.getElementById('promo-subtitle').textContent = CFG.promoSubtitle;
  document.getElementById('promo-title').textContent = CFG.promoTitle;
  document.getElementById('promo-pill').textContent = CFG.promoBadgeText;
  document.getElementById('footer-brand').textContent = CFG.brandName;
  document.getElementById('footer-copy').textContent = CFG.brandName;
  document.getElementById('footer-phone').textContent = `📞 ${CFG.phone}`;
  document.getElementById('footer-email').textContent = `✉️ ${CFG.email}`;
  document.getElementById('footer-location').textContent = `📍 ${CFG.location}`;
}

async function fetchProducts() {
  const params = new URLSearchParams();
  if (state.filters.search) params.set('search', state.filters.search);
  if (state.filters.category !== 'All') params.set('category', state.filters.category);
  if (state.filters.brand !== 'All') params.set('brand', state.filters.brand);
  if (state.filters.blackFriday) params.set('blackFriday', 'true');
  if (state.filters.sort) params.set('sort', state.filters.sort);

  const res = await fetch(`/api/products?${params.toString()}`);
  const data = await res.json();
  state.products = data.products || [];
  if (state.categories.length === 0 && data.categories) {
    state.categories = data.categories;
    state.brands = data.brands;
    renderFilterMenus();
  }
  renderShopGrid();
}

async function fetchDealsShowcase() {
  const res = await fetch('/api/products?blackFriday=true&sort=discount');
  const data = await res.json();
  const topDeals = (data.products || []).slice(0, 3);
  const grid = document.getElementById('deals-grid');
  grid.innerHTML = topDeals.map(renderProductCard).join('');
}

function renderProductCard(p) {
  const isCompared = state.compare.includes(p.id);
  const outOfStock = p.stock <= 0;
  return `
    <article class="product-card">
      ${p.discountPercent > 0 ? `<span class="discount-badge">${p.discountPercent}% OFF</span>` : ''}
      <div class="card-quick-actions">
        <button class="quick-btn ${isCompared ? 'active' : ''}" onclick="toggleCompare('${p.id}')" title="Compare">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
        </button>
        <button class="quick-btn" onclick="openProductModal('${p.id}')" title="Quick View">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
      </div>
      <div class="product-img-wrap" onclick="openProductModal('${p.id}')">
        <img src="${p.image}" alt="${p.name}" loading="lazy" />
      </div>
      <button class="btn-add-cart" ${outOfStock ? 'disabled' : ''} onclick="addToCart('${p.id}')">
        ${outOfStock ? 'Out of Stock' : 'Add To Cart'}
      </button>
      <div class="product-meta">
        <h3 class="product-title" onclick="openProductModal('${p.id}')">${p.name}</h3>
        <div class="product-cat">${p.category}</div>
        <div class="product-brand">${p.brand} • ⭐ ${p.rating || 4.8}</div>
        <div class="product-prices">
          ${p.originalPrice > p.price ? `<span class="price-old">${formatPrice(p.originalPrice)}</span>` : ''}
          <span class="price-current">${formatPrice(p.price)}</span>
        </div>
      </div>
    </article>
  `;
}

function renderShopGrid() {
  const grid = document.getElementById('shop-grid');
  const heading = document.getElementById('shop-heading');
  const countEl = document.getElementById('shop-count');
  const resetBtn = document.getElementById('reset-filters-btn');

  const hasFilters = state.filters.category !== 'All' || state.filters.brand !== 'All' || state.filters.blackFriday || state.filters.search;
  resetBtn.style.display = hasFilters ? 'inline-flex' : 'none';

  if (state.filters.blackFriday) heading.textContent = '🔥 Black Friday Deals';
  else if (state.filters.category !== 'All') heading.textContent = `${state.filters.category} Collection`;
  else if (state.filters.search) heading.textContent = `Search Results for "${state.filters.search}"`;
  else heading.textContent = 'All Gaming Gear';

  countEl.textContent = `Showing ${state.products.length} product${state.products.length === 1 ? '' : 's'}`;

  if (state.products.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:48px; background:#fff; border-radius:18px; border:1px solid var(--border-light);">
      <h3 style="margin-bottom:8px;">No products match your filter</h3>
      <p style="color:var(--text-muted); margin-bottom:16px;">Try clearing your search or selecting another category.</p>
      <button class="btn-primary" onclick="resetFilters()">Show All Products</button>
    </div>`;
    return;
  }
  grid.innerHTML = state.products.map(renderProductCard).join('');
}

function renderFilterMenus() {
  const pills = document.getElementById('category-pills');
  const allCats = ['All', ...state.categories];
  pills.innerHTML = allCats.map(c =>
    `<button class="pill-btn ${state.filters.category === c ? 'active' : ''}" onclick="setCategory('${c}')">${c}</button>`
  ).join('');

  const navCat = document.getElementById('nav-categories-menu');
  navCat.innerHTML = allCats.map(c => `<button onclick="setCategory('${c}')">${c}</button>`).join('');

  const navBrand = document.getElementById('nav-brands-menu');
  const brandSelect = document.getElementById('brand-filter');
  navBrand.innerHTML = ['All', ...state.brands].map(b => `<button onclick="setBrand('${b}')">${b}</button>`).join('');
  brandSelect.innerHTML = `<option value="All">All Brands</option>` + state.brands.map(b => `<option value="${b}">${b}</option>`).join('');
}

window.setCategory = function(cat) {
  state.filters.category = cat;
  state.filters.blackFriday = false;
  document.querySelectorAll('.pill-btn').forEach(btn => btn.classList.toggle('active', btn.textContent === cat));
  fetchProducts();
  document.getElementById('shop-section').scrollIntoView({ behavior: 'smooth' });
};

window.setBrand = function(brand) {
  state.filters.brand = brand;
  document.getElementById('brand-filter').value = brand;
  fetchProducts();
  document.getElementById('shop-section').scrollIntoView({ behavior: 'smooth' });
};

window.resetFilters = function() {
  state.filters = { search: '', category: 'All', brand: 'All', blackFriday: false, sort: 'featured' };
  document.getElementById('search-input').value = '';
  document.getElementById('brand-filter').value = 'All';
  document.getElementById('sort-filter').value = 'featured';
  renderFilterMenus();
  fetchProducts();
};

// Cart Logic
function saveCart() {
  localStorage.setItem('nexa_cart', JSON.stringify(state.cart));
  updateCartUI();
}

window.addToCart = async function(productId, qty = 1) {
  let prod = state.products.find(p => p.id === productId);
  if (!prod) {
    const res = await fetch(`/api/products/${productId}`);
    const data = await res.json();
    prod = data.product;
  }
  if (!prod) return;
  const existing = state.cart.find(i => i.productId === productId);
  if (existing) existing.qty += qty;
  else state.cart.push({ productId: prod.id, name: prod.name, price: prod.price, image: prod.image, qty });
  saveCart();
  showToast(`Added "${prod.name}" to cart`);
};

window.updateCartQty = function(productId, delta) {
  const item = state.cart.find(i => i.productId === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) state.cart = state.cart.filter(i => i.productId !== productId);
  saveCart();
};

function updateCartUI() {
  const totalCount = state.cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = state.cart.reduce((s, i) => s + i.price * i.qty, 0);

  document.getElementById('cart-count').textContent = totalCount;
  document.getElementById('drawer-cart-count').textContent = totalCount;
  document.getElementById('cart-total-header').textContent = formatPrice(subtotal);
  document.getElementById('cart-subtotal').textContent = formatPrice(subtotal);

  const list = document.getElementById('cart-items-list');
  if (state.cart.length === 0) {
    list.innerHTML = `<div style="text-align:center; padding:48px 12px; color:var(--text-muted);">
      <div style="font-size:40px; margin-bottom:10px;">🛒</div>
      <p style="font-weight:700; color:var(--purple-dark);">Your cart is empty</p>
      <p style="font-size:13px;">Add your favorite gaming gear to get started.</p>
    </div>`;
    return;
  }
  list.innerHTML = state.cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}" />
      <div style="flex:1;">
        <div style="font-weight:700; font-size:14px; color:var(--purple-dark);">${item.name}</div>
        <div style="font-weight:800; color:var(--purple-primary); font-size:14px; margin-top:2px;">${formatPrice(item.price)}</div>
        <div class="qty-control">
          <button onclick="updateCartQty('${item.productId}', -1)">−</button>
          <span>${item.qty}</span>
          <button onclick="updateCartQty('${item.productId}', 1)">+</button>
        </div>
      </div>
    </div>
  `).join('');
}

// Compare Logic
window.toggleCompare = function(productId) {
  if (state.compare.includes(productId)) {
    state.compare = state.compare.filter(id => id !== productId);
    showToast('Removed from compare list');
  } else {
    if (state.compare.length >= 3) {
      showToast('You can compare up to 3 products at once');
      return;
    }
    state.compare.push(productId);
    showToast('Added to compare list');
  }
  localStorage.setItem('nexa_compare', JSON.stringify(state.compare));
  document.getElementById('compare-count').textContent = state.compare.length;
  renderShopGrid();
  fetchDealsShowcase();
};

async function openCompareModal() {
  const body = document.getElementById('compare-modal-body');
  if (state.compare.length === 0) {
    body.innerHTML = `<p style="color:var(--text-muted);">No products selected for comparison yet. Click the ⇄ icon on any product card to compare up to 3 items side by side.</p>`;
  } else {
    const res = await fetch('/api/products');
    const all = (await res.json()).products || [];
    const items = all.filter(p => state.compare.includes(p.id));
    body.innerHTML = `
      <div style="display:grid; grid-template-columns:repeat(${items.length}, 1fr); gap:16px;">
        ${items.map(p => `
          <div style="border:1px solid var(--border-light); border-radius:14px; padding:16px; text-align:center;">
            <img src="${p.image}" style="height:120px; object-fit:contain; margin-bottom:10px;" />
            <h4 style="font-size:15px; color:var(--purple-dark); margin-bottom:6px;">${p.name}</h4>
            <div style="font-size:17px; font-weight:800; color:var(--purple-primary); margin-bottom:10px;">${formatPrice(p.price)}</div>
            <div style="text-align:left; font-size:13px; border-top:1px solid #f1ecf9; padding-top:10px; margin-bottom:12px;">
              <div><strong>Brand:</strong> ${p.brand}</div>
              <div><strong>Category:</strong> ${p.category}</div>
              <div><strong>Rating:</strong> ⭐ ${p.rating}</div>
              ${Object.entries(p.specs || {}).map(([k, v]) => `<div><strong>${k}:</strong> ${v}</div>`).join('')}
            </div>
            <button class="btn-primary" style="width:100%; margin-bottom:6px;" onclick="addToCart('${p.id}')">Add to Cart</button>
            <button class="btn-outline" style="width:100%; font-size:12px;" onclick="toggleCompare('${p.id}'); openCompareModal();">Remove</button>
          </div>
        `).join('')}
      </div>
    `;
  }
  openModal('compare-modal');
}

// Product Detail Modal
window.openProductModal = async function(productId) {
  const res = await fetch(`/api/products/${productId}`);
  const { product: p } = await res.json();
  if (!p) return;
  const specsHtml = Object.entries(p.specs || {}).map(([k, v]) =>
    `<div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid #f1ecf9; font-size:13.5px;">
      <span style="color:var(--text-muted); font-weight:600;">${k}</span>
      <span style="font-weight:700; color:var(--purple-dark);">${v}</span>
    </div>`
  ).join('');

  document.getElementById('product-modal-body').innerHTML = `
    <div style="display:grid; grid-template-columns:1fr 1.15fr; gap:28px; align-items:start;">
      <div style="background:#f8f6fc; border-radius:16px; padding:24px; text-align:center;">
        <img src="${p.image}" alt="${p.name}" style="max-width:100%; max-height:280px; object-fit:contain;" />
      </div>
      <div>
        <span style="font-size:12px; font-weight:800; color:var(--purple-primary); text-transform:uppercase;">${p.brand} • ${p.category}</span>
        <h2 style="font-size:24px; font-weight:800; color:var(--purple-dark); margin:6px 0 10px;">${p.name}</h2>
        <div style="display:flex; align-items:center; gap:12px; margin-bottom:14px;">
          <span style="font-size:24px; font-weight:800; color:var(--purple-primary);">${formatPrice(p.price)}</span>
          ${p.originalPrice > p.price ? `<span class="price-old" style="font-size:15px;">${formatPrice(p.originalPrice)}</span>` : ''}
          ${p.discountPercent > 0 ? `<span style="background:var(--red-badge); color:#fff; padding:3px 9px; border-radius:999px; font-size:12px; font-weight:800;">${p.discountPercent}% OFF</span>` : ''}
        </div>
        <p style="font-size:14px; color:#475569; margin-bottom:16px;">${p.description}</p>
        <div style="margin-bottom:18px;">${specsHtml}</div>
        <div style="display:flex; align-items:center; gap:12px;">
          <button class="btn-primary" style="flex:1;" ${p.stock <= 0 ? 'disabled' : ''} onclick="addToCart('${p.id}'); closeModal('product-modal');">
            ${p.stock > 0 ? `Add To Cart (${p.stock} in stock)` : 'Out of Stock'}
          </button>
          <a href="https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent('Hi! I want to order: ' + p.name)}" target="_blank" class="btn-outline">WhatsApp Order</a>
        </div>
      </div>
    </div>
  `;
  openModal('product-modal');
};

// Checkout Logic
function renderCheckoutSummary() {
  const subtotal = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
  const city = document.getElementById('checkout-city').value;
  const shipping = subtotal >= 250000 ? 0 : (SHIPPING_RATES[city] || 6000);
  const discount = state.appliedCoupon ? Math.round((subtotal * state.appliedCoupon.percent) / 100) : 0;
  const total = Math.max(0, subtotal - discount + shipping);

  document.getElementById('checkout-summary').innerHTML = `
    <div style="display:flex; justify-content:space-between; margin-bottom:6px;"><span>Items (${state.cart.reduce((s,i)=>s+i.qty,0)}):</span><strong>${formatPrice(subtotal)}</strong></div>
    ${discount > 0 ? `<div style="display:flex; justify-content:space-between; margin-bottom:6px; color:#16a34a;"><span>Promo (${state.appliedCoupon.code} -${state.appliedCoupon.percent}%):</span><strong>-${formatPrice(discount)}</strong></div>` : ''}
    <div style="display:flex; justify-content:space-between; margin-bottom:8px;"><span>Shipping (${city}):</span><strong>${shipping === 0 ? 'FREE' : formatPrice(shipping)}</strong></div>
    <div style="display:flex; justify-content:space-between; border-top:1px solid var(--border-light); padding-top:8px; font-size:16px; font-weight:800; color:var(--purple-dark);">
      <span>Total</span><span style="color:var(--purple-primary);">${formatPrice(total)}</span>
    </div>
  `;
}

// Auth Modal
window.openAuthModal = function() {
  const body = document.getElementById('auth-modal-body');
  if (state.user) {
    body.innerHTML = `
      <h3 style="font-size:21px; font-weight:800; margin-bottom:6px;">Welcome, ${state.user.name}</h3>
      <p style="font-size:14px; color:var(--text-muted); margin-bottom:18px;">${state.user.email} • Role: <strong>${state.user.role}</strong></p>
      ${state.user.role === 'admin' ? `<a href="/admin" class="btn-primary" style="width:100%; margin-bottom:10px;">Open Admin Dashboard →</a>` : ''}
      <button class="btn-outline" style="width:100%;" onclick="logout()">Sign Out</button>
    `;
  } else {
    body.innerHTML = `
      <h3 style="font-size:21px; font-weight:800; margin-bottom:6px;">Sign In / Create Account</h3>
      <p style="font-size:13px; color:var(--text-muted); margin-bottom:16px;">Demo Admin: <code>admin@nexagaming.iq</code> / <code>admin123</code></p>
      <form id="login-form">
        <div class="form-group"><label>Email</label><input class="form-input" type="email" name="email" required value="admin@nexagaming.iq" /></div>
        <div class="form-group"><label>Password</label><input class="form-input" type="password" name="password" required value="admin123" /></div>
        <button type="submit" class="btn-primary" style="width:100%; margin-bottom:10px;">Sign In</button>
      </form>
      <div id="auth-error" style="color:var(--red-badge); font-size:13px; font-weight:600;"></div>
    `;
    document.getElementById('login-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
      });
      const data = await res.json();
      if (!res.ok) {
        document.getElementById('auth-error').textContent = data.error || 'Login failed';
        return;
      }
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('nexa_token', data.token);
      localStorage.setItem('nexa_user', JSON.stringify(data.user));
      updateAuthUI();
      closeModal('auth-modal');
      showToast(`Signed in as ${data.user.name}`);
    };
  }
  openModal('auth-modal');
};

window.logout = function() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('nexa_token');
  localStorage.removeItem('nexa_user');
  updateAuthUI();
  closeModal('auth-modal');
  showToast('Signed out');
};

function updateAuthUI() {
  document.getElementById('auth-label').textContent = state.user ? state.user.name.split(' ')[0] : 'Account';
  document.getElementById('nav-admin-link').style.display = state.user?.role === 'admin' ? 'inline-flex' : 'none';
}

// Modal & Drawer Helpers
window.openModal = (id) => document.getElementById(id).classList.add('open');
window.closeModal = (id) => document.getElementById(id).classList.remove('open');
window.openTrackModal = () => openModal('track-modal');

function toggleCart(open) {
  document.getElementById('cart-overlay').classList.toggle('open', open);
  document.getElementById('cart-drawer').classList.toggle('open', open);
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  applyWhiteLabelConfig();
  updateCartUI();
  updateAuthUI();
  document.getElementById('compare-count').textContent = state.compare.length;

  // Currency switcher
  document.querySelectorAll('.currency-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.currency === state.currency);
    btn.addEventListener('click', () => {
      state.currency = btn.dataset.currency;
      localStorage.setItem('nexa_currency', state.currency);
      document.querySelectorAll('.currency-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderShopGrid();
      fetchDealsShowcase();
      updateCartUI();
    });
  });

  // Search
  const searchInput = document.getElementById('search-input');
  const searchDropdown = document.getElementById('search-dropdown');
  searchInput.addEventListener('input', async () => {
    const q = searchInput.value.trim();
    if (q.length < 2) { searchDropdown.classList.remove('open'); return; }
    const res = await fetch(`/api/products?search=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (!data.products.length) {
      searchDropdown.innerHTML = `<div style="padding:14px; font-size:13.5px; color:var(--text-muted);">No matching products found.</div>`;
    } else {
      searchDropdown.innerHTML = data.products.slice(0, 5).map(p => `
        <div class="search-item" onclick="openProductModal('${p.id}'); document.getElementById('search-dropdown').classList.remove('open');">
          <img src="${p.image}" alt="${p.name}" />
          <div style="flex:1;">
            <div style="font-weight:700; font-size:13.5px;">${p.name}</div>
            <div style="font-size:12px; color:var(--purple-primary); font-weight:700;">${formatPrice(p.price)}</div>
          </div>
        </div>
      `).join('');
    }
    searchDropdown.classList.add('open');
  });

  document.getElementById('search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    searchDropdown.classList.remove('open');
    state.filters.search = searchInput.value.trim();
    fetchProducts();
    document.getElementById('shop-section').scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('brand-filter').addEventListener('change', (e) => {
    state.filters.brand = e.target.value;
    fetchProducts();
  });
  document.getElementById('sort-filter').addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    fetchProducts();
  });
  document.getElementById('reset-filters-btn').addEventListener('click', resetFilters);

  const showBlackFriday = () => {
    state.filters.blackFriday = true;
    state.filters.category = 'All';
    fetchProducts();
    document.getElementById('shop-section').scrollIntoView({ behavior: 'smooth' });
  };
  document.getElementById('nav-black-friday').addEventListener('click', showBlackFriday);
  document.getElementById('see-all-deals-btn').addEventListener('click', showBlackFriday);

  document.getElementById('open-cart-btn').addEventListener('click', () => toggleCart(true));
  document.getElementById('close-cart-btn').addEventListener('click', () => toggleCart(false));
  document.getElementById('cart-overlay').addEventListener('click', () => toggleCart(false));
  document.getElementById('open-compare-btn').addEventListener('click', openCompareModal);
  document.getElementById('open-auth-btn').addEventListener('click', openAuthModal);
  document.getElementById('open-track-btn').addEventListener('click', openTrackModal);

  document.getElementById('proceed-checkout-btn').addEventListener('click', () => {
    if (state.cart.length === 0) { showToast('Your cart is empty!'); return; }
    toggleCart(false);
    renderCheckoutSummary();
    openModal('checkout-modal');
  });

  document.getElementById('checkout-city').addEventListener('change', renderCheckoutSummary);

  document.getElementById('apply-coupon-btn').addEventListener('click', async () => {
    const code = document.getElementById('coupon-input').value.trim();
    const msg = document.getElementById('coupon-msg');
    if (!code) return;
    const res = await fetch('/api/orders/validate-coupon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    const data = await res.json();
    if (!res.ok) {
      state.appliedCoupon = null;
      msg.style.color = 'var(--red-badge)';
      msg.textContent = data.error;
    } else {
      state.appliedCoupon = data.coupon;
      msg.style.color = '#16a34a';
      msg.textContent = `✓ Coupon ${data.coupon.code} applied (${data.coupon.percent}% OFF)!`;
    }
    renderCheckoutSummary();
  });

  document.getElementById('checkout-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      customerName: fd.get('customerName'),
      phone: fd.get('phone'),
      city: fd.get('city'),
      address: fd.get('address'),
      paymentMethod: fd.get('paymentMethod'),
      couponCode: state.appliedCoupon?.code || '',
      items: state.cart.map(i => ({ productId: i.productId, qty: i.qty }))
    };
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) { showToast(data.error || 'Checkout failed'); return; }
    state.cart = [];
    state.appliedCoupon = null;
    saveCart();
    closeModal('checkout-modal');
    e.target.reset();
    alert(`🎉 Order Confirmed!\n\nOrder ID: ${data.order.id}\nTotal: ${formatPrice(data.order.total)}\n\nSave your Order ID to track delivery anytime!`);
    fetchProducts();
  });

  document.getElementById('track-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('track-input').value.trim();
    const resEl = document.getElementById('track-result');
    const res = await fetch(`/api/orders/track/${encodeURIComponent(id)}`);
    const data = await res.json();
    if (!res.ok) {
      resEl.innerHTML = `<p style="color:var(--red-badge); font-weight:600;">${data.error}</p>`;
      return;
    }
    const o = data.order;
    resEl.innerHTML = `
      <div style="background:#faf7ff; border:1px solid var(--border-light); border-radius:14px; padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <strong>${o.id}</strong>
          <span style="background:var(--purple-primary); color:#fff; padding:4px 12px; border-radius:999px; font-size:12px; font-weight:800;">${o.status}</span>
        </div>
        <div style="font-size:13.5px; color:#475569;">
          <div><strong>Customer:</strong> ${o.customerName} (${o.city})</div>
          <div><strong>Payment:</strong> ${o.paymentMethod}</div>
          <div><strong>Total:</strong> ${formatPrice(o.total)}</div>
        </div>
      </div>
    `;
  });

  fetchDealsShowcase();
  fetchProducts();
});
