// ui.js -- HUD 更新・ショップ（アップグレードボタン）・戦略ドロップダウン。
window.PG = window.PG || {};

PG.ui = {
  init(world) {
    this.world = world;
    this.el = {
      money: document.getElementById('money'),
      porters: document.getElementById('porters'),
      delivered: document.getElementById('delivered'),
      waiting: document.getElementById('waiting'),
      upgrades: document.getElementById('upgrades'),
      strategy: document.getElementById('strategySelect'),
    };

    // 戦略ドロップダウン
    const sel = this.el.strategy;
    sel.innerHTML = '';
    for (const id of PG.strategyOrder) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = PG.strategies[id].name;
      sel.appendChild(opt);
    }
    sel.value = world.strategyId;
    sel.addEventListener('change', () => {
      world.strategyId = sel.value;
    });

    this.buildUpgrades();
  },

  buildUpgrades() {
    const wrap = this.el.upgrades;
    wrap.innerHTML = '';
    this.costEls = {};
    for (const up of PG.economy.upgrades) {
      const btn = document.createElement('button');
      btn.className = 'upg';
      btn.dataset.id = up.id;

      const name = document.createElement('span');
      name.className = 'upg-name';
      name.textContent = up.name;

      const desc = document.createElement('span');
      desc.className = 'upg-desc';
      desc.textContent = up.desc;

      const cost = document.createElement('span');
      cost.className = 'upg-cost';

      btn.appendChild(name);
      btn.appendChild(desc);
      btn.appendChild(cost);
      this.costEls[up.id] = cost;

      btn.addEventListener('click', () => {
        if (PG.economy.buy(this.world, up.id)) {
          this.refresh();
        }
      });
      wrap.appendChild(btn);
    }
  },

  refresh() {
    const w = this.world;
    this.el.money.textContent = Math.floor(w.state.money);
    this.el.porters.textContent = w.porters.length;
    this.el.delivered.textContent = w.stats.delivered;
    this.el.waiting.textContent = w.stats.waitingCount;

    for (const up of PG.economy.upgrades) {
      const cost = PG.economy.costOf(w, up);
      const el = this.costEls[up.id];
      const lvl = w.state.levels[up.id] || 0;
      el.textContent = '💰 ' + cost + (lvl > 0 ? '  (Lv.' + lvl + ')' : '');
      const btn = el.parentElement;
      btn.disabled = w.state.money < cost;
    }
  },
};
