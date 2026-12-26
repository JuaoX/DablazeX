/* J. DablazeX hero galaxy: floating rounded tiles on a rolling spiral conveyor.
   Rendered with Three.js; reacts to pointer, scroll, theme and the shared intro clock. */
import * as THREE from '../vendor/three.module.min.js';

const TILE_COUNT = 18;
/* Seca Mar (official logo) takes every other slot so the game stays constantly
   present in the rotation; the fictional tiles fill the remaining slots. */
const SECA_TILES = ['/assets/images/hero/tiles/seca-mar.svg?v=2', '/assets/images/hero/tiles/seca-mar-alt.svg?v=2'];
const TILE_URLS = Array.from({ length: TILE_COUNT }, (_, i) =>
  i % 2 === 0
    ? SECA_TILES[(i / 2) % SECA_TILES.length]
    : `/assets/images/hero/tiles/tile-${String(i + 1).padStart(2, '0')}.svg?v=2`
);
const LABEL_TEXT = 'EM BREVE';
const SECA_LABEL_TEXT = 'Seca Mar';

const TUNE = {
  layout: {
    arms: 6,
    turns: 1.05,
    rMaxFrac: 0.7,
    birthFrac: 0.08,
    cardN: 40,
    tunedMpx: 1.3,
    cardHFrac: 0.15,
    armJitter: 0.76,
    ticksPerArm: 16,
    circFrac: 0.56,
    guideX: 1
  },
  mobile: {
    mobMpx: 0.6,
    mobArms: 3,
    mobTurns: 0.7,
    mobCardN: 40,
    mobRMax: 0.8,
    mobCardH: 0.095,
    mobBirth: 0.08,
    mobDensityX: 1
  },
  motion: {
    idleSpeed: 0.57,
    scrub: 0.2,
    spinDeg: -50,
    wobbleAmp: 8,
    wobbleFreq: 0.25,
    introDur: 4,
    rollChunk: 0.12,
    burstX: 3,
    burstDur: 2.5,
    waveBand: 220,
    waveAber: 0.2,
    waveLag: 0.4,
    perfFloor: 30
  },
  pointer: {
    fieldPx: 320,
    tiltDeg: 0,
    tugPx: 8,
    mouseWarp: 40,
    flareAdd: 0.032,
    flareDecay: 3,
    holdTau: 0.15,
    restTau: 1,
    holdWobble: 1.2,
    targetTau: 0.25,
    rippleSpeed: 900,
    rippleWidth: 140,
    rippleAmp: 0.016,
    rippleWarp: 22,
    rippleLife: 1.8,
    boostScale: 1.2
  },
  look: {
    density: 0.7,
    innerCap: 0.5,
    blurMax: 0.05,
    blurEnd: 0.14,
    aberration: 0.002,
    curvePx: 14,
    lineAlpha: 0.15,
    tickAlpha: 0.3,
    lineW: 2,
    pulseAlpha: 0.72,
    pulseSpeed: 0.19,
    pulseWidth: 0.05,
    pulseW: 3.5,
    pulseCount: 3,
    pulseHue: 0.4,
    pulseDark: 0.62
  },
  icon: {
    shadowAlpha: 0.5,
    shadowSpread: 0.22,
    shadowDrop: 0.09,
    shadowTone: 0.55,
    tileRadius: 0.19,
    keepPad: 8,
    keepBand: 40,
    keepBandMob: 12,
    keepScale: 0.7,
    labelGap: 12
  }
};

const TAPS = `
  const vec2 TAPS[12] = vec2[12](
    vec2(-0.326, -0.406), vec2(-0.840, -0.074), vec2(-0.696, 0.457),
    vec2(-0.203, 0.621), vec2(0.962, -0.195), vec2(0.473, -0.480),
    vec2(0.519, 0.767), vec2(0.185, -0.893), vec2(0.507, 0.064),
    vec2(0.896, 0.412), vec2(-0.322, -0.933), vec2(-0.792, -0.598)
  );
`;

const CARD_VERTEX = `
  uniform float uCurve;
  uniform float uWarp;
  uniform vec2 uMouse;
  uniform vec2 uSize;
  out vec2 vUv;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    // Bow the plane toward the camera: strongest at the card center,
    // flat at the edges. Applied in world space so it reads in px.
    float d2 = dot(position.xy, position.xy);
    world.z += uCurve * (0.25 - d2) * 2.0;
    // The cursor's weight: a local bulge toward the camera at the point of
    // the card nearest the mouse (uMouse in card-local units, may lie
    // outside the card) - the surface leans into the hand.
    vec2 dpx = (position.xy - uMouse) * uSize;
    float rr = max(uSize.x, uSize.y) * 0.6;
    world.z += uWarp * exp(-dot(dpx, dpx) / (rr * rr));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const CARD_FRAGMENT = `
  uniform sampler2D uMap;
  uniform float uBlur;
  uniform float uTexA;
  uniform float uAlpha;
  uniform float uAber;
  uniform float uQuad;
  uniform float uShadowA;
  uniform float uShadowSpread;
  uniform float uShadowDrop;
  uniform float uShadowTone;
  uniform float uTileRadius;
  in vec2 vUv;
  out vec4 outColor;

  ${TAPS}

  // Clamp-to-edge would smear the tile's border across the shadow margin.
  float inside(vec2 uv) {
    vec2 s = step(vec2(0.0), uv) * step(uv, vec2(1.0));
    return s.x * s.y;
  }

  void main() {
    vec2 uv = (vUv - 0.5) * uQuad + 0.5;
    vec4 col;
    if (uBlur > 0.0008) {
      // Explicit LOD: the per-pixel rotation would wreck the derivatives
      // automatic mip selection relies on.
      float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.545) * 6.2832;
      mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
      float lod = max(0.0, log2(uBlur * 256.0) - 1.0);
      col = textureLod(uMap, uv, lod) * inside(uv);
      for (int i = 0; i < 12; i++) {
        vec2 tap = uv + rot * TAPS[i] * uBlur;
        col += textureLod(uMap, tap, lod) * inside(tap);
      }
      col /= 13.0;
    } else {
      vec2 d = uv - 0.5;
      vec2 shift = d * dot(d, d) * 4.0 * uAber;
      vec4 r = texture(uMap, uv + shift) * inside(uv + shift);
      vec4 g = texture(uMap, uv) * inside(uv);
      vec4 b = texture(uMap, uv - shift) * inside(uv - shift);
      // Averaged alpha: a channel shifted off the tile must thin the edge, not
      // leave a dark rim at full opacity.
      col = vec4(r.r, g.g, b.b, (r.a + g.a + b.a) / 3.0);
    }

    vec2 p = abs(uv - vec2(0.5, 0.5 - uShadowDrop)) - (0.5 - uTileRadius);
    float dEdge = length(max(p, vec2(0.0))) + min(max(p.x, p.y), 0.0) - uTileRadius;
    float shadow = uShadowA * (1.0 - smoothstep(-uShadowSpread, uShadowSpread, dEdge));
    vec4 avg = textureLod(uMap, vec2(0.5), 8.0);
    vec3 tint = avg.rgb / max(avg.a, 0.001) * uShadowTone;

    outColor = (col + vec4(tint, 1.0) * shadow * (1.0 - col.a)) * uAlpha * uTexA;
  }
`;

const RIBBON_VERTEX = `
  attribute vec2 aN;
  attribute float aSide;
  attribute float aT;
  attribute float aArm;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uWidth;
  uniform float uCount;
  uniform float uBaseW;
  uniform float uPulseW;
  uniform float uWaveR;
  uniform float uWaveBand;
  varying float vG;
  varying float vSide;
  varying float vArm;
  void main() {
    // Band coordinate: comets travel outward (increasing aT),
    // arms dephased by the golden conjugate so they never flash
    // in lockstep. Asymmetric falloff: sharp head, longer tail
    // trailing behind the direction of travel.
    float d = fract(aT * uCount - uTime * uSpeed + aArm * 0.618);
    float s = d - 0.5;
    float sig = uWidth * (s < 0.0 ? 1.7 : 0.55);
    float g = exp(-0.5 * (s / sig) * (s / sig));
    // Fade pulses out over the blurred birth zone.
    g *= smoothstep(0.04, 0.14, aT);
    // Pulses are uncovered by the same radial reveal wave that uncovers
    // the cards (trailing band), so they appear rolling outward with the
    // field. Post-intro the wave radius saturates past every arm.
    g *= clamp((uWaveR - length(position.xy)) / uWaveBand, 0.0, 1.0);
    vG = g;
    vSide = aSide;
    vArm = aArm;
    // Ribbon width: resting hairline plus the pulse swell.
    float w = uBaseW + uPulseW * g;
    vec3 p = position;
    p.xy += aN * aSide * w * 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const RIBBON_FRAGMENT = `
  precision highp float;
  uniform vec3 uColor;
  uniform float uAlpha;
  uniform vec3 uPulseColor;
  uniform float uPulseAlpha;
  uniform float uHue;
  varying float vG;
  varying float vSide;
  varying float vArm;

  // Hue rotation in YIQ - cheap and good enough for glow accents.
  vec3 hueRotate(vec3 color, float a) {
    const mat3 toYIQ = mat3(
      0.299, 0.587, 0.114,
      0.596, -0.274, -0.322,
      0.211, -0.523, 0.312);
    const mat3 toRGB = mat3(
      1.0, 0.956, 0.621,
      1.0, -0.272, -0.647,
      1.0, -1.106, 1.703);
    vec3 yiq = color * toYIQ;
    float h = atan(yiq.z, yiq.y) + a;
    float c = length(yiq.yz);
    return clamp(vec3(yiq.x, c * cos(h), c * sin(h)) * toRGB, 0.0, 1.0);
  }

  void main() {
    // Soft ribbon edges - the cross-fade doubles as antialiasing.
    float edge = 1.0 - smoothstep(0.45, 1.0, abs(vSide));
    float g = clamp(vG, 0.0, 1.0);
    vec3 pulseCol = hueRotate(uPulseColor, vArm * uHue * 6.28318);
    vec3 col = mix(uColor, pulseCol, g);
    gl_FragColor = vec4(col, (uAlpha + uPulseAlpha * vG) * edge);
  }
`;

/* Small numeric helpers shared with the layout / frame math. */
const D = (x) => Math.max(0, Math.min(1, x));
const wrap01 = (x) => ((x % 1) + 1) % 1;
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const smoothstep = (edge0, edge1, x) => {
  const t = D((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const hexToVec3 = (hex) => {
  const n = Number.parseInt(String(hex).replace('#', ''), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

let webglSupport = null;
function webglAvailable() {
  if (webglSupport !== null) return webglSupport;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    webglSupport = !!gl;
    if (gl && typeof gl.getExtension === 'function') {
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    }
  } catch (e) {
    webglSupport = false;
  }
  return webglSupport;
}

/* Reads the live CSS theme tokens and reports alpha-composited hex colors.
   Re-reads every frame for ~0.5s after a theme change so the scene follows
   the site's animated color transition. */
function watchThemeColors(onColors) {
  let raf = 0;
  let until = 0;
  const read = () => {
    const rootStyle = getComputedStyle(document.documentElement);
    const probe = document.createElement('span');
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const channel = (name) => {
      probe.style.color = '';
      probe.style.color = rootStyle.getPropertyValue(name).trim();
      const parts = (getComputedStyle(probe).color.match(/[\d.]+/g) || []).map(Number);
      return [parts[0] || 0, parts[1] || 0, parts[2] || 0, parts.length > 3 ? parts[3] : 1];
    };
    const toHex = (r, g, b) =>
      `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
    const bg = channel('--bg');
    const sunken = channel('--bg-sunken');
    const over = ([r, g, b, a]) =>
      toHex(r * a + sunken[0] * (1 - a), g * a + sunken[1] * (1 - a), b * a + sunken[2] * (1 - a));
    const colors = {
      bg: toHex(bg[0], bg[1], bg[2]),
      bgSunken: toHex(sunken[0], sunken[1], sunken[2]),
      ink: over(channel('--ink')),
      line: over(channel('--line')),
      lineStrong: over(channel('--line-strong')),
      accent: over(channel('--accent')),
      accentInk: over(channel('--accent-ink'))
    };
    probe.remove();
    onColors(colors);
  };
  const tick = () => {
    read();
    if (performance.now() < until) raf = requestAnimationFrame(tick);
  };
  const schedule = () => {
    until = performance.now() + 550;
    cancelAnimationFrame(raf);
    read();
    raf = requestAnimationFrame(tick);
  };
  read();
  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', schedule);
  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    media.removeEventListener('change', schedule);
  };
}

function buildRibbonGeometry(guideIndex, guideCount, b, thetaBirth, thetaExit) {
  const angleOffset = (guideIndex * Math.PI * 2) / guideCount;
  const positions = [];
  const normals = [];
  const sides = [];
  const ts = [];
  const armIds = [];
  const indices = [];
  const thetaStart = 0.3 * thetaBirth;
  for (let n = 0; n <= 200; n++) {
    const theta = thetaStart + (n / 200) * (thetaExit - thetaStart);
    const radius = b * theta;
    const angle = theta + angleOffset;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const px = radius * cosA;
    const py = radius * sinA;
    const tx = b * cosA - radius * sinA;
    const ty = b * sinA + radius * cosA;
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    for (const side of [-1, 1]) {
      positions.push(px, py, -2);
      normals.push(nx, ny);
      sides.push(side);
      ts.push(n / 200);
      armIds.push(guideIndex);
    }
    if (n < 200) {
      const base = 2 * n;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aN', new THREE.Float32BufferAttribute(normals, 2));
  geometry.setAttribute('aSide', new THREE.Float32BufferAttribute(sides, 1));
  geometry.setAttribute('aT', new THREE.Float32BufferAttribute(ts, 1));
  geometry.setAttribute('aArm', new THREE.Float32BufferAttribute(armIds, 1));
  geometry.setIndex(indices);
  return geometry;
}

function computeLayout(width, height, revealGroup) {
  const layoutCfg = TUNE.layout;
  const mobileCfg = TUNE.mobile;
  const area = (width * height) / 1e6;
  const mobile = mobileCfg.mobMpx > 0 && area < mobileCfg.mobMpx;
  const arms = Math.max(1, Math.round(mobile ? mobileCfg.mobArms : layoutCfg.arms));
  const cardN = mobile
    ? Math.max(4, Math.round(mobileCfg.mobCardN))
    : Math.max(
        6,
        Math.min(
          Math.round(layoutCfg.cardN),
          Math.round((layoutCfg.cardN * area) / layoutCfg.tunedMpx)
        )
      );
  const halfDiag = Math.hypot(width, height) / 2;
  const rMax = (mobile ? mobileCfg.mobRMax : layoutCfg.rMaxFrac) * halfDiag;
  const thetaMax = (mobile ? mobileCfg.mobTurns : layoutCfg.turns) * Math.PI * 2;
  const b = rMax / thetaMax;
  const cardHCap = Math.min(
    340,
    Math.max(70, height * (mobile ? mobileCfg.mobCardH : layoutCfg.cardHFrac))
  );
  const slotsPerArm = Math.max(1, Math.ceil(cardN / arms));
  const thetaBirth = (mobile ? mobileCfg.mobBirth : layoutCfg.birthFrac) * thetaMax;
  const thetaExit = (halfDiag + 1.5 * cardHCap) / b;
  const guideCount = arms * (mobile ? 1 : Math.max(1, Math.round(layoutCfg.guideX)));
  const armGeoms = [];
  for (let g = 0; g < guideCount; g++) {
    armGeoms.push(buildRibbonGeometry(g, guideCount, b, thetaBirth, thetaExit));
  }

  const tickPositions = [];
  const tickCount = Math.round(layoutCfg.ticksPerArm);
  for (let arm = 0; arm < arms; arm++) {
    const armAngle = (arm * Math.PI * 2) / arms;
    for (let k = 0; k < tickCount; k++) {
      const theta = thetaMax * (0.45 + (0.55 * (k + 0.5)) / tickCount);
      const radius = b * theta;
      const angle = theta + armAngle;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      tickPositions.push(
        (radius - 6) * cosA, (radius - 6) * sinA, -2,
        (radius + 6) * cosA, (radius + 6) * sinA, -2
      );
    }
  }
  const tickGeom = new THREE.BufferGeometry();
  tickGeom.setAttribute('position', new THREE.Float32BufferAttribute(tickPositions, 3));

  const circPositions = [];
  const circRadius = layoutCfg.circFrac * rMax;
  const circSegments = Math.max(8, Math.round((Math.PI * circRadius) / 14));
  for (let i = 0; i < circSegments; i++) {
    const t0 = (i / circSegments) * Math.PI * 2;
    const t1 = t0 + Math.PI / circSegments;
    circPositions.push(
      circRadius * Math.cos(t0), circRadius * Math.sin(t0), -2,
      circRadius * Math.cos(t1), circRadius * Math.sin(t1), -2
    );
  }
  const circGeom = new THREE.BufferGeometry();
  circGeom.setAttribute('position', new THREE.Float32BufferAttribute(circPositions, 3));

  return {
    arms,
    cardN,
    rMax,
    thetaMax,
    thetaBirth,
    thetaExit,
    b,
    cardHCap,
    armJitter: layoutCfg.armJitter,
    slotsPerArm,
    mobile,
    mobDensityX: mobileCfg.mobDensityX,
    keepW: revealGroup ? revealGroup.offsetWidth / 2 : 0,
    keepH: revealGroup ? revealGroup.offsetHeight / 2 : 0,
    armGeoms,
    tickGeom,
    circGeom
  };
}

function createCardMaterial(texture) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: CARD_VERTEX,
    fragmentShader: CARD_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uMap: { value: texture },
      uBlur: { value: 0 },
      uTexA: { value: 0 },
      uAlpha: { value: 0 },
      uAber: { value: 0 },
      uCurve: { value: 0 },
      uSize: { value: new THREE.Vector2(160, 90) },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uWarp: { value: 0 },
      uQuad: { value: 1 },
      uShadowA: { value: 0 },
      uShadowSpread: { value: 0.2 },
      uShadowDrop: { value: 0 },
      uShadowTone: { value: 1 },
      uTileRadius: { value: 0.19 }
    }
  });
}

function createThemeState() {
  return {
    init: false,
    bg: new THREE.Vector3(0.9, 0.9, 0.9),
    frame: new THREE.Vector3(0.5, 0.5, 0.5),
    line: new THREE.Color('#888888'),
    accent: new THREE.Color('#2d81ff'),
    ink: new THREE.Color('#101014'),
    light: 0,
    pulse: new THREE.Color('#2d81ff'),
    tBg: new THREE.Vector3(0.9, 0.9, 0.9),
    tFrame: new THREE.Vector3(0.5, 0.5, 0.5),
    tLine: new THREE.Color('#888888'),
    tAccent: new THREE.Color('#2d81ff'),
    tInk: new THREE.Color('#101014'),
    tLight: 0
  };
}

function applyThemeTargets(theme, colors) {
  theme.tBg.copy(hexToVec3(colors.bg));
  theme.tFrame.copy(hexToVec3(colors.lineStrong));
  theme.tLine.set(colors.lineStrong);
  theme.tAccent.set(colors.accent);
  theme.tInk.set(colors.ink);
  theme.tLight = 0.2126 * theme.tBg.x + 0.7152 * theme.tBg.y + 0.0722 * theme.tBg.z > 0.5 ? 1 : 0;
  if (!theme.init) {
    theme.init = true;
    theme.bg.copy(theme.tBg);
    theme.frame.copy(theme.tFrame);
    theme.line.copy(theme.tLine);
    theme.accent.copy(theme.tAccent);
    theme.ink.copy(theme.tInk);
    theme.light = theme.tLight;
  }
}

function getIntro() {
  const intro = window.JDIntro;
  if (intro && typeof intro.t === 'number') return intro;
  return { t: 999, cardsAt: 1, instrAt: 0.7 };
}

function init(stage) {
  const canvas = stage.querySelector('canvas');
  if (!canvas) return;
  const revealGroup = stage.parentElement ? stage.parentElement.querySelector('[data-reveal-group]') : null;
  const labelEl = stage.querySelector('[data-hero-label]');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (e) {
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);
  const group = new THREE.Group();
  scene.add(group);
  const cardGeometry = new THREE.PlaneGeometry(1, 1, 12, 12);

  /* Tile textures (original artwork, loaded once and shared across cards). */
  const textures = [];
  const textureReady = new Uint8Array(TILE_COUNT);
  const loader = new THREE.TextureLoader();
  for (let i = 0; i < TILE_COUNT; i++) {
    const tex = loader.load(TILE_URLS[i], () => {
      textureReady[i] = 1;
    });
    tex.premultiplyAlpha = true;
    textures.push(tex);
  }

  /* Underlay + card materials. */
  const circleMaterial = new THREE.LineBasicMaterial({ transparent: true, depthTest: false, depthWrite: false });
  const tickMaterial = new THREE.LineBasicMaterial({ transparent: true, depthTest: false, depthWrite: false });
  const ribbonMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: RIBBON_VERTEX,
    fragmentShader: RIBBON_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#888888') },
      uAlpha: { value: 0 },
      uPulseColor: { value: new THREE.Color('#2d81ff') },
      uPulseAlpha: { value: 0 },
      uSpeed: { value: 0.22 },
      uWidth: { value: 0.035 },
      uCount: { value: 2 },
      uHue: { value: 0.35 },
      uBaseW: { value: 1.2 },
      uPulseW: { value: 3.5 },
      uWaveR: { value: 1e6 },
      uWaveBand: { value: 220 }
    }
  });

  const state = {
    time: 0,
    idleP: 0,
    spin: 0,
    frameEma: 1 / 60,
    perfScale: 1,
    lastP: 0,
    holdTarget: 0,
    holdRest: 0,
    fieldK: 1,
    targetI: -1,
    useCounter: 10000,
    hoverClip: -1
  };
  const pointer = { x: 0, y: 0, active: false };
  const ripples = [];
  const theme = createThemeState();

  let width = 0;
  let height = 0;
  let layout = null;
  let cards = [];
  let paintOrder = [];
  let paintRank = null;
  let materials = [];
  let meshes = [];
  let arrays = null;

  function clearHover() {
    state.hoverClip = -1;
    stage.style.cursor = '';
    if (labelEl) labelEl.style.opacity = '0';
  }

  function rebuildLayout() {
    while (group.children.length) group.remove(group.children[0]);
    if (layout) {
      layout.armGeoms.forEach((g) => g.dispose());
      layout.tickGeom.dispose();
      layout.circGeom.dispose();
    }
    materials.forEach((m) => m.dispose());

    layout = computeLayout(width, height, revealGroup);
    layout.armGeoms.forEach((geom) => group.add(new THREE.Mesh(geom, ribbonMaterial)));
    group.add(new THREE.LineSegments(layout.circGeom, circleMaterial));
    group.add(new THREE.LineSegments(layout.tickGeom, tickMaterial));

    cards = Array.from({ length: layout.cardN }, (_, t) => ({
      clip: t % TILE_COUNT,
      arm: t % layout.arms,
      slot: Math.floor(t / layout.arms)
    }));
    paintOrder = cards.map((_, t) => t).sort((a, b) => ((0.618034 * a) % 1) - ((0.618034 * b) % 1));
    paintRank = new Int32Array(cards.length);
    paintOrder.forEach((t, rank) => {
      paintRank[t] = rank;
    });
    materials = cards.map((card) => createCardMaterial(textures[card.clip]));
    meshes = cards.map((card, i) => {
      const mesh = new THREE.Mesh(cardGeometry, materials[i]);
      mesh.visible = false;
      mesh.renderOrder = 10;
      group.add(mesh);
      return mesh;
    });

    const count = cards.length;
    const usage = new Int32Array(TILE_COUNT);
    for (let t = 0; t < TILE_COUNT; t++) usage[t] = t;
    arrays = {
      Z: new Float32Array(2 * count),
      ee: new Float32Array(count),
      et: new Float32Array(count),
      ea: new Float32Array(count),
      er: new Float32Array(count),
      el: new Float32Array(count),
      eo: new Float32Array(count),
      ei: new Float32Array(count),
      en: new Float32Array(count),
      es: new Float32Array(count).fill(1),
      ed: new Float32Array(count),
      eu: new Int32Array(TILE_COUNT).fill(-1),
      ep: usage,
      ef: new Float32Array(count)
    };
    state.targetI = -1;
    clearHover();
  }

  function updateCamera(w, h) {
    const z = h / 2 / Math.tan(THREE.MathUtils.degToRad(15));
    camera.fov = 30;
    camera.aspect = w / h;
    camera.position.set(0, 0, z);
    camera.near = Math.max(1, z - 1200);
    camera.far = z + 1200;
    camera.updateProjectionMatrix();
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const dpr = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
    if (w === width && h === height) {
      if (renderer.getPixelRatio() !== dpr) {
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
      }
      return;
    }
    width = w;
    height = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    updateCamera(w, h);
    rebuildLayout();
  }

  function checkRevealGroupSize() {
    if (!layout || !revealGroup) return;
    const keepW = revealGroup.offsetWidth / 2;
    const keepH = revealGroup.offsetHeight / 2;
    if (Math.abs(keepW - layout.keepW) > 0.5 || Math.abs(keepH - layout.keepH) > 0.5) rebuildLayout();
  }

  function step(rawDt) {
    if (!layout || !arrays) return;
    const motion = TUNE.motion;
    const look = TUNE.look;
    const pointerCfg = TUNE.pointer;
    const icon = TUNE.icon;
    const a = Math.min(rawDt, 0.05);
    const T = (state.time += a);

    const intro = getIntro();
    const introT = intro.t;
    const cardsAt = typeof intro.cardsAt === 'number' ? intro.cardsAt : 1;
    const instrAt = typeof intro.instrAt === 'number' ? intro.instrAt : 0.7;
    const W = D((introT - cardsAt) / Math.max(0.1, motion.introDur));
    const E = easeOutCubic(W);
    const F = D((introT - cardsAt - motion.waveLag) / Math.max(0.1, motion.introDur));
    const R = easeOutCubic(F);
    const N = D((introT - cardsAt) / Math.max(0.1, motion.burstDur));
    const O = 1 + (motion.burstX - 1) * (1 - easeOutCubic(N));

    state.idleP += (a * motion.idleSpeed * O) / 60;
    state.spin += ((a * THREE.MathUtils.degToRad(motion.spinDeg)) / 60) * (1 - state.holdRest);
    const G = state.idleP + ((window.scrollY || 0) * motion.scrub) / 1000;
    group.rotation.z = state.spin;
    const Y = G - state.lastP;
    state.lastP = G;

    const hasTarget = state.targetI >= 0;
    state.holdTarget += ((hasTarget ? 1 : 0) - state.holdTarget) * (1 - Math.exp(-a / Math.max(0.01, pointerCfg.holdTau)));
    state.holdRest += ((hasTarget ? 1 : 0) - state.holdRest) * (1 - Math.exp(-a / Math.max(0.01, pointerCfg.restTau)));
    state.fieldK += ((hasTarget ? 0 : 1) - state.fieldK) * (1 - Math.exp(-a / 0.12));

    /* Theme palette smoothing. */
    const ev = theme;
    const ex = 1 - Math.exp(-a / 0.13);
    ev.bg.lerp(ev.tBg, ex);
    ev.frame.lerp(ev.tFrame, ex);
    ev.line.lerp(ev.tLine, ex);
    ev.accent.lerp(ev.tAccent, ex);
    ev.ink.lerp(ev.tInk, ex);
    ev.light += (ev.tLight - ev.light) * ex;
    circleMaterial.color.copy(ev.line);
    tickMaterial.color.copy(ev.line);
    ribbonMaterial.uniforms.uColor.value.copy(ev.line);
    ev.pulse.setRGB(
      ev.bg.x + (ev.ink.r - ev.bg.x) * look.pulseDark,
      ev.bg.y + (ev.ink.g - ev.bg.y) * look.pulseDark,
      ev.bg.z + (ev.ink.b - ev.bg.z) * look.pulseDark
    );
    ribbonMaterial.uniforms.uPulseColor.value.copy(ev.accent).lerp(ev.pulse, ev.light);
    ribbonMaterial.uniforms.uHue.value = look.pulseHue * (1 - ev.light);

    /* Performance governor: shed active cards when frames stay slow. */
    state.frameEma += (Math.min(rawDt, 0.25) - state.frameEma) * 0.05;
    if (motion.perfFloor > 0 && T > 4) {
      const budget = 1 / motion.perfFloor;
      if (state.frameEma > budget) state.perfScale = Math.max(0.35, state.perfScale - 0.3 * a);
      else if (state.frameEma < 0.7 * budget) state.perfScale = Math.min(1, state.perfScale + 0.05 * a);
    } else if (motion.perfFloor === 0) {
      state.perfScale = 1;
    }
    const activeCount = Math.max(6, Math.round(cards.length * state.perfScale));
    const cs = Math.cos(state.spin);
    const sn = Math.sin(state.spin);
    const rollOffset = -motion.rollChunk * (1 - E);

    const Z = arrays.Z;
    const ee = arrays.ee;
    const et = arrays.et;
    const ea = arrays.ea;
    const er = arrays.er;
    const el = arrays.el;
    const eo = arrays.eo;
    const ei = arrays.ei;
    const en = arrays.en;
    const es = arrays.es;
    const ed = arrays.ed;
    const eu = arrays.eu;
    const ep = arrays.ep;
    const ef = arrays.ef;
    const K = paintOrder;
    const V = paintRank;
    const targetIndex = state.targetI;

    /* Conveyor positions for the active paint-order slice. */
    for (let e = 0; e < activeCount; e++) {
      const t = K[e];
      const card = cards[t];
      eo[t] -= Y * (t === targetIndex ? Math.max(state.holdTarget, state.holdRest) : state.holdRest);
      const progress = Math.max(
        0,
        wrap01(
          (card.slot + 0.5 + card.arm * layout.armJitter) / layout.slotsPerArm +
            G +
            eo[t]
        ) + rollOffset
      );
      ee[t] = progress;
      const theta = layout.thetaBirth + progress * (layout.thetaExit - layout.thetaBirth);
      const radius = layout.b * theta;
      const angle = theta + (card.arm * Math.PI * 2) / layout.arms;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const wobble =
        motion.wobbleAmp * (1 + (pointerCfg.holdWobble - 1) * state.holdRest) * (1 - er[t]);
      const w1 = Math.sin(T * motion.wobbleFreq * Math.PI * 2 + 2.399 * t);
      const w2 = Math.cos(T * motion.wobbleFreq * Math.PI * 1.4 + 1.713 * t);
      let px = radius * cosA + wobble * (-(w1 * cosA) + 0.6 * w2 * sinA);
      let py = radius * sinA + wobble * (w1 * sinA + 0.6 * w2 * cosA);
      if (pointer.active && pointerCfg.tugPx > 0 && state.fieldK > 0.001) {
        const sx = cs * px - sn * py;
        const sy = sn * px + cs * py;
        const dx = pointer.x - sx;
        const dy = pointer.y - sy;
        const d2 = dx * dx + dy * dy;
        const pull =
          (pointerCfg.tugPx *
            Math.exp(-d2 / (pointerCfg.fieldPx * pointerCfg.fieldPx)) *
            state.fieldK *
            (1 - er[t])) /
          Math.max(1, Math.sqrt(d2));
        px += (cs * dx + sn * dy) * pull;
        py += (-sn * dx + cs * dy) * pull;
      }
      Z[2 * t] = px;
      Z[2 * t + 1] = py;
    }

    /* Clip ownership: each on-stage card holds one tile slot; released slots
       are handed to the waiting card with the oldest usage mark. */
    const boundX = width / 2 + layout.cardHCap;
    const boundY = height / 2 + layout.cardHCap;
    for (let aCard = 0; aCard < cards.length; aCard++) {
      const sx = cs * Z[2 * aCard] - sn * Z[2 * aCard + 1];
      const sy = sn * Z[2 * aCard] + cs * Z[2 * aCard + 1];
      const eligible =
        V[aCard] < activeCount && es[aCard] > 0 && Math.abs(sx) < boundX && Math.abs(sy) < boundY;
      const owns = eu[cards[aCard].clip] === aCard;
      if (owns && !eligible) {
        eu[cards[aCard].clip] = -1;
        ed[aCard] = 0;
      } else if (!owns && eligible) {
        /* Keep Seca Mar tiles spread out: only hand out the game tile when no
           other Seca Mar tile is already near this card; otherwise prefer a
           fictional tile (falling back to any free tile if needed). */
        let nearestSeca = Infinity;
        for (let k = 0; k < cards.length; k++) {
          if (k === aCard || V[k] >= activeCount || eu[cards[k].clip] !== k) continue;
          if (!TILE_URLS[cards[k].clip].includes('seca-mar')) continue;
          const ox = cs * Z[2 * k] - sn * Z[2 * k + 1];
          const oy = sn * Z[2 * k] + cs * Z[2 * k + 1];
          const dSeca = Math.hypot(sx - ox, sy - oy);
          if (dSeca < nearestSeca) nearestSeca = dSeca;
        }
        const secaGap = Math.max(150, Math.min(300, Math.min(width, height) * 0.34));
        const wantSeca = nearestSeca > secaGap;
        let free = -1;
        for (let pass = 0; pass < 2 && free < 0; pass++) {
          for (let t = 0; t < TILE_COUNT; t++) {
            const isSeca = TILE_URLS[t].includes('seca-mar');
            if (pass === 0 && isSeca !== wantSeca) continue;
            if (eu[t] < 0 && (free < 0 || ep[t] < ep[free])) free = t;
          }
        }
        if (free >= 0) {
          eu[free] = aCard;
          cards[aCard].clip = free;
          ep[free] = ++state.useCounter;
          materials[aCard].uniforms.uMap.value = textures[free];
        }
      }
    }

    /* Hover target lock: keep the current card inside a small hysteresis
       margin, otherwise pick the card under the cursor that is furthest along. */
    let nextTarget = -1;
    let bestProgress = -1;
    if (pointer.active) {
      const current = state.targetI;
      const slop = pointerCfg.tugPx + 8;
      let hovered = false;
      let hoveredBoosted = false;
      if (current >= 0 && V[current] < activeCount && et[current] >= 8) {
        const sx = cs * Z[2 * current] - sn * Z[2 * current + 1];
        const sy = sn * Z[2 * current] + cs * Z[2 * current + 1];
        const distX = Math.abs(pointer.x - sx);
        const distY = Math.abs(pointer.y - sy);
        const size = et[current];
        hovered = distX <= size / 2 + slop && distY <= size / 2 + slop;
        hoveredBoosted = hovered;
      }
      if (hovered) {
        nextTarget = current;
      } else {
        for (let e = 0; e < activeCount; e++) {
          const idx = K[e];
          if (idx === current) continue;
          const progress = ee[idx];
          if (progress < 0.04 || progress <= bestProgress || es[idx] * ed[idx] < 0.5) continue;
          const size = et[idx];
          if (size < 8) continue;
          const sx = cs * Z[2 * idx] - sn * Z[2 * idx + 1];
          const sy = sn * Z[2 * idx] + cs * Z[2 * idx + 1];
          if (Math.abs(pointer.x - sx) <= size / 2 && Math.abs(pointer.y - sy) <= size / 2) {
            bestProgress = progress;
            nextTarget = idx;
          }
        }
        if (nextTarget < 0 && hoveredBoosted) nextTarget = current;
      }
    }
    state.targetI = nextTarget;

    for (let i = ripples.length - 1; i >= 0; i--) {
      const ripple = ripples[i];
      if (ripple.start < 0) ripple.start = T;
      if (T - ripple.start > pointerCfg.rippleLife) ripples.splice(i, 1);
    }

    const tiltRad = (pointerCfg.tiltDeg * Math.PI) / 180;
    const quadScale = 1 + 2 * (icon.shadowSpread + icon.shadowDrop);

    for (let e = 0; e < cards.length; e++) {
      const mesh = meshes[e];
      if (!mesh) continue;
      if (V[e] >= activeCount) {
        mesh.visible = false;
        continue;
      }
      if (!mesh.visible) {
        et[e] = 0;
        mesh.visible = true;
      }
      const card = cards[e];
      const progress = ee[e];
      const u = Z[2 * e];
      const c = Z[2 * e + 1];
      const lock =
        (er[e] +=
          ((e === state.targetI ? 1 : 0) - er[e]) * (1 - Math.exp(-a / Math.max(0.01, pointerCfg.targetTau))));
      const held =
        (el[e] += ((e === state.targetI ? 1 : 0) - el[e]) * (1 - Math.exp(-a / 0.12)));

      /* Size: limited by its journey cap, its nearest neighbor's gap and the
         reserved halo of the currently held card. */
      let nearest = Infinity;
      let targetClear = Infinity;
      for (let k = 0; k < activeCount; k++) {
        const other = K[k];
        if (other === e) continue;
        const dist = Math.max(Math.abs(Z[2 * other] - u), Math.abs(Z[2 * other + 1] - c));
        if (other === state.targetI && er[other] > 0.3) {
          const clear = 0.98 * Math.max(0, 2 * dist - et[other]);
          if (clear < targetClear) targetClear = clear;
        } else if (dist < nearest) {
          nearest = dist;
        }
      }
      const ideal = Math.min(
        layout.cardHCap * (look.innerCap + (1 - look.innerCap) * progress),
        look.density * (layout.mobile ? layout.mobDensityX : 1) * nearest,
        targetClear
      );
      if (lock > 0.3) et[e] += (ideal - et[e]) * (1 - Math.exp(-6 * a));
      else et[e] = ideal < et[e] ? ideal : et[e] + (ideal - et[e]) * (1 - Math.exp(-3 * a));

      const heightPx = Math.max(0.001, et[e]) * (1 + (pointerCfg.boostScale - 1) * lock);
      const widthPx = heightPx;
      const screenX = cs * u - sn * c;
      const screenY = sn * u + cs * c;

      /* Keep-out pocket around the hero copy. */
      const keepX = Math.abs(screenX) - layout.keepW - icon.keepPad - heightPx / 2;
      const keepY = Math.abs(screenY) - layout.keepH - icon.keepPad - heightPx / 2;
      const keepDist =
        Math.hypot(Math.max(keepX, 0), Math.max(keepY, 0)) + Math.min(Math.max(keepX, keepY), 0);
      let keep = smoothstep(0, layout.mobile ? icon.keepBandMob : icon.keepBand, keepDist);
      es[e] = keep;
      ed[e] += ((eu[card.clip] === e ? 1 : 0) - ed[e]) * (1 - Math.exp(-a / 0.25));
      keep *= ed[e];

      /* Pointer field: proximity weight, flare, optional tilt. */
      let field = 0;
      let tiltX = 0;
      let tiltY = 0;
      if (pointer.active && state.fieldK > 0.001) {
        const dx = pointer.x - screenX;
        const dy = pointer.y - screenY;
        const d2 = dx * dx + dy * dy;
        field = Math.exp(-d2 / (pointerCfg.fieldPx * pointerCfg.fieldPx)) * state.fieldK;
        const inv = 1 / Math.max(1, Math.sqrt(d2));
        tiltX = tiltRad * dx * inv * field;
        tiltY = tiltRad * dy * inv * field;
      }
      const settle = 1 - Math.exp(-10 * a);
      ei[e] += (tiltY * (1 - held) - ei[e]) * settle;
      en[e] += (tiltX * (1 - held) - en[e]) * settle;
      ea[e] = Math.max(ea[e] * Math.exp(-pointerCfg.flareDecay * a), pointerCfg.flareAdd * field);

      let rippleDispersion = 0;
      for (let i = 0; i < ripples.length; i++) {
        const ripple = ripples[i];
        const age = T - ripple.start;
        const band =
          (Math.hypot(screenX - ripple.x, screenY - ripple.y) - age * pointerCfg.rippleSpeed) /
          pointerCfg.rippleWidth;
        rippleDispersion +=
          pointerCfg.rippleAmp * Math.exp(-band * band) * (1 - age / pointerCfg.rippleLife);
      }

      mesh.position.set(u, c, 0);
      mesh.rotation.set(ei[e], en[e], -state.spin);
      const keepScale = icon.keepScale + (1 - icon.keepScale) * keep;
      mesh.scale.set(widthPx * quadScale * keepScale, heightPx * quadScale * keepScale, 1);
      mesh.renderOrder = 10 + Math.round(100 * progress) + Math.round(500 * lock);

      /* Intro wave reveal + trailing dispersion ring. */
      const fade = D(progress / 0.15);
      let waveReveal = 1;
      let waveFlare = 0;
      if (W < 1 || (F > 0 && F < 1)) {
        const radius = layout.b * (layout.thetaBirth + progress * (layout.thetaExit - layout.thetaBirth));
        const band = Math.max(1, motion.waveBand);
        if (W < 1) {
          waveReveal = D((E * layout.b * layout.thetaExit - radius) / band);
        }
        if (F > 0 && F < 1) {
          const lag = (radius - R * layout.b * layout.thetaExit) / band;
          waveFlare = Math.exp(-lag * lag);
        }
      }

      const ready = textureReady[card.clip] ? 1 : 0;
      ef[e] += (ready - ef[e]) * (1 - Math.exp(-3 * a));
      const texA = ef[e];

      const uniforms = materials[e].uniforms;
      uniforms.uBlur.value = Math.max(
        look.blurMax * (1 - smoothstep(0, look.blurEnd, progress)) * (1 - held),
        (1 - texA) * look.blurMax,
        (1 - waveReveal) * look.blurMax,
        (1 - keep) * look.blurMax
      );
      uniforms.uTexA.value = texA;
      uniforms.uAber.value =
        (look.aberration + ea[e] + rippleDispersion + motion.waveAber * waveFlare) * (1 - held);
      const rippleWarpAmt = Math.min(2, rippleDispersion / Math.max(0.002, pointerCfg.rippleAmp));
      uniforms.uCurve.value = (look.curvePx + pointerCfg.rippleWarp * rippleWarpAmt) * (1 - held);
      uniforms.uMouse.value.set(
        (pointer.x - screenX) / Math.max(1, widthPx),
        (pointer.y - screenY) / Math.max(1, heightPx)
      );
      uniforms.uWarp.value = pointerCfg.mouseWarp * field * (1 - held);
      uniforms.uSize.value.set(widthPx, heightPx);
      uniforms.uAlpha.value = fade * waveReveal * keep;
      uniforms.uQuad.value = quadScale;
      uniforms.uShadowA.value = icon.shadowAlpha;
      uniforms.uShadowSpread.value = icon.shadowSpread;
      uniforms.uShadowDrop.value = icon.shadowDrop;
      uniforms.uShadowTone.value = 1 + (icon.shadowTone - 1) * ev.light;
      uniforms.uTileRadius.value = icon.tileRadius;
    }

    /* Hover label follows the held tile. */
    const target = state.targetI;
    const hoveredClip = target >= 0 ? cards[target].clip : -1;
    if (hoveredClip !== state.hoverClip) {
      state.hoverClip = hoveredClip;
      stage.style.cursor = hoveredClip >= 0 ? 'pointer' : '';
      if (labelEl) {
        labelEl.style.opacity = hoveredClip >= 0 ? '1' : '0';
        if (hoveredClip >= 0) labelEl.textContent = TILE_URLS[hoveredClip].includes('seca-mar') ? SECA_LABEL_TEXT : LABEL_TEXT;
      }
    }
    if (labelEl && target >= 0) {
      const sx = cs * Z[2 * target] - sn * Z[2 * target + 1];
      const sy = sn * Z[2 * target] + cs * Z[2 * target + 1];
      const gap = (et[target] * pointerCfg.boostScale) / 2 + icon.labelGap;
      labelEl.style.transform = `translate(calc(-50% + ${sx.toFixed(1)}px), ${(gap - sy).toFixed(1)}px)`;
    }

    /* Construction underlay: guides, ticks and circle. */
    const instr = smoothstep(0, 1, D((introT - instrAt) / 1.2));
    circleMaterial.opacity = look.lineAlpha * instr;
    tickMaterial.opacity = look.tickAlpha * instr;
    ribbonMaterial.uniforms.uTime.value = state.time;
    ribbonMaterial.uniforms.uAlpha.value = look.lineAlpha * instr;
    ribbonMaterial.uniforms.uPulseAlpha.value = look.pulseAlpha * instr;
    ribbonMaterial.uniforms.uSpeed.value = look.pulseSpeed;
    ribbonMaterial.uniforms.uWidth.value = look.pulseWidth;
    ribbonMaterial.uniforms.uCount.value = Math.round(look.pulseCount);
    ribbonMaterial.uniforms.uBaseW.value = look.lineW;
    ribbonMaterial.uniforms.uPulseW.value = look.pulseW;
    ribbonMaterial.uniforms.uWaveR.value = E * layout.b * layout.thetaExit;
    ribbonMaterial.uniforms.uWaveBand.value = Math.max(1, motion.waveBand);
  }

  /* Pointer input on the stage: centre-origin, y-up CSS pixel coordinates. */
  function readPointer(event) {
    const rect = stage.getBoundingClientRect();
    pointer.x = event.clientX - rect.left - rect.width / 2;
    pointer.y = -(event.clientY - rect.top - rect.height / 2);
  }
  stage.addEventListener('pointermove', (event) => {
    readPointer(event);
    pointer.active = true;
  });
  const releasePointer = () => {
    pointer.active = false;
  };
  stage.addEventListener('pointerleave', releasePointer);
  stage.addEventListener('pointercancel', releasePointer);
  stage.addEventListener('pointerdown', (event) => {
    readPointer(event);
    ripples.push({ x: pointer.x, y: pointer.y, start: -1 });
    if (ripples.length > 8) ripples.shift();
  });

  watchThemeColors((colors) => applyThemeTargets(theme, colors));

  resize();

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => resize()).observe(stage);
    if (revealGroup) new ResizeObserver(() => checkRevealGroupSize()).observe(revealGroup);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => checkRevealGroupSize()).catch(() => {});
  }
  window.addEventListener('resize', resize);

  /* Run frames only while the stage is near the viewport and the tab is visible. */
  let onScreen = true;
  let running = false;
  let rafId = 0;
  let lastTs = 0;
  function frame(ts) {
    if (!running) return;
    rafId = requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    const dt = Math.max(0, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    renderer.render(scene, camera);
  }
  function updateRunning() {
    const should = onScreen && !document.hidden;
    if (should && !running) {
      running = true;
      lastTs = 0;
      rafId = requestAnimationFrame(frame);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(rafId);
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        onScreen = !!(entry && entry.isIntersecting);
        updateRunning();
      },
      { rootMargin: '600px 0px' }
    ).observe(stage);
  }
  document.addEventListener('visibilitychange', updateRunning);
  updateRunning();
}

const reducedMotion =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.hasAttribute('data-rm');
const stageEl = document.querySelector('[data-hero-stage]');
if (stageEl && !reducedMotion && webglAvailable()) {
  try {
    init(stageEl);
  } catch (e) {
    if (window.console && console.warn) console.warn('hero galaxy unavailable', e);
  }
}
