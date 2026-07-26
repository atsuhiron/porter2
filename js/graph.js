// graph.js -- 町のグラフ生成と最短経路（全点間 Floyd-Warshall）。
// ノードの id は nodes 配列のインデックスと一致させる（行列アクセスを単純化するため）。
window.PG = window.PG || {};

PG.graph = (function () {
  function dist2d(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  // --- Union-Find（連結性の保証に使用） ---
  function makeUF(n) {
    const parent = new Array(n);
    for (let i = 0; i < n; i++) parent[i] = i;
    function find(x) {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    }
    function union(a, b) {
      parent[find(a)] = find(b);
    }
    return { find, union };
  }

  // 分離した成分があれば、最も近いノードペアで橋を架けて連結にする
  function ensureConnected(nodes, edges, addEdge) {
    const n = nodes.length;
    const uf = makeUF(n);
    for (const e of edges) uf.union(e.a, e.b);

    function components() {
      const groups = new Map();
      for (let i = 0; i < n; i++) {
        const r = uf.find(i);
        if (!groups.has(r)) groups.set(r, []);
        groups.get(r).push(i);
      }
      return [...groups.values()];
    }

    let comps = components();
    let guard = 0;
    while (comps.length > 1 && guard++ < n + 5) {
      const base = comps[0];
      let best = null;
      let bestD = Infinity;
      for (let c = 1; c < comps.length; c++) {
        for (const i of base) {
          for (const j of comps[c]) {
            const d = dist2d(nodes[i], nodes[j]);
            if (d < bestD) {
              bestD = d;
              best = [i, j];
            }
          }
        }
      }
      if (!best) break;
      addEdge(best[0], best[1]);
      uf.union(best[0], best[1]);
      comps = components();
    }
  }

  // 町を生成して { nodes, edges } を返す
  function generateTown(cfg) {
    const { CANVAS_W, CANVAS_H, MARGIN, NODE_COUNT, MIN_NODE_DIST, NEIGHBOR_K } = cfg;
    const nodes = [];

    const randPos = () => ({
      x: MARGIN + Math.random() * (CANVAS_W - 2 * MARGIN),
      y: MARGIN + Math.random() * (CANVAS_H - 2 * MARGIN),
    });

    // 最小間隔を保ちながら配置（リジェクションサンプリング）
    let tries = 0;
    while (nodes.length < NODE_COUNT && tries < 5000) {
      tries++;
      const p = randPos();
      let ok = true;
      for (const n of nodes) {
        if (dist2d(n, p) < MIN_NODE_DIST) {
          ok = false;
          break;
        }
      }
      if (ok) nodes.push({ id: nodes.length, x: p.x, y: p.y, type: 'house', waiting: [] });
    }
    // 間隔が厳しくて埋まらなければ、残りは間隔を無視して埋める
    while (nodes.length < NODE_COUNT) {
      const p = randPos();
      nodes.push({ id: nodes.length, x: p.x, y: p.y, type: 'house', waiting: [] });
    }

    // エッジ: 各ノードを最近傍 K 個に接続
    const edges = [];
    const edgeSet = new Set();
    const addEdge = (a, b) => {
      if (a === b) return;
      const key = a < b ? a + '|' + b : b + '|' + a;
      if (edgeSet.has(key)) return;
      edgeSet.add(key);
      edges.push({ a, b });
    };
    for (const n of nodes) {
      const near = nodes
        .filter((m) => m.id !== n.id)
        .map((m) => ({ id: m.id, d: dist2d(m, n) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, NEIGHBOR_K);
      for (const m of near) addEdge(n.id, m.id);
    }

    ensureConnected(nodes, edges, addEdge);
    return { nodes, edges };
  }

  // 既存ノードから最も離れた空きスポットを探す（集積所の設置位置に使う）
  function findDepotSpot(nodes, cfg) {
    const { CANVAS_W, CANVAS_H, MARGIN } = cfg;
    let best = null;
    let bestMin = -1;
    for (let t = 0; t < 300; t++) {
      const p = {
        x: MARGIN + Math.random() * (CANVAS_W - 2 * MARGIN),
        y: MARGIN + Math.random() * (CANVAS_H - 2 * MARGIN),
      };
      let mn = Infinity;
      for (const n of nodes) mn = Math.min(mn, dist2d(n, p));
      if (mn > bestMin) {
        bestMin = mn;
        best = p;
      }
    }
    return best;
  }

  // グラフを構築: 隣接リスト + Floyd-Warshall による全点間最短距離/経路
  function build(nodes, edges) {
    const n = nodes.length;
    const INF = Infinity;
    const dist = Array.from({ length: n }, () => new Array(n).fill(INF));
    const next = Array.from({ length: n }, () => new Array(n).fill(-1));
    for (let i = 0; i < n; i++) {
      dist[i][i] = 0;
      next[i][i] = i;
    }
    const w = (a, b) => dist2d(nodes[a], nodes[b]);
    for (const e of edges) {
      const d = w(e.a, e.b);
      if (d < dist[e.a][e.b]) {
        dist[e.a][e.b] = d;
        dist[e.b][e.a] = d;
        next[e.a][e.b] = e.b;
        next[e.b][e.a] = e.a;
      }
    }
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < n; i++) {
        if (dist[i][k] === INF) continue;
        for (let j = 0; j < n; j++) {
          const nd = dist[i][k] + dist[k][j];
          if (nd < dist[i][j]) {
            dist[i][j] = nd;
            next[i][j] = next[i][k];
          }
        }
      }
    }

    return {
      nodes,
      edges,
      dist,
      next,
      distance(a, b) {
        return dist[a][b];
      },
      // from から to までの経由ノード列（両端含む）。到達不能なら null。
      pathBetween(u, v) {
        if (u === v) return [u];
        if (next[u][v] === -1) return null;
        const path = [u];
        let cur = u;
        let guard = 0;
        while (cur !== v && guard++ < 4000) {
          cur = next[cur][v];
          if (cur === -1) return null;
          path.push(cur);
        }
        return path;
      },
    };
  }

  return { generateTown, findDepotSpot, build, dist2d };
})();
