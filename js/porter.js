// porter.js -- ポーター実体と動作ループ。
// 戦略は「次に向かうノード」だけを決め、集荷/配送はここ（serviceNode）が既定ルールで行う。
window.PG = window.PG || {};

PG.createPorter = function (world, atNodeId) {
  const n = world.nodes[atNodeId];
  return {
    id: world.nextPorterId++,
    atNode: atNodeId,
    edge: null, // 移動中: { fromId, toId, t, len }
    pos: { x: n.x, y: n.y },
    path: [], // 現在地の次から目的地までのノードid列
    targetId: null,
    carrying: [], // 運搬中の荷物
    state: 'idle', // 'idle' | 'moving'
  };
};

PG.porter = {
  update(p, world, dt) {
    if (p.state === 'moving') {
      this.advance(p, world, dt);
      return;
    }
    // --- ノードに停止中（idle） ---
    this.serviceNode(p, world); // 配送＆集荷

    const strat = PG.strategies[world.strategyId] || PG.strategies[PG.strategyOrder[0]];
    const target = strat.decideNextTarget(p, world);
    if (target == null || target === p.atNode) return; // 行き先なし → 待機継続

    const path = world.graph.pathBetween(p.atNode, target);
    if (!path || path.length < 2) return; // 経路が引けない
    p.targetId = target;
    p.path = path.slice(1); // 現在地を除いた残り
    this.startEdge(p, world);
  },

  // 現在ノードで配送（宛先一致を降ろす）→ 空き容量ぶん集荷
  serviceNode(p, world) {
    const nodeId = p.atNode;
    if (p.carrying.length > 0) {
      const remaining = [];
      for (const pkg of p.carrying) {
        if (pkg.destId === nodeId) {
          PG.economy.reward(world, pkg); // 所持金加算 & 配送数++
        } else {
          remaining.push(pkg);
        }
      }
      p.carrying = remaining;
    }
    const node = world.nodes[nodeId];
    while (p.carrying.length < world.porterCapacity && node.waiting.length > 0) {
      p.carrying.push(node.waiting.shift());
    }
  },

  // path から次のノードを取り出して移動エッジを張る
  startEdge(p, world) {
    const fromId = p.atNode;
    const toId = p.path.shift();
    const a = world.nodes[fromId];
    const b = world.nodes[toId];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.edge = { fromId, toId, t: 0, len };
    p.state = 'moving';
  },

  advance(p, world, dt) {
    const e = p.edge;
    e.t += (world.porterSpeed * dt) / e.len;
    if (e.t >= 1) {
      // 到着
      p.atNode = e.toId;
      const n = world.nodes[e.toId];
      p.pos.x = n.x;
      p.pos.y = n.y;
      p.edge = null;
      if (p.path.length > 0) {
        this.startEdge(p, world); // 次のエッジへ
      } else {
        p.state = 'idle';
        p.targetId = null;
      }
    } else {
      const a = world.nodes[e.fromId];
      const b = world.nodes[e.toId];
      p.pos.x = a.x + (b.x - a.x) * e.t;
      p.pos.y = a.y + (b.y - a.y) * e.t;
    }
  },
};
