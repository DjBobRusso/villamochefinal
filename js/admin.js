const Admin = {
  _checkAuth() {
    const pwd = prompt('Ingrese contraseña de administrador:');
    if (pwd !== MASTER_PASSWORD) {
      alert('Contraseña incorrecta');
      return false;
    }
    return true;
  },

  renderMenu() {
    if (!this._checkAuth()) return;
    const container = document.getElementById('main-content');
    let html = `
      <div class="admin-header">
        <h1>⚙️ Admin - Menú</h1>
        <div class="admin-actions">
          <button class="btn btn-warning" onclick="Admin.renderResetStock()">🔄 Reset Stock</button>
          <button class="btn btn-danger" onclick="Admin.resetAllStock()">🔄 Reset Todo Stock</button>
          <button class="btn btn-secondary" onclick="App.navigate('mesas')">Volver</button>
        </div>
      </div>
      <div class="admin-table-container">
      <table class="admin-table">
        <thead><tr><th>ID</th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Acción</th></tr></thead>
        <tbody>
    `;
    DB.menu.forEach(m => {
      html += `<tr>
        <td>${m.id}</td>
        <td>${m.nombre}</td>
        <td>${m.categoria}</td>
        <td>S/ ${m.precio.toFixed(2)}</td>
        <td><input type="number" id="stock-${m.id}" value="${m.stock}" min="0" class="stock-input"></td>
        <td><button class="btn btn-primary btn-sm" onclick="Admin.updateMenuItemStock(${m.id})">Actualizar</button></td>
      </tr>`;
    });
    html += `</tbody></table></div>`;
    container.innerHTML = html;
  },

  updateMenuItemStock(id) {
    const input = document.getElementById(`stock-${id}`);
    if (!input) return;
    const val = parseInt(input.value);
    if (isNaN(val) || val < 0) { alert('Valor inválido'); return; }
    DB.setMenuStock(id, val);
    Sync.broadcast('data-changed');
    alert('Stock actualizado');
  },

  resetAllStock() {
    if (!confirm('¿Resetear stock de todos los platos a 50?')) return;
    DB.resetAllMenuStock(50);
    Sync.broadcast('data-changed');
    this.renderMenu();
  },

  renderResetStock() {
    if (!this._checkAuth()) return;
    const container = document.getElementById('main-content');
    let html = `
      <div class="admin-header">
        <h1>🔄 Reset Stock por Categoría</h1>
        <button class="btn btn-secondary" onclick="Admin.renderMenu()">Volver</button>
      </div>
    `;
    CATEGORIAS_MENU.forEach(cat => {
      const items = DB.getMenuByCategoria(cat);
      html += `<div class="category-reset-card">
        <h3>${cat}</h3>
        <div class="category-reset-items">`;
      items.forEach(m => {
        html += `<div class="reset-item">
          <span>${m.nombre} (Stock: ${m.stock})</span>
          <input type="number" id="reset-${m.id}" value="50" min="0" class="stock-input-sm">
          <button class="btn btn-sm btn-primary" onclick="Admin.resetSingleItem(${m.id})">Reset</button>
        </div>`;
      });
      html += `</div></div>`;
    });
    html += `<div class="category-reset-card">
      <h3>Todos los platos</h3>
      <input type="number" id="reset-all-value" value="50" min="0" class="stock-input-sm">
      <button class="btn btn-warning" onclick="Admin.resetAllStockCustom()">Resetear Todos</button>
    </div>`;
    container.innerHTML = html;
  },

  resetSingleItem(id) {
    const input = document.getElementById(`reset-${id}`);
    if (!input) return;
    const val = parseInt(input.value);
    if (isNaN(val) || val < 0) { alert('Valor inválido'); return; }
    DB.setMenuStock(id, val);
    Sync.broadcast('data-changed');
    this.renderResetStock();
  },

  resetAllStockCustom() {
    const input = document.getElementById('reset-all-value');
    if (!input) return;
    const val = parseInt(input.value);
    if (isNaN(val) || val < 0) { alert('Valor inválido'); return; }
    if (!confirm(`¿Resetear stock de TODOS los platos a ${val}?`)) return;
    DB.resetAllMenuStock(val);
    Sync.broadcast('data-changed');
    this.renderResetStock();
  },

  renderInventario() {
    if (!this._checkAuth()) return;
    const container = document.getElementById('main-content');
    let html = `
      <div class="admin-header">
        <h1>📦 Admin - Inventario</h1>
        <button class="btn btn-secondary" onclick="App.navigate('mesas')">Volver</button>
      </div>
      <div class="admin-table-container">
      <table class="admin-table">
        <thead><tr><th>ID</th><th>Nombre</th><th>Categoría</th><th>Stock</th><th>Unidad</th><th>Stock Mín</th><th>Estado</th><th>Actualizar</th></tr></thead>
        <tbody>
    `;
    DB.inventario.forEach(i => {
      const bajo = i.stock <= i.stockMin;
      html += `<tr class="${bajo ? 'low-stock' : ''}">
        <td>${i.id}</td>
        <td>${i.nombre}</td>
        <td>${i.categoria}</td>
        <td>${i.stock}</td>
        <td>${i.unidad}</td>
        <td>${i.stockMin}</td>
        <td>${bajo ? '⚠️ Bajo' : '✅ Ok'}</td>
        <td><input type="number" id="inv-stock-${i.id}" value="${i.stock}" min="0" class="stock-input">
            <button class="btn btn-primary btn-sm" onclick="Admin.updateInvStock(${i.id})">OK</button></td>
      </tr>`;
    });
    html += `</tbody></table></div>`;
    container.innerHTML = html;
  },

  updateInvStock(id) {
    const input = document.getElementById(`inv-stock-${id}`);
    if (!input) return;
    const val = parseInt(input.value);
    if (isNaN(val) || val < 0) { alert('Valor inválido'); return; }
    DB.setInvStock(id, val);
    Sync.broadcast('data-changed');
    this.renderInventario();
  },

  renderCompras() {
    if (!this._checkAuth()) return;
    const container = document.getElementById('main-content');
    const bajoStock = DB.inventario.filter(i => i.stock <= i.stockMin);
    const totalItems = DB.inventario.length;
    const itemsOk = totalItems - bajoStock.length;
    const valorTotal = DB.inventario.reduce((s, i) => s + (i.stock * 2), 0);

    let html = `
      <div class="admin-header">
        <h1>🛒 Admin - Compras</h1>
        <button class="btn btn-secondary" onclick="App.navigate('mesas')">Volver</button>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><h3>Total Items</h3><p>${totalItems}</p></div>
        <div class="kpi-card good"><h3>Stock OK</h3><p>${itemsOk}</p></div>
        <div class="kpi-card bad"><h3>Stock Bajo</h3><p>${bajoStock.length}</p></div>
        <div class="kpi-card"><h3>Valor Est.</h3><p>S/ ${valorTotal.toFixed(2)}</p></div>
      </div>
      <h2>📋 Lista de Compras (Stock Bajo)</h2>
    `;

    if (bajoStock.length === 0) {
      html += `<p style="text-align:center;padding:2rem;color:var(--success)">✅ Todos los items tienen stock suficiente.</p>`;
    } else {
      const grouped = {};
      bajoStock.forEach(i => {
        if (!grouped[i.categoria]) grouped[i.categoria] = [];
        grouped[i.categoria].push(i);
      });
      Object.entries(grouped).forEach(([cat, items]) => {
        html += `<div class="category-reset-card"><h3>${cat}</h3><ul class="shopping-list">`;
        items.forEach(i => {
          html += `<li><strong>${i.nombre}</strong> — Stock: ${i.stock} / Mín: ${i.stockMin} ${i.unidad} 
            <button class="btn btn-sm btn-primary" onclick="Admin.quickAddStock(${i.id})">+10</button></li>`;
        });
        html += `</ul></div>`;
      });
    }

    html += `<h2>📦 Inventario Completo</h2><div class="admin-table-container">
      <table class="admin-table"><thead><tr><th>ID</th><th>Nombre</th><th>Cat.</th><th>Stock</th><th>Unidad</th><th>Min</th></tr></thead><tbody>`;
    DB.inventario.forEach(i => {
      html += `<tr class="${i.stock <= i.stockMin ? 'low-stock' : ''}">
        <td>${i.id}</td><td>${i.nombre}</td><td>${i.categoria}</td>
        <td>${i.stock}</td><td>${i.unidad}</td><td>${i.stockMin}</td></tr>`;
    });
    html += `</tbody></table></div>`;
    container.innerHTML = html;
  },

  quickAddStock(id) {
    const item = DB.getInvById(id);
    if (!item) return;
    DB.setInvStock(id, item.stock + 10);
    Sync.broadcast('data-changed');
    this.renderCompras();
  },

  renderHistorial() {
    if (!this._checkAuth()) return;
    const container = document.getElementById('main-content');
    const ventas = DB._data.ventas;
    const totalGeneral = DB.getTotalSales();
    const totalHoy = DB.getTotalSalesToday();
    const hoy = new Date().toLocaleDateString('es-PE');

    let html = `
      <div class="admin-header">
        <h1>📊 Historial de Ventas</h1>
        <button class="btn btn-secondary" onclick="App.navigate('mesas')">Volver</button>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><h3>Ventas Hoy</h3><p>S/ ${totalHoy.toFixed(2)}</p></div>
        <div class="kpi-card"><h3>Ventas Totales</h3><p>S/ ${totalGeneral.toFixed(2)}</p></div>
        <div class="kpi-card"><h3>Total Pedidos</h3><p>${ventas.length}</p></div>
      </div>
      <div class="admin-table-container">
      <table class="admin-table">
        <thead><tr><th>#</th><th>Mesa</th><th>Items</th><th>Total</th><th>Fecha</th><th>Hora</th></tr></thead>
        <tbody>
    `;
    if (ventas.length === 0) {
      html += `<tr><td colspan="6" style="text-align:center">No hay ventas registradas</td></tr>`;
    } else {
      [...ventas].reverse().forEach(v => {
        const itemsStr = v.items ? v.items.map(i => `${i.nombre}x${i.cantidad}`).join(', ') : '';
        html += `<tr>
          <td>${v.id || '—'}</td>
          <td>${v.mesa || '—'}</td>
          <td style="font-size:0.85rem">${itemsStr}</td>
          <td>S/ ${(v.total || 0).toFixed(2)}</td>
          <td>${v.fecha || '—'}</td>
          <td>${v.hora || '—'}</td>
        </tr>`;
      });
    }
    html += `</tbody></table></div>`;
    container.innerHTML = html;
  },

  renderPanel() {
    if (!this._checkAuth()) return;
    const container = document.getElementById('main-content');
    const pendientes = DB.getPedidosPendientes().length;
    const ventasHoy = DB.getTotalSalesToday();
    const bajoStock = DB.inventario.filter(i => i.stock <= i.stockMin).length;

    container.innerHTML = `
      <div class="admin-header">
        <h1>⚙️ Panel de Administración</h1>
        <button class="btn btn-secondary" onclick="App.navigate('mesas')">Volver</button>
      </div>
      <div class="admin-panel-grid">
        <div class="admin-card" onclick="Admin.renderMenu()">
          <div class="admin-card-icon">📋</div>
          <h3>Gestión de Menú</h3>
          <p>Administrar platos, precios y stock</p>
        </div>
        <div class="admin-card" onclick="Admin.renderInventario()">
          <div class="admin-card-icon">📦</div>
          <h3>Inventario</h3>
          <p>Control de ingredientes y stock</p>
        </div>
        <div class="admin-card" onclick="Admin.renderCompras()">
          <div class="admin-card-icon">🛒</div>
          <h3>Compras</h3>
          <p>Lista de compras y reposición</p>
        </div>
        <div class="admin-card" onclick="Admin.renderHistorial()">
          <div class="admin-card-icon">📊</div>
          <h3>Historial de Ventas</h3>
          <p>Reportes y estadísticas</p>
        </div>
        <div class="admin-card" onclick="Admin.renderResetStock()">
          <div class="admin-card-icon">🔄</div>
          <h3>Reset Stock</h3>
          <p>Reiniciar stock por plato o categoría</p>
        </div>
      </div>
      <div class="kpi-grid" style="margin-top:2rem">
        <div class="kpi-card"><h3>Pedidos Pendientes</h3><p>${pendientes}</p></div>
        <div class="kpi-card good"><h3>Ventas Hoy</h3><p>S/ ${ventasHoy.toFixed(2)}</p></div>
        <div class="kpi-card bad"><h3>Items Stock Bajo</h3><p>${bajoStock}</p></div>
      </div>
    `;
  },
};
