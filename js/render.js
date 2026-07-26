// render.js -- Canvas 2D による描画。単純な図形のみ。
window.PG = window.PG || {};

PG.render = {
  draw(ctx, world) {
    const cfg = world.cfg;
    const C = cfg.COLORS;

    // 背景
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, cfg.CANVAS_W, cfg.CANVAS_H);

    // エッジ（道）
    ctx.strokeStyle = C.edge;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const e of world.edges) {
      const a = world.nodes[e.a];
      const b = world.nodes[e.b];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // ノード
    for (const n of world.nodes) {
      this.drawNode(ctx, world, n);
    }

    // ポーター
    for (const p of world.porters) {
      this.drawPorter(ctx, world, p);
    }
  },

  drawNode(ctx, world, n) {
    const C = world.cfg.COLORS;
    const isDepot = n.type === 'depot';
    const isHome = n.id === world.homeId;
    const r = isDepot ? 13 : 15;

    if (isDepot) {
      // 集積所: ひし形
      ctx.fillStyle = C.depot;
      ctx.strokeStyle = C.depotStroke;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(n.x, n.y - r);
      ctx.lineTo(n.x + r, n.y);
      ctx.lineTo(n.x, n.y + r);
      ctx.lineTo(n.x - r, n.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // 家: 円
      ctx.fillStyle = C.house;
      ctx.strokeStyle = C.houseStroke;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 拠点は緑のリングで強調
    if (isHome) {
      ctx.strokeStyle = C.home;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 待機荷物数のバッジ
    if (n.waiting.length > 0) {
      const bx = n.x + r - 2;
      const by = n.y - r + 2;
      ctx.fillStyle = C.badge;
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n.waiting.length), bx, by + 0.5);
    }
  },

  drawPorter(ctx, world, p) {
    const C = world.cfg.COLORS;
    const r = 8;
    // 本体
    ctx.fillStyle = C.porter;
    ctx.strokeStyle = C.porterStroke;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 運搬中の荷物を小さな四角で頭上に積む
    const count = p.carrying.length;
    const s = 5;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = C.cargo;
      ctx.strokeStyle = C.porterStroke;
      ctx.lineWidth = 1;
      const bx = p.pos.x - s / 2;
      const by = p.pos.y - r - 6 - i * (s + 1);
      ctx.fillRect(bx, by, s, s);
      ctx.strokeRect(bx, by, s, s);
    }
  },
};
