import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const canvas = document.querySelector("#scene");
const cameraVideo = document.querySelector("#camera");
const status = document.querySelector("#status");
const intro = document.querySelector("#intro");
const message = document.querySelector("#message");

let renderer, scene, camera, clock, snow, snowVelocities = [];

function makeTree() {
  const group = new THREE.Group();
  const greens = [0x0d684e, 0x0b5946, 0x14765a];

  for (let i = 0; i < 4; i++) {
    const radius = 1.28 - i * 0.23;
    const height = 1.45 - i * 0.12;
    const layer = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 10),
      new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: .8 })
    );
    layer.position.y = 0.65 + i * 0.72;
    group.add(layer);
  }

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(.17, .22, .75, 10),
    new THREE.MeshStandardMaterial({ color: 0x70462c })
  );
  trunk.position.y = .15;
  group.add(trunk);

  const ornamentColors = [0xf3cf79, 0xc83e46, 0xe9edf4, 0x75b9d1];
  for (let i = 0; i < 42; i++) {
    const y = .55 + Math.random() * 3.15;
    const maxR = 1.12 * (1 - (y - .55) / 4.0);
    const a = Math.random() * Math.PI * 2;
    const r = maxR * (.78 + Math.random() * .22);
    const color = ornamentColors[i % ornamentColors.length];
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(.06 + Math.random() * .025, 14, 12),
      new THREE.MeshStandardMaterial({
        color, metalness: .65, roughness: .23,
        emissive: color, emissiveIntensity: .16
      })
    );
    ball.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    group.add(ball);
  }

  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(.23, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffdf83, emissive: 0xffb52e, emissiveIntensity: 1.3,
      metalness: .8, roughness: .2
    })
  );
  star.position.y = 4.05;
  group.add(star);
  group.userData.star = star;
  return group;
}

function makeGift(x, z, color, size = .75) {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color, metalness: .35, roughness: .32 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(size, size * .72, size), boxMat);
  box.position.y = size * .36;
  g.add(box);

  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf5d58b, metalness: .7, roughness: .22 });
  const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(size * .15, size * .74, size * 1.01), ribbonMat);
  ribbon1.position.y = size * .36;
  g.add(ribbon1);
  const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.01, size * .74, size * .15), ribbonMat);
  ribbon2.position.y = size * .36;
  g.add(ribbon2);

  // The hinge is on the near edge (toward the camera).
  // The lid swings up and backward, away from the viewer and clear of the box.
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, size * .72, size / 2);
  g.add(lidPivot);
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(size * 1.08, size * .16, size * 1.08),
    new THREE.MeshStandardMaterial({ color, metalness: .4, roughness: .28 })
  );
  lid.position.set(0, size * .06, -size / 2);
  lidPivot.add(lid);

  const bow = new THREE.Mesh(new THREE.TorusGeometry(size * .18, size * .045, 8, 18), ribbonMat);
  bow.position.set(0, size * .17, -size / 2);
  bow.rotation.x = Math.PI / 2;
  lidPivot.add(bow);

  g.position.set(x, -.05, z);
  g.userData.lidPivot = lidPivot;
  return g;
}

function initScene() {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1c35, .045);

  camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 100);
  camera.position.set(0, 3.2, 10.5);
  camera.lookAt(0, 1.6, 0);

  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  scene.add(new THREE.HemisphereLight(0xc9e4ff, 0x20301f, 2.0));
  const key = new THREE.DirectionalLight(0xffe2a1, 3.1);
  key.position.set(-3, 7, 5);
  scene.add(key);
  const blue = new THREE.PointLight(0x5ca8ff, 28, 16);
  blue.position.set(3, 3, 2);
  scene.add(blue);
  const gold = new THREE.PointLight(0xffc65c, 22, 12);
  gold.position.set(-3, 2, -2);
  scene.add(gold);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(5, 48),
    new THREE.MeshStandardMaterial({ color: 0xd9e8f7, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -.28, -.5);
  scene.add(ground);

  const tree = makeTree();
  tree.position.set(0, -.05, -.3);
  scene.add(tree);

  const gifts = [
    makeGift(-1.35, -.1, 0x9b263b, .78),
    makeGift(1.25, .25, 0x173f75, .72),
    makeGift(.55, -1.0, 0x8c6a2c, .55)
  ];
  gifts.forEach(g => scene.add(g));

  // Larger, brighter snow particles, distributed across the visible scene.
  const count = 1100;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - .5) * 13;
    positions[i * 3 + 1] = Math.random() * 10 - 1;
    positions[i * 3 + 2] = (Math.random() - .5) * 9 - 1;
    snowVelocities.push(.55 + Math.random() * 1.15);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  snow = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0xffffff, size: .075, sizeAttenuation: true,
      transparent: true, opacity: .98, depthWrite: false
    })
  );
  scene.add(snow);

  clock = new THREE.Clock();
  window.addEventListener("resize", resize);
  animate(tree, gifts);
}

function resize() {
  if (!renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

function animate(tree, gifts) {
  requestAnimationFrame(() => animate(tree, gifts));

  // Get delta exactly once per frame. Calling getElapsedTime() before getDelta()
  // consumed the frame delta and made particle movement almost imperceptible.
  const dt = Math.min(clock.getDelta(), .05);
  const t = clock.elapsedTime;

  tree.rotation.y = Math.sin(t * .25) * .045;
  tree.userData.star.rotation.y = t * .8;
  tree.userData.star.rotation.z = Math.sin(t * 1.7) * .12;

  gifts.forEach((g, i) => {
    g.position.y = -.05 + Math.sin(t * 1.15 + i * 1.7) * .035;
    g.rotation.y = Math.sin(t * .4 + i) * .035;
    // The red present opens clearly toward the back and stays open.
    // Smooth easing avoids a barely noticeable opening at page start.
    const progress = Math.min(1, Math.max(0, t / 2.2));
    const opening = progress * progress * (3 - 2 * progress);
    g.userData.lidPivot.rotation.x = i === 0 ? opening * 1.4 : Math.sin(t * .7 + i) * .025;
  });

  const p = snow.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let y = p.getY(i) - snowVelocities[i] * dt;
    let x = p.getX(i) + Math.sin(t * .5 + i) * .0018;
    if (y < -.7) {
      y = 8.8 + Math.random() * 1.5;
      x = (Math.random() - .5) * 13;
      p.setZ(i, (Math.random() - .5) * 9 - 1);
    }
    p.setX(i, x);
    p.setY(i, y);
  }
  p.needsUpdate = true;

  renderer.render(scene, camera);
}

async function start(withCamera) {
  if (!renderer) initScene();

  if (withCamera) {
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = "Камера недоступна — сцена работает без неё.";
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" }, audio: false
        });
        cameraVideo.srcObject = stream;
        cameraVideo.style.display = "block";
        status.textContent = "Камера включена. Новогодняя сцена готова!";
      } catch (e) {
        status.textContent = "Нет доступа к камере — сцена работает без неё.";
      }
    }
  } else {
    status.textContent = "Новогодняя сцена готова!";
  }

  intro.classList.add("hidden");
  message.classList.remove("hidden");
}

document.querySelector("#start").addEventListener("click", () => start(true));
document.querySelector("#without-camera").addEventListener("click", () => start(false));
document.querySelector("#replay").addEventListener("click", () => {
  message.classList.add("hidden");
  intro.classList.remove("hidden");
});
