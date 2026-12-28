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

// Soft, stylised golden-retriever puppy lying on its belly on the card.
// The image target uses X/Y as its surface and +Z as height above the card.
function makePuppy() {
  const puppy = new THREE.Group();
  const coat = new THREE.MeshBasicMaterial({ color: 0xf2d99c, toneMapped: false });
  const coatLight = new THREE.MeshBasicMaterial({ color: 0xffe9bd, toneMapped: false });
  const coatShade = new THREE.MeshBasicMaterial({ color: 0xd8b878, toneMapped: false });
  const muzzleMat = new THREE.MeshBasicMaterial({ color: 0xffedcf, toneMapped: false });
  const noseMat = new THREE.MeshBasicMaterial({ color: 0x111318, toneMapped: false });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x17130f, toneMapped: false });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x49302a, toneMapped: false });

  function ellipsoid(parent, material, pos, scale, segments = 24) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, segments, Math.max(12, segments - 4)), material);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }

  // Body and chest: low, relaxed pose, aligned along the long axis of the card.
  ellipsoid(puppy, coat, [0, -0.25, 0.37], [0.57, 0.91, 0.34], 32);
  ellipsoid(puppy, coatLight, [0, 0.28, 0.42], [0.49, 0.52, 0.31], 28);
  ellipsoid(puppy, coatShade, [0, -0.48, 0.39], [0.49, 0.54, 0.27], 24);

  // Head, cheeks and muzzle. The face points toward the front edge of the card (+Y).
  ellipsoid(puppy, coat, [0, 0.73, 0.58], [0.52, 0.49, 0.43], 32);
  ellipsoid(puppy, coatLight, [0, 0.91, 0.48], [0.40, 0.34, 0.24], 28);
  ellipsoid(puppy, muzzleMat, [0, 1.08, 0.48], [0.30, 0.25, 0.20], 28);
  ellipsoid(puppy, muzzleMat, [-0.13, 1.12, 0.52], [0.18, 0.16, 0.14], 20);
  ellipsoid(puppy, muzzleMat, [0.13, 1.12, 0.52], [0.18, 0.16, 0.14], 20);
  ellipsoid(puppy, noseMat, [0, 1.285, 0.56], [0.16, 0.12, 0.105], 24);
  ellipsoid(puppy, shineMat, [-0.045, 1.365, 0.605], [0.035, 0.018, 0.018], 12);

  // Eyes with tiny catchlights.
  for (const side of [-1, 1]) {
    ellipsoid(puppy, eyeMat, [side * 0.235, 0.91, 0.82], [0.055, 0.045, 0.055], 18);
    ellipsoid(puppy, shineMat, [side * 0.25, 0.94, 0.858], [0.016, 0.012, 0.016], 10);
  }
  // A subtle curved-looking smile made from a short dark capsule-like line.
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 8, 24, Math.PI), mouthMat);
  smile.position.set(0, 1.06, 0.39);
  smile.rotation.x = Math.PI;
  puppy.add(smile);

  // Soft floppy ears, slightly darker than the coat.
  for (const side of [-1, 1]) {
    const ear = ellipsoid(puppy, coatShade, [side * 0.43, 0.70, 0.48], [0.20, 0.34, 0.13], 24);
    ear.rotation.z = side * -0.34;
    const earInner = ellipsoid(puppy, coat, [side * 0.45, 0.73, 0.585], [0.12, 0.23, 0.035], 20);
    earInner.rotation.z = side * -0.34;
  }

  // Front legs stretched forward with paws resting on the card.
  for (const side of [-1, 1]) {
    const leg = ellipsoid(puppy, coat, [side * 0.31, 0.43, 0.22], [0.17, 0.48, 0.17], 24);
    leg.rotation.z = side * 0.10;
    ellipsoid(puppy, coatLight, [side * 0.34, 0.78, 0.18], [0.19, 0.22, 0.13], 22);
    // Rear legs tucked out to either side.
    const haunch = ellipsoid(puppy, coat, [side * 0.43, -0.72, 0.28], [0.25, 0.37, 0.22], 24);
    haunch.rotation.z = side * 0.42;
    ellipsoid(puppy, coatLight, [side * 0.48, -0.96, 0.17], [0.18, 0.25, 0.13], 20);
  }
  // Tail curled gently to one side behind the puppy.
  const tail = ellipsoid(puppy, coatLight, [0.48, -1.02, 0.42], [0.15, 0.43, 0.14], 22);
  tail.rotation.z = -0.72;
  const tailTip = ellipsoid(puppy, coatLight, [0.68, -1.28, 0.40], [0.16, 0.20, 0.13], 20);

  // Fine tufts along the chest and crown add a soft, fluffy silhouette.
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.075;
    const tuft = ellipsoid(puppy, coatLight, [x, 0.42 - Math.abs(x) * 0.2, 0.68], [0.055, 0.13, 0.08], 14);
    tuft.rotation.z = -x * 0.6;
  }

  puppy.userData.head = puppy.children.find(o => o.position?.y === 0.73);
  return puppy;
}

function buildScene() {
  const { scene, camera, renderer } = mindarThree;
  scene.background = null;
  scene.fog = null;
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const anchor = mindarThree.addAnchor(0);
  const content = new THREE.Group();
  // Rotate the complete composition to compensate for the sideways orientation
  // observed on the printed card. Keep it flat on the image target.
  content.rotation.z = -Math.PI / 2;
  content.scale.setScalar(0.155);
  content.position.set(0, 0, 0.055);
  anchor.group.add(content);

  const puppy = makePuppy();
  puppy.position.set(0, 0, 0);
  content.add(puppy);

  // Large, slow, clearly visible snowflakes falling from above the puppy.
  const flakes = [];
  const snowMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, depthTest: false, depthWrite: false });
  const snowGeo = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 78; i++) {
    const radius = 0.025 + Math.random() * 0.035;
    const flake = new THREE.Mesh(snowGeo, snowMaterial);
    flake.scale.setScalar(radius);
    flake.position.set((Math.random() - 0.5) * 4.7, (Math.random() - 0.5) * 5.2, 0.35 + Math.random() * 1.9);
    flake.renderOrder = 20;
    content.add(flake);
    flakes.push({ mesh: flake, speed: 0.22 + Math.random() * 0.24, sway: Math.random() * Math.PI * 2, radius });
  }

  const clock = new THREE.Clock();
  let elapsed = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    puppy.rotation.z = Math.sin(elapsed * 0.7) * 0.012;
    puppy.position.z = Math.sin(elapsed * 1.1) * 0.012;
    for (const item of flakes) {
      const p = item.mesh.position;
      p.z -= item.speed * dt;
      p.x += Math.sin(elapsed * 0.8 + item.sway) * 0.0009;
      p.y += Math.cos(elapsed * 0.55 + item.sway) * 0.0007;
      if (p.z < 0.12) {
        p.z = 2.2 + Math.random() * 0.5;
        p.x = (Math.random() - 0.5) * 4.7;
        p.y = (Math.random() - 0.5) * 5.2;
      }
    }
    renderer.render(scene, camera);
  });

  const anchorRef = anchor;
  anchorRef.onTargetFound = () => {
    status.textContent = "Открытка распознана — поздравление запущено!";
    message.classList.remove("hidden");
  };
  anchorRef.onTargetLost = () => {
    status.textContent = "Наведи камеру на открытку, чтобы увидеть поздравление.";
    message.classList.add("hidden");
  };
}

async function startAR() {
  startButton.disabled = true;
  status.textContent = "Запускаем камеру…";
  try {
    if (!mindarThree) {
      mindarThree = new MindARThree({ container, imageTargetSrc: "./targets.mind", uiLoading: "no", uiScanning: "no", uiError: "no" });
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
