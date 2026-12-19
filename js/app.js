import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildPart, buildShadow, D } from './model.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');

// Chizma varag'i (A4, mm) va unda ustdan ko'rinish markazi — chizma.svg bilan bir xil
const SHEET_W = 297, SHEET_H = 210;
const TOP_VIEW = { x: 108, y: 145 };

const part = buildPart();
const pivot = new THREE.Group();          // foydalanuvchi aylantiradi / kattalashtiradi
pivot.add(part.root, buildShadow());

// ---- holat ----
const state = { spin: false, rotZ: 0, scale: 1, explode: 0, explodeTarget: 0 };

function update(dt) {
  if (state.spin) state.rotZ += dt * 0.6;
  const k = 1 - Math.exp(-dt * 6);
  state.explode += (state.explodeTarget - state.explode) * k;
  if (Math.abs(state.explodeTarget - state.explode) < 0.001) state.explode = state.explodeTarget;
  part.setExplode(state.explode);
  pivot.rotation.z = state.rotZ;
  pivot.scale.setScalar(state.scale);
}

function addLights(scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(-120, -80, 220);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.4));
}

const msg = (text) => { $('msg').textContent = text; $('msg').hidden = !text; };
const showBar = () => { $('start').hidden = true; $('bar').hidden = false; };

// ---- tugmalar ----
const press = (btn, on) => btn.setAttribute('aria-pressed', String(on));
$('bSpin').onclick = (e) => { state.spin = !state.spin; press(e.currentTarget, state.spin); };
$('bExplode').onclick = (e) => {
  state.explodeTarget = state.explodeTarget ? 0 : 1;
  press(e.currentTarget, !!state.explodeTarget);
};
$('bWeld').onclick = (e) => {
  part.welds.userData.on = !part.welds.userData.on;
  press(e.currentTarget, part.welds.userData.on);
};
let resetView = () => {};
$('bReset').onclick = () => {
  Object.assign(state, { spin: false, rotZ: 0, scale: 1, explodeTarget: 0 });
  press($('bSpin'), false); press($('bExplode'), false);
  resetView();
};
$('bBack').onclick = () => location.reload();

// ---- AR rejimida barmoq bilan boshqarish: bitta barmoq aylantiradi, ikkitasi kattalashtiradi ----
function enableTouchGestures() {
  const pts = new Map();
  let pinch = 0;
  stage.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) state.rotZ += (e.clientX - p[0]) * 0.01;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) state.scale = Math.min(3, Math.max(0.4, state.scale * d / pinch));
      pinch = d;
    }
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { pts.delete(e.pointerId); pinch = 0; });
}
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---- 1) AR: kamera + chizmani tanish ----
function cameraError(err) {
  const n = err && err.name;
  if (n === 'NotAllowedError') return "Kameraga ruxsat berilmadi. Manzil satridagi qulf belgisini bosib, kameraga ruxsat bering.";
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Kamera topilmadi.';
  if (n === 'NoCamera') return "Bu brauzer kamerani qo'llamaydi. Havolani Chrome yoki Safari'da oching.";
  return "AR ishga tushmadi. Internetni tekshirib, sahifani Chrome yoki Safari'da qayta oching.";
}

$('go').onclick = async () => {
  const btn = $('go');
  btn.disabled = true; btn.textContent = 'Yuklanmoqda…'; $('err').hidden = true;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw { name: 'NoCamera' };
    // Ruxsatni oldindan so'raymiz — shunda xato sababini aniq ayta olamiz
    const probe = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    probe.getTracks().forEach((t) => t.stop());

    const { MindARThree } = await import('mindar-image-three');
    const mindar = new MindARThree({
      container: stage,
      imageTargetSrc: './targets.mind',
      uiLoading: 'no', uiScanning: 'no', uiError: 'no',
      filterMinCF: 0.001, filterBeta: 0.01,
      missTolerance: 8, warmupTolerance: 3,
    });
    const { renderer, scene, camera } = mindar;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    addLights(scene, renderer);

    // MindAR: rasm kengligi = 1 birlik, markazi (0,0), y yuqoriga, z qog'ozdan tashqariga.
    // Detal 1:1 masshtabda, aynan chizmadagi ustdan ko'rinishning ustida turadi.
    const holder = new THREE.Group();
    holder.scale.setScalar(1 / SHEET_W);
    holder.position.set((TOP_VIEW.x - SHEET_W / 2) / SHEET_W, (SHEET_H / 2 - TOP_VIEW.y) / SHEET_W, 0);
    holder.add(pivot);
    const anchor = mindar.addAnchor(0);
    anchor.group.add(holder);
    anchor.onTargetFound = () => msg('');
    anchor.onTargetLost = () => msg('Kamerani chizmaga qarating');

    await mindar.start();
    showBar();
    enableTouchGestures();
    const fit = () => part.setResolution(stage.clientWidth, stage.clientHeight);
    fit(); addEventListener('resize', fit);
    msg('Kamerani chizmaga qarating');

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => { update(clock.getDelta()); renderer.render(scene, camera); });
  } catch (err) {
    console.error(err);
    btn.disabled = false; btn.textContent = 'Kamerani yoqish';
    $('err').textContent = cameraError(err); $('err').hidden = false;
  }
};

// ---- 2) Kamerasiz 3D ko'rinish ----
$('no').onclick = () => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  stage.append(renderer.domElement);
  const scene = new THREE.Scene();
  addLights(scene, renderer);
  scene.add(pivot);

  const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 120; controls.maxDistance = 900;

  const home = () => {
    const aspect = stage.clientWidth / stage.clientHeight;
    const dist = 330 * Math.max(1, 1.1 / aspect);
    camera.position.set(dist * 0.45, -dist * 0.85, dist * 0.55);
    controls.target.set(0, 0, D.H * 0.4);
    controls.update();
  };
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    part.setResolution(w, h);
  };
  resetView = home;
  addEventListener('resize', fit);
  fit(); home(); showBar();
  msg('');

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    update(clock.getDelta());
    controls.update();
    renderer.render(scene, camera);
  });
};
