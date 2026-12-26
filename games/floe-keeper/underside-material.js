(() => {
  'use strict';

  // The elevation cut stays in board coordinates. Depth adds an oblique view of each cross section.
  const vertex = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute float aMaterial;
    uniform vec4 uBounds;
    uniform vec4 uLayout;
    uniform vec2 uDepth;
    uniform float uMaxDepth;

    varying mediump vec3 vIce;
    varying mediump vec3 vNormal;
    varying mediump float vMaterial;

    void main() {
      float rear = clamp(aPosition.z / max(uMaxDepth, 0.01), 0.0, 1.0);
      vec2 view = aPosition.xy + uDepth * vec2(1.0, -1.0) * rear;
      vec2 clip = (view - uBounds.xy) / max(uBounds.zw, vec2(1.0));
      gl_Position = vec4(clip.x * 2.0 - 1.0, 1.0 - clip.y * 2.0, rear * 1.6 - 0.8, 1.0);
      vIce = vec3((aPosition.xy - uLayout.xy) / max(uLayout.zw, vec2(1.0)), rear);
      vNormal = aNormal;
      vMaterial = aMaterial;
    }`;

  const fragment = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    varying mediump vec3 vIce;
    varying mediump vec3 vNormal;
    varying mediump float vMaterial;

    float hash(vec2 point) {
      vec3 p = fract(vec3(point.xyx) * 0.1031);
      p += dot(p, p.yzx + 19.19);
      return fract((p.x + p.y) * p.z);
    }

    float noise(vec2 point) {
      vec2 cell = floor(point);
      vec2 spread = fract(point);
      spread = spread * spread * (3.0 - 2.0 * spread);
      float a = hash(cell);
      float b = hash(cell + vec2(1.0, 0.0));
      float c = hash(cell + vec2(0.0, 1.0));
      float d = hash(cell + vec2(1.0, 1.0));
      return mix(mix(a, b, spread.x), mix(c, d, spread.x), spread.y);
    }

    float band(float height, float layer, float radius) {
      return 1.0 - smoothstep(radius * 0.18, radius, abs(height - layer));
    }

    // Brine pockets keep a dark core and catch light along the upper lip.
    float brine(vec2 plane, float narrowness) {
      vec2 cell = floor(plane);
      float seed = hash(cell);
      vec2 position = vec2(hash(cell + 8.53), hash(cell + 39.3));
      vec2 offset = (fract(plane) - (0.23 + position * 0.54)) * vec2(1.0, narrowness);
      float radius = mix(0.075, 0.198, hash(cell + 14.9));
      float distance = length(offset);
      float rim = band(distance, radius, 0.05) * mix(0.23, 0.88, 1.0 - smoothstep(-0.08, 0.11, offset.y));
      float core = 1.0 - smoothstep(radius * 0.37, radius * 0.92, distance);
      return (rim - core * 0.26) * smoothstep(0.60, 0.85, seed);
    }

    void main() {
      vec3 p = vIce;
      float fresh = 1.0 - step(0.49, abs(vMaterial - 2.0));
      float bevel = step(2.5, vMaterial);
      float outer = step(0.5, vMaterial) * (1.0 - fresh) * (1.0 - bevel);
      vec3 n = normalize(vNormal);
      float up = max(n.y, 0.0);
      float litDepth = smoothstep(0.19, 0.96, p.y);

      // A continuous blue interior makes the same sediment layers visible on opposing cut faces.
      float fold = noise(vec2(p.x * 4.0 - p.z * 0.75, p.z * 2.6 + 6.3));
      vec2 field = p.xy + vec2(p.z * 0.19 - fold * 0.056, p.z * 0.029);
      float cloud = noise(field * vec2(6.3, 5.3) + vec2(13.2, 2.73));
      float granules = noise(field * vec2(32.0, 26.0) + cloud * 1.8);
      float flecks = hash(floor(field * vec2(414.0, 219.0)));
      float deposit = p.y + (fold - 0.5) * 0.111 + (granules - 0.5) * 0.019 + p.z * 0.016;
      float strata = band(deposit, 0.283, 0.017) * 0.63
                   + band(deposit, 0.416, 0.039) * (0.32 + cloud * 0.31)
                   + band(deposit, 0.553, 0.015) * 0.66
                   + band(deposit, 0.744, 0.028) * (0.13 + fold * 0.43);
      float threads = noise(vec2(field.x * 8.2, deposit * 117.0));
      float striations = smoothstep(0.59, 0.93, threads) * (0.23 + strata * 0.51);
      float grain = noise(vec2(field.x * 79.0 + field.y * 12.0, field.y * 11.0 + p.z * 24.0));
      float compression = smoothstep(0.54, 0.86, grain) * smoothstep(0.31, 0.72, cloud + deposit * 0.18);
      float frostLine = 1.0 - smoothstep(0.160, 0.258, deposit + (granules - 0.50) * 0.047);
      float frost = clamp(frostLine * (0.62 + up * 0.38) + outer * up * frostLine * 0.28, 0.0, 1.0);
      float fog = smoothstep(0.25, 0.80, cloud * 0.72 + granules * 0.28);
      vec3 deep = mix(vec3(0.147, 0.383, 0.518), vec3(0.047, 0.216, 0.338), litDepth);
      vec3 milky = mix(vec3(0.390, 0.645, 0.713), vec3(0.171, 0.443, 0.541), litDepth);
      vec3 solid = mix(deep, milky, fog * 0.60 + strata * 0.18);
      solid += vec3(0.125, 0.224, 0.235) * (strata * 0.44 + striations * 0.45);

      // Small bubbles and torn fibers are visible where the surface isn't heavily frosted.
      float pockets = brine(field * vec2(58.0, 33.0) + p.z * 4.13, 1.28);
      float largePockets = brine(field * vec2(24.0, 17.0) + vec2(8.4, 51.6), 1.8);
      solid += vec3(0.134, 0.217, 0.234) * (pockets * 0.43 + largePockets * 0.24) * (1.0 - frost) * (0.52 + fog * 0.48);
      solid += vec3(0.042, 0.10, 0.133) * compression * (1.0 - frost);
      solid += vec3((flecks - 0.5) * (0.022 + frost * 0.032));
      vec3 snow = mix(vec3(0.510, 0.669, 0.721), vec3(0.878, 0.931, 0.916), 0.35 + cloud * 0.39);
      float snowCrystals = (granules - 0.5) * 0.104 + (grain - 0.5) * 0.063 + (flecks - 0.5) * 0.052;
      solid = mix(solid, snow + snowCrystals, frost * (1.0 - fresh * 0.29));

      // Subtle underwater caustic ribbons refracted down through the arctic sea.
      float causticWave = sin(field.x * 26.0 + field.y * 8.0 + cloud * 4.2) * sin(field.x * 19.0 - field.y * 14.0 + granules * 2.5);
      float caustics = pow(max(causticWave, 0.0), 3.0) * smoothstep(0.18, 0.42, p.y) * (1.0 - smoothstep(0.55, 0.98, p.y)) * (1.0 - frost);
      solid += vec3(0.10, 0.28, 0.34) * caustics * (0.45 + fresh * 0.55);

      // New faces scatter brightly through fresh crystalline glacial-cyan ice.
      float fractureGrain = smoothstep(0.40, 0.86, noise(vec2(p.x * 42.0 + p.y * 11.0, p.z * 21.0 + p.y * 3.4)));
      vec3 exposed = mix(vec3(0.14, 0.50, 0.68), vec3(0.54, 0.89, 0.96), cloud * 0.45 + fractureGrain * 0.40);
      solid = mix(solid, exposed, fresh * 0.88);
      solid += vec3(0.28, 0.49, 0.54) * fresh * (strata * 0.30 + fractureGrain * 0.16);
      solid += vec3(0.08, 0.14, 0.16) * bevel * (0.34 + fractureGrain * 0.56);

      vec3 view = normalize(vec3(0.0, 0.08, 1.0));
      vec3 light = normalize(vec3(-0.48, 0.79, 0.61));
      vec3 halfAngle = normalize(view + light);
      vec3 surfaceNormal = normalize(n + vec3((granules - grain) * 0.22, (threads - 0.5) * 0.19, 0.0));
      vec3 polish = normalize(surfaceNormal + vec3((flecks - 0.5) * 0.06, (grain - 0.5) * 0.12, 0.0));
      float direct = max(dot(n, light), 0.0);
      float relief = max(dot(surfaceNormal, light), 0.0) - direct;
      float rim = pow(1.0 - clamp(dot(n, view), 0.0, 1.0), 2.55);
      float highlight = pow(max(dot(polish, halfAngle), 0.0), mix(56.0, 18.0, frost));
      float sharpGlint = pow(max(dot(polish, halfAngle), 0.0), 110.0) * (fresh * 0.48 + bevel * 0.28);
      float mineral = highlight * (0.085 + fresh * 0.44 + bevel * 0.20 + frost * 0.07) + sharpGlint;
      vec3 color = solid * (0.58 + direct * 0.52 + relief * 0.38 + up * 0.09);
      color += rim * vec3(0.14, 0.27, 0.33) * (0.35 + fresh * 0.44 + bevel * 0.48);
      color += mineral * vec3(0.78, 0.95, 1.0);
      gl_FragColor = vec4(clamp(color, vec3(0.0), vec3(1.0)), 1.0);
    }`;

  window.FloeUnderIceMaterial = {vertex, fragment};
})();
