(() => {
  'use strict';

  const epsilon = .00001;
  const stride = 7;
  const forward = [0, 0, 1];
  const backward = [0, 0, -1];

  const area = (points) => points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length];
    return sum + a.x * b.y - b.x * a.y;
  }, 0);
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const edgeKey = (a, b) => `${a.x},${a.y}:${b.x},${b.y}`;

  function cleanOutline(outline) {
    if (!outline.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) return [];
    const unique = [];
    for (const point of outline) {
      if (!unique.length || distance(point, unique[unique.length - 1]) > epsilon) unique.push(point);
    }
    if (unique.length > 1 && distance(unique[0], unique[unique.length - 1]) <= epsilon) unique.pop();
    if (area(unique) < 0) unique.reverse();
    return unique;
  }

  function triangulate(ring) {
    const remaining = ring.map((_, index) => index);
    const triangles = [];
    let cursor = 0;
    let missed = 0;
    while (remaining.length > 3) {
      const n = remaining.length;
      const i = remaining[(cursor + n - 1) % n], j = remaining[cursor], k = remaining[(cursor + 1) % n];
      const [a, b, c] = [ring[i], ring[j], ring[k]];
      const turn = cross(a, b, c);
      // Straight contour samples belong to the rim, but don't need a cap triangle.
      if (Math.abs(turn) <= epsilon && distance(a, b) + distance(b, c) <= distance(a, c) + epsilon) {
        remaining.splice(cursor, 1);
        cursor = (cursor + remaining.length - 1) % remaining.length;
        missed = 0;
        continue;
      }
      if (turn > epsilon && !remaining.some((index) => {
        if (index === i || index === j || index === k) return false;
        const point = ring[index];
        if (point.x < Math.min(a.x, b.x, c.x) || point.x > Math.max(a.x, b.x, c.x) ||
            point.y < Math.min(a.y, b.y, c.y) || point.y > Math.max(a.y, b.y, c.y)) return false;
        return cross(a, b, point) >= -epsilon && cross(b, c, point) >= -epsilon &&
          cross(c, a, point) >= -epsilon;
      })) {
        triangles.push([i, j, k]);
        remaining.splice(cursor, 1);
        cursor = (cursor + remaining.length - 1) % remaining.length;
        missed = 0;
        continue;
      }
      cursor = (cursor + 1) % n;
      if (++missed >= n) return null;
    }
    if (remaining.length === 3 && cross(...remaining.map(i => ring[i])) > epsilon) triangles.push(remaining);
    return triangles.length ? triangles : null;
  }

  function containedBy(ring, point) {
    let inside = false;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      if ((a.y > point.y) === (b.y > point.y)) continue;
      if (point.x < a.x + (b.x - a.x) * (point.y - a.y) / (b.y - a.y)) inside = !inside;
    }
    return inside;
  }

  function crosses(a, b, c, d) {
    if (Math.max(a.x, b.x) < Math.min(c.x, d.x) || Math.max(c.x, d.x) < Math.min(a.x, b.x) ||
        Math.max(a.y, b.y) < Math.min(c.y, d.y) || Math.max(c.y, d.y) < Math.min(a.y, b.y)) return false;
    const abC = cross(a, b, c), abD = cross(a, b, d);
    const cdA = cross(c, d, a), cdB = cross(c, d, b);
    const tolerance = -(epsilon ** 2);
    return abC * abD < tolerance && cdA * cdB < tolerance;
  }

  function insetRing(outline, radius) {
    const n = outline.length;
    return outline.map((point, i) => {
      const a = outline[(i + n - 1) % n], b = outline[(i + 1) % n];
      const incoming = distance(a, point), outgoing = distance(point, b);
      const n0 = {x: (a.y - point.y) / incoming, y: (point.x - a.x) / incoming};
      const n1 = {x: (point.y - b.y) / outgoing, y: (b.x - point.x) / outgoing};
      const x = n0.x + n1.x, y = n0.y + n1.y;
      const width = Math.min(radius, incoming * .38, outgoing * .38);
      const scale = Math.min(width / Math.max(.01, 1 + n0.x * n1.x + n0.y * n1.y),
        width * 2.35 / Math.max(.01, Math.hypot(x, y)));
      return {x: point.x + x * scale, y: point.y + y * scale};
    });
  }

  function intactInset(outline, inset) {
    if (area(inset) <= epsilon || !inset.every(point => containedBy(outline, point))) return false;
    const n = outline.length;
    for (let i = 0; i < n; i++) {
      const a = inset[i], b = inset[(i + 1) % n];
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        if (crosses(a, b, outline[j], outline[k])) return false;
        if (j > i + 1 && k !== i && crosses(a, b, inset[j], inset[k])) return false;
      }
    }
    return true;
  }

  function buildCap(outline, bevel) {
    for (const scale of [1, .48, .18]) {
      const inset = insetRing(outline, bevel * scale);
      if (!intactInset(outline, inset)) continue;
      const triangles = triangulate(inset);
      if (triangles) return {inset, triangles};
    }
    const triangles = triangulate(outline);
    return triangles ? {inset: outline, triangles} : null;
  }

  function freshEdgeKeys(cutEdges) {
    const keys = new Set();
    for (const path of cutEdges) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i];
        keys.add(edgeKey(a, b));
        keys.add(edgeKey(b, a));
      }
    }
    return keys;
  }

  function buildMesh(outline, cap, layout, depthX, depthY, depth, cutEdges) {
    const rimDepth = depth * .073;
    const correctionX = depthX * rimDepth / depth;
    const correctionY = depthY * rimDepth / depth;
    const middleX = layout.x + layout.w * .5, middleY = layout.y + layout.h * .5;
    const taper = ({x, y}, z, scaleX, scaleY) => [
      middleX + (x - middleX) * scaleX - correctionX,
      middleY + (y - middleY) * scaleY + correctionY,
      z
    ];
    const front = cap.inset.map(({x, y}) => [x, y, 0]);
    const rim = outline.map(({x, y}) => [x - correctionX, y + correctionY, rimDepth]);
    const backRim = outline.map(point => taper(point, depth - rimDepth, .982, .932));
    const rear = cap.inset.map(point => taper(point, depth, .977, .922));
    const vertices = [];
    const fresh = freshEdgeKeys(cutEdges);
    const minimum = {x: Infinity, y: Infinity}, maximum = {x: -Infinity, y: -Infinity};

    const projected = ([x, y, z]) => [x + depthX * z / depth, y - depthY * z / depth, z];
    const relative = (a, b) => [b[0] - a[0], a[1] - b[1], a[2] - b[2]];
    const faceNormal = (first, second, third) => {
      const anchor = projected(first);
      const [ax, ay, az] = relative(anchor, projected(second));
      const [bx, by, bz] = relative(anchor, projected(third));
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
      const magnitude = Math.hypot(x, y, z) || 1;
      return [x / magnitude, y / magnitude, z / magnitude];
    };

    function triangle(a, b, c, material, normal = faceNormal(a, b, c)) {
      for (const point of [a, b, c]) vertices.push(...point, ...normal, material);
    }

    for (const [i, j, k] of cap.triangles) {
      triangle(front[i], front[k], front[j], 0, forward);
      triangle(rear[i], rear[j], rear[k], 1, backward);
    }
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      const material = fresh.has(edgeKey(outline[i], outline[j])) ? 2 : 1;
      for (const [near, far, materialId] of [[front, rim, 3], [rim, backRim, material], [backRim, rear, 3]]) {
        triangle(near[i], near[j], far[j], materialId);
        triangle(near[i], far[j], far[i], materialId);
      }
      for (const ring of [front, rim, backRim, rear]) {
        const [x, y] = projected(ring[i]);
        minimum.x = Math.min(x, minimum.x);
        minimum.y = Math.min(y, minimum.y);
        maximum.x = Math.max(x, maximum.x);
        maximum.y = Math.max(y, maximum.y);
      }
    }
    const x = Math.floor(minimum.x) - 2, y = Math.floor(minimum.y) - 2;
    const width = Math.ceil(maximum.x) + 2 - x, height = Math.ceil(maximum.y) + 2 - y;
    return {mesh: new Float32Array(vertices), x, y, width, height};
  }

  function programFor(gl, material) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, material.vertex], [gl.FRAGMENT_SHADER, material.fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    return program;
  }

  function initialize(canvas, gl, material) {
    const program = programFor(gl, material);
    const buffer = gl.createBuffer();
    const uniforms = Object.fromEntries(['Bounds', 'Layout', 'Depth', 'MaxDepth']
      .map(name => [name, gl.getUniformLocation(program, 'u' + name)]));
    const attributes = [['Position', 3, 0], ['Normal', 3, 3], ['Material', 1, 6]]
      .map(([name, size, offset]) => [gl.getAttribLocation(program, 'a' + name), size, offset]);
    const maxExtent = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_TEXTURE_SIZE));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [attribute, size, offset] of attributes) {
      if (attribute < 0) continue;
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, stride * 4, offset * 4);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(gl.CCW);

    function rasterize({outline: points, layout, cutEdges = [], elevation}) {
      if (gl.isContextLost() || layout.w <= 0 || layout.h <= 0) return null;
      const outline = cleanOutline(points);
      if (outline.length < 3 || area(outline) <= epsilon) return null;
      const cap = buildCap(outline, Math.max(.65, Math.min(3.6, layout.h * .010)));
      if (!cap) return null;
      const depthX = layout.w * .055;
      const viewRise = elevation === undefined ? 1 : Math.sin(elevation) / .42;
      const depthY = layout.h * .127 * viewRise;
      const depth = Math.max(12, Math.min(layout.w * .20, layout.h * .49));
      const {mesh, x, y, width, height} = buildMesh(outline, cap, layout, depthX, depthY, depth, cutEdges);
      const scale = Math.min(window.devicePixelRatio || 1, 1.8, maxExtent / width, maxExtent / height,
        Math.sqrt(1500000 / (width * height)));
      const pixelWidth = Math.max(1, Math.ceil(width * scale));
      const pixelHeight = Math.max(1, Math.ceil(height * scale));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      gl.viewport(0, 0, pixelWidth, pixelHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(uniforms.Bounds, x, y, width, height);
      gl.uniform4f(uniforms.Layout, layout.x, layout.y, layout.w, layout.h);
      gl.uniform2f(uniforms.Depth, depthX, depthY);
      gl.uniform1f(uniforms.MaxDepth, depth);
      gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / stride);
      gl.flush();

      const bitmap = document.createElement('canvas');
      bitmap.width = pixelWidth;
      bitmap.height = pixelHeight;
      bitmap.getContext('2d').drawImage(canvas, 0, 0);
      const visibleHalf = (1 - .073) * .5;
      return {
        bitmap, x, y, width, height,
        anchorShift: {x: depthX * visibleHalf, y: -depthY * visibleHalf + layout.h * .012}
      };
    }

    return { rasterize };
  }

  function create() {
    const material = window.FloeUnderIceMaterial;
    if (!material) return null;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', {
      alpha: true, depth: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true
    });
    if (!gl) return null;
    try {
      return initialize(canvas, gl, material);
    } catch (error) {
      console.warn('The volumetric ice renderer could not start', error);
      return null;
    }
  }

  window.FloeIceVolume = { create };
})();
