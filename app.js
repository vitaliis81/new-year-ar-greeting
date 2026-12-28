import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const canvas = document.querySelector("#scene");
const cameraVideo = document.querySelector("#camera");
const status = document.querySelector("#status");
const intro = document.querySelector("#intro");
const message = document.querySelector("#message");

let renderer, scene, camera, clock, snow, snowVelocities = [];
let animationStarted = false;

function makeTree() {
  const group = new THREE.Group();
  const green = [0x0d684e, 0x0b5946, 0x14765a];
  for (let i = 0; i < 4; i++) {
    const radius = 1.28 - i * 0.23;
    const height = 1.45 - i * 0.12;
    const geo = new THREE.ConeGeometry(radius, height, 9);
    const mat = new THREE.MeshStandardMaterial({ color: green[i % green.length], roughness: .8, metalness: .05 });
    const layer = new THREE.Mesh(geo, mat);
    layer.position.y = 0.65 + i * 0.72;
    group.add(layer);
  }
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.17,.22,.75,10), new THREE.MeshStandardMaterial({color:0x70462c}));
  trunk.position.y = .15; group.add(trunk);

  const ornamentColors = [0xf3cf79, 0xc83e46, 0xe9edf4, 0x75b9d1];
  for (let i = 0; i < 34; i++) {
    const y = .55 + Math.random() * 3.15;
    const maxR = 1.12 * (1 - (y - .55) / 4.0);
    const a = Math.random() * Math.PI * 2;
    const r = maxR * (.78 + Math.random() * .22);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(.055 + Math.random()*.035, 12, 10),
      new THREE.MeshStandardMaterial({color: ornamentColors[i % ornamentColors.length], metalness:.65, roughness:.25, emissive: ornamentColors[i % ornamentColors.length], emissiveIntensity:.12})
    );
    ball.position.set(Math.cos(a)*r, y, Math.sin(a)*r);
    group.add(ball);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.22, 0), new THREE.MeshStandardMaterial({color:0xffdf83, emissive:0xffb52e, emissiveIntensity:1.1, metalness:.8, roughness:.2}));
  star.position.y = 4.05; group.add(star);
  return group;
}

function makeGift(x, z, color, size=0.75) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(size,size*.72,size), new THREE.MeshStandardMaterial({color, metalness:.35, roughness:.32}));
  box.position.y = size*.36; g.add(box);
  const ribbonMat = new THREE.MeshStandardMaterial({color:0xf5d58b, metalness:.7, roughness:.22});
  const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(size*.15,size*.74,size*1.01), ribbonMat);
  ribbon1.position.y = size*.36; g.add(ribbon1);
  const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(size*1.01,size*.74,size*.15), ribbonMat);
  ribbon2.position.y = size*.36; g.add(ribbon2);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(size*1.08,size*.16,size*1.08), new THREE.MeshStandardMaterial({color, metalness:.4, roughness:.28}));
  lid.position.y = size*.78; g.add(lid);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(size*.18,size*.045,8,18), ribbonMat);
  bow.position.y = size*.93; bow.rotation.x = Math.PI/2; g.add(bow);
  g.position.set(x, -.05, z); return g;
}

function initScene() {
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1c35, .055);
  camera = new THREE.PerspectiveCamera(42, innerWidth/innerHeight, .1, 100);
  camera.position.set(0, 3.2, 10.5);
  camera.lookAt(0, 1.6, 0);
  renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  scene.add(new THREE.HemisphereLight(0xc9e4ff, 0x20301f, 2.0));
  const key = new THREE.DirectionalLight(0xffe2a1, 3.1); key.position.set(-3,7,5); scene.add(key);
  const blue = new THREE.PointLight(0x5ca8ff, 28, 16); blue.position.set(3,3,2); scene.add(blue);
  const gold = new THREE.PointLight(0xffc65c, 22, 12); gold.position.set(-3,2,-2); scene.add(gold);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.MeshStandardMaterial({color:0xd9e8f7, roughness:1}));
  ground.rotation.x = -Math.PI/2; ground.position.y = -.28; ground.position.z = -.5; scene.add(ground);
  const tree = makeTree(); tree.position.set(0,-.05,-.3); scene.add(tree);
  const gifts = [
    makeGift(-1.35,-.1,0x9b263b,.78),
    makeGift(1.25,.25,0x173f75,.72),
    makeGift(.55,-1.0,0x8c6a2c,.55)
  ];
  gifts.forEach(g=>scene.add(g));

  const count = 900, positions = new Float32Array(count*3);
  for(let i=0;i<count;i++){
    positions[i*3]=(Math.random()-.5)*13;
    positions[i*3+1]=Math.random()*9-1;
    positions[i*3+2]=(Math.random()-.5)*10-2;
    snowVelocities.push(.35+Math.random()*.8);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.BufferAttribute(positions,3));
  snow = new THREE.Points(geo,new THREE.PointsMaterial({color:0xf3f8ff,size:.035,transparent:true,opacity:.85}));
  scene.add(snow);
  clock = new THREE.Clock();
  window.addEventListener("resize", resize);
  animate(tree, gifts);
}

function resize(){
  if(!renderer) return;
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight);
}
function animate(tree,gifts){
  requestAnimationFrame(()=>animate(tree,gifts));
  const t=clock.getElapsedTime(), dt=Math.min(clock.getDelta(),.04);
  tree.rotation.y=Math.sin(t*.25)*.09;
  tree.position.y=-.05+Math.sin(t*1.1)*.035;
  gifts.forEach((g,i)=>{g.position.y=-.05+Math.sin(t*1.3+i)*.045; g.rotation.y=Math.sin(t*.45+i)*.08;});
  const p=snow.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    let y=p.getY(i)-snowVelocities[i]*dt;
    if(y<-.6){y=8.2;p.setX(i,(Math.random()-.5)*13);p.setZ(i,(Math.random()-.5)*10-2);}
    p.setY(i,y);
  }
  p.needsUpdate=true;
  renderer.render(scene,camera);
}

async function start(withCamera) {
  if(!renderer) initScene();
  if(withCamera){
    if(!navigator.mediaDevices?.getUserMedia){
      status.textContent="Камера недоступна в этом браузере — продолжаем без неё.";
    } else {
      try {
        const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
        cameraVideo.srcObject=stream; cameraVideo.style.display="block";
        status.textContent="Камера включена. Новогодняя сцена готова!";
      } catch(e) {
        status.textContent="Нет доступа к камере — сцена работает без неё.";
      }
    }
  } else status.textContent="Новогодняя сцена готова!";
  intro.classList.add("hidden");
  message.classList.remove("hidden");
  animationStarted=true;
}
document.querySelector("#start").addEventListener("click",()=>start(true));
document.querySelector("#without-camera").addEventListener("click",()=>start(false));
document.querySelector("#replay").addEventListener("click",()=>{
  message.classList.add("hidden"); intro.classList.remove("hidden");
});
