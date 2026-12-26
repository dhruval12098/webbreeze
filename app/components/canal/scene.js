// A Kerala canal with a houseboat that never stops: the visitor travels with it while the day passes.
// Plain three.js; CanalHero.jsx decides when it runs.
// Metres. The canal runs along z, away from the visitor. The shapes and pictures come from scripts/scene (Blender).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { DRACO, FOLDER } from './files';

const SUN = new THREE.Vector3(0.30, 0.135, -1).normalize();
const ONLY_SEEN_DIRECTLY = 1; // layer: not mirrored in the water

// The banks repeat after this many metres. A piece that is far behind comes back in beside the visitor, out of sight.
const LOOP = 112, NEAREST = 22;
const CRUISE = 1.5; // metres a second

// The light at each title. `air`: how bright plants in the shade are; `lamp`: the lamps in the cabin; `front`: the sky behind the visitor
const LIGHT = [
  { mist: '#9aa6b4', high: '#4f6d8e', low: '#d9ac8c', sun: '#ffa869', air: '#dee6e6', density: 0.0160, exposure: 0.80, lamp: 11, front: 1.5 }, // first light
  { mist: '#d3a878', high: '#54799c', low: '#eeb27a', sun: '#ffb163', air: '#dde5e4', density: 0.0110, exposure: 0.84, lamp: 7, front: 1.5 },  // sunrise
  { mist: '#b4c4c2', high: '#4a82b2', low: '#d3dace', sun: '#ffdfae', air: '#f6fff8', density: 0.0080, exposure: 0.86, lamp: 2, front: 2.0 },  // morning
  { mist: '#c78d62', high: '#46608c', low: '#ee9a5c', sun: '#ff8f45', air: '#ded6d0', density: 0.0098, exposure: 0.82, lamp: 9, front: 1.3 },  // evening
  { mist: '#4d5a78', high: '#1d2e55', low: '#b56f78', sun: '#ff7a58', air: '#8d9ab4', density: 0.0125, exposure: 0.76, lamp: 24, front: 0.6 }, // lamps lit
].map((l) => ({ ...l, ...Object.fromEntries(['mist', 'high', 'low', 'sun', 'air'].map((k) => [k, new THREE.Color(l[k])])) }));

// Where the boat is on screen as the visitor scrolls: across, distance, direction
const PLACES = [[-2.6, -58, -0.16], [0.7, -19, 0.22], [2.1, -11.8, 0.40], [-1.3, -19, -0.34], [0.5, -33, -0.08], [2.0, -12.4, 0.38]];

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float clouds(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }`;

const FINISH = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const MIST = 'vec3 inMist(vec3 c, float d) { float k = density * d; return mix(c, mist, 1.0 - exp(-k * k)); }';

export function createCanal(canvas, { titles, onReady, onError }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.3, 400);
  camera.layers.enable(ONLY_SEEN_DIRECTLY);
  scene.add(camera);
  scene.fog = new THREE.FogExp2(LIGHT[0].mist, LIGHT[0].density);

  // Shared by every shader below
  const u = {
    time: { value: 0 }, mist: { value: new THREE.Color() }, density: { value: 0 }, air: { value: new THREE.Color() }, travel: { value: 0 }, sunDir: { value: SUN },
    sunColor: { value: new THREE.Color() }, high: { value: new THREE.Color() }, low: { value: new THREE.Color() },
    boat: { value: new THREE.Vector3() }, heading: { value: new THREE.Vector2(0, 1) },
  };
  const pick = (...names) => Object.fromEntries(names.map((n) => [n, u[n]]));

  const manager = new THREE.LoadingManager();
  const pictures = new THREE.TextureLoader(manager);
  const picture = (name, { colour = true, repeat = false } = {}) => {
    const t = pictures.load(`${FOLDER}${name}.webp`);
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };

  /* ---------- sky ---------- */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: pick('time', 'mist', 'high', 'low', 'sunDir', 'sunColor'),
      vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${NOISE}
        uniform float time; uniform vec3 mist, high, low, sunDir, sunColor; varying vec3 dir;
        void main() {
          vec3 d = normalize(dir); float h = max(d.y, 0.0);
          vec3 c = mix(low, high, smoothstep(0.04, 0.34, h));
          vec2 flat_ = d.xz / (h + 0.12);
          float veil = smoothstep(0.46, 0.80, clouds(vec2(flat_.x * 0.55, flat_.y * 1.7) + time * 0.006));
          float near = max(dot(d, sunDir), 0.0);
          c = mix(c, mix(low, vec3(1.0, 0.86, 0.74), 0.5) * (0.85 + 0.5 * near * near), veil * 0.62 * smoothstep(0.03, 0.2, h));
          c += sunColor * (pow(near, 1200.0) * 6.0 + pow(near, 110.0) * 0.42 + pow(near, 10.0) * 0.16);
          c = mix(mist, c, smoothstep(0.0, 0.11, h));
          gl_FragColor = vec4(c, 1.0);${FINISH}}`,
    })
  );
  sky.renderOrder = -10;
  scene.add(sky);

  /* ---------- light ---------- */
  const sun = new THREE.DirectionalLight('#fff', 3.2);
  sun.position.copy(SUN).multiplyScalar(60);
  const fill = new THREE.DirectionalLight('#c6d3e2', 1.5); // the bright sky behind the visitor
  fill.position.set(-30, 15, 40);
  const around = new THREE.HemisphereLight('#c3d3e4', '#3a4433', 0.9);
  scene.add(sun, fill, around);

  /* ---------- water ---------- */
  const ripples = picture('ripples', { colour: false, repeat: true });
  const water = new Reflector(new THREE.PlaneGeometry(320, 260), {
    textureWidth: 512, textureHeight: 512, clipBias: 0.002, multisample: 0,
    shader: {
      name: 'Water',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, ripples: { value: null }, time: { value: 0 }, travel: { value: 0 }, air: { value: null }, mist: { value: null }, density: { value: 0 }, sunDir: { value: null }, sunColor: { value: null }, boat: { value: null }, heading: { value: null } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 mirror; varying vec3 world;
        void main() { mirror = textureMatrix * vec4(position, 1.0); world = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0); }`,
      fragmentShader: `uniform sampler2D tDiffuse, ripples; uniform float time, density, travel; uniform vec3 mist, sunDir, sunColor, boat, air; uniform vec2 heading;
        varying vec4 mirror; varying vec3 world; ${NOISE} ${MIST}
        void main() {
          vec3 toEye = cameraPosition - world; float far = length(toEye); vec3 v = toEye / far;
          vec2 here = world.xz, p = here + vec2(0.0, travel);               // the water stays with the banks, not with the visitor
          vec2 a = texture2D(ripples, p * vec2(0.050, 0.085) + time * vec2(0.006, 0.011)).xy - 0.5;
          vec2 b = texture2D(ripples, p * vec2(0.19, 0.27) + time * vec2(-0.013, 0.017)).xy - 0.5;
          float calm = 0.35 + 0.65 * noise(p * 0.07 + time * 0.03);          // glassy patches between the ripples
          vec2 n = (a * 0.62 + b * 0.38) * calm;

          // The boat's wake: a V of small waves behind the bow, and a lively strip along the hull
          vec2 rel = here - boat.xy; float back = -dot(rel, heading); float off = abs(dot(rel, vec2(-heading.y, heading.x)));
          float arm = off - (1.1 + back * 0.33);
          float wake = exp(-arm * arm * 0.55) * smoothstep(-0.5, 2.5, back) * exp(-back * 0.030);
          float inside = smoothstep(0.6, -1.2, arm) * smoothstep(0.0, 3.0, back) * exp(-back * 0.045);
          n += vec2(sin(arm * 5.2 - time * 3.0), cos(arm * 5.2 - time * 3.0)) * wake * 0.17 * boat.z;
          n += (texture2D(ripples, p * 0.55 - time * 0.05).xy - 0.5) * inside * 0.45 * boat.z;

          vec3 normal = normalize(vec3(n.x * 0.55, 1.0, n.y * 0.55));
          vec2 uv = mirror.xy / mirror.w + n * vec2(0.055, 0.16) * (0.35 + 0.65 * smoothstep(120.0, 8.0, far));
          vec3 seen = texture2D(tDiffuse, uv).rgb;
          float facing = max(dot(v, normal), 0.0);
          float shine = 0.05 + 0.95 * pow(1.0 - facing, 4.0);
          vec3 deep = mix(vec3(0.012, 0.038, 0.030), vec3(0.045, 0.085, 0.060), pow(facing, 0.6));
          vec3 c = mix(deep * air, seen * vec3(0.93, 0.98, 0.95), clamp(shine, 0.0, 0.94));
          vec3 halfway = normalize(v + sunDir);
          c += sunColor * pow(max(dot(normalize(vec3(n.x * 0.9, 1.0, n.y * 0.9)), halfway), 0.0), 420.0) * 1.3;
          c = mix(c, vec3(0.80, 0.80, 0.76), smoothstep(0.55, 0.95, noise(p * 5.0 + time * 0.6) * (wake + inside * 0.5)) * 0.16 * boat.z);
          gl_FragColor = vec4(inMist(c, far * 0.92), 1.0);${FINISH}}`,
    },
  });
  Object.assign(water.material.uniforms, pick('time', 'travel', 'air', 'mist', 'density', 'sunDir', 'sunColor', 'boat', 'heading'));
  water.material.uniforms.ripples.value = ripples;
  water.rotation.x = -Math.PI / 2;
  water.position.z = -90;
  scene.add(water);

  /* ---------- river banks: pictures made in Blender, standing at the water's edge ---------- */
  const edge = (z, side) => side * (11.2 + 1.5 * Math.sin((z / LOOP) * 2 * Math.PI + side) + 0.9 * Math.sin((z / LOOP) * 6 * Math.PI + 2 * side)); // where water meets land
  const passing = (z) => NEAREST - THREE.MathUtils.euclideanModulo(NEAREST - (z - u.travel.value), LOOP);                                    // where something at z is now
  const shoreMap = picture('shore');
  const bankMap = picture('bank');
  const plants = (map, solid) => new THREE.ShaderMaterial({
    transparent: !solid, depthWrite: solid, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { map: { value: map }, ...pick('mist', 'density', 'sunColor', 'sunDir', 'time', 'air') },
    vertexShader: `varying vec2 at; varying vec3 world; varying float across; uniform float time;
      void main() {
        at = uv; across = uv.x; vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; at.x = (at.x + instanceColor.x) / 3.0;
          at.x = mix(at.x, (2.0 * instanceColor.x + 1.0) / 3.0 - at.x, instanceColor.y);
        #endif
        world = (modelMatrix * p).xyz;
        world.x += sin(time * 1.1 + world.x * 0.4 + world.z * 0.3) * 0.05 * position.y * position.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 mist, sunColor, sunDir, air; uniform float density; varying vec2 at; varying vec3 world; varying float across; ${NOISE} ${MIST}
      void main() {
        vec4 c = texture2D(map, at);
        ${solid ? 'c.a *= smoothstep(0.0, 0.05, min(across, 1.0 - across) - 0.13 * noise(vec2(across * 16.0 + world.z, world.y * 2.2)) - 0.05 * noise(vec2(across * 70.0, world.y * 8.0)));\n        if (c.a < 0.42) discard;' : ''}
        vec3 away = world - cameraPosition; float far = length(away);
        float towardsSun = pow(max(dot(away / far, sunDir), 0.0), 5.0);
        c.rgb *= air + sunColor * towardsSun * 1.5;
        c.rgb *= mix(0.42, 1.0, smoothstep(0.0, 1.7, world.y));               // darker near the ground
        gl_FragColor = vec4(inMist(c.rgb, far * (1.0 + 0.35 * exp(-max(world.y, 0.0) * 0.35))), ${solid ? '1.0' : 'c.a'});${FINISH}}`,
  });
  let seed = 11;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spot = new THREE.Object3D();

  const pieces = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 21; i++) {
      const z = NEAREST - ((i + 0.4 * random()) * LOOP) / 21;
      pieces.push([edge(z, side) + side * (1.3 + random() * 0.8), z, side, i % 3, 1 + random() * 0.45]);
      if (i % 2) pieces.push([edge(z, side) + side * (6 + random() * 3), z - 3, side, (i + 1) % 3, 1.7 + random() * 0.7]);
    }
  }
  const bankShape = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const banks = new THREE.InstancedMesh(bankShape, plants(bankMap, true), pieces.length);
  banks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(pieces.length * 3), 3);
  // Everything on the banks, with the way it moves
  const moving = [];
  const put = (mesh, i, x, y, z, turn, scale) => {
    spot.position.set(x, y, 0); spot.rotation.set(0, turn, 0); spot.scale.set(...scale); spot.updateMatrix();
    moving.push({ mesh, i, z, matrix: spot.matrix.clone() });
  };
  pieces.forEach(([x, z, side, part, size], i) => {
    put(banks, i, x, -0.12, z, -side * (0.62 + 0.25 * random()), [12 * size, 6 * size, 1]);
    banks.instanceColor.setXYZ(i, part, random() > 0.5 ? 1 : 0, 0);
  });
  const grown = new THREE.Matrix4();
  function moveBanks() {
    const changed = new Set();
    for (const { mesh, i, z, matrix } of moving) {
      const now = passing(z), size = Math.min(1, Math.max(0.001, (now - (NEAREST - LOOP)) / 14)); // sinks away in the far mist
      grown.copy(matrix); grown.elements[14] = now;
      if (size < 1) for (const k of [4, 5, 6]) grown.elements[k] *= size;
      mesh.setMatrixAt(i, grown); changed.add(mesh);
    }
    for (const mesh of changed) mesh.instanceMatrix.needsUpdate = true;
    lands.forEach((l, k) => { l.position.z = (1 - k) * LOOP - THREE.MathUtils.euclideanModulo(u.travel.value, LOOP); });
  }
  banks.frustumCulled = false;
  scene.add(banks);

  const farAway = plants(shoreMap, false);
  for (const [x, z, turn, w, order] of [[4, -128, 0, 150, -5], [-46, -70, 0.95, 120, -4], [48, -74, -0.95, 120, -4]]) {
    const m = new THREE.Mesh(bankShape, farAway);
    m.position.set(x, -0.2, z); m.rotation.y = turn; m.scale.set(w, w * 0.175, 1); m.renderOrder = order;
    scene.add(m);
  }

  const land = new THREE.ShaderMaterial({
    uniforms: pick('mist', 'density', 'air'), side: THREE.DoubleSide,
    vertexShader: 'varying vec3 world, own; void main() { own = position; world = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0); }',
    fragmentShader: `uniform vec3 mist, air; uniform float density; varying vec3 world, own; ${NOISE} ${MIST}
      void main() { float k = clouds(own.xz * 1.3 + own.y * 3.0); vec3 c = air * mix(vec3(0.016, 0.013, 0.008), vec3(0.055, 0.060, 0.022), k * smoothstep(0.0, 0.5, world.y)); gl_FragColor = vec4(inMist(c, distance(world, cameraPosition)), 1.0);${FINISH}}`,
  });
  const lands = [new THREE.Group(), new THREE.Group()];
  scene.add(...lands);
  for (const side of [-1, 1]) {
    const v = [], f = [];
    for (let i = 0; i <= 40; i++) {
      const z = NEAREST - (i * LOOP) / 40, x = edge(z, side), wave = 0.25 * Math.sin((i / 40) * 24 * Math.PI);
      v.push(x - side * 0.25, -0.3, z, x + side * (0.35 + wave * 0.4), 0.42, z, x + side * 50, 0.9, z);
      if (i < 40) for (const k of [0, 1]) { const a = i * 3 + k; f.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(f);
    for (const l of lands) { const m = new THREE.Mesh(g, land); m.frustumCulled = false; l.add(m); }
  }

  /* ---------- mist and sunbeams ---------- */
  const soft = (body, blending) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending, uniforms: { ...pick('time', 'mist', 'sunColor'), amount: { value: 1 }, shift: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time, amount, shift; uniform vec3 mist, sunColor; varying vec2 at; ${NOISE} void main() { ${body} ${FINISH}}`,
  });
  const haze = [];
  for (const [z, h, amount] of [[-86, 11, 0.75], [-62, 7, 0.6], [-40, 4.6, 0.5], [-20, 2.8, 0.34]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(130, h), soft('float k = clouds(vec2(at.x * 9.0 + time * 0.035 + shift, at.y * 1.6 - time * 0.02)); float a = smoothstep(0.30, 0.78, k) * smoothstep(1.0, 0.25, at.y) * smoothstep(0.0, 0.10, at.y); gl_FragColor = vec4(mix(mist, sunColor, 0.12) * 1.04, a * amount);', THREE.NormalBlending));
    m.material.uniforms.shift.value = z; m.material.uniforms.amount.value = amount; m.userData.amount = amount;
    m.position.set(0, h / 2 - 0.1, z); m.layers.set(ONLY_SEEN_DIRECTLY); m.renderOrder = 2;
    haze.push(m); scene.add(m);
  }
  const beams = new THREE.Mesh(new THREE.PlaneGeometry(70, 34), soft('vec2 q = at - vec2(0.80, 1.06); float a = atan(q.x, -q.y); float r = length(q); float k = pow(noise(vec2(a * 13.0 + 3.0, time * 0.05)) * 0.62 + noise(vec2(a * 21.0, time * 0.08 + 9.0)) * 0.38, 2.2); gl_FragColor = vec4(sunColor * k * smoothstep(1.15, 0.15, r) * smoothstep(0.0, 0.25, at.y) * smoothstep(0.0, 0.12, at.x) * smoothstep(1.0, 0.94, at.x) * smoothstep(1.0, 0.86, at.y) * amount, 1.0);', THREE.AdditiveBlending));
  beams.position.set(2, 13, -44); beams.layers.set(ONLY_SEEN_DIRECTLY); beams.renderOrder = 3;
  scene.add(beams);

  /* ---------- palms ---------- */
  const palmLeaves = (front) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexColors: true, transparent: front, uniforms: pick('time', 'mist', 'density', 'sunDir', 'sunColor', 'air'),
    vertexShader: `uniform float time; varying vec3 world, tint, up_;
      void main() {
        vec4 p = instanceMatrix * vec4(position, 1.0); float away = length(position.xz);
        p.xyz += vec3(sin(time * 0.9 + p.x + position.y), 0.35 * sin(time * 1.4 + position.x * 0.8 + p.z), cos(time * 0.8 + p.z)) * 0.012 * away * away * 0.35;
        world = p.xyz; tint = color.rgb; up_ = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: `uniform vec3 mist, sunDir, sunColor, air; uniform float density; varying vec3 world, tint, up_; ${MIST}
      void main() {
        vec3 away = world - cameraPosition; float far = length(away); vec3 n = normalize(up_);
        float lit = abs(dot(n, sunDir)), through = pow(max(dot(away / far, sunDir), 0.0), 6.0);
        vec3 c = tint * vec3(0.62, 0.92, 0.75) * (air * vec3(0.67, 0.78, 0.92) * (0.45 + 0.55 * abs(n.y)) + sunColor * lit * 0.72);
        c += tint * vec3(1.35, 1.25, 0.35) * sunColor * through * (0.30 + lit) * 1.9;   // the sun glowing through the leaves
        gl_FragColor = vec4(inMist(c, far), 1.0);${FINISH}}`,
  });
  // [which, x beyond the bank, z, size, turn]. A turn of 0 leans to the right, PI to the left.
  const PALMS = [
    ['leaning', -1.0, -1.5, 1.06, 0.12], ['tall', -3.4, -9, 0.95, 0.4], ['leaning', -0.6, -19, 1.0, -0.25], ['tall', -4.5, -27, 1.1, 0.2], ['young', -1.8, -13, 1.0, 1.0], ['tall', -2.4, -38, 1.0, 0], ['leaning', -0.8, -50, 1.1, 0.3], ['tall', -4, -62, 1.15, 0], ['leaning', -1.2, -76, 1.0, 0.2], ['tall', -3, 12, 1.0, 0.3],
    ['tall', 3.2, -5, 1.0, 2.8], ['leaning', 0.7, -13, 0.98, 3.35], ['tall', 4.6, -22, 1.12, 3.0], ['young', 1.6, -8.5, 1.0, 2.2], ['leaning', 0.8, -33, 1.08, 2.9], ['tall', 2.8, -45, 1.05, 3.1], ['leaning', 1.0, -58, 1.05, 3.3], ['tall', 3.6, -72, 1.2, 3.1], ['leaning', 0.9, -84, 1.0, 3.0], ['tall', 2.6, 10, 1.1, 2.9],
  ];

  // Solid things mirror the sky of the moment. A small addition to three's own material: its full version of this
  // needs about two seconds of preparation on simple graphics cards.
  const solid = (options) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { skyHigh: u.high, skyLow: u.low, skySun: u.sunColor, skySunDir: u.sunDir });
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 skyHigh, skyLow, skySun, skySunDir;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          vec3 mirrored = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
          vec3 seenSky = mix(skyLow * 0.12, mix(skyLow, skyHigh, smoothstep(0.1, 0.7, mirrored.y)), smoothstep(-0.12, 0.18, mirrored.y)) + skySun * pow(max(dot(mirrored, skySunDir), 0.0), 24.0) * 1.6;
          float smooth_ = 1.0 - material.roughness;
          reflectedLight.indirectSpecular += seenSky * (material.specularColor + smooth_ * smooth_ * pow(1.0 - saturate(dot(normal, geometryViewDir)), 5.0)) * (0.35 + 0.65 * smooth_) * vColor.rgb;`);
    };
    return m;
  };

  /* ---------- the houseboat ---------- */
  const boat = new THREE.Group();
  scene.add(boat);
  const cabinLight = new THREE.PointLight('#ff9a45', 9, 9, 1.8);
  cabinLight.position.set(4.6, 2.3, 0);
  boat.add(cabinLight);
  const surface = (name, rough, bump, more) => ({ map: picture(name, { repeat: true }), normalMap: picture(`${name}-bumps`, { colour: false, repeat: true }), normalScale: new THREE.Vector2(bump, bump), roughness: rough, ...more });
  const SURFACES = {
    weave: () => surface('weave', 0.74, 1.15), hull: () => surface('hull', 0.38, 1.1, { color: new THREE.Color(7.5, 6.6, 5.8) }), teak: () => surface('teak', 0.36, 0.7),
    bamboo: () => ({ color: '#b08a55', roughness: 0.48 }), rope: () => ({ color: '#8d7350', roughness: 0.95 }), rubber: () => ({ color: '#1b1b1d', roughness: 0.62 }),
    cloth: () => ({ color: '#e6ddca', roughness: 0.92, side: THREE.DoubleSide, forceSinglePass: true }), brass: () => ({ color: '#dba75a', roughness: 0.26, metalness: 1 }), lamp: () => ({ color: '#ffd9a0', emissive: '#ff9b3f', emissiveIntensity: 5 }),
  };

  /* ---------- the titles, between the river banks and the boat ---------- */
  const pages = titles().map(() => {
    const paper = document.createElement('canvas'), t = new THREE.CanvasTexture(paper);
    t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    return t;
  });
  const empty = new THREE.DataTexture(new Uint8Array([255, 250, 240, 0]), 1, 1);
  empty.colorSpace = THREE.SRGBColorSpace; empty.needsUpdate = true;
  // The words change as if water rises through them: above its surface the old title, below it the new one
  const title = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { from: { value: empty }, to: { value: empty }, turn: { value: 1 }, band: { value: new THREE.Vector2(0.5, 1) }, ripples: { value: ripples }, ...pick('time', 'sunColor') },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D from, to, ripples; uniform float turn, time; uniform vec2 band; uniform vec3 sunColor; varying vec2 at;
      void main() {
        float busy = sin(3.14159 * turn);
        vec2 w = (texture2D(ripples, at * vec2(0.45, 0.80) + time * vec2(0.02, -0.05), 3.5).xy + texture2D(ripples, at * vec2(0.9, 1.5) + time * vec2(-0.03, -0.04), 3.0).xy - 1.0) * 1.7;
        float h = (at.y - band.x) / (band.y - band.x);
        float above = h + w.y * 0.16 * busy - mix(-0.30, 1.30, turn);
        float near = busy * exp(-above * above * 5.0);
        vec2 bent = at + vec2(w.x * 0.045 + sin(above * 30.0 + time * 3.5 + at.x * 5.0) * 0.009, w.y * 0.045) * near;
        vec4 old = texture2D(from, bent + vec2(0.0, 0.02 * busy)), fresh = texture2D(to, bent - vec2(0.0, 0.03 * (1.0 - turn)));
        float dry = smoothstep(-0.035, 0.035, above);
        vec4 c = mix(fresh, old, dry);
        c.a *= mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 0.6, abs(above)), busy);
        c.rgb = mix(c.rgb, sunColor * 1.25, 0.75 * near * smoothstep(0.09, 0.0, abs(above)));   // light on the surface
        gl_FragColor = c;\n#include <colorspace_fragment>\n}`,
  }));
  title.frustumCulled = false; title.renderOrder = 5; title.layers.set(ONLY_SEEN_DIRECTLY);
  scene.add(title);

  // Draws the words exactly where the page has them, so their place and size stay in the page's own styles
  function drawTitles() {
    const box = canvas.getBoundingClientRect(), k = Math.min(window.devicePixelRatio, 1.5, 1800 / box.width);
    let top = 1, bottom = 0;
    titles().forEach((pair, i) => {
      const paper = pages[i].image;
      paper.width = Math.max(2, Math.round(box.width * k)); paper.height = Math.max(2, Math.round(box.height * k));
      const c = paper.getContext('2d', { willReadFrequently: true }); // in normal memory: a busy graphics card can lose it otherwise
      c.scale(k, k); c.fillStyle = '#fffaf0'; c.shadowColor = 'rgb(24 34 36 / 0.38)'; c.shadowBlur = box.height * 0.05 * k; c.textBaseline = 'alphabetic';
      for (const el of pair) {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        c.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
        const text = s.textTransform === 'uppercase' ? el.textContent.toUpperCase() : el.textContent, m = c.measureText(text);
        const line = r.top - box.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2;
        c.fillText(text, r.left - box.left, line + m.fontBoundingBoxAscent);
        top = Math.min(top, (r.top - box.top) / box.height); bottom = Math.max(bottom, (r.bottom - box.top) / box.height);
      }
      pages[i].dispose(); pages[i].needsUpdate = true;
      renderer.initTexture(pages[i]);
    });
    title.material.uniforms.band.value.set(1 - bottom, 1 - top);
  }

  let shown = -1, wanted = 0;
  function changeTitle(dt) {
    const t = title.material.uniforms;
    if (t.turn.value < 1) t.turn.value = Math.min(1, t.turn.value + dt / 1.7);
    else if (wanted !== shown) {
      t.from.value = shown < 0 ? empty : pages[shown];
      t.to.value = pages[wanted]; t.turn.value = 0; shown = wanted;
    }
  }

  /* ---------- loading ---------- */
  const draco = new DRACOLoader(manager).setDecoderPath(DRACO);
  const shapes = new GLTFLoader(manager).setDRACOLoader(draco);
  let gone = false;
  const load = (name) => shapes.loadAsync(`${FOLDER}${name}.glb`);
  Promise.all([load('boat'), load('palms')]).then(([b, p]) => {
    if (gone) return;
    b.scene.traverse((o) => {
      if (!o.isMesh) return;
      const make = SURFACES[o.material.name];
      o.material = solid({ transparent: true, ...(make ? make() : {}) }); // "transparent" only so it is drawn after the title
      o.renderOrder = 6;
    });
    boat.add(b.scene);

    const trunkMap = picture('bark', { repeat: true });
    for (const which of ['leaning', 'tall', 'young']) {
      const list = PALMS.filter((q) => q[0] === which);
      for (const part of ['leaves', 'trunk']) {
        const from = p.scene.getObjectByName(`${which}-${part}`);
        const m = new THREE.InstancedMesh(from.geometry, part === 'leaves' ? palmLeaves(false) : solid({ map: trunkMap, color: new THREE.Color(1.7, 1.6, 1.45), roughness: 0.95 }), list.length);
        list.forEach(([, beyond, z, size, turn], i) => {
          put(m, i, edge(z, Math.sign(beyond)) + beyond, 0.25, z, turn, [size, size, size]);
        });
        m.frustumCulled = false;
        scene.add(m);
      }
    }
  }).catch((e) => !gone && onError(e));
  // Everything is prepared in the background, for the normal view and for the mirrored one, so the page never stalls
  const breath = () => new Promise((done) => setTimeout(done, 30));
  async function prepare() {
    await document.fonts?.ready;
    if (gone) return;
    drawTitles();
    for (const target of [water.getRenderTarget(), null]) {
      await breath();
      if (gone) return;
      renderer.setRenderTarget(target);
      const compiled = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      await compiled;
    }
    const maps = new Set();
    scene.traverse((o) => { for (const v of [o.material?.map, o.material?.normalMap, o.material?.uniforms?.map?.value]) if (v?.isTexture) maps.add(v); });
    for (const map of maps) {
      await breath();
      if (gone) return;
      renderer.initTexture(map);
    }
    loaded = true;
    place(at);
    renderer.render(scene, camera);
    onReady();
  }
  manager.onLoad = () => { if (!gone && boat.children.length > 1) prepare().catch((e) => !gone && onError(e)); };

  /* ---------- every frame ---------- */
  let loaded = false, running = false, sailing = true, frame = 0, target = 0, at = 0, last = 0, wide = 1, quality = Math.min(window.devicePixelRatio, 1.5), slow = 0, counted = 0;
  const ease = (x) => x * x * (3 - 2 * x);
  const between = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    wide = w / h;
    renderer.setPixelRatio(quality);
    renderer.setSize(w, h, false);
    camera.aspect = wide;
    camera.fov = wide > 1 ? 34 : 50;
    camera.updateProjectionMatrix();
    const mirror = Math.min(640, Math.round(w * quality * 0.5));
    water.getRenderTarget().setSize(mirror, Math.round(mirror / wide));
    if (loaded) drawTitles();
  }

  function place(t) {
    const l = Math.min(LIGHT.length - 1.001, Math.max(0, t * LIGHT.length - 0.5)), a = LIGHT[Math.floor(l)], b = LIGHT[Math.floor(l) + 1], q = ease(l % 1);
    const mix = (k) => a[k] + (b[k] - a[k]) * q;
    u.mist.value.lerpColors(a.mist, b.mist, q); u.high.value.lerpColors(a.high, b.high, q); u.low.value.lerpColors(a.low, b.low, q);
    u.sunColor.value.lerpColors(a.sun, b.sun, q); u.air.value.lerpColors(a.air, b.air, q);
    sun.color.copy(u.sunColor.value); scene.fog.color.copy(u.mist.value);
    scene.fog.density = u.density.value = mix('density');
    renderer.toneMappingExposure = mix('exposure');
    fill.intensity = mix('front'); around.intensity = 0.35 + 0.37 * mix('front');
    cabinLight.intensity = mix('lamp');
    const misty = Math.min(1, mix('density') / 0.016);
    for (const m of haze) m.material.uniforms.amount.value = m.userData.amount * misty;
    beams.material.uniforms.amount.value = 0.30 * (1 - Math.abs(t - 0.35) * 1.3);

    const tall = wide < 1;
    const s = Math.min(PLACES.length - 1.001, Math.max(0, t * (PLACES.length - 1))), from = PLACES[Math.floor(s)], to = PLACES[Math.floor(s) + 1], e = ease(s % 1);
    const [across, z0, yaw] = from.map((v, i) => v + (to[i] - v) * e);
    const x = across * (tall ? 0.35 : 1), z = tall ? z0 * 1.12 - 5 : z0;
    boat.position.set(x + Math.sin(u.time.value * 0.21) * 0.25, 0.02 + Math.sin(u.time.value * 0.9) * 0.025, z);
    boat.rotation.set(0, -Math.PI / 2 - yaw, 0, 'YXZ');
    boat.rotation.x = Math.sin(u.time.value * 0.7) * 0.009; boat.rotation.z = Math.sin(u.time.value * 0.55 + 1) * 0.004;
    const hx = -Math.sin(yaw), hz = Math.cos(yaw);
    u.heading.value.set(hx, hz);
    u.boat.value.set(boat.position.x + hx * 9.4, z + hz * 9.4, 0.8);

    camera.position.set(-0.4 + 0.8 * t + Math.sin(u.time.value * 0.17) * 0.12, 1.75 + Math.sin(u.time.value * 0.5) * 0.03, 13.6);
    camera.lookAt(0.1, tall ? 8.6 : 3.35, -30);
    moveBanks();
  }

  function draw(now) {
    frame = running ? requestAnimationFrame(draw) : 0;
    if (!loaded) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
    last = now;
    const step = (target - at) * (1 - Math.exp(-dt * 4));
    at += step;
    if (sailing) u.time.value += dt;
    u.travel.value += (sailing ? CRUISE * dt : 0) + step * 45; // scrolling helps the boat along
    changeTitle(dt);
    place(at);
    renderer.render(scene, camera);
    // Fewer points on slow graphics cards, until it moves smoothly
    counted++;
    if (dt > 0.034) slow++;
    if (counted === 45) {
      if (slow > 22 && quality > 0.65) { quality = Math.max(0.65, quality * 0.8); resize(); }
      counted = slow = 0;
    }
  }

  resize();
  return {
    resize,
    progress(t, number) { target = t; wanted = number; },
    sail(on) { sailing = on; },
    run(on) {
      if (on === running) return;
      running = on; last = performance.now(); counted = slow = 0;
      if (on) frame = requestAnimationFrame(draw); else cancelAnimationFrame(frame);
    },
    /** For the still picture and for tests: jump to a place and draw it. */
    still(t, number = -1, turn = 1) {
      target = at = t; u.time.value = 12 + turn;
      const k = title.material.uniforms;
      title.visible = number >= 0;
      if (number >= 0) { k.from.value = pages[number - 1] || empty; k.to.value = pages[number]; k.turn.value = turn; shown = wanted = number; }
      place(t); renderer.render(scene, camera);
    },
    info: () => ({ quality, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }),
    dispose() {
      gone = true; running = false; cancelAnimationFrame(frame);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose(); } });
      for (const t of [ripples, shoreMap, bankMap, empty, ...pages]) t?.dispose();
      water.dispose(); draco.dispose(); renderer.dispose();
    },
  };
}
