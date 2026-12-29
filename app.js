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

// Stylised restaurant sushi set on a wooden board (geta), with chopsticks, soy sauce, and nigiri/rolls.
// The image target uses X/Y as its surface and +Z as height above the card.
function makeSushiSet() {
  const sushiSet = new THREE.Group();

  // Materials
  const woodMain = new THREE.MeshBasicMaterial({ color: 0xc68b53, toneMapped: false });
  const woodDark = new THREE.MeshBasicMaterial({ color: 0x8f5b2c, toneMapped: false });
  const woodGrain = new THREE.MeshBasicMaterial({ color: 0xb0753e, toneMapped: false });
  const riceMat = new THREE.MeshBasicMaterial({ color: 0xfbf9f2, toneMapped: false });
  const riceShade = new THREE.MeshBasicMaterial({ color: 0xe6e1d3, toneMapped: false });
  const noriMat = new THREE.MeshBasicMaterial({ color: 0x18261d, toneMapped: false });
  const salmonMat = new THREE.MeshBasicMaterial({ color: 0xf46d43, toneMapped: false });
  const salmonStripe = new THREE.MeshBasicMaterial({ color: 0xffab8c, toneMapped: false });
  const tunaMat = new THREE.MeshBasicMaterial({ color: 0xc92a36, toneMapped: false });
  const avocadoMat = new THREE.MeshBasicMaterial({ color: 0x7cb342, toneMapped: false });
  const avocadoLight = new THREE.MeshBasicMaterial({ color: 0xb2d866, toneMapped: false });
  const tamagoMat = new THREE.MeshBasicMaterial({ color: 0xf6c343, toneMapped: false });
  const ikuraMat = new THREE.MeshBasicMaterial({ color: 0xe8481d, toneMapped: false });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const chopstickMat = new THREE.MeshBasicMaterial({ color: 0x15171c, toneMapped: false });
  const chopstickTipMat = new THREE.MeshBasicMaterial({ color: 0xb88948, toneMapped: false });
  const dishCeramicMat = new THREE.MeshBasicMaterial({ color: 0x222933, toneMapped: false });
  const dishInnerMat = new THREE.MeshBasicMaterial({ color: 0x323b47, toneMapped: false });
  const soySauceMat = new THREE.MeshBasicMaterial({ color: 0x2a0d06, toneMapped: false });
  const wasabiMat = new THREE.MeshBasicMaterial({ color: 0x76a832, toneMapped: false });
  const gingerMat = new THREE.MeshBasicMaterial({ color: 0xf7a89c, toneMapped: false });

  function box(parent, mat, pos, size) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
    mesh.position.set(...pos);
    parent.add(mesh);
    return mesh;
  }

  function ellipsoid(parent, mat, pos, scale, segments = 20) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, segments, Math.max(10, segments - 4)), mat);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }

  // 1. Wooden sushi board (Geta) with two support feet underneath
  box(sushiSet, woodMain, [0, 0.12, 0.22], [1.95, 1.35, 0.11]);
  // Subtle wood grain stripes on the top surface
  for (const offset of [-0.42, -0.14, 0.18, 0.46]) {
    box(sushiSet, woodGrain, [0, 0.12 + offset, 0.277], [1.92, 0.035, 0.006]);
  }
  // Two dark wooden feet under the board
  box(sushiSet, woodDark, [-0.62, 0.12, 0.085], [0.16, 1.25, 0.16]);
  box(sushiSet, woodDark, [0.62, 0.12, 0.085], [0.16, 1.25, 0.16]);

  // Helper: Salmon Nigiri with white marbling stripes
  function addSalmonNigiri(x, y, z, rotZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = rotZ;

    // Rice base
    ellipsoid(g, riceMat, [0, 0, 0.08], [0.16, 0.27, 0.085], 20);
    // Salmon fillet draped over rice
    const fish = ellipsoid(g, salmonMat, [0, 0.01, 0.165], [0.18, 0.31, 0.048], 22);
    fish.rotation.x = 0.05;
    // White fat marbling lines across salmon
    for (const sy of [-0.14, -0.05, 0.04, 0.13]) {
      const stripe = ellipsoid(g, salmonStripe, [0, sy, 0.205], [0.155, 0.014, 0.012], 12);
      stripe.rotation.z = 0.22;
    }
    sushiSet.add(g);
  }

  // Helper: Tuna Nigiri
  function addTunaNigiri(x, y, z, rotZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = rotZ;

    ellipsoid(g, riceMat, [0, 0, 0.08], [0.16, 0.27, 0.085], 20);
    ellipsoid(g, tunaMat, [0, 0.01, 0.165], [0.175, 0.30, 0.046], 22);
    ellipsoid(g, shineMat, [-0.04, 0.05, 0.208], [0.04, 0.09, 0.008], 10);
    sushiSet.add(g);
  }

  // Helper: Avocado & Tamago Nigiri with Nori belt
  function addAvocadoNigiri(x, y, z, rotZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = rotZ;

    ellipsoid(g, riceMat, [0, 0, 0.08], [0.16, 0.27, 0.085], 20);
    // Overlapping avocado slices on top
    const avo1 = ellipsoid(g, avocadoMat, [-0.03, -0.07, 0.16], [0.15, 0.17, 0.038], 18);
    avo1.rotation.y = -0.12;
    const avo2 = ellipsoid(g, avocadoLight, [0.03, 0.08, 0.168], [0.15, 0.17, 0.038], 18);
    avo2.rotation.y = 0.12;
    // Thin black nori strip wrapping the middle
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.19), noriMat);
    belt.position.set(0, 0, 0.105);
    g.add(belt);

    sushiSet.add(g);
  }

  // Helper: Uramaki Roll (Inside-out roll with salmon, avocado & sesame/ikura)
  function addSushiRoll(x, y, z, topType = "salmon_avo") {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Outer rice cylinder (oriented along Z axis)
    const riceGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.18, 24);
    riceGeo.rotateX(Math.PI / 2);
    const rice = new THREE.Mesh(riceGeo, riceMat);
    rice.position.z = 0.09;
    g.add(rice);

    // Inner nori ring
    const noriGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.184, 20);
    noriGeo.rotateX(Math.PI / 2);
    const nori = new THREE.Mesh(noriGeo, noriMat);
    nori.position.z = 0.09;
    g.add(nori);

    // Filling inside the roll: salmon + avocado + tamago
    ellipsoid(g, salmonMat, [-0.035, 0.02, 0.175], [0.055, 0.055, 0.025], 14);
    ellipsoid(g, avocadoMat, [0.04, 0.02, 0.175], [0.05, 0.05, 0.025], 14);
    ellipsoid(g, tamagoMat, [0, -0.045, 0.175], [0.055, 0.04, 0.025], 14);

    if (topType === "ikura") {
      // Red caviar pearls on top
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ellipsoid(g, ikuraMat, [Math.cos(ang) * 0.055, Math.sin(ang) * 0.055, 0.195], [0.032, 0.032, 0.025], 10);
      }
      ellipsoid(g, ikuraMat, [0, 0, 0.205], [0.034, 0.034, 0.025], 10);
    }

    sushiSet.add(g);
  }

  // Place sushi pieces on the board (top surface Z = 0.275)
  const boardTop = 0.275;
  // Back row: Nigiri selection
  addSalmonNigiri(-0.62, 0.42, boardTop, 0.15);
  addSalmonNigiri(-0.20, 0.44, boardTop, 0.05);
  addTunaNigiri(0.22, 0.44, boardTop, -0.05);
  addAvocadoNigiri(0.64, 0.42, boardTop, -0.15);

  // Front row: Rolls + Wasabi & Ginger garnish
  addSushiRoll(-0.56, -0.18, boardTop, "salmon_avo");
  addSushiRoll(-0.16, -0.20, boardTop, "ikura");
  addSushiRoll(0.24, -0.18, boardTop, "salmon_avo");

  // Wasabi mound & pickled ginger petals on the front-right corner of the board
  ellipsoid(sushiSet, wasabiMat, [0.68, -0.12, boardTop + 0.05], [0.09, 0.09, 0.06], 16);
  ellipsoid(sushiSet, gingerMat, [0.58, -0.32, boardTop + 0.03], [0.12, 0.07, 0.025], 14);
  const ginger2 = ellipsoid(sushiSet, gingerMat, [0.66, -0.28, boardTop + 0.04], [0.11, 0.07, 0.025], 14);
  ginger2.rotation.z = 0.5;

  // 2. Ceramic Soy Sauce Dish next to the wooden board (front-left)
  const dishGroup = new THREE.Group();
  dishGroup.position.set(-0.62, -0.92, 0.02);
  sushiSet.add(dishGroup);

  const dishOuterGeo = new THREE.CylinderGeometry(0.32, 0.24, 0.14, 28);
  dishOuterGeo.rotateX(Math.PI / 2);
  const dishOuter = new THREE.Mesh(dishOuterGeo, dishCeramicMat);
  dishOuter.position.z = 0.07;
  dishGroup.add(dishOuter);

  const dishInnerGeo = new THREE.CylinderGeometry(0.27, 0.22, 0.11, 24);
  dishInnerGeo.rotateX(Math.PI / 2);
  const dishInner = new THREE.Mesh(dishInnerGeo, dishInnerMat);
  dishInner.position.z = 0.095;
  dishGroup.add(dishInner);

  // Dark glossy soy sauce pool inside the dish
  const sauceGeo = new THREE.CylinderGeometry(0.255, 0.255, 0.02, 24);
  sauceGeo.rotateX(Math.PI / 2);
  const sauce = new THREE.Mesh(sauceGeo, soySauceMat);
  sauce.position.z = 0.135;
  dishGroup.add(sauce);

  // Subtle highlight on the soy sauce surface
  ellipsoid(dishGroup, shineMat, [-0.08, 0.08, 0.148], [0.06, 0.025, 0.004], 12);

  // 3. Pair of sleek black Japanese chopsticks with wooden tips resting on a ceramic chopstick rest
  const chopstickRest = box(sushiSet, woodDark, [0.42, -0.88, 0.04], [0.12, 0.34, 0.06]);
  chopstickRest.rotation.z = 0.12;

  const chopsticksGroup = new THREE.Group();
  chopsticksGroup.position.set(0.38, -0.90, 0.095);
  chopsticksGroup.rotation.z = 0.12;
  sushiSet.add(chopsticksGroup);

  for (const offsetY of [-0.065, 0.065]) {
    const stick = new THREE.Group();
    stick.position.set(0, offsetY, 0);
    // Slight natural angle between the two chopsticks
    stick.rotation.z = offsetY * 0.35;

    // Tapered black body
    const bodyGeo = new THREE.CylinderGeometry(0.015, 0.028, 1.45, 14);
    bodyGeo.rotateZ(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, chopstickMat);
    stick.add(body);

    // Warm wooden tip on the left end (-X)
    const tipGeo = new THREE.CylinderGeometry(0.011, 0.015, 0.25, 14);
    tipGeo.rotateZ(Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, chopstickTipMat);
    tip.position.x = -0.85;
    stick.add(tip);

    chopsticksGroup.add(stick);
  }

  sushiSet.userData.chopsticks = chopsticksGroup;
  return sushiSet;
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
  // Keep the exact same scale and orientation adjustments as the previous approved scene
  content.rotation.z = -Math.PI;
  content.scale.setScalar(0.207);
  content.position.set(0, 0, 0.073);
  anchor.group.add(content);

  const sushiSet = makeSushiSet();
  sushiSet.position.set(0, 0, 0);
  content.add(sushiSet);

  // Snowflakes falling gently from above around the sushi set
  const flakes = [];
  const snowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    depthTest: true,
    depthWrite: false
  });
  const snowGeo = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 78; i++) {
    const radius = 0.036 + Math.random() * 0.044;
    const flake = new THREE.Mesh(snowGeo, snowMaterial);
    flake.scale.setScalar(radius);

    let x = (Math.random() - 0.5) * 5.0;
    let y = (Math.random() - 0.5) * 5.4;
    if (Math.abs(x) < 0.95 && Math.abs(y) < 1.15) {
      x += (x >= 0 ? 1.05 : -1.05);
    }

    flake.position.set(x, y, 0.35 + Math.random() * 1.9);
    flake.renderOrder = 20;
    content.add(flake);
    flakes.push({ mesh: flake, speed: 0.22 + Math.random() * 0.24, sway: Math.random() * Math.PI * 2, radius });
  }

  const clock = new THREE.Clock();
  let elapsed = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    // Gentle floating motion for the sushi set
    sushiSet.rotation.z = Math.sin(elapsed * 0.6) * 0.015;
    sushiSet.position.z = Math.sin(elapsed * 1.1) * 0.012;

    for (const item of flakes) {
      const p = item.mesh.position;
      p.z -= item.speed * dt;
      p.x += Math.sin(elapsed * 0.8 + item.sway) * 0.0009;
      p.y += Math.cos(elapsed * 0.55 + item.sway) * 0.0007;
      if (p.z < 0.12) {
        p.z = 2.2 + Math.random() * 0.5;
        let nx = (Math.random() - 0.5) * 5.0;
        let ny = (Math.random() - 0.5) * 5.4;
        if (Math.abs(nx) < 0.95 && Math.abs(ny) < 1.15) {
          nx += (nx >= 0 ? 1.05 : -1.05);
        }
        p.x = nx;
        p.y = ny;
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
