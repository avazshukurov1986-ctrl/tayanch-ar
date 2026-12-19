// "Tayanch" detalining 3D modeli. Birlik: mm. Z o'qi yuqoriga (asos plita z=0 da yotadi).
// O'lchamlar chizma.svg dagi bilan bir xil.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const D = {
  L: 140, W: 70, T: 16,        // asos plita
  R: 26, r: 17, H: 64,         // silindr: tashqi/ichki radius, umumiy balandlik
  holeR: 5, holeX: 56, holeY: 21,
  ribT: 14, ribTopX: 44,       // qovurg'a qalinligi, ustki tekis qismining oxiri
};

const circlePath = (x, y, r) => {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, Math.PI * 2, true);
  return p;
};
const extrude = (shape, depth) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 72 });

// Payvand chokining to'lqinsimon izi (canvas tekstura)
function weldTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#8a8f96';
  g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 4; i++) {
    const x = i * 16;
    const grad = g.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, '#5d6269');
    grad.addColorStop(0.55, '#c9cdd2');
    grad.addColorStop(1, '#6f747b');
    g.strokeStyle = grad;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(x + 4, 0);
    g.quadraticCurveTo(x + 15, 32, x + 4, 64);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function buildPart() {
  const steel = new THREE.MeshStandardMaterial({
    color: 0x5f87b3, metalness: 0.35, roughness: 0.42,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  const edgeMat = new LineMaterial({ color: 0x14202e, linewidth: 1.6 });

  const withEdges = (geom) => {
    const mesh = new THREE.Mesh(geom, steel);
    const eg = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geom, 25));
    mesh.add(new LineSegments2(eg, edgeMat));
    return mesh;
  };

  const root = new THREE.Group();

  // 1) Asos plita: 140x70x16, 4 ta Ø10 teshik va markazda Ø34 teshik
  const plateShape = new THREE.Shape()
    .moveTo(-D.L / 2, -D.W / 2).lineTo(D.L / 2, -D.W / 2)
    .lineTo(D.L / 2, D.W / 2).lineTo(-D.L / 2, D.W / 2).closePath();
  for (const sx of [-1, 1]) for (const sy of [-1, 1])
    plateShape.holes.push(circlePath(sx * D.holeX, sy * D.holeY, D.holeR));
  plateShape.holes.push(circlePath(0, 0, D.r));
  const plate = withEdges(extrude(plateShape, D.T));

  // 2) Silindr (vtulka): Ø52 / Ø34, balandligi 48
  const bossShape = new THREE.Shape();
  bossShape.absarc(0, 0, D.R, 0, Math.PI * 2, false);
  bossShape.holes.push(circlePath(0, 0, D.r));
  const boss = withEdges(extrude(bossShape, D.H - D.T));
  boss.position.z = D.T;

  // 3) Ikki qovurg'a (14 mm), profil XZ tekisligida
  const ribH = D.H - D.T;
  const xIn = 21.5; // silindr devori ichiga kirib turadi
  // ustki tomoni silindr halqasidan 0.4 mm past: halqa ustida ortiqcha chiziq ko'rinmasin
  const ribTop = ribH - 0.4;
  const ribShape = new THREE.Shape()
    .moveTo(xIn, 0).lineTo(D.L / 2, 0).lineTo(D.ribTopX, ribTop).lineTo(xIn, ribTop).closePath();
  const ribGeom = extrude(ribShape, D.ribT).rotateX(Math.PI / 2).translate(0, D.ribT / 2, 0);
  const ribR = withEdges(ribGeom);
  const ribL = withEdges(ribGeom.clone().rotateZ(Math.PI));
  for (const rib of [ribR, ribL]) rib.position.z = D.T;

  const pieces = [plate, boss, ribR, ribL];
  root.add(...pieces);

  // 4) Payvand choklari
  const tex = weldTexture();
  const welds = new THREE.Group();
  const beadR = 1.9, off = 1.5;
  const bead = (curve, length) => {
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, Math.round(length / 3.5)), 1);
    const m = new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.5 });
    welds.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.ceil(length / 1.5), beadR, 10, false), m));
  };
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const xC = Math.sqrt(D.R * D.R - (D.ribT / 2) ** 2); // qovurg'a silindrga tegadigan x
  const yS = D.ribT / 2 + off;
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      // qovurg'a + plita (gorizontal)
      bead(new THREE.LineCurve3(v(sx * (xC + 0.5), sy * yS, D.T + off), v(sx * (D.L / 2 - 1.5), sy * yS, D.T + off)), D.L / 2 - xC);
      // qovurg'a + silindr (vertikal)
      bead(new THREE.LineCurve3(v(sx * (xC + off * 0.8), sy * yS, D.T + 1), v(sx * (xC + off * 0.8), sy * yS, D.H - 1.5)), ribH);
    }
  }
  // silindr + plita (aylana bo'ylab, qovurg'alar oralig'ida)
  const rr = D.R + off;
  const phi = Math.asin((D.ribT / 2 + beadR) / rr);
  for (const a0 of [phi, Math.PI + phi]) {
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const a = a0 + (Math.PI - 2 * phi) * i / 48;
      pts.push(v(rr * Math.cos(a), rr * Math.sin(a), D.T + off));
    }
    bead(new THREE.CatmullRomCurve3(pts), rr * (Math.PI - 2 * phi));
  }
  root.add(welds);

  // Ajratib ko'rsatish (portlatish): t=0 yig'ilgan, t=1 ajratilgan
  const setExplode = (t) => {
    const e = t * t * (3 - 2 * t);
    boss.position.z = D.T + 46 * e;
    ribR.position.set(34 * e, 0, D.T + 20 * e);
    ribL.position.set(-34 * e, 0, D.T + 20 * e);
    welds.visible = welds.userData.on !== false && t < 0.02;
  };
  welds.userData.on = true;

  const setResolution = (w, h) => edgeMat.resolution.set(w, h);

  return { root, welds, pieces, setExplode, setResolution };
}

// Detal ostidagi yumshoq soya
export function buildShadow() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const g = c.getContext('2d');
  // shadowBlur hamma brauzerda ishlaydi (ctx.filter Safari'da yo'q)
  g.shadowColor = 'rgba(15,20,30,0.55)';
  g.shadowBlur = 28;
  g.shadowOffsetX = 2000;
  g.fillRect(70 - 2000, 60, 372, 200);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(D.L * 512 / 372, D.W * 320 / 200),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  m.position.z = 0.2;
  m.renderOrder = -1;
  return m;
}
