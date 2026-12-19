// Vídeo da página inicial, desenhado em canvas quadro a quadro (motion design feito pelo código,
// não é vídeo gerado por IA). Narrativa: frasco surge → é analisado → vira um card entre 260 estilos
// → 5 cards viram storyboard → o storyboard vira o anúncio no celular.
// desenhar(ctx, W, H, t) com t de 0 a 1. Funciona em 16:9 e 9:16.
(function (global) {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const out = (x) => 1 - Math.pow(1 - x, 3);
  const LIMA = "200,245,96";

  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  // gerador determinístico
  const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  function garrafa(c, x, y, h, brilho, giro) {
    const w = h * 0.4, corpoY = y - h * 0.32, corpoH = h * 0.78;
    // sombra/reflexo no chão
    const g0 = c.createRadialGradient(x, y + h * 0.47, 0, x, y + h * 0.47, w * 1.3);
    g0.addColorStop(0, `rgba(${LIMA},${0.22 * brilho})`); g0.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g0; c.beginPath(); c.ellipse(x, y + h * 0.47, w * 1.3, h * 0.07, 0, 0, Math.PI * 2); c.fill();
    // corpo de vidro
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, "#0d0d0d"); g.addColorStop(0.5, "#202020"); g.addColorStop(1, "#0b0b0b");
    c.fillStyle = g; rr(c, x - w / 2, corpoY, w, corpoH, w * 0.22); c.fill();
    // brilho que gira
    const hx = x - w / 2 + w * (0.18 + 0.64 * giro);
    const g2 = c.createLinearGradient(hx - w * 0.12, 0, hx + w * 0.12, 0);
    g2.addColorStop(0, "rgba(255,255,255,0)"); g2.addColorStop(0.5, `rgba(255,255,255,${0.16 * brilho})`); g2.addColorStop(1, "rgba(255,255,255,0)");
    c.save(); rr(c, x - w / 2, corpoY, w, corpoH, w * 0.22); c.clip(); c.fillStyle = g2; c.fillRect(x - w, corpoY, w * 2, corpoH);
    // rótulo
    c.fillStyle = `rgba(${LIMA},${0.95 * brilho})`; c.fillRect(x - w / 2, corpoY + corpoH * 0.42, w, corpoH * 0.24);
    c.fillStyle = `rgba(10,10,10,${0.85 * brilho})`;
    c.fillRect(x - w * 0.3, corpoY + corpoH * 0.48, w * 0.6, corpoH * 0.035);
    c.fillRect(x - w * 0.2, corpoY + corpoH * 0.56, w * 0.4, corpoH * 0.025);
    c.restore();
    // contorno de luz
    c.strokeStyle = `rgba(${LIMA},${0.55 * brilho})`; c.lineWidth = Math.max(1, h * 0.006);
    rr(c, x - w / 2, corpoY, w, corpoH, w * 0.22); c.stroke();
    // gargalo e conta-gotas
    const gw = w * 0.36;
    const g3 = c.createLinearGradient(x - gw / 2, 0, x + gw / 2, 0);
    g3.addColorStop(0, "#9a9a9a"); g3.addColorStop(0.45, "#f4f4f4"); g3.addColorStop(1, "#8a8a8a");
    c.globalAlpha = brilho; c.fillStyle = g3;
    rr(c, x - gw / 2, corpoY - h * 0.1, gw, h * 0.11, gw * 0.15); c.fill();
    rr(c, x - gw * 0.32, corpoY - h * 0.2, gw * 0.64, h * 0.11, gw * 0.3); c.fill();
    c.globalAlpha = 1;
  }

  function cartao(c, x, y, w, h, i, alfa, destaque) {
    if (alfa <= 0.003) return;
    c.save(); c.globalAlpha = alfa;
    c.fillStyle = destaque ? "#1d1d1d" : "#141414"; rr(c, x - w / 2, y - h / 2, w, h, w * 0.08); c.fill();
    c.strokeStyle = destaque ? `rgba(${LIMA},0.9)` : "rgba(255,255,255,0.08)"; c.lineWidth = Math.max(1, w * (destaque ? 0.02 : 0.008));
    c.stroke();
    // miniatura abstrata (cada estilo com uma composição)
    const tipo = Math.floor(rnd(i) * 4), cor = rnd(i + 9) > 0.55 ? `rgba(${LIMA},0.9)` : rnd(i + 3) > 0.5 ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.35)";
    const tx = x - w * 0.38, ty = y - h * 0.4, tw = w * 0.76, th = h * 0.5;
    c.fillStyle = "#0a0a0a"; rr(c, tx, ty, tw, th, w * 0.05); c.fill();
    c.fillStyle = cor;
    if (tipo === 0) { c.beginPath(); c.arc(x, ty + th / 2, th * 0.26, 0, Math.PI * 2); c.fill(); }
    else if (tipo === 1) { rr(c, x - tw * 0.1, ty + th * 0.18, tw * 0.2, th * 0.64, tw * 0.05); c.fill(); }
    else if (tipo === 2) { c.fillRect(tx + tw * 0.12, ty + th * 0.55, tw * 0.76, th * 0.16); c.fillRect(tx + tw * 0.12, ty + th * 0.25, tw * 0.4, th * 0.16); }
    else { c.beginPath(); c.moveTo(tx + tw * 0.2, ty + th * 0.8); c.lineTo(x, ty + th * 0.2); c.lineTo(tx + tw * 0.8, ty + th * 0.8); c.closePath(); c.fill(); }
    c.fillStyle = "rgba(255,255,255,0.55)"; c.fillRect(tx, y + h * 0.18, tw * 0.7, h * 0.045);
    c.fillStyle = "rgba(255,255,255,0.22)"; c.fillRect(tx, y + h * 0.3, tw * 0.45, h * 0.035);
    c.restore();
  }

  function celular(c, x, y, h, alfa, t) {
    const w = h * 0.49;
    c.save(); c.globalAlpha = alfa;
    const g = c.createRadialGradient(x, y, 0, x, y, h * 0.9);
    g.addColorStop(0, `rgba(${LIMA},0.16)`); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x - h, y - h, h * 2, h * 2);
    c.fillStyle = "#050505"; rr(c, x - w / 2, y - h / 2, w, h, w * 0.16); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = Math.max(1.5, h * 0.006); c.stroke();
    // tela: o anúncio
    const m = w * 0.05, sx = x - w / 2 + m, sy = y - h / 2 + m, sw = w - 2 * m, sh = h - 2 * m;
    c.save(); rr(c, sx, sy, sw, sh, w * 0.12); c.clip();
    c.fillStyle = "#0c0c0c"; c.fillRect(sx, sy, sw, sh);
    c.fillStyle = `rgb(${LIMA})`; c.fillRect(sx, sy, sw, sh * 0.012);
    garrafa(c, x, sy + sh * 0.5, sh * 0.42, 1, 0.3 + 0.4 * Math.sin(t * 6));
    c.fillStyle = `rgb(${LIMA})`; c.fillRect(sx + sw * 0.15, sy + sh * 0.1, sw * 0.7, sh * 0.04);
    c.fillStyle = "rgba(255,255,255,0.9)"; c.fillRect(sx + sw * 0.2, sy + sh * 0.76, sw * 0.6, sh * 0.022);
    c.fillStyle = "rgba(255,255,255,0.45)"; c.fillRect(sx + sw * 0.28, sy + sh * 0.8, sw * 0.44, sh * 0.018);
    c.fillStyle = `rgb(${LIMA})`; rr(c, sx + sw * 0.25, sy + sh * 0.86, sw * 0.5, sh * 0.055, sh * 0.03); c.fill();
    // barra de progresso do anúncio
    c.fillStyle = "rgba(255,255,255,0.15)"; c.fillRect(sx, sy + sh - sh * 0.008, sw, sh * 0.008);
    c.fillStyle = "#fff"; c.fillRect(sx, sy + sh - sh * 0.008, sw * clamp(t), sh * 0.008);
    c.restore();
    c.fillStyle = "#000"; rr(c, x - w * 0.14, y - h / 2 + m * 1.4, w * 0.28, h * 0.022, h * 0.011); c.fill();
    c.restore();
  }

  function desenhar(c, W, H, t) {
    const S = Math.min(W, H), cx = W / 2, cy = H / 2, vertical = H > W;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#070707"; c.fillRect(0, 0, W, H);

    const aA = out(seg(t, 0, 0.16));            // revelação
    const aScan = seg(t, 0.2, 0.36);             // análise
    const aZoom = io(seg(t, 0.4, 0.62));         // afastamento para a grade
    const aRow = io(seg(t, 0.64, 0.8));          // storyboard
    const aPhone = io(seg(t, 0.82, 0.95));       // celular

    // luz ambiente
    const amb = 0.12 + 0.25 * aA * (1 - aZoom * 0.6) + 0.25 * aPhone;
    const ga = c.createRadialGradient(cx, cy * 1.05, 0, cx, cy, S * 0.95);
    ga.addColorStop(0, `rgba(${LIMA},${amb * 0.35})`); ga.addColorStop(0.45, `rgba(${LIMA},${amb * 0.06})`); ga.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = ga; c.fillRect(0, 0, W, H);

    // ── mundo: frasco dentro do card central, rodeado pela grade de estilos
    const hFrasco = vertical ? H * 0.34 : S * 0.62;
    const zoom = lerp(lerp(1.14, 1, aA), vertical ? 0.2 : 0.17, aZoom);
    const giroCam = lerp(0, -0.06, aZoom) * (1 - aRow);
    const bw = hFrasco * 0.82, bh = hFrasco * 1.2, gx = bw * 1.16, gy = bh * 1.14;
    const cols = vertical ? 7 : 13, lins = vertical ? 13 : 7;
    const escolhidos = [[-3, -1], [-1, 1], [0, 0], [2, -2], [4, 1]].map(([a, b]) => vertical ? [Math.round(a / 2), b * 2] : [a, b]);
    const fw = vertical ? W * 0.17 : W * 0.13, fh = fw * 1.6, passo = fw * 1.12;

    const tela = (wx, wy) => {
      const cs = Math.cos(giroCam), sn = Math.sin(giroCam);
      return [cx + (wx * cs - wy * sn) * zoom, cy + (wx * sn + wy * cs) * zoom];
    };

    if (aZoom > 0) {
      for (let j = -Math.floor(lins / 2); j <= Math.floor(lins / 2); j++) {
        for (let i = -Math.floor(cols / 2); i <= Math.floor(cols / 2); i++) {
          const k = escolhidos.findIndex(([a, b]) => a === i && b === j);
          const id = (j + 20) * 40 + i + 20;
          let [x, y] = tela(i * gx, j * gy);
          let w = bw * zoom, h = bh * zoom;
          const dist = Math.hypot(i / cols, j / lins);
          let alfa = clamp(aZoom * 1.6 - dist * 0.9);
          if (aRow > 0) {
            if (k >= 0) {
              const rx = cx + (k - 2) * passo, ry = cy;
              x = lerp(x, rx, aRow); y = lerp(y, ry, aRow); w = lerp(w, fw, aRow); h = lerp(h, fh, aRow);
            } else alfa *= 1 - aRow;
          }
          if (aPhone > 0 && k >= 0) {
            x = lerp(x, cx, aPhone); y = lerp(y, cy, aPhone); w *= 1 - aPhone * 0.5; h *= 1 - aPhone * 0.5;
            alfa *= 1 - aPhone;
          }
          if (i === 0 && j === 0 && aRow === 0) continue; // o central é desenhado com o frasco
          const pulso = k === 2 ? 0.5 + 0.5 * Math.sin(t * 40) : 0;
          cartao(c, x, y, w, h, id, alfa, k >= 0 && (aRow > 0.05 || (aZoom > 0.95 && pulso > 0.2)));
        }
      }
    }

    // card central + frasco (somem quando a grade vira storyboard)
    const alfaCentro = 1 - aRow;
    if (alfaCentro > 0) {
      const [x, y] = tela(0, 0);
      if (aZoom > 0) {
        c.save(); c.globalAlpha = aZoom * alfaCentro;
        c.fillStyle = "#151515"; rr(c, x - bw * zoom / 2, y - bh * zoom / 2, bw * zoom, bh * zoom, bw * zoom * 0.08); c.fill();
        c.strokeStyle = `rgba(${LIMA},0.9)`; c.lineWidth = Math.max(1.5, bw * zoom * 0.02); c.stroke();
        c.restore();
      }
      c.save(); c.globalAlpha = alfaCentro;
      garrafa(c, x, y + hFrasco * 0.04 * zoom, hFrasco * zoom * 0.86, aA, 0.15 + 0.7 * io(seg(t, 0.12, 0.42)));
      c.restore();

      // varredura e marcadores (análise do produto)
      if (aScan > 0 && aZoom < 1) {
        const k = 1 - aZoom;
        const topo = y - hFrasco * zoom * 0.5, base = y + hFrasco * zoom * 0.42;
        const yl = lerp(topo, base, io(aScan));
        const lw = hFrasco * zoom * 0.5;
        const gl = c.createLinearGradient(0, yl - S * 0.05, 0, yl);
        gl.addColorStop(0, "rgba(0,0,0,0)"); gl.addColorStop(1, `rgba(${LIMA},${0.25 * k * (1 - seg(t, 0.36, 0.4))})`);
        c.fillStyle = gl; c.fillRect(x - lw, yl - S * 0.05, lw * 2, S * 0.05);
        c.fillStyle = `rgba(${LIMA},${0.9 * k * (1 - seg(t, 0.36, 0.4))})`; c.fillRect(x - lw, yl, lw * 2, Math.max(1.5, S * 0.003));
        const pontos = [[-0.12, -0.18, -1], [0.1, 0.02, 1], [-0.08, 0.22, -1]];
        pontos.forEach(([px, py, lado], n) => {
          const a = out(seg(t, 0.22 + n * 0.05, 0.34 + n * 0.05)) * k;
          if (a <= 0) return;
          const ox = x + px * hFrasco * zoom, oy = y + py * hFrasco * zoom;
          const len = (vertical ? W * 0.2 : S * 0.32) * a;
          const ex = ox + lado * len;
          c.strokeStyle = `rgba(255,255,255,${0.5 * a})`; c.lineWidth = Math.max(1, S * 0.002);
          c.beginPath(); c.moveTo(ox, oy); c.lineTo(ex, oy); c.stroke();
          c.fillStyle = `rgba(${LIMA},${a})`; c.beginPath(); c.arc(ox, oy, S * 0.007, 0, Math.PI * 2); c.fill();
          const cw = S * 0.16 * a, ch = S * 0.05;
          const bx = lado > 0 ? ex : ex - cw;
          c.fillStyle = `rgba(20,20,20,${0.95 * a})`; rr(c, bx, oy - ch / 2, cw, ch, ch * 0.25); c.fill();
          c.strokeStyle = `rgba(255,255,255,${0.15 * a})`; c.stroke();
          c.fillStyle = `rgba(255,255,255,${0.8 * a})`; c.fillRect(bx + ch * 0.35, oy - ch * 0.16, cw * 0.55, ch * 0.12);
          c.fillStyle = `rgba(255,255,255,${0.35 * a})`; c.fillRect(bx + ch * 0.35, oy + ch * 0.08, cw * 0.35, ch * 0.1);
        });
      }
    }

    // linha do tempo do storyboard
    if (aRow > 0.2 && aPhone < 1) {
      const a = seg(aRow, 0.2, 1) * (1 - aPhone);
      const y = cy + fh / 2 + S * 0.06, x0 = cx - passo * 2.5, x1 = cx + passo * 2.5;
      c.fillStyle = `rgba(255,255,255,${0.15 * a})`; c.fillRect(x0, y, x1 - x0, Math.max(1, S * 0.003));
      const ph = lerp(x0, x1, seg(t, 0.7, 0.84));
      c.fillStyle = `rgba(${LIMA},${a})`; c.fillRect(x0, y, ph - x0, Math.max(1.5, S * 0.003));
      c.beginPath(); c.arc(ph, y, S * 0.008, 0, Math.PI * 2); c.fill();
      for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(255,255,255,${0.3 * a})`; c.fillRect(lerp(x0, x1, k / 5) - 0.5, y - S * 0.012, Math.max(1, S * 0.002), S * 0.024); }
    }

    // celular com o anúncio
    if (aPhone > 0) {
      const h = (vertical ? H * 0.52 : S * 0.86) * lerp(0.7, 1, aPhone);
      celular(c, cx, cy, h, aPhone, seg(t, 0.88, 1));
    }

    // vinheta
    const gv = c.createRadialGradient(cx, cy, S * 0.35, cx, cy, Math.hypot(W, H) * 0.62);
    gv.addColorStop(0, "rgba(0,0,0,0)"); gv.addColorStop(1, "rgba(0,0,0,0.7)");
    c.fillStyle = gv; c.fillRect(0, 0, W, H);
  }

  global.desenharCena = desenhar;
})(typeof window !== "undefined" ? window : globalThis);
