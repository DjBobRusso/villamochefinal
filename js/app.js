const App = {
  carrito: [],
  mesaActual: null,
  modoAdmin: false,

  init() {
    DB.init();
    Sync.init();
    Sync.onChange(() => this.renderCurrentView());
    this.setupRouting();
    this.navigateFromHash();
    window.addEventListener('hashchange', () => this.navigateFromHash());
  },

  setupRouting() {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-nav]');
      if (link) {
        e.preventDefault();
        this.navigate(link.dataset.nav);
      }
    });
  },

  navigate(view) {
    window.location.hash = view;
  },

  navigateFromHash() {
    const hash = window.location.hash.slice(1) || 'mesas';
    this.renderCurrentView(hash);
  },

  renderCurrentView(hash) {
    const view = hash || window.location.hash.slice(1) || 'mesas';
    switch (view) {
      case 'mesas': this.renderMesas(); break;
      case 'menu': this.renderMenu(); break;
      case 'carrito': this.renderCarrito(); break;
      case 'cocina': Kitchen.render(); break;
      case 'admin': Admin.renderPanel(); break;
      case 'admin-menu': Admin.renderMenu(); break;
      case 'admin-inventario': Admin.renderInventario(); break;
      case 'admin-compras': Admin.renderCompras(); break;
      case 'admin-historial': Admin.renderHistorial(); break;
      case 'admin-reset-stock': Admin.renderResetStock(); break;
      default: this.renderMesas(); break;
    }
  },

  renderMesas() {
    const container = document.getElementById('main-content');
    const pendientes = DB.getPedidosPendientes().length;
    const ventasHoy = DB.getTotalSalesToday();

    let html = `
      <div class="header-bar">
        <div class="header-title">🏝️ Villa Moche</div>
        <div class="header-info">
          <span>📋 Pendientes: ${pendientes}</span>
          <span>💰 Hoy: S/ ${ventasHoy.toFixed(2)}</span>
        </div>
        <div class="header-actions">
          <button class="btn btn-kitchen" onclick="App.navigate('cocina')">👨‍🍳 Cocina</button>
          <button class="btn btn-admin" onclick="App.navigate('admin')">⚙️ Admin</button>
        </div>
      </div>
      <div class="mesas-grid">
    `;

    DB.mesas.forEach(m => {
      const pedidoActivo = DB.pedidos.find(p => p.mesaId === m.id && (p.estado === 'pendiente' || p.estado === 'en preparacion' || p.estado === 'listo'));
      const clase = pedidoActivo ? 'mesa-ocupada' : 'mesa-libre';
      const estadoTexto = pedidoActivo ? `Pedido #${pedidoActivo.id}` : 'Disponible';
      html += `<div class="mesa-card ${clase}" onclick="App.selectMesa(${m.id})">
        <div class="mesa-numero">${m.nombre}</div>
        <div class="mesa-estado">${estadoTexto}</div>
      </div>`;
    });

    html += `</div>`;
    container.innerHTML = html;
    if (Kitchen.pollInterval) Kitchen.stopPolling();
  },

  selectMesa(id) {
    this.mesaActual = id;
    this.carrito = [];
    this.navigate('menu');
  },

  renderMenu() {
    const container = document.getElementById('main-content');
    const mesa = DB.getMesaById(this.mesaActual);
    const carritoCount = this.carrito.reduce((s, i) => s + i.cantidad, 0);
    const carritoTotal = this.carrito.reduce((s, i) => s + i.subtotal, 0);

    let html = `
      <div class="header-bar">
        <div class="header-title">${mesa ? mesa.nombre : 'Menú'}</div>
        <div class="header-info">
          <span>🛒 ${carritoCount} items — S/ ${carritoTotal.toFixed(2)}</span>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" onclick="App.navigate('mesas')">Volver</button>
          ${carritoCount > 0 ? `<button class="btn btn-primary" onclick="App.navigate('carrito')">Ver Carrito</button>` : ''}
        </div>
      </div>
      <div class="categoria-tabs">
    `;

    CATEGORIAS_MENU.forEach(cat => {
      html += `<button class="tab-btn" onclick="App.filterCategory('${cat}')">${cat}</button>`;
    });
    html += `<button class="tab-btn active" onclick="App.filterCategory('all')">Todos</button>`;

    html += `</div><div class="menu-grid" id="menu-grid">`;
    DB.menu.forEach(m => {
      const enCarrito = this.carrito.find(c => c.menuId === m.id);
      const qty = enCarrito ? enCarrito.cantidad : 0;
      const sinStock = m.stock <= 0;
      html += `
        <div class="menu-card" data-cat="${m.categoria}">
          <div class="menu-card-body">
            <h3>${m.nombre}</h3>
            <p class="menu-precio">S/ ${m.precio.toFixed(2)}</p>
            <p class="menu-stock ${sinStock ? 'agotado' : ''}">${sinStock ? '❌ Agotado' : `✅ Stock: ${m.stock}`}</p>
          </div>
          <div class="menu-card-actions">
            <button class="btn btn-sm btn-secondary" onclick="App.decrementItem(${m.id})" ${qty <= 0 ? 'disabled' : ''}>−</button>
            <span class="qty-display">${qty}</span>
            <button class="btn btn-sm btn-primary" onclick="App.incrementItem(${m.id})" ${sinStock ? 'disabled' : ''}>+</button>
          </div>
        </div>
      `;
    });

    html += `</div>`;
    container.innerHTML = html;
  },

  filterCategory(cat) {
    document.querySelectorAll('.menu-card').forEach(card => {
      if (cat === 'all' || card.dataset.cat === cat) {
        card.style.display = '';
      } else {
        card.style.display = 'none';
      }
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.textContent === cat || (cat === 'all' && btn.textContent === 'Todos'));
    });
  },

  incrementItem(menuId) {
    const menu = DB.getMenuById(menuId);
    if (!menu || menu.stock <= 0) return;
    const existing = this.carrito.find(c => c.menuId === menuId);
    if (existing) {
      existing.cantidad += 1;
      existing.subtotal = existing.cantidad * menu.precio;
    } else {
      this.carrito.push({ menuId, nombre: menu.nombre, precio: menu.precio, cantidad: 1, subtotal: menu.precio });
    }
    this.renderMenu();
  },

  decrementItem(menuId) {
    const existing = this.carrito.find(c => c.menuId === menuId);
    if (!existing) return;
    if (existing.cantidad <= 1) {
      this.carrito = this.carrito.filter(c => c.menuId !== menuId);
    } else {
      existing.cantidad -= 1;
      existing.subtotal = existing.cantidad * existing.precio;
    }
    this.renderMenu();
  },

  renderCarrito() {
    const container = document.getElementById('main-content');
    const mesa = DB.getMesaById(this.mesaActual);
    const total = this.carrito.reduce((s, i) => s + i.subtotal, 0);

    let html = `
      <div class="header-bar">
        <div class="header-title">🛒 Carrito — ${mesa ? mesa.nombre : ''}</div>
        <div class="header-actions">
          <button class="btn btn-secondary" onclick="App.navigate('menu')">Seguir Agregando</button>
          <button class="btn btn-secondary" onclick="App.navigate('mesas')">Cancelar</button>
        </div>
      </div>
      <div class="carrito-container">
    `;

    if (this.carrito.length === 0) {
      html += `<div class="carrito-empty"><h2>Carrito vacío</h2><p>Agregue platos del menú</p></div>`;
    } else {
      html += `<div class="carrito-items">`;
      this.carrito.forEach(c => {
        html += `<div class="carrito-item">
          <div class="carrito-item-info">
            <strong>${c.nombre}</strong>
            <span>S/ ${c.precio.toFixed(2)} x ${c.cantidad}</span>
          </div>
          <div class="carrito-item-total">S/ ${c.subtotal.toFixed(2)}</div>
          <button class="btn btn-sm btn-danger" onclick="App.removeFromCarrito(${c.menuId})">✕</button>
        </div>`;
      });
      html += `</div>
      <div class="carrito-total">
        <strong>Total: S/ ${total.toFixed(2)}</strong>
      </div>
      <div class="carrito-actions">
        <textarea id="order-note" placeholder="Nota para la cocina (opcional)..." rows="2"></textarea>
        <button class="btn btn-success btn-lg" onclick="App.confirmOrder()">✅ Enviar Pedido</button>
      </div>`;
    }

    html += `</div>`;
    container.innerHTML = html;
  },

  removeFromCarrito(menuId) {
    this.carrito = this.carrito.filter(c => c.menuId !== menuId);
    this.renderCarrito();
  },

  confirmOrder() {
    if (this.carrito.length === 0) { alert('Carrito vacío'); return; }
    const mesa = DB.getMesaById(this.mesaActual);
    if (!mesa) { alert('Seleccione una mesa'); return; }

    const nota = document.getElementById('order-note')?.value || '';
    const ahora = new Date();
    const pedido = {
      mesaId: this.mesaActual,
      mesaNombre: mesa.nombre,
      items: this.carrito.map(c => ({ menuId: c.menuId, nombre: c.nombre, cantidad: c.cantidad, precio: c.precio })),
      total: this.carrito.reduce((s, c) => s + c.subtotal, 0),
      estado: 'pendiente',
      nota: nota,
      tiempoEspera: 15,
      fecha: ahora.toLocaleDateString('es-PE'),
      hora: ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
      timestamp: ahora.getTime(),
    };

    DB.addPedido(pedido);
    this.carrito.forEach(c => DB.updateMenuStock(c.menuId, c.cantidad));
    this.carrito.forEach(c => DB.consumeInventoryFor(c.menuId));

    DB.addVenta({
      id: pedido.id,
      mesa: mesa.nombre,
      items: pedido.items,
      total: pedido.total,
      fecha: pedido.fecha,
      hora: pedido.hora,
    });

    this.carrito = [];
    Sync.broadcast('new-order', { pedidoId: pedido.id });

    if (confirm(`✅ Pedido #${pedido.id} enviado a cocina.\n¿Desea registrar otro pedido para esta mesa?`)) {
      this.navigate('menu');
    } else {
      this.navigate('mesas');
    }
  },
};
