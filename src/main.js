import './style.scss';
import * as THREE from 'three';
import { OrbitControls } from './utils/OrbitControls.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { pass } from 'three/tsl';
import gsap from "gsap";

const canvas = document.querySelector("#experience-canvas");
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight,
}

const zAxisFans = [];
const yAxisFans = [];
const xAxisFans = [];
const raycasterObjects = [];
let currentIntersects = [];
let currentHoveredObject = null;
let chairTop;

const socialLinks = {
    "Steam": "https://steamcommunity.com/id/2201763",
};

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

// Scene and Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, sizes.width / sizes.height, 0.1, 1000);
camera.position.set(20/1.2, 11/1.2, 13/1.2);

// Renderer
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// Orbit Controls
const controls = new OrbitControls(camera, renderer.domElement);

controls.minDistance = 0;
controls.maxDistance = 35;
controls.minPolarAngle = 0;
controls.maxPolarAngle = Math.PI / 2;
controls.minAzimuthAngle = 0;
controls.maxAzimuthAngle = Math.PI / 2;

controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.target.set(0, 3, 0);
controls.update();

// Loaders
const textureLoader = new THREE.TextureLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("/draco/");
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

// Environment Map
const environmentMap = new THREE.CubeTextureLoader()
    .setPath('textures/environment/')
    .load(['px.webp', 'nx.webp', 'py.webp', 'ny.webp', 'pz.webp', 'nz.webp']);


    renderer.toneMapping = THREE.ACESFilmicToneMapping; // Use ACES Filmic tone mapping
    renderer.toneMappingExposure = 6; // Adjust exposure (lower values make it darker)

const skyboxTexture = new THREE.CubeTextureLoader()
.setPath('textures/skybox/') // Path to your skybox images
.load([
    'px.webp', // Positive X
    'nx.webp', // Negative X
    'py.webp', // Positive Y
    'ny.webp', // Negative Y
    'pz.webp', // Positive Z
    'nz.webp', // Negative Z
]);

// Set the skybox as the scene background
scene.background = skyboxTexture;

// Texture Map
const textureMap = {
    First: { day: "/textures/Texture_Set_One.webp", night: "" },
    Second: { day: "/textures/Texture_Set_Two.webp", night: "" },
    Third: { day: "/textures/Texture_Set_Three.webp", night: "" },
    Fourth: { day: "/textures/TextureSetFourV2.webp", night: "" },
    Alpha: { day: "/textures/Texture_Set_Alpha.webp", night: "" },
};

const loadedTextures = { day: {}, night: {} };

// Load Textures
Object.entries(textureMap).forEach(([key, paths]) => {
    const dayTexture = textureLoader.load(paths.day);
    dayTexture.flipY = false;
    dayTexture.colorSpace = THREE.SRGBColorSpace;
    loadedTextures.day[key] = dayTexture;

    if (paths.night) {
        const nightTexture = textureLoader.load(paths.night);
        nightTexture.flipY = false;
        nightTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTextures.night[key] = nightTexture;
    }
});

// Materials
const glassMaterial = new THREE.MeshPhysicalMaterial({
    transmission: 1,
    opacity: 1,
    metalness: 0,
    roughness: 0,
    ior: 1.5,
    thickness: 0.01,
    specularIntensity: 1,
    envMap: environmentMap,
    envMapIntensity: 1,
    depthWrite: false,
});

const whiteMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

const videoElement = document.createElement("video");
videoElement.src = "/textures/video/Screen.mp4";
videoElement.loop = true;
videoElement.muted = true;
videoElement.playsInline = true;
videoElement.autoplay = true;
videoElement.play();

const videoTexture = new THREE.VideoTexture(videoElement);
videoTexture.colorSpace = THREE.SRGBColorSpace;
videoTexture.flipY = false;

// Mouse Movement
window.addEventListener("mousemove", (e) => {
    //toucheHappened = false;
    pointer.x = (e.clientX / sizes.width) * 2 - 1;
    pointer.y = -(e.clientY / sizes.height) * 2 + 1;
});

window.addEventListener("touchstart", (e) => {
    e.preventDefault();
    pointer.x = (e.touches[0].clientX / sizes.width) * 2 - 1;
    pointer.y = -(e.touches[0].clientY / sizes.height) * 2 + 1;
}, 
{passive: false}
);

window.addEventListener("touchend", (e) => {
    e.preventDefault();
    handleRaycasterInteraction();
}, 
{passive: false}
);

function handleRaycasterInteraction() {
    if (currentIntersects.length > 0) {
        const object = currentIntersects[0].object;

        Object.entries(socialLinks).forEach(([key, url]) => {
            if (object.name.includes(key)) {
                const newWindow = window.open();
                newWindow.opener = null;
                newWindow.location = url;
                newWindow.target = "_blank";
                newWindow.rel = "noopener noreferrer";
            }
        });
    }
};

window.addEventListener("click", handleRaycasterInteraction);

// Load Model
loader.load("/models/Room_Portfolio_Test.glb", (glb) => {
    glb.scene.traverse((child) => {
        if (child.isMesh) {
            if (child.name.includes("Water")) {
                child.material = new THREE.MeshPhysicalMaterial({
                    color: 0x558BC8,
                    transparent: true,
                    opacity: 0.66,
                    depthWrite: false,
                });
            } else if (child.name.includes("Alpha")) {
                // See-through objects: use the Alpha texture for both color and transparency
                child.material = new THREE.MeshBasicMaterial({
                    map: loadedTextures.day.Alpha,
                    alphaMap: loadedTextures.day.Alpha,
                    transparent: true,
                    side: THREE.DoubleSide,
                    depthWrite: false,
                });
            } else if (child.name.includes("Glass")) {
                child.material = glassMaterial;
            } else if (child.name.includes("Bubble")) {
                child.material = whiteMaterial;
            } else if (child.name.includes("Screen")) {
                child.material = new THREE.MeshBasicMaterial({
                    map: videoTexture,
                });
            } else {
                Object.keys(textureMap).forEach((key) => {
                    if (child.name.includes(key)) {
                        const material = new THREE.MeshBasicMaterial({
                            map: loadedTextures.day[key],
                        });
                        child.material = material;

                        // Add fans to appropriate arrays based on their names
                        if (child.name.includes("Cooler")) {
                            if (
                                child.name.includes("Cooler1") ||
                                child.name.includes("Cooler2") ||
                                child.name.includes("Cooler7") ||
                                child.name.includes("Cooler8") ||
                                child.name.includes("Cooler9")
                            ) {
                                zAxisFans.push(child);
                            } else if (
                                child.name.includes("Cooler6") ||
                                child.name.includes("Cooler5") ||
                                child.name.includes("Cooler4")
                            ) {
                                zAxisFans.push(child);
                            } else if (child.name.includes("Cooler3")) {
                                xAxisFans.push(child);
                            }
                        }

                        // Optimize texture filtering
                        if (child.material.map) {
                            child.material.map.minFilter = THREE.LinearFilter;
                        }
                    }
                });
            }

            // Add to raycaster objects
            if (child.name.includes("Hover")) {
                child.userData.initialScale = new THREE.Vector3().copy(child.scale);
                child.userData.initialPosition = new THREE.Vector3().copy(child.position);
                child.userData.initialRotation = new THREE.Euler().copy(child.rotation);
            }
            if (child.name.includes("Raycaster")) {
                raycasterObjects.push(child);
            }
            if (child.name.includes("Chair_Fourth")) {
                chairTop = child;
                child.userData.initialRotation = new THREE.Euler().copy(child.rotation);
            }
        }
    });
    scene.add(glb.scene);
});

// Event Listeners
window.addEventListener("resize", () => {
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;

    // Update Camera
    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();

    // Update Renderer
    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

function playHoverAnimation(object, isHovering) {
    gsap.killTweensOf(object.scale);
    gsap.killTweensOf(object.rotation);
    gsap.killTweensOf(object.position);

    if (isHovering) {
        gsap.to(object.scale, {
            x: object.userData.initialScale.x * 1.4,
            y: object.userData.initialScale.y * 1.4,
            z: object.userData.initialScale.z * 1.4,
            duration: 0.5,
            ease: "bounce.out(1.8)",
        });
        gsap.to(object.position, {
            x: object.userData.initialPosition.x + Math.PI / 8,
            duration: 0.5,
            ease: "bounce.out(1.8)",
        });
    } else {
        gsap.to(object.scale, {
            x: object.userData.initialScale.x,
            y: object.userData.initialScale.y,
            z: object.userData.initialScale.z,
            duration: 0.3,
            ease: "bounce.out(1.8)",
        });
        gsap.to(object.position, {
            x: object.userData.initialPosition.x,
            duration: 0.3,
            ease: "bounce.out(1.8)",
        });
    }
}

const clock = new THREE.Clock();

// Render Loop





const render = (timestamp) => {

  //Update Orbit Controls
  controls.update();

    if (chairTop) {
        const time = timestamp * 0.001;
        const baseAmplitude = Math.PI / 8;
    
        const rotationOffset =
          baseAmplitude *
          Math.sin(time * 0.5) *
          (1 - Math.abs(Math.sin(time * 0.5)) * 0.3);
    
        chairTop.rotation.y = chairTop.userData.initialRotation.y + rotationOffset;
      }
          // Animate Fans
    zAxisFans.forEach((fan) => {
        fan.rotation.z += 0.1;
    });
    yAxisFans.forEach((fan) => {
        fan.rotation.y += 0.1;
    });
    xAxisFans.forEach((fan) => {
        fan.rotation.x += 0.1;
    });


    // Raycaster
    raycaster.setFromCamera(pointer, camera);

    // calculate objects intersecting the picking ray
    currentIntersects = raycaster.intersectObjects(raycasterObjects);


    if (currentIntersects.length > 0) {
      const currentIntersectObject = currentIntersects[0].object;

      if (currentIntersectObject.name.includes("Hover")) {
        if (currentIntersectObject !== currentHoveredObject) {
          if (currentHoveredObject) {
            playHoverAnimation(currentHoveredObject, false);
          }

          playHoverAnimation(currentIntersectObject, true);
          currentHoveredObject = currentIntersectObject;
        }
      }

      if (currentIntersectObject.name.includes("Pointer")) {
        document.body.style.cursor = "pointer";
      } else {
        document.body.style.cursor = "default";
      }
    } else {
      if (currentHoveredObject) {
        playHoverAnimation(currentHoveredObject, false);
        currentHoveredObject = null;
      }
      document.body.style.cursor = "default";
    }

    renderer.render(scene, camera);
    window.requestAnimationFrame(render);

};

render();