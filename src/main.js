import "./style.css";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import gsap from "gsap";

/* -------------------------------
   Scene / Camera / Renderer
---------------------------------*/
const canvas = document.getElementById("canvas");
const scene  = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  25,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/* -------------------------------
   HDRI
---------------------------------*/
new RGBELoader().load(
  "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/moonlit_golf_1k.hdr",
  (texture)=>{
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
  }
);

/* -------------------------------
   Stars BG
---------------------------------*/
const starTex = new THREE.TextureLoader().load("./stars.jpg");
starTex.colorSpace = THREE.SRGBColorSpace;
const starGeo = new THREE.SphereGeometry(50,64,64);
const starMat = new THREE.MeshStandardMaterial({map:starTex, side:THREE.BackSide});
scene.add(new THREE.Mesh(starGeo,starMat));

/* -------------------------------
   Light
---------------------------------*/
scene.add(new THREE.AmbientLight(0xffffff, .5));
const dirLight = new THREE.DirectionalLight(0xffffff,1);
dirLight.position.set(5,5,5);
scene.add(dirLight);

/* -------------------------------
   Planets
---------------------------------*/
const PLANETS = [
  { name:"Venus",    map:"./earth/map.jpg" },
  { name:"Volcanic",    map:"./venus/map.jpg" },
  { name:"Csilla", map:"./volcanic/color.png" },
  { name:"Earth",   map:"./csilla/color.png" },
];

const planetNames = PLANETS.map(p=>p.name);

const radius = 1.3;
const segments = 64;
const orbitRadius = 4;

const spheres = new THREE.Group();
spheres.rotation.x = .15;
spheres.position.y = -.8;
scene.add(spheres);

const loader = new THREE.TextureLoader();
PLANETS.forEach((p,i)=>{
  const tex = loader.load(p.map);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.SphereGeometry(radius,segments,segments);
  const mat = new THREE.MeshStandardMaterial({map:tex});
  const mesh = new THREE.Mesh(geo,mat);
  const angle = (i/PLANETS.length)*Math.PI*2;
  mesh.position.set(Math.cos(angle)*orbitRadius,0,Math.sin(angle)*orbitRadius);
  spheres.add(mesh);
});

/* -------------------------------
   Camera responsive
---------------------------------*/
function applyResponsiveCam(){
  const a = window.innerWidth/window.innerHeight;
  if(a<0.75){ camera.position.set(0,0,10); camera.fov=28; spheres.scale.set(.9,.9,.9); }
  else if(a<1.2){ camera.position.set(0,0,9.5); camera.fov=26; spheres.scale.set(1,1,1); }
  else{ camera.position.set(0,0,9); camera.fov=25; spheres.scale.set(1,1,1); }
  camera.aspect=a; camera.updateProjectionMatrix();
}
applyResponsiveCam();

/* -------------------------------
   Hero UI
---------------------------------*/
const heroText = document.querySelector(".hero-text");
let currentIndex = 0;
heroText.textContent = planetNames[currentIndex];

/* -------------------------------
   Change Logic
---------------------------------*/
let lastTriggerTime = 0;
const throttleDelay = 2000;

function changePlanet(delta){
  const now = Date.now();
  if(now-lastTriggerTime<throttleDelay) return;

  currentIndex = (currentIndex + delta + planetNames.length) % planetNames.length;

  gsap.to(spheres.rotation,{
    y:`+=${delta*(Math.PI/2)}`,
    duration:1,
    ease:"expo.inOut"
  });

  gsap.to(heroText,{
    opacity:0, y:-30, duration:.4, ease:"power2.inOut",
    onComplete:()=>{
      heroText.textContent = planetNames[currentIndex];
      gsap.fromTo(heroText,{opacity:0,y:30},{opacity:1,y:0,duration:.6,ease:"power2.out"});
    }
  });

  lastTriggerTime=now;
}

/* wheel scroll */
window.addEventListener("wheel",(e)=>{
  const dir=Math.sign(e.deltaY);
  if(dir!==0) changePlanet(dir);
},{passive:true});

/* drag deltaY */
let dragStartY=null;
window.addEventListener("pointerdown",(e)=>dragStartY=e.clientY);
window.addEventListener("pointerup",(e)=>{
  if(dragStartY===null) return;
  const diff=e.clientY-dragStartY;
  dragStartY=null;
  if(Math.abs(diff)>40) changePlanet(diff>0?-1:1);
});

/* -------------------------------
   Animate
---------------------------------*/
function animate(){
  spheres.children.forEach(m=>m.rotation.y+=0.001);
  renderer.render(scene,camera);
  requestAnimationFrame(animate);
}
animate();

/* -------------------------------
   Resize
---------------------------------*/
window.addEventListener("resize",()=>{
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  applyResponsiveCam();
});
