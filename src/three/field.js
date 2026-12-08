// Cánh đồng hoa hồng lúc hoàng hôn (Three.js).
//  - bầu trời: gradient + mặt trời + mây fbm (shader)
//  - cỏ: InstancedMesh, gió trong vertex shader
//  - hoa hồng gần: InstancedMesh từ rose_field.glb (đầu hoa) + thân/lá dựng bằng code, cùng một hàm gió
//  - hoa hồng xa: Points vẽ hình bông hồng nhỏ trong fragment shader (rẻ, DOF làm mờ)
//  - bông chính tiền cảnh: rose_hero.glb
//  - cánh hoa bay, hậu kỳ (lấy nét theo độ sâu, tối viền, hạt), hạ chất lượng từng bậc khi máy chậm
// Cuộn trang: setProgress(0..1) đưa camera tiến sâu vào cánh đồng.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const NOISE = `
uniform sampler2D noiseTex;
float vnoise(vec2 p){ return texture2D(noiseTex, p * 0.00390625).r; }
float fbm(vec2 p){ return vnoise(p) * 0.5 + vnoise(p * 2.07 + 13.1) * 0.3 + vnoise(p * 4.3 + 7.7) * 0.2; }`;
// Gió: cùng một hàm cho cỏ, thân hồng, đầu hồng và điểm hoa xa, nên mọi thứ lay cùng nhịp
const WIND = `
vec2 wind(vec3 root, float t){
  float gust = sin(t * 0.45 + root.x * 0.06 + root.z * 0.04) * 0.5 + 0.5;
  float a = sin(t * 1.6 + root.x * 0.7 + root.z * 0.45) * (0.3 + 0.5 * gust) + 0.55 * gust;
  return vec2(a * 0.11, cos(t * 1.2 + root.z * 0.6) * 0.035);
}`;
const FOG = `vec3 fogMix(vec3 c, float d){ return mix(c, uFog, smoothstep(uFogR.x, uFogR.y, d)); }`;
const PAL = {skyTop: '#7f6aa8', skyMid: '#ee9aa6', skyHor: '#ffd0a4', sun: '#fff1d2', fog: '#f6b9a8',
  grassBase: '#24331e', grassTip: '#a7a052', ground: '#2c2a1c', petalBase: '#3a0410', petalTip: '#d0243c', stem: '#244a22'};
const col = h => new THREE.Color(h);

export async function createField(canvas, {lowEnd = false} = {}) {
  THREE.ColorManagement.enabled = false; // mã hex trong shader hiển thị đúng như chọn
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'});
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  let dprMax = lowEnd ? 1.25 : 1.75, level = 0; // 0 đầy đủ · 1 bỏ hậu kỳ · 2 bớt hoa + DPR thấp
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 600);
  const U = {uTime: {value: 0}, uFog: {value: col(PAL.fog)}, uFogR: {value: new THREE.Vector2(14, 70)}, uPx: {value: 1},
    uSunDir: {value: new THREE.Vector3(0.15, 0.16, -1).normalize()}, noiseTex: {value: noiseTexture()}};

  /* ---------------- bầu trời */
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {...U, top: {value: col(PAL.skyTop)}, mid: {value: col(PAL.skyMid)}, hor: {value: col(PAL.skyHor)}, sun: {value: col(PAL.sun)}},
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }`,
    fragmentShader: `uniform vec3 top, mid, hor, sun, uSunDir; uniform float uTime; varying vec3 vDir; ${NOISE}
    void main(){
      vec3 d = normalize(vDir); float h = d.y;
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.16, h)); c = mix(c, top, smoothstep(0.14, 0.6, h));
      float s = max(dot(d, uSunDir), 0.0);
      c += sun * (pow(s, 600.0) * 2.0 + pow(s, 24.0) * 0.45 + pow(s, 4.0) * 0.15);
      vec2 cp = d.xz / (max(h, 0.0) + 0.12) * 1.5 + vec2(uTime * 0.008, 0.0);
      float cl = smoothstep(0.5, 0.85, fbm(cp * 8.0));
      c = mix(c, mix(vec3(1.0, 0.86, 0.82), sun, pow(s, 3.0)), cl * 0.45 * smoothstep(0.02, 0.25, h));
      // dải núi xa mờ
      float az = atan(d.x, -d.z), m = 0.018 + 0.03 * fbm(vec2(az * 30.0, 3.0));
      c = mix(c, mix(hor, mid, 0.5) * 0.92, smoothstep(m + 0.004, m - 0.004, h) * 0.6);
      gl_FragColor = vec4(c, 1.0);
    }`,
  })));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: {...U, g: {value: col(PAL.ground)}, path: {value: col('#8a6a52')}},
    vertexShader: `varying float vD; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 g, path, uFog; uniform vec2 uFogR; varying float vD; varying vec3 vW; ${FOG} ${NOISE}
    void main(){
      float px = abs(vW.x - sin(vW.z * 0.18) * 0.35) + (fbm(vW.xz * 6.0) - 0.5) * 0.12;
      float onPath = (1.0 - smoothstep(0.22, 0.34, px)) * step(vW.z, 3.5);
      vec3 c = mix(g, path * (0.8 + 0.4 * fbm(vW.xz * 18.0)), onPath);
      gl_FragColor = vec4(fogMix(c, vD), 1.0); }`,
  }));
  scene.add(ground);

  const R = mulberry(7);
  // lối mòn giữa cánh đồng: camera đi trên lối này nên không có bông nào chắn ngay trước ống kính
  const PATH = 0.42, pathX = z => Math.sin(z * 0.18) * 0.35;
  const inField = (z, gap = PATH) => {  // hình nêm theo góc nhìn, chừa lối mòn
    const half = (4 - z) * 0.62 + 2; let x;
    do { x = (R() * 2 - 1) * half; } while (Math.abs(x - pathX(z)) < gap * (z > -25 ? 1 : 0));
    return x;
  };

  /* ---------------- cỏ */
  const GRASS = lowEnd ? 16000 : 36000;
  const bladeGeo = new THREE.PlaneGeometry(1, 1, 1, 3).translate(0, 0.5, 0);
  const grassMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: {...U, base: {value: col(PAL.grassBase)}, tip: {value: col(PAL.grassTip)}},
    vertexShader: `uniform float uTime; varying float vH, vD; ${WIND}
    void main(){
      vec3 p = position; float h = uv.y; p.x *= 1.0 - h * 0.85;
      vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
      vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vec2 wd = wind(root, uTime) * h * h * length(instanceMatrix[1].xyz) * 1.4; w.xz += wd;
      vec4 mv = viewMatrix * w; vD = -mv.z; vH = h; gl_Position = projectionMatrix * mv;
    }`,
    fragmentShader: `uniform vec3 base, tip, uFog; uniform vec2 uFogR; varying float vH, vD; ${FOG}
    void main(){ vec3 c = mix(base, tip, vH * vH); gl_FragColor = vec4(fogMix(c, vD), 1.0); }`,
  });
  const grass = new THREE.InstancedMesh(bladeGeo, grassMat, GRASS);
  grass.frustumCulled = false;
  const dm = new THREE.Object3D();
  for (let i = 0; i < GRASS; i++) {
    const z = 3.5 - 70 * Math.pow(R(), 1.5);
    dm.position.set(inField(z, 0.3), 0, z); dm.rotation.set((R() - .5) * .3, R() * Math.PI, (R() - .5) * .3);
    const far = Math.max(0, -z / 25);
    dm.scale.set((0.012 + R() * 0.014) * (1 + far), 0.25 + R() * 0.4, 1); dm.updateMatrix(); grass.setMatrixAt(i, dm.matrix);
  }
  scene.add(grass);

  /* ---------------- mô hình hoa */
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [fieldGltf, heroGltf] = await Promise.all(['/models/rose_field.glb', '/models/rose_hero.glb'].map(u => loader.loadAsync(u)));
  const meshOf = (g, name) => { let m = null; g.scene.traverse(o => { if (o.isMesh && (o.name === name || o.parent?.name === name)) m = m || o; }); return m; };

  const petalVS = (instanced) => `
    attribute vec2 uv1; uniform float uTime; varying vec2 vUv; varying float vLayer, vD; varying vec3 vPos, vCol; ${WIND}
    void main(){
      vUv = uv; vLayer = uv1.y;
      vec4 w = modelMatrix * ${instanced ? 'instanceMatrix * ' : ''}vec4(position, 1.0);
      ${instanced ? `vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      w.xz += wind(vec3(root.x, 0.0, root.z), uTime) * root.y * root.y * 1.6;` : ''}
      #ifdef USE_INSTANCING_COLOR
        vCol = instanceColor;
      #else
        vCol = vec3(1.0);
      #endif
      vec4 mv = viewMatrix * w; vPos = mv.xyz; vD = -mv.z; gl_Position = projectionMatrix * mv;
    }`;
  // Cánh hồng: gốc cánh đậm, tâm và tầng trong tối (khe sâu giữa các cánh), mép và đầu cánh sáng hơn (cánh mỏng),
  // gân mảnh dọc cánh, và xuyên sáng: khi nắng chiếu vào mặt sau của cánh ta đang nhìn, cánh phát sáng ấm.
  const petalFS = `
    uniform vec3 base, tip, uFog, uSunDir; uniform vec2 uFogR; varying vec2 vUv; varying float vLayer, vD; varying vec3 vPos, vCol; ${FOG}
    void main(){
      float v = vUv.y, e = abs(vUv.x * 2.0 - 1.0), layer = clamp(vLayer, 0.0, 1.0), thin = max(e, v);
      vec3 c = mix(base, tip, smoothstep(0.0, 0.85, v));
      c = mix(c, tip * 1.12 + 0.03, smoothstep(0.55, 1.0, thin) * 0.35);
      c *= mix(0.5, 1.0, smoothstep(0.0, 0.6, layer));
      c *= 1.0 - (1.0 - smoothstep(0.0, 0.25, v)) * 0.35;
      c *= 1.0 - 0.07 * (0.5 + 0.5 * cos(vUv.x * 46.0)) * v;
      c *= vCol;
      vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));              // luôn hướng về camera
      vec3 L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
      float ndl = dot(n, L);
      float dif = 0.5 + 0.5 * max(ndl, 0.0);
      float trans = max(-ndl, 0.0) * (0.4 + 0.6 * thin) * 0.6;
      float rim = pow(1.0 - abs(n.z), 3.0);
      c = c * dif + tip * vCol * trans * vec3(1.15, 0.85, 0.7) + tip * rim * 0.15;
      gl_FragColor = vec4(fogMix(c, vD), 1.0);
    }`;
  const petalMat = (instanced) => new THREE.ShaderMaterial({side: THREE.DoubleSide,
    uniforms: {...U, base: {value: col(PAL.petalBase)}, tip: {value: col(PAL.petalTip)}}, vertexShader: petalVS(instanced), fragmentShader: petalFS});
  const greenMat = (instanced) => new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {...U, g: {value: col(PAL.stem)}},
    vertexShader: `uniform float uTime; varying vec3 vPos; varying float vD; varying float vH; ${WIND}
    void main(){
      vec4 w = modelMatrix * ${instanced ? 'instanceMatrix * ' : ''}vec4(position, 1.0);
      ${instanced ? `vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float hh = w.y;
      w.xz += wind(root, uTime) * hh * hh * 1.6;` : ''}
      vH = w.y; vec4 mv = viewMatrix * w; vPos = mv.xyz; vD = -mv.z; gl_Position = projectionMatrix * mv;
    }`,
    fragmentShader: `uniform vec3 g, uFog, uSunDir; uniform vec2 uFogR; varying vec3 vPos; varying float vD, vH; ${FOG}
    void main(){ vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
      float l = 0.5 + 0.5 * abs(dot(n, normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz)));
      vec3 c = g * l * (0.6 + 0.6 * clamp(vH, 0.0, 1.0)) + vec3(0.25, 0.2, 0.05) * pow(1.0 - abs(n.z), 3.0);
      gl_FragColor = vec4(fogMix(c, vD), 1.0); }`,
  });

  // Lá kép: xanh đậm, gân giữa sáng, xuyên sáng vàng xanh khi ngược nắng
  const leafMat = new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {...U, g: {value: col(PAL.stem)}},
    vertexShader: `uniform float uTime; varying vec3 vPos; varying vec2 vUv; varying float vD; ${WIND}
    void main(){ vUv = uv; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; w.xz += wind(root, uTime) * w.y * w.y * 1.6;
      vec4 mv = viewMatrix * w; vPos = mv.xyz; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 g, uFog, uSunDir; uniform vec2 uFogR; varying vec3 vPos; varying vec2 vUv; varying float vD; ${FOG}
    void main(){ vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos))); float ndl = dot(n, normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz));
      float rib = 1.0 - smoothstep(0.0, 0.12, abs(vUv.x - 0.5));
      vec3 c = g * (1.15 + 0.25 * rib) * (0.55 + 0.45 * max(ndl, 0.0)) + vec3(0.3, 0.35, 0.05) * max(-ndl, 0.0) * 0.45;
      gl_FragColor = vec4(fogMix(c, vD), 1.0); }`,
  });

  /* hoa gần: 4 dáng (nụ, hé, nở, nở bung) trộn ngẫu nhiên; mỗi dáng một InstancedMesh.
     Thân + lá + đài dùng chung chỉ số với đầu hoa để khi hạ chất lượng bớt đúng từng cây. */
  const NEAR = lowEnd ? 900 : 2000;
  const KINDS = [['FieldRose_Bud', 0.16, 0.8, 'FieldRose_BudSepals'], ['FieldRose_Half', 0.26, 0.92, 'FieldRose_Sepals'],
    ['FieldRose_Petals', 0.38, 1, 'FieldRose_Sepals'], ['FieldRose_Full', 0.2, 1.04, 'FieldRose_Sepals']]
    .map(([name, p, k, sep]) => ({src: meshOf(fieldGltf, name), p, k, sep: meshOf(fieldGltf, sep), list: []}))
    .filter(v => v.src);   // mô hình cũ chỉ có FieldRose_Petals: vẫn chạy với một dáng
  const ptot = KINDS.reduce((a, v) => a + v.p, 0);
  const stems = new THREE.InstancedMesh(stemGeometry(), greenMat(true), NEAR);
  const leafSrc = meshOf(fieldGltf, 'FieldRose_Leaves');
  const leaves = leafSrc ? new THREE.InstancedMesh(leafSrc.geometry, leafMat, NEAR) : null;
  const tints = [[1, 1, 1], [1.08, .9, .95], [.85, .8, .85], [1.25, 1.05, 1.15], [1.15, 1.25, 1.3]];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), tmp = new THREE.Color();
  for (let i = 0; i < NEAR; i++) {
    const z = 2.6 - 16 * Math.pow(R(), 1.2), x = inField(z) * 0.95;
    let r = R() * ptot, kind = KINDS[0];
    for (const v of KINDS) { if ((r -= v.p) <= 0) { kind = v; break; } }
    const h = (0.55 + R() * 0.45) * (kind === KINDS[0] && KINDS.length > 1 ? 1.06 : 1), s = (0.085 + R() * 0.035) * kind.k;
    dm.position.set(x, 0, z); dm.rotation.set((R() - .5) * .12, R() * 6.28, (R() - .5) * .12); dm.scale.set(1, h, 1); dm.updateMatrix(); stems.setMatrixAt(i, dm.matrix);
    if (leaves) { dm.position.set(x, h - 0.012, z); dm.rotation.set((R() - .5) * .2, R() * 6.28, (R() - .5) * .2); dm.scale.setScalar(s * 1.05); dm.updateMatrix(); leaves.setMatrixAt(i, dm.matrix); }
    // đầu hoa ngửa về phía người xem; nụ đứng thẳng hơn
    e.set((kind.k < 0.85 ? 0.2 : 0.55) + (R() - .5) * 0.6, (R() - .5) * 0.8, (R() - .5) * 0.5, 'YXZ'); q.setFromEuler(e);
    dm.position.set(x, h, z); dm.quaternion.copy(q); dm.scale.setScalar(s); dm.updateMatrix();
    const t = tints[R() < 0.78 ? (R() < 0.6 ? 0 : 1) : (R() < 0.5 ? 2 : (R() < 0.7 ? 3 : 4))];
    kind.list.push({i, m: dm.matrix.clone(), c: t});
  }
  stems.frustumCulled = false; scene.add(stems);
  if (leaves) { leaves.frustumCulled = false; scene.add(leaves); }
  const roseParts = []; // [{mesh, idx: chỉ số toàn cục của từng instance}]
  const sepalGroups = new Map();
  for (const v of KINDS) {
    const heads = new THREE.InstancedMesh(v.src.geometry, petalMat(true), v.list.length);
    v.list.forEach((it, j) => { heads.setMatrixAt(j, it.m); heads.setColorAt(j, tmp.setRGB(...it.c)); });
    heads.frustumCulled = false; scene.add(heads); roseParts.push({mesh: heads, idx: v.list.map(it => it.i)});
    if (v.sep) { const g = sepalGroups.get(v.sep) || []; g.push(...v.list); sepalGroups.set(v.sep, g); }
  }
  for (const [src, list] of sepalGroups) {   // đài: một InstancedMesh cho mỗi kiểu đài
    list.sort((a, b) => a.i - b.i);
    const m = new THREE.InstancedMesh(src.geometry, greenMat(true), list.length);
    list.forEach((it, j) => m.setMatrixAt(j, it.m));
    m.frustumCulled = false; scene.add(m); roseParts.push({mesh: m, idx: list.map(it => it.i)});
  }
  const thinRoses = keep => { // giữ lại các cây có chỉ số < keep (danh sách đã theo thứ tự chỉ số)
    stems.count = keep; if (leaves) leaves.count = keep;
    for (const p of roseParts) p.mesh.count = p.idx.filter(i => i < keep).length;
  };

  /* hoa xa: điểm vẽ hình bông hồng */
  const FAR = lowEnd ? 5000 : 12000;
  const fp = new Float32Array(FAR * 3), fs = new Float32Array(FAR), fc = new Float32Array(FAR);
  for (let i = 0; i < FAR; i++) { const z = -11 - 70 * Math.pow(R(), 1.25); fp.set([inField(z), 0.45 + R() * 0.5, z], i * 3); fs[i] = 0.1 + R() * 0.06; fc[i] = R(); }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aSize', new THREE.BufferAttribute(fs, 1)); fg.setAttribute('aRnd', new THREE.BufferAttribute(fc, 1));
  const farPts = new THREE.Points(fg, new THREE.ShaderMaterial({
    uniforms: {...U, base: {value: col(PAL.petalBase)}, tip: {value: col(PAL.petalTip)}},
    vertexShader: `attribute float aSize, aRnd; uniform float uTime, uPx; varying float vD, vR; ${WIND}
      void main(){ vec3 p = position; p.xz += wind(p, uTime) * p.y * p.y * 1.6; vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vD = -mv.z; vR = aRnd; gl_PointSize = min(aSize * uPx / vD, 48.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 base, tip, uFog; uniform vec2 uFogR; varying float vD, vR; ${FOG}
      void main(){ vec2 q = gl_PointCoord - 0.5; float r = length(q); if (r > 0.5) discard;
        float sp = 0.5 + 0.5 * sin(atan(q.y, q.x) * 3.0 + r * 28.0 + vR * 6.0);     // vòng xoắn cánh hồng
        vec3 c = mix(base, tip, smoothstep(0.0, 0.5, r) * (0.55 + 0.45 * sp)) * (vR > 0.85 ? vec3(1.25, 1.05, 1.15) : vec3(1.0));
        gl_FragColor = vec4(fogMix(c, vD), 1.0); }`,
  }));
  farPts.frustumCulled = false;
  scene.add(farPts);

  /* bông chính tiền cảnh */
  const hero = heroGltf.scene;
  hero.traverse(o => { if (o.isMesh) { o.material = o.name.includes('Petal') || o.parent?.name?.includes('Petal') ? petalMat(false) : greenMat(false); o.frustumCulled = false; } });
  hero.scale.setScalar(0.19);           // bông chính cao hơn hoa xung quanh, nằm góc phải trên, không bị chữ tiêu đề che
  hero.position.set(0.62, 0.0, 0.62);
  hero.rotation.set(0.5, -0.35, 0);    // cả cành ngả về phía người xem: thấy mặt hoa, không chỉ thấy đài
  scene.add(hero);
  const heroHead = hero.getObjectByName('Head'), headBase = heroHead?.quaternion.clone(), _hp = new THREE.Vector3(0.62, 0.7, 0.55);

  /* cánh hoa bay */
  const PET = lowEnd ? 70 : 160;
  const pp = new Float32Array(PET * 3), pr = new Float32Array(PET);
  for (let i = 0; i < PET; i++) { pp.set([(R() - .5) * 10, R() * 3, 2 - R() * 16], i * 3); pr[i] = R(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aRnd', new THREE.BufferAttribute(pr, 1));
  const petals = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: {...U, tip: {value: col(PAL.petalTip)}},
    vertexShader: `attribute float aRnd; uniform float uTime, uPx; varying float vR, vD;
      void main(){ vec3 p = position; float t = uTime * (0.25 + aRnd * 0.25);
        p.x = mod(p.x + t * 1.4 + 5.0, 10.0) - 5.0; p.y = mod(p.y - t * 0.25 + 3.0, 3.2) + 0.15 + sin(uTime + aRnd * 9.0) * 0.08;
        p.z += sin(uTime * 0.7 + aRnd * 6.0) * 0.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vD = -mv.z; vR = aRnd + uTime * (aRnd - 0.5) * 0.8;
        gl_PointSize = min((0.035 + aRnd * 0.02) * uPx / vD, 90.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tip, uFog; uniform vec2 uFogR; varying float vR, vD; ${FOG}
      void main(){ vec2 q = gl_PointCoord - 0.5; float a = vR * 6.28; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
        q.x *= 1.7; if (length(q + vec2(0.0, 0.12 * sign(q.y))) > 0.42) discard;               // hình giọt / cánh hoa
        gl_FragColor = vec4(fogMix(tip * (0.8 + 0.4 * fract(vR * 3.1)), vD * 0.7), 1.0); }`,
  }));
  petals.frustumCulled = false;
  scene.add(petals);

  /* ---------------- hậu kỳ */
  const post = makePost(renderer, camera);

  /* ---------------- camera theo cuộn + chuột */
  let progress = 0, mx = 0, my = 0, sx = 0, sy = 0, sp = 0;
  // đi dọc lối mòn: thấp ngang tầm hoa lúc đầu, cao dần lên khi tiến vào giữa cánh đồng
  const camPath = t => { const z = 2.3 - t * 8; return new THREE.Vector3(Math.sin(z * 0.18) * 0.35, 0.82 + t * 0.6, z); };
  const look = new THREE.Vector3();
  const onMove = e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', onMove, {passive: true});

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, dprMax);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 0.8 ? 58 : 42; camera.updateProjectionMatrix();
    U.uPx.value = h * dpr / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    if (level < 1) post.setSize(w, h, dpr);
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas);

  // tự hạ chất lượng: đo fps 2 giây sau khi bắt đầu chạy
  let running = false, raf = 0, probeT = 0, probeN = 0, probing = !location.search.includes('debug3d'), onLevel = null; // ?debug3d: không tự hạ chất lượng
  const clock = new THREE.Clock();
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    U.uTime.value += dt;
    sx += (mx - sx) * 0.04; sy += (my - sy) * 0.04; sp += (progress - sp) * 0.08;
    const p = camPath(sp);
    camera.position.set(p.x + sx * 0.12, p.y - sy * 0.05, p.z);
    look.set(p.x * 0.6 + sx * 0.25, p.y + (camera.aspect < 0.8 ? -0.55 : 0.05) - sp * 0.25, p.z - 6); // màn dọc: nhìn thấp hơn để thấy nhiều hoa
    camera.lookAt(look);
    if (heroHead) { e.set(Math.sin(U.uTime.value * 0.9) * 0.05, 0, Math.sin(U.uTime.value * 0.7) * 0.06); heroHead.quaternion.copy(headBase).multiply(q.setFromEuler(e)); }
    // lấy nét: bông chính lúc đầu, sau đó giữa cánh đồng
    if (heroHead) heroHead.getWorldPosition(_hp);
    const focus = THREE.MathUtils.lerp(camera.position.distanceTo(_hp), 4.5, THREE.MathUtils.smoothstep(sp, 0.04, 0.3));
    if (level < 1) post.render(scene, camera, focus); else renderer.render(scene, camera);
    if (probing) {
      if (!probeT) { probeT = t + 600; probeN = 0; } else if (t > probeT) {
        probeN++;
        if (t - probeT > 2000) {
          const fps = probeN * 1000 / (t - probeT); probing = false;
          if (fps < 28 && level < 3) degrade(fps);
        }
      }
    }
  }
  function degrade(fps) {
    level++;
    if (level === 2) { dprMax = 1; thinRoses(Math.floor(NEAR / 2)); grass.count = Math.floor(GRASS / 2); }
    resize();
    console.info(`[cánh đồng] ${fps.toFixed(1)} fps → bậc ${level}`);
    if (level >= 3) { stop(); onLevel?.('static'); return; }
    probing = true; probeT = 0;
  }
  function start() { if (running) return; running = true; clock.getDelta(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  resize();
  renderer.compile(scene, camera);
  if (location.search.includes('debug3d')) window.__field = {scene, camera, hero, THREE};
  return {
    start, stop,
    setProgress(t) { progress = t; },
    onStatic(f) { onLevel = f; },
    dispose() {
      stop(); ro.disconnect(); removeEventListener('pointermove', onMove);
      scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); });
      post.dispose(); U.noiseTex.value.dispose(); renderer.dispose();
    },
  };
}

function stemGeometry() {
  // thân cao 1 (nhân theo chiều cao từng cây) + hai lá
  const g = new THREE.CylinderGeometry(0.005, 0.007, 1, 5, 4).translate(0, 0.5, 0);
  const leaf = new THREE.PlaneGeometry(0.07, 0.035, 2, 1);
  const pos = leaf.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setY(i, pos.getY(i) * (1 - Math.abs(x) / 0.04)); }
  const l1 = leaf.clone().rotateZ(-0.5).translate(0.03, 0.45, 0), l2 = leaf.clone().rotateZ(0.6).rotateY(2.2).translate(-0.02, 0.62, 0.02);
  return mergeGeos([g, l1, l2]);
}
function mergeGeos(list) {
  const pos = [], idx = []; let off = 0;
  for (const g of list) {
    const p = g.attributes.position, ix = g.index;
    for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
    for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + off);
    off += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setIndex(idx);
  return out;
}
function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4); let x = 2463534242;
  for (let i = 0; i < n * n; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const v = (x >>> 0) % 256; d.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Hậu kỳ: render target MSAA có mipmap + depth → một pass: lấy nét theo độ sâu (mờ bằng mip), làm nét vùng nét, tối viền, hạt
function makePost(renderer, camera) {
  let rt = null;
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {tColor: {value: null}, tDepth: {value: null}, res: {value: new THREE.Vector2()}, near: {value: camera.near}, far: {value: camera.far}, focus: {value: 2}, seed: {value: 0}},
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D tColor, tDepth; uniform vec2 res; uniform float near, far, focus, seed; varying vec2 vUv;
    float linZ(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 blur(vec2 uv, float lod){ vec2 o = exp2(lod) * 0.75 / res;
      return 0.25 * (textureLod(tColor, uv + o, lod).rgb + textureLod(tColor, uv - o, lod).rgb + textureLod(tColor, uv + vec2(o.x, -o.y), lod).rgb + textureLod(tColor, uv + vec2(-o.x, o.y), lod).rgb); }
    void main(){
      float z = linZ(texture2D(tDepth, vUv).x), rel = (z - focus) / focus;
      float coc = rel < 0.0 ? clamp((-rel - 0.12) * 2.4, 0.0, 1.0) : clamp((rel - 0.25) * 0.55, 0.0, 1.0);
      vec3 c0 = textureLod(tColor, vUv, 0.0).rgb, c = coc > 0.02 ? mix(c0, blur(vUv, coc * 3.2), smoothstep(0.0, 0.3, coc)) : c0;
      vec2 v = (vUv - 0.5) * vec2(res.x / res.y, 1.0);
      c *= mix(1.0, 0.72, smoothstep(0.4, 1.2, length(v)));
      c = mix(c, c * vec3(1.05, 0.98, 0.94), 0.5);                       // ấm lên chút như phim
      c += (hash(gl_FragCoord.xy + seed) - 0.5) * 0.02;
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const ps = new THREE.Scene(), pc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); ps.add(quad);
  let seed = 0;
  return {
    setSize(w, h, dpr) {
      const W = Math.round(w * dpr), H = Math.round(h * dpr), samples = dpr >= 1.5 ? 2 : 4;
      if (rt && rt.samples !== samples) { rt.dispose(); rt = null; }
      if (!rt) {
        rt = new THREE.WebGLRenderTarget(1, 1, {samples, depthTexture: new THREE.DepthTexture(1, 1), minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true});
        rt.texture.colorSpace = THREE.SRGBColorSpace;
        mat.uniforms.tColor.value = rt.texture; mat.uniforms.tDepth.value = rt.depthTexture;
      }
      rt.setSize(W, H); mat.uniforms.res.value.set(W, H);
    },
    render(scene, camera, focus) {
      mat.uniforms.focus.value = focus; mat.uniforms.seed.value = (seed = (seed + 1) % 97) * 7.3;
      renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(ps, pc);
    },
    dispose() { rt?.dispose(); mat.dispose(); quad.geometry.dispose(); },
  };
}
