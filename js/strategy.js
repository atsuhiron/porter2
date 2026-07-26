// strategy.js -- ポーターの移動戦略（差し替え可能な要）。
//
// インターフェースは最小限:
//   decideNextTarget(porter, world) -> 次に向かうノードid、または null（何もしない）
// 集荷/配送そのものはゲーム側の既定ルール（porter.js の serviceNode）が行う。
// 新しい戦略を足したいときは PG.strategies に1つオブジェクトを追加し、
// PG.strategyOrder に id を並べるだけでドロップダウンに出る。
window.PG = window.PG || {};

// 運搬中の荷物のうち、現在地から最短距離の宛先ノードを返す
function nearestCarriedDest(porter, world) {
  const G = world.graph;
  let best = null;
  let bestD = Infinity;
  for (const pkg of porter.carrying) {
    const d = G.distance(porter.atNode, pkg.destId);
    if (d < bestD) {
      bestD = d;
      best = pkg.destId;
    }
  }
  return best;
}

// 待機荷物のあるノードのうち、現在地から最短距離のものを返す（自ノードは除く）
function nearestWaitingNode(porter, world) {
  const G = world.graph;
  let best = null;
  let bestD = Infinity;
  for (const node of world.nodes) {
    if (node.id === porter.atNode) continue;
    if (node.waiting.length === 0) continue;
    const d = G.distance(porter.atNode, node.id);
    if (d < bestD) {
      bestD = d;
      best = node.id;
    }
  }
  return best;
}

PG.strategies = {
  // 最寄り優先: 荷物を持っていれば最寄りの宛先へ配送、空なら最寄りの集荷へ。
  greedyNearest: {
    id: 'greedyNearest',
    name: '最寄り優先',
    decideNextTarget(porter, world) {
      if (porter.carrying.length > 0) {
        return nearestCarriedDest(porter, world);
      }
      return nearestWaitingNode(porter, world);
    },
  },

  // 積んでから配送: 容量に余裕があり待機荷物が残る限り集荷を優先し、
  // 満杯 or 集荷対象が無くなってから配送する。まとめ運びで効率化を狙う。
  fillThenDeliver: {
    id: 'fillThenDeliver',
    name: '積んでから配送',
    decideNextTarget(porter, world) {
      const hasCapacity = porter.carrying.length < world.porterCapacity;
      if (hasCapacity) {
        const pickup = nearestWaitingNode(porter, world);
        if (pickup !== null) return pickup;
      }
      if (porter.carrying.length > 0) {
        return nearestCarriedDest(porter, world);
      }
      // 空きはあるが待機荷物が無い場合など: 何も持っていなければ待機
      return nearestWaitingNode(porter, world);
    },
  },
};

// ドロップダウンに出す順序
PG.strategyOrder = ['greedyNearest', 'fillThenDeliver'];
