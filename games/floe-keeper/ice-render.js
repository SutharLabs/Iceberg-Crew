(() => {
  'use strict';

  const mix = (a, b, t) => a + (b - a) * t;
  const unit = (n) => Math.max(0, Math.min(1, n));
  const smooth = (lo, hi, n) => {
    const t = unit((n - lo) / (hi - lo));
    return t * t * (3 - 2 * t);
  };

  function hash(x, y, seed = 0) {
    let n = Math.imul(x + 317, 374761393) + Math.imul(y + seed * 117, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function noise(x, y, seed) {
    const column = Math.floor(x);
    const row = Math.floor(y);
    const u = smooth(0, 1, x - column);
    const v = smooth(0, 1, y - row);
    const upper = mix(hash(column, row, seed), hash(column + 1, row, seed), u);
    const lower = mix(hash(column, row + 1, seed), hash(column + 1, row + 1, seed), u);
    return mix(upper, lower, v);
  }

  function mineralVeins(x, y) {
    const column = Math.floor(x);
    const row = Math.floor(y);
    let closest = 9;
    let second = 9;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const i = column + dx;
        const j = row + dy;
        const px = x - i - mix(.15, .85, hash(i, j, 1));
        const py = y - j - mix(.15, .85, hash(i, j, 2));
        const distance = px * px + py * py;
        if (distance < closest) {
          second = closest;
          closest = distance;
        } else if (distance < second) {
          second = distance;
        }
      }
    }
    return second - closest;
  }

  function makeTexture(width, height, sample) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    const image = context.createImageData(width, height);
    let index = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        sample(image.data, index, x / width, y / height, x, y);
        image.data[index + 3] = 255;
        index += 4;
      }
    }
    context.putImageData(image, 0, 0);
    return { canvas, context };
  }

  function paintSurface(data, offset, u, v, x, y) {
    const warp = noise(u * 8, v * 7, 5);
    const broad = noise(u * 4 + warp * .8 + .2, v * 4 + .7, 11);
    const medium = noise(u * 19 + warp, v * 13, 12);
    const fine = noise(u * 76, v * 69, 13);
    const crystal = noise(u * 142 + warp * .3, v * 134, 17);
    const crystalDx = noise((u + .0045) * 142 + warp * .3, v * 134, 17) - crystal;
    const crystalDy = noise(u * 142 + warp * .3, (v + .0045) * 134, 17) - crystal;
    const grainLight = -(crystalDx + crystalDy) * 1.45;
    const tooth = hash(x, y, 16);
    const reflected = noise(u * 12 + v * 7, v * 28 + warp * 2, 14);
    const frostCloud = broad * .64 + medium * .24 + fine * .12 + .18 * (1 - v);
    const frost = smooth(.42, .70, frostCloud);
    const veinWidth = mineralVeins(u * 8 + warp * .38, v * 7 + reflected * .22);
    const vein = (1 - smooth(.008, .095, veinWidth)) * (.26 + .74 * medium);
    const reflection = smooth(.49, .88, reflected) * 20;
    // Physically grounded granular snow relief: micro-shadows + directional crystal facets + sun glints.
    const granularBump = (grainLight * 22 + (crystal - .5) * 18 + (tooth - .5) * 18) * (.35 + .65 * frost);
    const grainCrevice = smooth(.62, .92, .5 - crystal) * frost;
    const sparkle = smooth(.962, 1, tooth) * 68 * frost;
    const microSlope = (noise(u * 28 + .15, v * 26, 15) - medium) * 26;
    const detail = (fine - .5) * 16 + (medium - .5) * 18 + microSlope + reflection + granularBump + sparkle;
    const waterPocket = smooth(.36, .74, medium) * (1 - frost);
    const scattering = (waterPocket * 22 + vein * 36) * (1 - frost);
    const light = 1.04 - v * .26 - u * .15;
    const snowR = 240 - grainCrevice * 24;
    const snowG = 250 - grainCrevice * 12;
    const snowB = 255 - grainCrevice * 4;
    data[offset] = mix(72 - scattering, snowR, frost) * light + detail;
    data[offset + 1] = mix(164 - scattering * .72, snowG, frost) * (.86 + .14 * light) + detail * .72;
    data[offset + 2] = mix(202 - scattering * .42, snowB, frost) * (.85 + .15 * light) + detail * .56;
  }

  function paintSection(data, offset, u, v, x, y) {
    const columns = noise(u * 97, v * 3, 21);
    const haze = noise(u * 13, v * 8, 22);
    const fine = noise(u * 148, v * 36, 24);
    const line = v + (haze - .5) * .11;
    const stratum = Math.max(
      1 - smooth(.007, .07, Math.abs(line - .19)),
      (1 - smooth(.003, .047, Math.abs(line - .46))) * .55,
      (1 - smooth(.004, .035, Math.abs(line - .65))) * .41
    );
    const rim = Math.pow(1 - v, 4) * .59;
    const ice = unit(rim + stratum * .4 + columns * .22 + haze * .1 + fine * .07);
    const grain = (hash(x, y, 6) - .5) * 12;
    data[offset] = mix(21, 199, ice) + grain;
    data[offset + 1] = mix(79, 237, ice) + grain * .76;
    data[offset + 2] = mix(115, 251, ice) + grain * .65;
  }

  function drawSubsurfaceFractures(context, width, height) {
    for (let i = 0; i < 13; i++) {
      const x = width * (.12 + hash(i, 7) * .76);
      const y = height * (.13 + hash(i, 9) * .74);
      const angle = hash(i, 10) * Math.PI * 2;
      const length = width * (.037 + hash(i, 16) * .11);
      const points = [{ x, y }];
      for (let k = 1; k <= 8; k++) {
        const step = length * (.085 + hash(i, k, 18) * .08);
        const course = angle + (hash(i, k, 19) - .5) * 1.3;
        const previous = points[k - 1];
        points.push({ x: previous.x + Math.cos(course) * step, y: previous.y + Math.sin(course) * step });
      }
      trace(context, points);
      const junction = points[4];
      context.moveTo(junction.x, junction.y);
      context.lineTo(junction.x + Math.cos(angle - .7) * length * .12, junction.y + Math.sin(angle - .7) * length * .12);
      context.lineTo(junction.x + Math.cos(angle - .96) * length * .3, junction.y + Math.sin(angle - .96) * length * .3);
      context.strokeStyle = 'rgba(28, 86, 108, .14)';
      context.lineWidth = 1.8;
      context.stroke();
      context.save();
      context.translate(0, -.67);
      trace(context, points);
      context.lineWidth = .73;
      context.strokeStyle = 'rgba(225, 253, 255, .48)';
      context.stroke();
      context.restore();
    }

    for (let i = 0; i < 540; i++) {
      const x = hash(i, 20) * width;
      const y = hash(i, 21) * height;
      const size = .28 + hash(i, 22) ** 3 * 1.9;
      context.beginPath();
      context.ellipse(x, y, size, size * .63, -.24, 0, Math.PI * 2);
      context.fillStyle = `rgba(225, 250, 253, ${mix(.06, .42, hash(i, 23))})`;
      context.fill();
      if (size > 1.3) {
        context.strokeStyle = 'rgba(52, 115, 145, .24)';
        context.lineWidth = .46;
        context.stroke();
      }
    }
  }

  let surfaceTexture;
  let sectionTexture;

  function prepareTextures() {
    if (surfaceTexture) return;
    const surface = makeTexture(512, 448, paintSurface);
    const section = makeTexture(384, 96, paintSection);
    drawSubsurfaceFractures(surface.context, surface.canvas.width, surface.canvas.height);
    surfaceTexture = surface.canvas;
    sectionTexture = section.canvas;
  }

  function boundsOf(points) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const point of points) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  function trace(context, points, close = false, dx = 0, dy = 0) {
    context.beginPath();
    context.moveTo(points[0].x + dx, points[0].y + dy);
    for (let i = 1; i < points.length; i++) {
      context.lineTo(points[i].x + dx, points[i].y + dy);
    }
    if (close) context.closePath();
  }

  const edgeKey = (a, b) => `${a.x},${a.y}:${b.x},${b.y}`;

  function collectCutSegments(paths) {
    const segments = new Set();
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        segments.add(edgeKey(a, b));
        segments.add(edgeKey(b, a));
      }
    }
    return segments;
  }

  function drawWaterline(context, points, dx, depth) {
    // Extra subtle oblique cast shadow gives the snow block real 3D height off the ocean floor/water.
    context.save();
    trace(context, points, true, dx * 1.45, depth * 1.18);
    context.fillStyle = 'rgba(2, 16, 28, .34)';
    context.fill();
    context.restore();
    context.save();
    trace(context, points, true, dx, depth);
    context.shadowBlur = 28;
    context.shadowOffsetY = 10;
    context.shadowColor = 'rgba(1, 12, 22, .88)';
    context.fillStyle = '#113a4e';
    context.fill();
    context.shadowBlur = 0;
    context.shadowOffsetY = 0;
    context.lineWidth = 18;
    context.strokeStyle = 'rgba(42, 168, 206, .09)';
    context.stroke();
    context.lineWidth = 8.5;
    context.strokeStyle = 'rgba(96, 212, 236, .20)';
    context.stroke();
    context.lineWidth = 2.6;
    context.strokeStyle = 'rgba(196, 244, 252, .42)';
    context.stroke();
    context.lineWidth = 1.4;
    context.strokeStyle = 'rgba(232, 252, 255, .64)';
    context.stroke();
    context.restore();
  }

  function drawIceWalls(context, points, dx, depth, freshSegments, materialBounds) {
    let winding = 0;
    const edges = points.map((a, i) => {
      const b = points[(i + 1) % points.length];
      winding += a.x * b.y - b.x * a.y;
      return { a, b, x: b.x - a.x, y: b.y - a.y };
    });
    const direction = Math.sign(winding);
    edges.sort((first, second) => first.a.y + first.b.y - second.a.y - second.b.y);
    const visible = edges.filter(edge => (edge.x * depth - edge.y * dx) * direction < 0);
    // Fill the connected sides first so adjacent strips meet without thin antialias gaps.
    context.beginPath();
    for (const { a, b } of visible) {
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.lineTo(b.x + dx, b.y + depth);
      context.lineTo(a.x + dx, a.y + depth);
      context.closePath();
    }
    context.fillStyle = '#59a4bd';
    context.fill();
    for (const edge of visible) {
      const { a, b, x, y } = edge;
      const fresh = freshSegments.has(edgeKey(a, b));
      context.save();
      context.transform(x, y, dx, depth, a.x, a.y);
      const slope = y / Math.max(1, Math.hypot(x, y));
      const start = (hash(Math.round((a.x - materialBounds.x) / 12), Math.round((a.y - materialBounds.y) / 12)) * .46 + .02) * sectionTexture.width;
      const textureWidth = Math.min(sectionTexture.width * .48, Math.max(8, Math.hypot(x, y) * 1.35));
      context.drawImage(sectionTexture, start, 0, textureWidth, sectionTexture.height, 0, 0, 1, 1);
      context.fillStyle = `rgba(12, 47, 73, ${.12 + Math.abs(slope) * .22})`;
      context.fillRect(0, 0, 1, 1);
      if (fresh) {
        const shine = context.createLinearGradient(0, 0, .55, .78);
        shine.addColorStop(0, 'rgba(236, 253, 255, .78)');
        shine.addColorStop(.22, 'rgba(130, 228, 246, .52)');
        shine.addColorStop(.58, 'rgba(12, 92, 134, .32)');
        shine.addColorStop(1, 'rgba(132, 238, 255, .48)');
        context.fillStyle = shine;
        context.fillRect(0, 0, 1, 1);
      } else {
        // Subtle undercut shadow right below the wind-worn snow lip.
        const lipShadow = context.createLinearGradient(0, 0, 0, .28);
        lipShadow.addColorStop(0, 'rgba(224, 248, 255, .36)');
        lipShadow.addColorStop(.35, 'rgba(16, 62, 92, .22)');
        lipShadow.addColorStop(1, 'rgba(16, 62, 92, 0)');
        context.fillStyle = lipShadow;
        context.fillRect(0, 0, 1, .28);
      }
      context.restore();
    }
  }

  function drawCrossSections(context, cutEdges) {
    for (const points of cutEdges) {
      if (points.length < 2) continue;
      trace(context, points);
      context.strokeStyle = 'rgba(5, 95, 131, .32)';
      context.lineWidth = 5.5;
      context.stroke();
      context.strokeStyle = 'rgba(214, 252, 255, .9)';
      context.lineWidth = 2.1;
      context.stroke();
    }
  }

  function draw(context, points, { depth, cutEdges = [], materialBounds } = {}) {
    if (points.length < 3) return;
    const geometry = boundsOf(points);
    if (geometry.w < .01 || geometry.h < .01) return;
    const bounds = materialBounds || geometry;
    const thickness = Math.max(1, depth ?? Math.min(52, Math.max(18, bounds.h * .145)));
    const shift = thickness * .118;
    prepareTextures();

    context.save();
    context.lineJoin = 'round';
    context.lineCap = 'round';
    drawWaterline(context, points, shift, thickness);
    drawIceWalls(context, points, shift, thickness, collectCutSegments(cutEdges), bounds);

    context.save();
    trace(context, points, true);
    context.clip();
    context.drawImage(surfaceTexture, bounds.x, bounds.y, bounds.w, bounds.h);
    const sheen = context.createLinearGradient(bounds.x, bounds.y, bounds.x + bounds.w * .32, bounds.y + bounds.h);
    sheen.addColorStop(0, 'rgba(238, 254, 255, .44)');
    sheen.addColorStop(.3, 'rgba(206, 244, 251, .08)');
    sheen.addColorStop(.7, 'rgba(44, 138, 170, .02)');
    sheen.addColorStop(1, 'rgba(25, 104, 147, .25)');
    context.fillStyle = sheen;
    context.fillRect(geometry.x, geometry.y, geometry.w, geometry.h);

    context.strokeStyle = 'rgba(20, 86, 114, .34)';
    context.lineWidth = 12;
    context.stroke();
    context.strokeStyle = 'rgba(138, 224, 242, .42)';
    context.lineWidth = 6;
    context.stroke();
    context.strokeStyle = 'rgba(238, 253, 255, .72)';
    context.lineWidth = 3.2;
    context.stroke();
    drawCrossSections(context, cutEdges);
    context.restore();

    trace(context, points, true);
    context.strokeStyle = 'rgba(240, 255, 255, .82)';
    context.lineWidth = 1.25;
    context.stroke();
    context.restore();
  }

  window.FloeIce = { draw };
})();
