// config.js -- 調整用の定数をまとめる。数値をいじるとゲームバランスが変わる。
window.PG = window.PG || {};

PG.config = {
  // 画面サイズ
  CANVAS_W: 900,
  CANVAS_H: 620,
  MARGIN: 55,          // ノードを配置しない外周の余白

  // 町（グラフ）の生成
  NODE_COUNT: 9,       // 初期ノード数（すべて家）
  NEIGHBOR_K: 3,       // 各ノードを最近傍いくつと結ぶか
  MIN_NODE_DIST: 130,  // ノード同士の最小間隔
  DEPOT_NEIGHBOR_K: 3, // 集積所を近隣いくつに接続するか

  // 荷物の発生
  SPAWN_INTERVAL: 2.0, // 何秒ごとに荷物が1つ発生するか
  MAX_WAITING: 80,     // 待機荷物の上限（超えたら発生を止める安全弁）

  // 報酬
  BASE_REWARD: 8,      // 配送1件あたりの基本報酬
  DIST_REWARD: 0.06,   // 経路距離(px)あたりの追加報酬

  // ポーターの初期性能
  START_MONEY: 0,
  START_PORTERS: 1,
  PORTER_BASE_SPEED: 75,   // px/秒
  PORTER_BASE_CAPACITY: 1, // 一度に運べる荷物数

  // ループ / UI
  MAX_DT: 0.05,        // 物理ステップの最大刻み（安定化）
  UI_REFRESH_HZ: 8,    // HUD/ショップの更新頻度

  // 色
  COLORS: {
    bg: '#0f172a',
    edge: 'rgba(148,163,184,0.28)',
    house: '#3b82f6',
    houseStroke: '#1d4ed8',
    depot: '#f59e0b',
    depotStroke: '#b45309',
    home: '#22c55e',
    porter: '#f8fafc',
    porterStroke: '#0f172a',
    cargo: '#fbbf24',
    badge: '#ef4444',
    text: '#e2e8f0',
  },
};
