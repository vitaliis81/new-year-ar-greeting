import * as THREE from "three";
import { MindARThree } from "mindar-image-three";

const container = document.querySelector("#ar-container");
const intro = document.querySelector("#intro");
const message = document.querySelector("#message");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const replayButton = document.querySelector("#replay");

let mindarThree;
let started = false;
let targetVisible = false;

function makeTree() {
  const group = new THREE.Group();
  const greens = [0x0d684e, 0x0b5946, 0x14765a];
  for (let i = 0; i < 4; i++) {
    const radius = 1.28 - i * 0.23;
    const height = 1.45 - i * 0.12;
    const layer = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 10),
      new THREE.MeshPhongMaterial({ color: greens[i % greens.length], shininess: 18 })
    );
    layer.position.y = 0.65 + i * 0.72;
    group.add(layer);
  }
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(.17, .22, .75, 10),
    new THREE.MeshPhongMaterial({ color: 0x80502f, shininess: 12 })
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
      new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: .12, shininess: 85 })
    );
    ball.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    group.add(ball);
  }
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(.23, 0),
    new THREE.MeshPhongMaterial({ color: 0xffdf83, emissive: 0xffb52e, emissiveIntensity: .8, shininess: 100 })
  );
  star.position.y = 4.05;
  group.add(star);
  group.userData.star = star;
  return group;
}

function makeGift(x, z, color, size = .75) {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshPhongMaterial({ color, shininess: 35 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(size, size * .72, size), boxMat);
  box.position.y = size * .36;
  g.add(box);
  const ribbonMat = new THREE.MeshPhongMaterial({ color: 0xf5d58b, shininess: 100 });
  const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(size * .15, size * .74, size * 1.01), ribbonMat);
  ribbon1.position.y = size * .36;
  g.add(ribbon1);
  const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.01, size * .74, size * .15), ribbonMat);
  ribbon2.position.y = size * .36;
  g.add(ribbon2);

  // Петля расположена на ближнем к зрителю краю; крышка уходит назад.
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, size * .72, size / 2);
  g.add(lidPivot);
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(size * 1.08, size * .16, size * 1.08),
    new THREE.MeshPhongMaterial({ color, shininess: 50 })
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

function buildScene() {
  const { scene, camera, renderer } = mindarThree;
  scene.background = null;
  // Keep the camera feed visible through the WebGL canvas and avoid dark fog.
  scene.fog = null;
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1;

  scene.add(new THREE.AmbientLight(0xffffff, 1.8));
  scene.add(new THREE.HemisphereLight(0xeaf5ff, 0x526044, 2.2));
  const key = new THREE.DirectionalLight(0xffffff, 2.8);
  key.position.set(-3, 7, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9bcaff, 1.4);
  fill.position.set(4, 3, 4);
  scene.add(fill);

  const anchor = mindarThree.addAnchor(0);
  const content = new THREE.Group();
  // The target is 3:2. Scale the original scene to fit inside the printed card.
  content.scale.setScalar(.18);
  // The target lies in the XY plane. Keep local Y upright on the printed card;
  // rotating by 90 degrees would turn the tree sideways/out of the card.
  content.position.set(0, 0, .08);
  anchor.group.add(content);

  const tree = makeTree();
  tree.position.set(0, -.05, -.3);
  content.add(tree);
  const gifts = [
    makeGift(-1.35, -.1, 0x9b263b, .78),
    makeGift(1.25, .25, 0x173f75, .72),
    makeGift(.55, -1.0, 0x8c6a2c, .55)
  ];
  gifts.forEach(g => content.add(g));

  const count = 700;
  const positions = new Float32Array(count * 3);
  const velocities = [];
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - .5) * 13;
    positions[i * 3 + 1] = Math.random() * 10 - 1;
    positions[i * 3 + 2] = (Math.random() - .5) * 9 - 1;
    velocities.push(.55 + Math.random() * 1.15);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: .22, sizeAttenuation: true, transparent: true, opacity: 1, depthWrite: false }));
  content.add(snow);

  const clock = new THREE.Clock();
  let elapsed = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .05);
    elapsed += dt;
    tree.rotation.y = Math.sin(elapsed * .25) * .045;
    tree.userData.star.rotation.y = elapsed * .8;
    tree.userData.star.rotation.z = Math.sin(elapsed * 1.7) * .12;
    gifts.forEach((g, i) => {
      g.position.y = -.05 + Math.sin(elapsed * 1.15 + i * 1.7) * .035;
      g.rotation.y = Math.sin(elapsed * .4 + i) * .035;
      const progress = Math.min(1, Math.max(0, elapsed / 2.2));
      const opening = progress * progress * (3 - 2 * progress);
      g.userData.lidPivot.rotation.x = i === 0 ? opening * 1.4 : Math.sin(elapsed * .7 + i) * .025;
    });
    const p = snow.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - velocities[i] * dt;
      const x = p.getX(i) + Math.sin(elapsed * .5 + i) * .0018;
      if (y < -.7) {
        y = 8.8 + Math.random() * 1.5;
        p.setZ(i, (Math.random() - .5) * 9 - 1);
      }
      p.setX(i, x);
      p.setY(i, y);
    }
    p.needsUpdate = true;
    renderer.render(scene, camera);
  });

  anchor.onTargetFound = () => {
    targetVisible = true;
    status.textContent = "Открытка распознана — поздравление запущено!";
    message.classList.remove("hidden");
  };
  anchor.onTargetLost = () => {
    targetVisible = false;
    status.textContent = "Наведи камеру на открытку, чтобы увидеть поздравление.";
    message.classList.add("hidden");
  };
}

async function startAR() {
  startButton.disabled = true;
  status.textContent = "Запускаем камеру…";
  try {
    if (!mindarThree) {
      mindarThree = new MindARThree({
        container,
        imageTargetSrc: "./targets.mind",
        uiLoading: "no",
        uiScanning: "no",
        uiError: "no"
      });
      buildScene();
    }
    await mindarThree.start();
    started = true;
    intro.classList.add("hidden");
    status.textContent = "Наведи камеру на лицевую сторону открытки.";
  } catch (error) {
    console.error(error);
    status.textContent = "Не удалось запустить AR. Проверь разрешение камеры и подключение к интернету.";
    startButton.disabled = false;
  }
}

startButton.addEventListener("click", startAR);
replayButton.addEventListener("click", () => {
  message.classList.add("hidden");
  status.textContent = "Наведи камеру на открытку.";
  if (!started) intro.classList.remove("hidden");
});
