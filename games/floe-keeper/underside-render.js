(() => {
  'use strict';

  const clamp = (n) => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, n) => {
    const t = clamp((n - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  let iceTexture;

  function hash(x, y, seed = 0) {
    const n = Math.imul(x + 91, 374761393) + Math.imul(y + 173 + seed * 117, 668265263);
    const h = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function noise(x, y, seed) {
    const column = Math.floor(x), row = Math.floor(y);
    const u = smooth(0, 1, x - column), v = smooth(0, 1, y - row);
    return mix(mix(hash(column, row, seed), hash(column + 1, row, seed), u),
      mix(hash(column, row + 1, seed), hash(column + 1, row + 1, seed), u), v);
  }

  function trace(ctx, points, closed = false) {
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    if (closed) ctx.closePath();
  }

  function icePixel(pixels, i, x, y, u, v) {
    const bend = noise(u * 5.1, v * 3.7, 3);
    const bubbles = noise(u * 23 + bend, v * 27, 4);
    const granular = noise(u * 101, v * 108, 13);
    const translucence = noise(u * 4.7 + v * 2, v * 5.2 + bend, 9);
    const cloud = noise(u * 15 + bend, v * 14, 8);
    const stratum = v + (bend - .5) * .077 + (cloud - .5) * .024;
    const streaks = noise(u * 7.4, stratum * 64, 11);
    const seams = Math.max(
      (1 - smooth(.002, .023, Math.abs(stratum - .314))) * .45,
      (1 - smooth(.003, .046, Math.abs(stratum - .485))) * .64,
      (1 - smooth(.002, .025, Math.abs(stratum - .676))) * .52
    );
    const surfaceFrost = (1 - smooth(.19, .32, stratum)) * .69;
    const snow = clamp(surfaceFrost + smooth(.42, .76, translucence * .61 + cloud * .27 + granular * .12) * .57);
    const cloudLight = (cloud - .5) * 26 + (granular - .5) * 16 + (hash(x, y, 9) - .5) * (9 + snow * 13);
    const layers = seams * 64 + (streaks - .5) * 18 + bubbles * seams * 17;
    const depth = smooth(.16, .94, v);
    const reflection = smooth(.48, .85, noise(u * 8 + v * 13, v * 30 + bend, 15)) * 14;
    pixels[i] = mix(69 - depth * 38, 222 - depth * 14, snow) + layers + cloudLight + reflection;
    pixels[i + 1] = mix(138 - depth * 43, 239 - depth * 10, snow) + layers * .68 + cloudLight * .61 + reflection;
    pixels[i + 2] = mix(168 - depth * 41, 245 - depth * 3, snow) + layers * .47 + cloudLight * .47 + reflection;
    pixels[i + 3] = Math.round(clamp(.78 + snow * .23 + seams * .095) * 255);
  }

  function addCrystalDetail(ctx, width, height) {
    for (let i = 0; i < 21; i++) {
      const x = width * hash(i, 19), y = height * (.22 + hash(i, 31) * .63);
      const angle = .25 + hash(i, 39) * 2.9;
      const length = width * (.019 + hash(i, 43) * .079);
      const points = [{ x, y }];
      for (let j = 1; j <= 6; j++) {
        const direction = angle + (hash(i, j, 11) - .5) * .93;
        const step = length * (.09 + hash(i, j, 17) * .14);
        const previous = points[j - 1];
        points.push({ x: previous.x + Math.cos(direction) * step, y: previous.y + Math.sin(direction) * step });
      }
      ctx.beginPath();
      trace(ctx, points);
      const fork = points[3];
      ctx.moveTo(fork.x, fork.y);
      ctx.lineTo(fork.x + Math.cos(angle + .96) * length * .26, fork.y + Math.sin(angle + .96) * length * .26);
      ctx.strokeStyle = 'rgba(13, 67, 94, .20)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.save();
      ctx.translate(0, -.65);
      ctx.beginPath();
      trace(ctx, points);
      ctx.strokeStyle = 'rgba(218, 250, 255, .30)';
      ctx.lineWidth = .67;
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 640; i++) {
      const x = hash(i, 54) * width;
      const normalizedY = .15 + hash(i, 65) * .73;
      const y = (normalizedY + Math.sin(x / 68) * .009) * height;
      const radius = .27 + hash(i, 71) ** 4 * 2.1;
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * (.44 + hash(i, 79) * .45), -.17, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(215, 250, 254, ${.08 + hash(i, 86) * .32})`;
      ctx.lineWidth = .51;
      ctx.stroke();
    }
  }

  function materialTexture() {
    if (iceTexture) return iceTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 624;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(canvas.width, canvas.height);
    let offset = 0;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        icePixel(image.data, offset, x, y, x / canvas.width, y / canvas.height);
        offset += 4;
      }
    }
    ctx.putImageData(image, 0, 0);
    addCrystalDetail(ctx, canvas.width, canvas.height);
    iceTexture = canvas;
    return canvas;
  }

  function drawTopLedge(ctx, points, layout, unit) {
    const winding = Math.sign(points.reduce((sum, a, i) => {
      const b = points[(i + 1) % points.length];
      return sum + a.x * b.y - b.x * a.y;
    }, 0));
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      const x = b.x - a.x, y = b.y - a.y;
      if (x * winding <= Math.abs(y) * .55 || (a.y + b.y) * .5 > layout.y + layout.h * .34) continue;
      trace(ctx, [a, b]);
    }
    ctx.lineWidth = unit * 9;
    ctx.strokeStyle = 'rgba(227, 249, 247, .32)';
    ctx.stroke();
    ctx.lineWidth = unit * 3.5;
    ctx.strokeStyle = 'rgba(242, 255, 255, .72)';
    ctx.stroke();
  }

  function drawCutFaces(ctx, cutEdges, unit) {
    if (!cutEdges.length) return;
    ctx.beginPath();
    for (const cut of cutEdges) if (cut.length > 1) trace(ctx, cut);
    ctx.lineWidth = unit * 14;
    ctx.strokeStyle = 'rgba(67, 195, 221, .25)';
    ctx.stroke();
    ctx.lineWidth = unit * 6;
    ctx.strokeStyle = 'rgba(149, 238, 250, .56)';
    ctx.stroke();
    ctx.lineWidth = unit * 2.2;
    ctx.strokeStyle = 'rgba(237, 255, 255, .95)';
    ctx.stroke();
  }

  function drawSupport(ctx, {x, y, bottomY, danger}, layout, unit) {
    if (!danger || !Number.isFinite(bottomY) || bottomY <= y) return;
    const end = bottomY - unit * 3;
    const height = Math.max(0, end - y);
    if (height < unit * 6) return;
    const start = Math.max(y + unit * 2, end - layout.h * .12);
    ctx.beginPath();
    ctx.moveTo(x, start);
    ctx.lineTo(x, end);
    ctx.lineWidth = 1.3 * unit;
    ctx.strokeStyle = 'rgba(255, 202, 132, .74)';
    ctx.setLineDash([unit * 2.8, unit * 3.7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function detailUnit(layout) {
    return Math.max(.65, Math.min(1.7, Math.min(layout.w / 540, layout.h / 250)));
  }

  function drawSupports(ctx, supports, layout) {
    if (!supports.some(support => support.danger)) return;
    const unit = detailUnit(layout);
    ctx.save();
    for (const support of supports) drawSupport(ctx, support, layout, unit);
    ctx.restore();
  }

  function draw(ctx, { outline, layout, cutEdges = [], supports = [] }) {
    if (outline.length < 3 || layout.w <= 0 || layout.h <= 0) return;
    const unit = detailUnit(layout);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    trace(ctx, outline, true);
    ctx.shadowColor = 'rgba(1, 20, 39, .75)';
    ctx.shadowBlur = unit * 15;
    ctx.shadowOffsetY = unit * 6;
    ctx.lineWidth = unit * 2.8;
    ctx.strokeStyle = 'rgba(47, 124, 150, .44)';
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.save();
    ctx.clip();
    ctx.drawImage(materialTexture(), layout.x, layout.y, layout.w, layout.h);
    const waterLight = ctx.createLinearGradient(layout.x, layout.y + layout.h * .19,
      layout.x + layout.w * .12, layout.y + layout.h);
    waterLight.addColorStop(0, 'rgba(240, 254, 255, .26)');
    waterLight.addColorStop(.25, 'rgba(110, 217, 232, .07)');
    waterLight.addColorStop(.73, 'rgba(9, 53, 88, .10)');
    waterLight.addColorStop(1, 'rgba(22, 91, 127, .20)');
    ctx.fillStyle = waterLight;
    ctx.fillRect(layout.x, layout.y, layout.w, layout.h);

    // The broad inner bevel stays inside the visible game silhouette.
    ctx.lineWidth = unit * 13;
    ctx.strokeStyle = 'rgba(9, 53, 76, .22)';
    ctx.stroke();
    ctx.lineWidth = unit * 5.4;
    ctx.strokeStyle = 'rgba(138, 226, 240, .43)';
    ctx.stroke();
    drawTopLedge(ctx, outline, layout, unit);
    drawCutFaces(ctx, cutEdges, unit);
    for (const support of supports) drawSupport(ctx, support, layout, unit);
    ctx.restore();

    ctx.beginPath();
    trace(ctx, outline, true);
    ctx.lineWidth = unit * 1.12;
    ctx.strokeStyle = 'rgba(191, 239, 249, .65)';
    ctx.stroke();
    ctx.restore();
  }

  window.FloeUnderside = {draw, drawSupports};
})();
