const DB = {
  _data: null,

  init() {
    const saved = localStorage.getItem('villaMocheDB');
    if (saved) {
      this._data = JSON.parse(saved);
    } else {
      this._data = {
        menu: JSON.parse(JSON.stringify(MENU_ITEMS)),
        inventario: JSON.parse(JSON.stringify(INVENTORY)),
        pedidos: [],
        mesas: [
          { id: 1,  nombre: 'Mesa 1',  activa: false },
          { id: 2,  nombre: 'Mesa 2',  activa: false },
          { id: 3,  nombre: 'Mesa 3',  activa: false },
          { id: 4,  nombre: 'Mesa 4',  activa: false },
          { id: 5,  nombre: 'Mesa 5',  activa: false },
          { id: 6,  nombre: 'Mesa 6',  activa: false },
          { id: 7,  nombre: 'Mesa 7',  activa: false },
          { id: 8,  nombre: 'Mesa 8',  activa: false },
          { id: 9,  nombre: 'Mesa 9',  activa: false },
          { id: 10, nombre: 'Mesa 10', activa: false },
          { id: 11, nombre: 'Para llevar', activa: false },
        ],
        ventas: [],
        lastOrderId: 0,
      };
      this.save();
    }
  },

  save() {
    localStorage.setItem('villaMocheDB', JSON.stringify(this._data));
  },

  get menu() { return this._data.menu; },
  get inventario() { return this._data.inventario; },
  get pedidos() { return this._data.pedidos; },
  get mesas() { return this._data.mesas; },
  get ventas() { return this._data.ventas; },
  get lastOrderId() { return this._data.lastOrderId; },
  set lastOrderId(v) { this._data.lastOrderId = v; },

  getMenuById(id) { return this.menu.find(m => m.id === id); },
  getInvById(id) { return this.inventario.find(i => i.id === id); },
  getMesaById(id) { return this.mesas.find(m => m.id === id); },
  getPedidoById(id) { return this.pedidos.find(p => p.id === id); },

  getMenuByCategoria(cat) { return this.menu.filter(m => m.categoria === cat); },
  getInvByCategoria(cat) { return this.inventario.filter(i => i.categoria === cat); },
  getPedidosPendientes() { return this.pedidos.filter(p => p.estado === 'pendiente' || p.estado === 'en preparacion'); },

  nextOrderId() {
    this._data.lastOrderId += 1;
    return this._data.lastOrderId;
  },

  addPedido(pedido) {
    pedido.id = this.nextOrderId();
    this._data.pedidos.push(pedido);
    this.save();
    return pedido;
  },

  updatePedido(id, changes) {
    const idx = this._data.pedidos.findIndex(p => p.id === id);
    if (idx === -1) return null;
    Object.assign(this._data.pedidos[idx], changes);
    this.save();
    return this._data.pedidos[idx];
  },

  deletePedido(id) {
    this._data.pedidos = this._data.pedidos.filter(p => p.id !== id);
    this.save();
  },

  updateMenuStock(id, qty) {
    const item = this.getMenuById(id);
    if (item) {
      item.stock = Math.max(0, item.stock - qty);
      this.save();
    }
  },

  setMenuStock(id, val) {
    const item = this.getMenuById(id);
    if (item) { item.stock = val; this.save(); }
  },

  resetAllMenuStock(val = 50) {
    this._data.menu.forEach(m => m.stock = val);
    this.save();
  },

  updateInvStock(id, qty) {
    const item = this.getInvById(id);
    if (item) {
      item.stock = Math.max(0, item.stock - qty);
      this.save();
    }
  },

  setInvStock(id, val) {
    const item = this.getInvById(id);
    if (item) { item.stock = val; this.save(); }
  },

  addVenta(venta) {
    this._data.ventas.push(venta);
    this.save();
  },

  getTodayVentas() {
    const hoy = new Date().toLocaleDateString('es-PE');
    return this._data.ventas.filter(v => v.fecha === hoy);
  },

  getTotalSales() {
    return this._data.ventas.reduce((sum, v) => sum + (v.total || 0), 0);
  },

  getTotalSalesToday() {
    return this.getTodayVentas().reduce((sum, v) => sum + (v.total || 0), 0);
  },

  consumeInventoryFor(itemId) {
    const item = this.getMenuById(itemId);
    if (!item || !item.receta) return;
    for (const [invId, qty] of Object.entries(item.receta)) {
      this.updateInvStock(parseInt(invId), qty);
    }
  },
};
