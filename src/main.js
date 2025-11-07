import "./style.css";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import gsap from "gsap";

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  25,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById("canvas"),
  antialias: true,
});

// HDRI background
const loader = new RGBELoader();
loader.load(
  "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/moonlit_golf_1k.hdr",
  function (texture) {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
  }
);

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// --- PLANETS SETUP ---
const radius = 1.3;
const segments = 64;
const orbitRadius = 4;

// Planet textures and names
const textures = [
  "./csilla/color.png",
  "./earth/map.jpg",
  "./venus/map.jpg",
  "./volcanic/color.png",
];
const planetNames = ["Earth", "Venus", "Volcanic","Csilla",];
let currentIndex = 0;

const spheres = new THREE.Group();

// Stars background
const starTexture = new THREE.TextureLoader().load("./stars.jpg");
starTexture.colorSpace = THREE.SRGBColorSpace;

const startGeometry = new THREE.SphereGeometry(50, 64, 64);
const starMaterial = new THREE.MeshStandardMaterial({
  map: starTexture,
  side: THREE.BackSide,
});
const starMesh = new THREE.Mesh(startGeometry, starMaterial);
scene.add(starMesh);

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 5, 5);
scene.add(directionalLight);

// Create 4 planets
for (let i = 0; i < textures.length; i++) {
  const textureLoader = new THREE.TextureLoader();
  const texture = textureLoader.load(textures[i]);
  texture.colorSpace = THREE.SRGBColorSpace;

  const geometry = new THREE.SphereGeometry(radius, segments, segments);
  const material = new THREE.MeshStandardMaterial({ map: texture });
  const sphere = new THREE.Mesh(geometry, material);

  const angle = (i / textures.length) * (Math.PI * 2);
  sphere.position.x = Math.cos(angle) * orbitRadius;
  sphere.position.z = Math.sin(angle) * orbitRadius;
  spheres.add(sphere);
}
spheres.rotation.x = 0.15;
spheres.position.y = -0.8;
scene.add(spheres);

camera.position.z = 9;

// --- HERO TEXT ---
const heroText = document.querySelector(".hero-text");
heroText.textContent = planetNames[currentIndex]; // Set initial name

// --- Scroll Rotation with Throttle ---
let lastWheelEventTime = 0;
const throttleDelay = 2000; // 2 seconds

function throttledWheelHandler(event) {
  const currentTime = Date.now();
  if (currentTime - lastWheelEventTime >= throttleDelay) {
    const delta = Math.sign(event.deltaY); // scroll down = +1, up = -1
    currentIndex = (currentIndex + delta + planetNames.length) % planetNames.length;

    // Animate planet rotation
    gsap.to(spheres.rotation, {
      y: `+=${delta * (Math.PI / 2)}`, // rotate 90°
      duration: 1,
      ease: "expo.inOut",
    });

    // Animate hero text
    gsap.to(heroText, {
      opacity: 0,
      y: -30,
      duration: 0.4,
      ease: "power2.inOut",
      onComplete: () => {
        heroText.textContent = planetNames[currentIndex];
        gsap.fromTo(
          heroText,
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }
        );
      },
    });

    lastWheelEventTime = currentTime;
  }
}

window.addEventListener("wheel", throttledWheelHandler);

// Animate Loop
function animate() {
  requestAnimationFrame(animate);

  // Make each planet rotate slowly on its axis
  spheres.children.forEach((sphere) => {
    sphere.rotation.y += 0.001;
  });

  renderer.render(scene, camera);
}
animate();

// Resize Handling
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
