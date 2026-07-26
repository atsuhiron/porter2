// world.js -- ワールド状態のまとめ役。荷物のスポーン、統計、グラフ再構築を持つ。
window.PG = window.PG || {};

PG.createWorld = function (cfg) {
  const town = PG.graph.generateTown(cfg);
  const graph = PG.graph.build(town.nodes, town.edges);

  // 画面中央に最も近いノードを「拠点(home)」とし、ポーターの初期位置にする
  const cx = cfg.CANVAS_W / 2;
  const cy = cfg.CANVAS_H / 2;
  let homeId = 0;
  let bestD = Infinity;
  for (const n of town.nodes) {
    const d = Math.hypot(n.x - cx, n.y - cy);
    if (d < bestD) {
      bestD = d;
      homeId = n.id;
    }
  }

  const world = {
    cfg,
    nodes: town.nodes,
    edges: town.edges,
    graph,
    homeId,
    porters: [],
    strategyId: PG.strategyOrder[0],
    porterCapacity: cfg.PORTER_BASE_CAPACITY,
    porterSpeed: cfg.PORTER_BASE_SPEED,
    spawnTimer: 0,
    nextPackageId: 1,
    nextPorterId: 1,
    stats: { delivered: 0, earned: 0, waitingCount: 0 },
    // state（所持金・アップグレードレベル）は game.js で economy から付与

    houses() {
      return this.nodes.filter((n) => n.type === 'house');
    },

    // グラフを作り直す（集積所の追加などでノード/エッジが変わったとき）
    rebuildGraph() {
      this.graph = PG.graph.build(this.nodes, this.edges);
    },

    totalWaiting() {
      let s = 0;
      for (const n of this.nodes) s += n.waiting.length;
      return s;
    },

    spawnPackage() {
      const houses = this.houses();
      if (houses.length < 2) return;
      if (this.totalWaiting() >= this.cfg.MAX_WAITING) return;
      const origin = houses[(Math.random() * houses.length) | 0];
      let dest = origin;
      let guard = 0;
      while (dest.id === origin.id && guard++ < 20) {
        dest = houses[(Math.random() * houses.length) | 0];
      }
      if (dest.id === origin.id) return;
      origin.waiting.push({
        id: this.nextPackageId++,
        originId: origin.id,
        destId: dest.id,
        spawnTime: performance.now(),
      });
    },

    update(dt) {
      // 荷物スポーン
      this.spawnTimer += dt;
      while (this.spawnTimer >= this.cfg.SPAWN_INTERVAL) {
        this.spawnTimer -= this.cfg.SPAWN_INTERVAL;
        this.spawnPackage();
      }
      // ポーター更新
      for (const p of this.porters) {
        PG.porter.update(p, this, dt);
      }
      this.stats.waitingCount = this.totalWaiting();
    },
  };

  return world;
};
