const Sync = {
  channel: null,
  pollInterval: null,
  listeners: [],

  init() {
    try {
      this.channel = new BroadcastChannel('villa-moche-sync');
      this.channel.onmessage = (e) => this._handleMessage(e.data);
    } catch (e) {
      console.warn('BroadcastChannel no soportado, usando polling:', e.message);
    }
    this._startPolling();
  },

  _handleMessage(data) {
    if (!data || data.source === this._sourceId()) return;
    this.listeners.forEach(fn => fn(data));
    if (data.type === 'data-changed') {
      DB.init();
      App.renderCurrentView();
    }
    if (data.type === 'new-order') {
      if (window.location.hash === '#cocina') App.renderCurrentView();
    }
  },

  _sourceId() {
    if (!this._sid) this._sid = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    return this._sid;
  },

  _startPolling() {
    this.pollInterval = setInterval(() => {
      const saved = localStorage.getItem('villaMocheDB');
      const currentHash = localStorage.getItem('villaMocheHash');
      if (saved) {
        const hash = this._hash(saved);
        if (currentHash && currentHash !== hash) {
          DB.init();
          App.renderCurrentView();
        }
        localStorage.setItem('villaMocheHash', hash);
      }
    }, 8000);
  },

  _hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i); h |= 0;
    }
    return h.toString();
  },

  broadcast(type, payload = {}) {
    const msg = { type, payload, source: this._sourceId(), timestamp: Date.now() };
    localStorage.setItem('villaMocheHash', this._hash(JSON.stringify(DB._data)));
    if (this.channel) {
      try { this.channel.postMessage(msg); } catch (e) { /* ignore */ }
    }
  },

  onChange(fn) {
    this.listeners.push(fn);
  },

  destroy() {
    if (this.pollInterval) clearInterval(this.pollInterval);
    if (this.channel) this.channel.close();
  },
};
