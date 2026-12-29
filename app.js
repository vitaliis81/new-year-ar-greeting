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

// Procedural canvas textures for realistic organic materials (wood grain, rice grains, salmon marbling, nori, ceramic)
function createWoodTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#c9935b";
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const wave = Math.sin(y * 0.08) * 8 + Math.cos(y * 0.025) * 14;
    const tone = 185 + Math.sin(y * 0.14 + wave * 0.1) * 18 + (Math.random() - 0.5) * 8;
    ctx.fillStyle = `rgb(${Math.round(tone * 1.06)}, ${Math.round(tone * 0.76)}, ${Math.round(tone * 0.44)})`;
    ctx.fillRect(0, y, 512, 1);
  }

  // Fine organic wood pores
  ctx.fillStyle = "rgba(92, 53, 20, 0.14)";
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 14 + Math.random() * 48;
    ctx.fillRect(x, y, w, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSalmonTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, "#f26438");
  grad.addColorStop(0.5, "#fa7648");
  grad.addColorStop(1, "#e5562b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Diagonal natural fat marbling stripes
  ctx.strokeStyle = "rgba(255, 224, 204, 0.72)";
  ctx.lineWidth = 4.5;
  for (let i = -256; i < 512; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.bezierCurveTo(i + 40, 85, i + 20, 170, i + 70, 256);
    ctx.stroke();
  }

  // Subtle glossy micro-texture
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  for (let i = 0; i < 300; i++) {
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRiceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f4f1e6";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 520; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const angle = Math.random() * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#ebe6d5" : "#fbf9f2";
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(180, 172, 150, 0.35)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createNoriTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#162419";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(38, 62, 42, 0.45)" : "rgba(10, 18, 12, 0.45)";
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAvocadoTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(128, 128, 15, 128, 128, 128);
  grad.addColorStop(0, "#c8e47c");
  grad.addColorStop(0.65, "#8cc34b");
  grad.addColorStop(1, "#4e7c24");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSushiSet() {
  const sushiSet = new THREE.Group();

  const woodTex = createWoodTexture();
  const salmonTex = createSalmonTexture();
  const riceTex = createRiceTexture();
  const noriTex = createNoriTexture();
  const avocadoTex = createAvocadoTexture();

  // Physically shaded materials (MeshStandardMaterial) for realistic highlights, depth and soft shading
  const woodMain = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.58,
    metalness: 0.04
  });
  const woodDark = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x8c582b,
    roughness: 0.65,
    metalness: 0.05
  });
  const riceMat = new THREE.MeshStandardMaterial({
    map: riceTex,
    bumpMap: riceTex,
    bumpScale: 0.015,
    roughness: 0.45,
    metalness: 0.02
  });
  const noriMat = new THREE.MeshStandardMaterial({
    map: noriTex,
    bumpMap: noriTex,
    bumpScale: 0.012,
    roughness: 0.78,
    metalness: 0.02
  });
  const salmonMat = new THREE.MeshStandardMaterial({
    map: salmonTex,
    bumpMap: salmonTex,
    bumpScale: 0.008,
    roughness: 0.22,
    metalness: 0.04
  });
  const tunaMat = new THREE.MeshStandardMaterial({
    color: 0xc22532,
    roughness: 0.24,
    metalness: 0.04
  });
  const avocadoMat = new THREE.MeshStandardMaterial({
    map: avocadoTex,
    roughness: 0.34,
    metalness: 0.02
  });
  const tamagoMat = new THREE.MeshStandardMaterial({
    color: 0xf2be3c,
    roughness: 0.48,
    metalness: 0.02
  });
  const ikuraMat = new THREE.MeshStandardMaterial({
    color: 0xe64517,
    roughness: 0.14,
    metalness: 0.08
  });
  const sesameWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7eed7, roughness: 0.5 });
  const sesameBlackMat = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.5 });
  const chopstickMat = new THREE.MeshStandardMaterial({
    color: 0x181a20,
    roughness: 0.28,
    metalness: 0.12
  });
  const chopstickTipMat = new THREE.MeshStandardMaterial({
    color: 0xc79652,
    roughness: 0.45,
    metalness: 0.05
  });
  const restCeramicMat = new THREE.MeshStandardMaterial({
    color: 0xf2efe9,
    roughness: 0.22,
    metalness: 0.06
  });
  const dishCeramicMat = new THREE.MeshStandardMaterial({
    color: 0x1f252e,
    roughness: 0.25,
    metalness: 0.08
  });
  const soySauceMat = new THREE.MeshStandardMaterial({
    color: 0x260904,
    roughness: 0.08,
    metalness: 0.15
  });
  const wasabiMat = new THREE.MeshStandardMaterial({
    color: 0x76a832,
    roughness: 0.72,
    metalness: 0.01
  });
  const gingerMat = new THREE.MeshStandardMaterial({
    color: 0xf5a396,
    roughness: 0.32,
    metalness: 0.02
  });

  function box(parent, mat, pos, size) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
    mesh.position.set(...pos);
    parent.add(mesh);
    return mesh;
  }

  function ellipsoid(parent, mat, pos, scale, segments = 24) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, segments, Math.max(12, segments - 4)), mat);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }

  // 1. Wooden sushi board (Geta) widened slightly so chopsticks rest right on the board
  const boardY = 0.06;
  const boardTop = 0.275;
  box(sushiSet, woodMain, [0, boardY, 0.22], [2.15, 1.56, 0.11]);
  // Subtle bevelled edge trim
  box(sushiSet, woodDark, [0, boardY, 0.165], [2.11, 1.52, 0.015]);
  // Two dark wooden support feet underneath
  box(sushiSet, woodDark, [-0.68, boardY, 0.085], [0.16, 1.44, 0.16]);
  box(sushiSet, woodDark, [0.68, boardY, 0.085], [0.16, 1.44, 0.16]);

  // Helper: Realistic Salmon Nigiri with textured marbling & slightly curved fish slice
  function addSalmonNigiri(x, y, z, rotZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = rotZ;

    ellipsoid(g, riceMat, [0, 0, 0.078], [0.155, 0.265, 0.082], 24);
    const fish = ellipsoid(g, salmonMat, [0, 0.01, 0.158], [0.175, 0.315, 0.044], 26);
    fish.rotation.x = 0.06;
    sushiSet.add(g);
  }

  // Helper: Tuna Nigiri
  function addTunaNigiri(x, y, z, rotZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = rotZ;

    ellipsoid(g, riceMat, [0, 0, 0.078], [0.155, 0.265, 0.082], 24);
    const fish = ellipsoid(g, tunaMat, [0, 0.01, 0.158], [0.172, 0.305, 0.042], 26);
    fish.rotation.x = 0.06;
    sushiSet.add(g);
  }

  // Helper: Avocado Nigiri with Nori belt
  function addAvocadoNigiri(x, y, z, rotZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = rotZ;

    ellipsoid(g, riceMat, [0, 0, 0.078], [0.155, 0.265, 0.082], 24);
    const avo1 = ellipsoid(g, avocadoMat, [-0.03, -0.07, 0.155], [0.145, 0.175, 0.035], 20);
    avo1.rotation.y = -0.14;
    const avo2 = ellipsoid(g, avocadoMat, [0.03, 0.08, 0.165], [0.145, 0.175, 0.035], 20);
    avo2.rotation.y = 0.14;

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.085, 0.185), noriMat);
    belt.position.set(0, 0, 0.10);
    g.add(belt);

    sushiSet.add(g);
  }

  // Helper: Uramaki Roll with sesame seeds & fillings
  function addSushiRoll(x, y, z, topType = "salmon_avo") {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const riceGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.175, 28);
    riceGeo.rotateX(Math.PI / 2);
    const rice = new THREE.Mesh(riceGeo, riceMat);
    rice.position.z = 0.088;
    g.add(rice);

    const noriGeo = new THREE.CylinderGeometry(0.108, 0.108, 0.179, 24);
    noriGeo.rotateX(Math.PI / 2);
    const nori = new THREE.Mesh(noriGeo, noriMat);
    nori.position.z = 0.088;
    g.add(nori);

    // Filling inside
    ellipsoid(g, salmonMat, [-0.035, 0.02, 0.172], [0.052, 0.052, 0.022], 16);
    ellipsoid(g, avocadoMat, [0.038, 0.02, 0.172], [0.048, 0.048, 0.022], 16);
    ellipsoid(g, tamagoMat, [0, -0.042, 0.172], [0.052, 0.038, 0.022], 16);

    // Sesame seeds dotted around outer rice perimeter
    for (let s = 0; s < 10; s++) {
      const a = (s / 10) * Math.PI * 2 + 0.3;
      const seedMat = s % 2 === 0 ? sesameWhiteMat : sesameBlackMat;
      ellipsoid(g, seedMat, [Math.cos(a) * 0.162, Math.sin(a) * 0.162, 0.06 + (s % 3) * 0.035], [0.012, 0.008, 0.016], 8);
    }

    if (topType === "ikura") {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ellipsoid(g, ikuraMat, [Math.cos(ang) * 0.052, Math.sin(ang) * 0.052, 0.192], [0.031, 0.031, 0.024], 12);
      }
      ellipsoid(g, ikuraMat, [0, 0, 0.202], [0.033, 0.033, 0.024], 12);
    }

    sushiSet.add(g);
  }

  // Place sushi on the upper & middle areas of the wooden board
  addSalmonNigiri(-0.68, 0.46, boardTop, 0.14);
  addSalmonNigiri(-0.23, 0.48, boardTop, 0.04);
  addTunaNigiri(0.23, 0.48, boardTop, -0.04);
  addAvocadoNigiri(0.68, 0.46, boardTop, -0.14);

  addSushiRoll(-0.62, -0.06, boardTop, "salmon_avo");
  addSushiRoll(-0.18, -0.08, boardTop, "ikura");
  addSushiRoll(0.26, -0.06, boardTop, "salmon_avo");

  // Wasabi mound & pickled ginger petals on the middle-right of the board
  ellipsoid(sushiSet, wasabiMat, [0.74, -0.02, boardTop + 0.045], [0.085, 0.085, 0.055], 18);
  const g1 = ellipsoid(sushiSet, gingerMat, [0.64, -0.20, boardTop + 0.025], [0.115, 0.065, 0.022], 16);
  g1.rotation.z = -0.2;
  const g2 = ellipsoid(sushiSet, gingerMat, [0.74, -0.17, boardTop + 0.032], [0.105, 0.065, 0.022], 16);
  g2.rotation.z = 0.45;

  // 2. Black Japanese Chopsticks placed directly ON the wooden board (front edge) so they stand out clearly against the warm wood!
  const restCeramic = box(sushiSet, restCeramicMat, [0.58, -0.50, boardTop + 0.028], [0.09, 0.28, 0.048]);
  restCeramic.rotation.z = 0.06;

  const chopsticksGroup = new THREE.Group();
  chopsticksGroup.position.set(0.02, -0.50, boardTop + 0.072);
  chopsticksGroup.rotation.z = 0.06;
  sushiSet.add(chopsticksGroup);

  for (const offsetY of [-0.058, 0.058]) {
    const stick = new THREE.Group();
    stick.position.set(0, offsetY, 0);
    stick.rotation.z = offsetY * 0.28;

    // Tapered black body resting along the front of the wooden board
    const bodyGeo = new THREE.CylinderGeometry(0.014, 0.026, 1.55, 16);
    bodyGeo.rotateZ(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, chopstickMat);
    stick.add(body);

    // Warm wooden tip on the left end (-X)
    const tipGeo = new THREE.CylinderGeometry(0.010, 0.014, 0.24, 16);
    tipGeo.rotateZ(Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, chopstickTipMat);
    tip.position.x = -0.895;
    stick.add(tip);

    chopsticksGroup.add(stick);
  }

  // 3. Ceramic Soy Sauce Dish placed just in front of the wooden board
  const dishGroup = new THREE.Group();
  dishGroup.position.set(-0.55, -1.06, 0.02);
  sushiSet.add(dishGroup);

  const dishOuterGeo = new THREE.CylinderGeometry(0.31, 0.23, 0.13, 32);
  dishOuterGeo.rotateX(Math.PI / 2);
  const dishOuter = new THREE.Mesh(dishOuterGeo, dishCeramicMat);
  dishOuter.position.z = 0.065;
  dishGroup.add(dishOuter);

  // Glossy dark soy sauce inside the dish
  const sauceGeo = new THREE.CylinderGeometry(0.255, 0.255, 0.02, 28);
  sauceGeo.rotateX(Math.PI / 2);
  const sauce = new THREE.Mesh(sauceGeo, soySauceMat);
  sauce.position.z = 0.125;
  dishGroup.add(sauce);

  return sushiSet;
}

function buildScene() {
  const { scene, camera, renderer } = mindarThree;
  scene.background = null;
  scene.fog = null;
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // Studio lighting for natural highlights on salmon, soy sauce, ceramic and wood grain
  const ambientLight = new THREE.AmbientLight(0xfff8ee, 1.45);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
  keyLight.position.set(1.5, -2.5, 4.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdcebff, 0.75);
  rimLight.position.set(-2.0, 2.5, 2.5);
  scene.add(rimLight);

  const anchor = mindarThree.addAnchor(0);
  const content = new THREE.Group();
  content.rotation.z = -Math.PI;
  content.scale.setScalar(0.207);
  content.position.set(0, 0, 0.073);
  anchor.group.add(content);

  const sushiSet = makeSushiSet();
  sushiSet.position.set(0, 0, 0);
  content.add(sushiSet);

  // Snowflakes reduced by 30% in size compared to previous version (0.036..0.080 -> 0.025..0.056)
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
    const radius = (0.036 + Math.random() * 0.044) * 0.7;
    const flake = new THREE.Mesh(snowGeo, snowMaterial);
    flake.scale.setScalar(radius);

    let x = (Math.random() - 0.5) * 5.0;
    let y = (Math.random() - 0.5) * 5.4;
    if (Math.abs(x) < 1.05 && Math.abs(y) < 1.25) {
      x += (x >= 0 ? 1.15 : -1.15);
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
        if (Math.abs(nx) < 1.05 && Math.abs(ny) < 1.25) {
          nx += (nx >= 0 ? 1.15 : -1.15);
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
