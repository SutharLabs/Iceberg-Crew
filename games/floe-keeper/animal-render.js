(() => {
  'use strict';

  const vertex = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    uniform mat4 uModel;
    uniform mat3 uNormal;
    uniform vec2 uViewport;
    uniform vec2 uAnchor;
    uniform mediump vec2 uCamera;
    uniform float uSize;
    uniform float uLayer;
    varying vec3 vNormal;
    varying vec3 vCoat;
    varying float vScreenY;
    void main() {
      vec3 p = (uModel * vec4(aPosition, 1.0)).xyz;
      float screenY = p.z * uCamera.x - p.y * uCamera.y;
      vec2 screen = uAnchor + vec2(p.x, screenY) * uSize;
      float depth = uLayer + dot(p.yz, uCamera) * 0.07;
      gl_Position = vec4(2.0 * screen.x / uViewport.x - 1.0,
                         1.0 - 2.0 * screen.y / uViewport.y, -depth, 1.0);
      vNormal = uNormal * aNormal;
      vCoat = aPosition;
      vScreenY = screen.y;
    }`;

  const fragment = `
    precision mediump float;
    uniform vec3 uColor;
    uniform float uGloss;
    uniform float uMaterial;
    uniform float uWaterline;
    uniform mediump vec2 uCamera;
    varying vec3 vNormal;
    varying vec3 vCoat;
    varying float vScreenY;

    float hash(vec2 p) {
      vec3 n = fract(vec3(p.xyx) * vec3(.1031, .1137, .1379));
      n += dot(n, n.yzx + 19.19);
      return fract((n.x + n.y) * n.z);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
    }
    float sealMarks(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      float distanceToSpot = 1.0;
      for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
          vec2 cell = vec2(float(x), float(y));
          vec2 site = vec2(hash(i + cell), hash(i + cell + 15.0));
          distanceToSpot = min(distanceToSpot, length(cell + mix(vec2(.18), vec2(.82), site) - f));
        }
      }
      return (1.0-smoothstep(.08,.21, abs(distanceToSpot-.23))) * .17;
    }
    void main() {
      float aboveWater = 1.0 - smoothstep(uWaterline - .8, uWaterline + 2.0, vScreenY);
      if (aboveWater < .01) discard;
      vec3 n = normalize(vNormal);
      vec3 light = normalize(vec3(-0.52, 0.82, 0.58));
      vec3 camera = vec3(0.0, uCamera);
      vec3 halfLight = normalize(light + camera);
      float lambert = max(dot(n, light), 0.0);
      float sky = 0.5 + n.y * 0.5;
      float rim = pow(1.0 - max(dot(camera, n), 0.0), 2.8);
      vec3 fill = mix(vec3(0.23, 0.33, 0.42), vec3(0.39, 0.46, 0.51), sky);
      vec2 coat = vec2(vCoat.x + .39 * vCoat.z, vCoat.y + .23 * vCoat.z);
      float grain = noise(coat * vec2(74.0, 26.0));
      float soft = noise(coat * 9.0) - .5;
      float fur = float(uMaterial > .5 && uMaterial < 1.5 || uMaterial > 4.5);
      float feather = float(uMaterial > 1.5 && uMaterial < 2.5);
      float skin = float(uMaterial > 2.5 && uMaterial < 3.5);
      float texture = 1.0 + (grain - .5) * (.22 * fur + .13 * skin + .18 * feather) + soft * (.16 * fur + .12 * feather);
      if (uMaterial > 4.5) {
        vec2 rings = vec2(vCoat.x + .54 * vCoat.y, vCoat.z + .28 * vCoat.y) * vec2(3.5, 4.9);
        texture *= 1.0 - sealMarks(rings + vec2(soft*.35,grain*.13));
      }
      if (feather > .5) {
        texture -= .045 * smoothstep(.73, .95, sin(coat.y * 101.0 + noise(coat * 16.0) * 2.2 + coat.x * coat.x * 6.0));
      }
      vec3 base = pow(clamp(uColor * texture, 0.0, 1.0), vec3(2.2));
      vec3 shaded = base * (fill + lambert * vec3(0.69, 0.67, 0.58));
      float sheen = rim * (0.035 + grain * fur * .06 + feather * .018) * sky;
      shaded += pow(max(dot(n, halfLight), 0.0), mix(8.0, 56.0, uGloss)) * mix(0.018, 0.42, uGloss);
      shaded += sheen * vec3(.55,.83,1.0);
      vec3 color = pow(clamp(shaded, 0.0, 1.0), vec3(0.4545));
      gl_FragColor = vec4(color * aboveWater, aboveWater);
    }`;

  function sphere(bands, slices) {
    const vertices = [], indices = [];
    for (let row = 0; row <= bands; row++) {
      const theta = row * Math.PI / bands;
      for (let column = 0; column <= slices; column++) {
        const phi = column * 2 * Math.PI / slices;
        const p = [Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)];
        vertices.push(...p, ...p);
        if (row < bands && column < slices) {
          const i = row * (slices + 1) + column, next = i + slices + 1;
          indices.push(i, i + 1, next, next, i + 1, next + 1);
        }
      }
    }
    return {vertices, indices};
  }

  function cone() {
    const vertices = [], indices = [];
    const segments = 18, tip = [0, 1, 0], base = [0, -1, 0];
    for (let i = 0; i < segments; i++) {
      const angle = i * 2 * Math.PI / segments, nextAngle = (i + 1) * 2 * Math.PI / segments;
      const a = [Math.cos(angle), -1, Math.sin(angle)], b = [Math.cos(nextAngle), -1, Math.sin(nextAngle)];
      const normal = (p) => [p[0] * .8944, .4472, p[2] * .8944];
      vertices.push(...a, ...normal(a), ...b, ...normal(b), ...tip, ...normal([(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]));
      vertices.push(...a, 0, -1, 0, ...base, 0, -1, 0, ...b, 0, -1, 0);
      const start = i * 6;
      indices.push(start, start + 1, start + 2, start + 3, start + 4, start + 5);
    }
    return {vertices, indices};
  }

  // Affine transforms use column-major order to match WebGL uniforms.
  function transform(at, rotation, size = [1, 1, 1]) {
    const [x, y, z] = rotation, [sx, sy, sz] = size;
    const cx = Math.cos(x), cy = Math.cos(y), cz = Math.cos(z);
    const rx = Math.sin(x), ry = Math.sin(y), rz = Math.sin(z);
    return new Float32Array([
      sx * cy * cz, sx * cy * rz, -sx * ry, 0,
      sy * (rx * ry * cz - cx * rz), sy * (rx * ry * rz + cx * cz), sy * rx * cy, 0,
      sz * (cx * ry * cz + rx * rz), sz * (cx * ry * rz - rx * cz), sz * cx * cy, 0,
      ...at, 1
    ]);
  }

  function multiply(a, b) {
    const result = new Float32Array(16);
    for (let column = 0; column < 16; column += 4) {
      for (let row = 0; row < 4; row++) {
        result[column + row] = a[row] * b[column] + a[row + 4] * b[column + 1] +
          a[row + 8] * b[column + 2] + a[row + 12] * b[column + 3];
      }
    }
    return result;
  }

  function normalsFor(matrix) {
    const normal = new Float32Array(9);
    // Parts use axis-aligned scales followed by orthogonal rotations.
    for (let c = 0; c < 3; c++) {
      const x = matrix[c * 4], y = matrix[c * 4 + 1], z = matrix[c * 4 + 2];
      const lengthSquared = x * x + y * y + z * z || 1;
      normal.set([x / lengthSquared, y / lengthSquared, z / lengthSquared], c * 3);
    }
    return normal;
  }

  const noRotation = [0, 0, 0];
  const defaultCamera = [.42, .9075];
  const defaultAngle = Math.asin(defaultCamera[0]);
  function rotateAround(pivot, rotation) {
    return multiply(transform(pivot, rotation), transform(pivot.map((n) => -n), noRotation));
  }
  const readColor = (color) => color.match(/\w\w/g).map((part) => Number.parseInt(part, 16) / 255);

  function create(canvas) {
    const gl = canvas.getContext('webgl', {alpha: true, antialias: true, premultipliedAlpha: true});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const uniforms = Object.fromEntries(['Model', 'Normal', 'Viewport', 'Anchor', 'Size', 'Layer', 'Color', 'Gloss', 'Material', 'Waterline', 'Camera']
      .map((name) => [name, gl.getUniformLocation(program, 'u' + name)]));
    const position = gl.getAttribLocation(program, 'aPosition'), normal = gl.getAttribLocation(program, 'aNormal');
    const meshes = {};
    const shapes = {
      sphere: sphere(21, 30),
      mediumSphere: sphere(14, 20),
      smallSphere: sphere(9, 12),
      cone: cone(),
      ...window.FloeAnimalMeshes
    };
    for (const [name, {vertices, indices}] of Object.entries(shapes)) {
      const vertexBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
      meshes[name] = {vertexBuffer, indexBuffer, count: indices.length};
    }
    const materials = {fur: 1, feather: 2, skin: 3, eye: 4, 'seal-fur': 5};
    const cast = Object.fromEntries(Object.entries(window.FloeAnimalModels).map(([name, model]) => [name, {
      ...model,
      parts: model.parts.map((part) => ({
        ...part,
        color: readColor(part.color),
        material: materials[part.material] ?? 0,
        radius: Math.max(...part.size),
        rest: transform(part.at, part.rotation || noRotation, part.size)
      }))
    }]));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(normal);

    function render(animals, width, height, angle = defaultAngle) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uniforms.Viewport, width, height);
      const camera = Number.isFinite(angle) && angle !== defaultAngle
        ? [Math.sin(angle), Math.cos(angle)]
        : defaultCamera;
      gl.uniform2f(uniforms.Camera, ...camera);
      let boundMesh;
      animals.forEach(({kind, x, y, size, pose, waterline}, order) => {
        const model = cast[kind];
        if (!model) return;
        const orientation = transform([0, pose.lift, 0], [pose.pitch, (model.yaw || 0) + pose.yaw, pose.roll]);
        const headRotation = rotateAround(model.headPivot, [pose.headPitch, pose.headYaw, 0]);
        const joints = {
          'left-limb': rotateAround(model.joints.left, [pose.stride || 0, 0, -pose.limbs]),
          'right-limb': rotateAround(model.joints.right, [-pose.stride || 0, 0, pose.limbs]),
          tail: rotateAround(model.joints.tail, [0, pose.tail, 0])
        };
        gl.uniform2f(uniforms.Anchor, x, y);
        gl.uniform1f(uniforms.Size, size);
        gl.uniform1f(uniforms.Layer, order * .18);
        gl.uniform1f(uniforms.Waterline, waterline ?? height * 2);
        for (const part of model.parts) {
          // Fine tessellation only matters when a part spans enough physical pixels to show it.
          const radius = part.radius * size * canvas.width / width;
          const shape = part.mesh === 'sphere' && radius < 24 ? (radius < 12 ? 'smallSphere' : 'mediumSphere') : part.mesh;
          const mesh = meshes[shape];
          if (mesh !== boundMesh) {
            gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertexBuffer);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
            gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
            gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
            boundMesh = mesh;
          }
          let rest = part.rest;
          if (part.group === 'head' || part.group === 'eye') {
            if (part.group === 'eye' && pose.blink > .01) {
              rest = transform(part.at, part.rotation || noRotation,
                [part.size[0], part.size[1] * (1 - pose.blink * .9), part.size[2]]);
            }
            rest = multiply(headRotation, rest);
          } else if (joints[part.group]) rest = multiply(joints[part.group], rest);
          const matrix = multiply(orientation, rest);
          gl.uniformMatrix4fv(uniforms.Model, false, matrix);
          gl.uniformMatrix3fv(uniforms.Normal, false, normalsFor(matrix));
          gl.uniform3fv(uniforms.Color, part.color);
          gl.uniform1f(uniforms.Gloss, part.gloss ?? .22);
          gl.uniform1f(uniforms.Material, part.material);
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
        }
      });
    }
    return {render};
  }

  window.FloeAnimals = {create};
})();
