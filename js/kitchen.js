const Kitchen = {
  pollInterval: null,
  lastCount: 0,

  render() {
    const container = document.getElementById('main-content');
    const pendientes = DB.getPedidosPendientes();
    const enPreparacion = pendientes.filter(p => p.estado === 'en preparacion');
    const nuevos = pendientes.filter(p => p.estado === 'pendiente');

    if (nuevos.length > this.lastCount && this.lastCount > 0) {
      this.playAlert();
    }
    this.lastCount = nuevos.length;

    let html = `
      <div class="kitchen-header">
        <h1>👨‍🍳 COCINA</h1>
        <div class="kitchen-stats">
          <span class="badge badge-new">Nuevos: ${nuevos.length}</span>
          <span class="badge badge-prep">En preparación: ${enPreparacion.length}</span>
        </div>
        <button class="btn btn-secondary" onclick="App.navigate('mesas')">Volver</button>
      </div>
      <div class="kitchen-grid" id="kitchen-grid">
    `;

    if (pendientes.length === 0) {
      html += `<div class="kitchen-empty"><h2>No hay pedidos pendientes</h2><p>Los nuevos pedidos aparecerán aquí automáticamente.</p></div>`;
    } else {
      pendientes.forEach(p => {
        const itemsHtml = p.items.map(i => {
          const menu = DB.getMenuById(i.menuId);
          return `<div class="kitchen-item">${menu ? menu.nombre : '?'} x${i.cantidad}</div>`;
        }).join('');

        const tiempo = p.tiempoEspera || 15;
        const estadoClass = p.estado === 'en preparacion' ? 'prep' : 'new';
        const notaMesa = p.nota ? `<div class="kitchen-note">📝 ${p.nota}</div>` : '';

        html += `
          <div class="kitchen-card ${estadoClass}" data-id="${p.id}">
            <div class="kitchen-card-header">
              <strong>${p.mesaNombre}</strong>
              <span class="order-time">${p.hora || ''}</span>
            </div>
            <div class="kitchen-card-body">
              ${itemsHtml}
              ${notaMesa}
              <div class="kitchen-timer">⏱ ${tiempo} min</div>
            </div>
            <div class="kitchen-card-actions">
              ${p.estado === 'pendiente' 
                ? `<button class="btn btn-primary btn-sm" onclick="Kitchen.startPrep(${p.id})">Iniciar Preparación</button>`
                : `<button class="btn btn-success btn-sm" onclick="Kitchen.finishPrep(${p.id})">✅ Listo</button>`}
            </div>
          </div>
        `;
      });
    }

    html += `</div>`;
    container.innerHTML = html;

    this.startPolling();
  },

  startPrep(id) {
    DB.updatePedido(id, { estado: 'en preparacion' });
    Sync.broadcast('data-changed');
    this.render();
  },

  finishPrep(id) {
    DB.updatePedido(id, { estado: 'listo' });
    Sync.broadcast('data-changed');
    this.render();
  },

  playAlert() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) { /* fallback silencioso */ }
  },

  startPolling() {
    this.stopPolling();
    this.pollInterval = setInterval(() => {
      if (window.location.hash === '#cocina') {
        const pendientes = DB.getPedidosPendientes();
        if (pendientes.length !== this.lastCount) {
          this.lastCount = pendientes.length;
          this.render();
        }
      }
    }, 5000);
  },

  stopPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  },
};
