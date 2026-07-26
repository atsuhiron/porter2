// economy.js -- 所持金・報酬・アップグレード。
window.PG = window.PG || {};

PG.economy = {
  createState(cfg) {
    return { money: cfg.START_MONEY, levels: {} };
  },

  // 配送1件の報酬。経路距離が長いほど高い。
  reward(world, pkg) {
    let d = world.graph.distance(pkg.originId, pkg.destId);
    if (!isFinite(d)) d = 0;
    const amt = Math.round(world.cfg.BASE_REWARD + world.cfg.DIST_REWARD * d);
    world.state.money += amt;
    world.stats.delivered += 1;
    world.stats.earned += amt;
  },

  // アップグレード定義。cost は現在レベルから逓増。apply で world に効果を適用。
  upgrades: [
    {
      id: 'hire',
      name: 'ポーターを雇う',
      desc: '配送要員を1人追加',
      baseCost: 15,
      growth: 1.55,
      apply(world) {
        world.porters.push(PG.createPorter(world, world.homeId));
      },
    },
    {
      id: 'capacity',
      name: '積載量 +1',
      desc: '全ポーターが一度に運べる数 +1',
      baseCost: 25,
      growth: 1.9,
      apply(world) {
        world.porterCapacity += 1;
      },
    },
    {
      id: 'speed',
      name: '移動速度 +15%',
      desc: '全ポーターの移動が速くなる',
      baseCost: 20,
      growth: 1.7,
      apply(world) {
        world.porterSpeed *= 1.15;
      },
    },
    {
      id: 'depot',
      name: '集積所を設置',
      desc: '新しいハブを追加し経路を短縮',
      baseCost: 60,
      growth: 2.2,
      apply(world) {
        const cfg = world.cfg;
        const spot = PG.graph.findDepotSpot(world.nodes, cfg);
        const id = world.nodes.length;
        world.nodes.push({ id, x: spot.x, y: spot.y, type: 'depot', waiting: [] });
        // 最近傍 K ノードへ接続
        const near = world.nodes
          .filter((n) => n.id !== id)
          .map((n) => ({ id: n.id, d: Math.hypot(n.x - spot.x, n.y - spot.y) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, cfg.DEPOT_NEIGHBOR_K);
        for (const o of near) world.edges.push({ a: id, b: o.id });
        world.rebuildGraph();
      },
    },
  ],

  upgradeById(id) {
    return this.upgrades.find((u) => u.id === id);
  },

  costOf(world, up) {
    const lvl = world.state.levels[up.id] || 0;
    return Math.ceil(up.baseCost * Math.pow(up.growth, lvl));
  },

  canBuy(world, up) {
    return world.state.money >= this.costOf(world, up);
  },

  buy(world, upId) {
    const up = this.upgradeById(upId);
    if (!up) return false;
    const cost = this.costOf(world, up);
    if (world.state.money < cost) return false;
    world.state.money -= cost;
    world.state.levels[up.id] = (world.state.levels[up.id] || 0) + 1;
    up.apply(world);
    return true;
  },
};
