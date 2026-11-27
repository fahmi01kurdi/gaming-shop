let token = localStorage.getItem('nexa_token');

async function checkAdmin() {
  if (!token) { showGate(); return; }
  const res = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) { showGate(); return; }
  const { user } = await res.json();
  if (user.role !== 'admin') { showGate(); return; }
  document.getElementById('admin-login-gate').style.display = 'none';
  document.getElementById('admin-app').style.display = 'block';
  loadDashboard();
}

function showGate() {
  document.getElementById('admin-login-gate').style.display = 'block';
  document.getElementById('admin-app').style.display = 'none';
}

async function loadDashboard() {
  const [ordRes, prodRes] = await Promise.all([
    fetch('/api/orders/admin/all', { headers: { Authorization: `Bearer ${token}` } }),
    fetch('/api/products')
  ]);
  const ordData = await ordRes.json();
  const prodData = await prodRes.json();

  document.getElementById('kpi-rev').textContent = `${Number(ordData.stats.totalRevenue).toLocaleString()} د.ع`;
  document.getElementById('kpi-orders').textContent = ordData.stats.totalOrders;
  document.getElementById('kpi-pending').textContent = ordData.stats.pendingOrders;
  document.getElementById('kpi-products').textContent = ordData.stats.totalProducts;

  document.getElementById('admin-orders-table').innerHTML = ordData.orders.map(o => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${o.customerName}</td>
      <td>${o.city} • ${o.phone}</td>
      <td><strong>${Number(o.total).toLocaleString()} د.ع</strong></td>
      <td>${o.paymentMethod}</td>
      <td>
        <select class="select-control" onchange="updateStatus('${o.id}', this.value)">
          ${['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map(s =>
            `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`
          ).join('')}
        </select>
      </td>
    </tr>
  `).join('');

  document.getElementById('admin-products-table').innerHTML = prodData.products.map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td>${p.category}</td>
      <td>${p.brand}</td>
      <td>${Number(p.price).toLocaleString()} د.ع</td>
      <td>${p.stock}</td>
      <td><button class="btn-outline" style="padding:5px 10px; font-size:12px; color:#e11d48;" onclick="deleteProduct('${p.id}')">Delete</button></td>
    </tr>
  `).join('');
}

window.updateStatus = async function(id, status) {
  await fetch(`/api/orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status })
  });
  loadDashboard();
};

window.deleteProduct = async function(id) {
  if (!confirm('Delete this product?')) return;
  await fetch(`/api/products/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  loadDashboard();
};

document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
  });
  const data = await res.json();
  if (!res.ok || data.user.role !== 'admin') { alert(data.error || 'Admin credentials required'); return; }
  token = data.token;
  localStorage.setItem('nexa_token', token);
  localStorage.setItem('nexa_user', JSON.stringify(data.user));
  checkAdmin();
});

document.getElementById('add-product-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await fetch('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: fd.get('name'),
      category: fd.get('category'),
      brand: fd.get('brand'),
      stock: Number(fd.get('stock')),
      originalPrice: Number(fd.get('originalPrice')) || Number(fd.get('price')),
      price: Number(fd.get('price')),
      description: fd.get('description'),
      isBlackFriday: fd.get('isBlackFriday') === 'on'
    })
  });
  if (res.ok) { e.target.reset(); loadDashboard(); alert('Product added!'); }
});

document.getElementById('admin-logout-btn').addEventListener('click', () => {
  localStorage.removeItem('nexa_token');
  localStorage.removeItem('nexa_user');
  token = null;
  showGate();
});

checkAdmin();
