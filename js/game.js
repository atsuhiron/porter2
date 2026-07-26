// game.js -- 初期化・メインループ・全体の配線。
window.PG = window.PG || {};

PG.game = {
  start() {
    const cfg = PG.config;
    const canvas = document.getElementById('game');
    canvas.width = cfg.CANVAS_W;
    canvas.height = cfg.CANVAS_H;
    const ctx = canvas.getContext('2d');

    const world = PG.createWorld(cfg);
    world.state = PG.economy.createState(cfg);

    // 初期ポーター
    for (let i = 0; i < cfg.START_PORTERS; i++) {
      world.porters.push(PG.createPorter(world, world.homeId));
    }

    PG.ui.init(world);
    PG.ui.refresh();

    this.world = world;
    this.ctx = ctx;

    let last = performance.now();
    let uiAcc = 0;
    const uiPeriod = 1 / cfg.UI_REFRESH_HZ;

    const loop = (now) => {
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.25) dt = 0.25; // タブ復帰などの大ジャンプを抑制

      // 安定化のため MAX_DT で分割して更新
      let remaining = dt;
      while (remaining > 0) {
        const step = Math.min(remaining, cfg.MAX_DT);
        world.update(step);
        remaining -= step;
      }

      PG.render.draw(ctx, world);

      uiAcc += dt;
      if (uiAcc >= uiPeriod) {
        PG.ui.refresh();
        uiAcc = 0;
      }

      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
};

window.addEventListener('DOMContentLoaded', () => PG.game.start());
