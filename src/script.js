import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

/**
 * Base
 */
// Canvas
const canvas = document.querySelector("canvas.webgl");

// Scene
const scene = new THREE.Scene();

/**
 * Loaders
 */
// Texture loader
const textureLoader = new THREE.TextureLoader();

// Draco loader
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("draco/");

// GLTF loader
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

/**
 * Textures
 */
const bakedTexture = textureLoader.load("demo.jpg");
bakedTexture.flipY = false;
bakedTexture.colorSpace = THREE.SRGBColorSpace;

/**
 * Materials
 */
const bakedMaterial = new THREE.MeshBasicMaterial({
  map: bakedTexture,
  side: THREE.DoubleSide,
});

/**
 * Model
 */
const doorMeshes = [];
gltfLoader.load("demo.glb", (gltf) => {
  gltf.scene.traverse((child) => {
    if (child.isMesh) {
      child.material = bakedMaterial;

      if (child.name.startsWith("door")) {
        doorMeshes.push(child);
        console.log("Found door:", child.name); // Debug: log door names
      }
    }
  });

  scene.add(gltf.scene);
});

/**
 * Sizes
 */
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

window.addEventListener("resize", () => {
  // Update sizes
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  // Update camera
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  // Update renderer
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(
  55,
  sizes.width / sizes.height,
  0.1,
  100
);
camera.position.y = 1;
camera.position.z = 5;
scene.add(camera);

// Controls
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, camera.position.y, 0);
// Disable zoom on scroll wheel to allow page scrolling
controls.enableZoom = false;
// Disable pan to prevent interference with scrolling
controls.enablePan = false;
// Only allow rotation on left mouse button drag
controls.mouseButtons = {
  LEFT: THREE.MOUSE.ROTATE,
  MIDDLE: THREE.MOUSE.DOLLY, // Disabled since zoom is off
  RIGHT: THREE.MOUSE.PAN, // Disabled since pan is off
};

/**
 * Scroll Animation
 */
// Total number of scroll steps
const totalSteps = 5;

// Define camera keyframes: { step: { position: [x, y, z], lookAt: [x, y, z] } }
const cameraKeyframes = {
  0: {
    position: [camera.position.x, camera.position.y, camera.position.z],
    lookAt: [0, 1, 0], // Initial look-at (matches controls target)
  },
  0.5: {
    position: [0, 1, 2],
    lookAt: [-2, 1, 2],
  },
  1: {
    position: [-0.5, 1, 2],
    lookAt: [-2, 0.5, 2],
  },
  1.25: {
    position: [-0.5, 1, 2],
    lookAt: [-2, 0.5, 2],
  },
  1.5: {
    position: [0, 1, 2],
    lookAt: [0, 1, 0],
  },
  1.75: {
    position: [0, 1, 2],
    lookAt: [2, 1, 2],
  },
  2: {
    position: [0.5, 1, 2],
    lookAt: [2, 0.5, 2],
  },
  2.25: {
    position: [0.5, 1, 2],
    lookAt: [2, 0.5, 2],
  },
  2.5: {
    position: [0, 1, 2.5],
    lookAt: [0, 1, 0],
  },
  2.75: {
    position: [0, 1, 0],
    lookAt: [-2, 1, 0],
  },
  3: {
    position: [-0.5, 1, 0],
    lookAt: [-2, 0.5, 0],
  },
  3.25: {
    position: [-0.5, 1, 0],
    lookAt: [-2, 0.5, 0],
  },
  3.5: {
    position: [0, 1, 0],
    lookAt: [0, 1, -2],
  },
  3.75: {
    position: [0, 1, 0],
    lookAt: [2, 1, 0],
  },
  4: {
    position: [0.5, 1, 0],
    lookAt: [2, 0.5, 0],
  },
  4.25: {
    position: [0.5, 1, 0],
    lookAt: [2, 0.5, 0],
  },
  4.5: {
    position: [0, 1, 0],
    lookAt: [0, 1, -2],
  },
  5: {
    position: [0, 1, -1],
    lookAt: null,
  },
};

// Store current scroll step (can be decimal like 0.5)
let currentStep = 0;

// Smooth step value for interpolation
let targetStep = 0;

// Calculate which step we're on based on scroll
const calculateScrollStep = () => {
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const documentHeight =
    document.documentElement.scrollHeight - window.innerHeight;

  if (documentHeight <= 0) {
    targetStep = 0;
    return;
  }

  // Calculate raw progress (0 to 1)
  const rawProgress = scrollTop / documentHeight;

  // Convert to step (0 to totalSteps, can be decimal)
  targetStep = rawProgress * totalSteps;
  targetStep = Math.max(0, Math.min(totalSteps, targetStep)); // Clamp between 0 and totalSteps
};

// Get the most recent non-null lookAt value from keyframes
const getLookAtValue = (step) => {
  const keys = Object.keys(cameraKeyframes)
    .map(Number)
    .sort((a, b) => a - b);

  // Find the most recent keyframe with a non-null lookAt
  for (let i = keys.length - 1; i >= 0; i--) {
    if (keys[i] <= step && cameraKeyframes[keys[i]].lookAt !== null) {
      return cameraKeyframes[keys[i]].lookAt;
    }
  }

  // Fallback to first keyframe's lookAt
  return cameraKeyframes[keys[0]].lookAt;
};

// Get the two keyframes to interpolate between
const getKeyframes = (step) => {
  const keys = Object.keys(cameraKeyframes)
    .map(Number)
    .sort((a, b) => a - b);

  // Find the keyframes to interpolate between
  let prevKey = keys[0];
  let nextKey = keys[keys.length - 1];

  for (let i = 0; i < keys.length - 1; i++) {
    if (step >= keys[i] && step <= keys[i + 1]) {
      prevKey = keys[i];
      nextKey = keys[i + 1];
      break;
    }
  }

  return {
    prev: cameraKeyframes[prevKey],
    next: cameraKeyframes[nextKey],
    prevKey,
    nextKey,
  };
};

// Update camera position and rotation based on scroll step
const updateCameraOnScroll = () => {
  // Smooth interpolation between steps
  currentStep += (targetStep - currentStep) * 0.1;

  // Get keyframes to interpolate between
  const { prev, next, prevKey, nextKey } = getKeyframes(currentStep);

  // Calculate interpolation factor (0 to 1)
  let t = 0;
  if (nextKey !== prevKey) {
    t = (currentStep - prevKey) / (nextKey - prevKey);
  }
  t = Math.max(0, Math.min(1, t)); // Clamp between 0 and 1

  // Interpolate camera position
  camera.position.x =
    prev.position[0] + (next.position[0] - prev.position[0]) * t;
  camera.position.y =
    prev.position[1] + (next.position[1] - prev.position[1]) * t;
  camera.position.z =
    prev.position[2] + (next.position[2] - prev.position[2]) * t;

  // Interpolate look-at target
  let lookAtX, lookAtY, lookAtZ;

  // Get actual lookAt values (find most recent non-null if current is null)
  const prevLookAt =
    prev.lookAt !== null ? prev.lookAt : getLookAtValue(prevKey);
  const nextLookAt =
    next.lookAt !== null ? next.lookAt : getLookAtValue(nextKey);

  lookAtX = prevLookAt[0] + (nextLookAt[0] - prevLookAt[0]) * t;
  lookAtY = prevLookAt[1] + (nextLookAt[1] - prevLookAt[1]) * t;
  lookAtZ = prevLookAt[2] + (nextLookAt[2] - prevLookAt[2]) * t;

  // Make camera look at the target
  camera.lookAt(lookAtX, lookAtY, lookAtZ);

  // Update controls target to match look-at
  controls.target.set(lookAtX, lookAtY, lookAtZ);
};

// Scroll event listener
window.addEventListener("scroll", () => {
  calculateScrollStep();
  hideScrollInstruction();
});

// Ensure wheel events allow page scrolling
// OrbitControls with enableZoom=false should already allow this, but we make sure
canvas.style.touchAction = "pan-y"; // Allow vertical scrolling on touch devices

// Prevent browser from restoring scroll position on reload
if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

// Scroll Instruction Popup
const scrollInstruction = document.getElementById("scrollInstruction");
let hasScrolled = false;

// Show scroll instruction on page load
const showScrollInstruction = () => {
  if (scrollInstruction) {
    scrollInstruction.classList.remove("hide");
  }
};

// Hide scroll instruction when user starts scrolling
const hideScrollInstruction = () => {
  if (scrollInstruction && !hasScrolled) {
    hasScrolled = true;
    scrollInstruction.classList.add("hide");
    // Remove element from DOM after animation
    setTimeout(() => {
      if (scrollInstruction) {
        scrollInstruction.style.display = "none";
      }
    }, 500);
  }
};

// Reset scroll position on page load/reload
const resetScroll = () => {
  window.scrollTo(0, 0);
  targetStep = 0;
  currentStep = 0;
  hasScrolled = false;
  calculateScrollStep();
  // Show instruction after a short delay
  setTimeout(showScrollInstruction, 500);
};

// Reset immediately if page is already loaded
if (document.readyState === "complete") {
  resetScroll();
} else {
  // Reset when page finishes loading
  window.addEventListener("load", resetScroll);
  // Also reset on DOMContentLoaded as a fallback
  document.addEventListener("DOMContentLoaded", resetScroll);
}

// Define keyframes where doors can be clicked
// You can specify multiple keyframes as an array of numbers
// The door will be clickable when the current step is close to any of these keyframes
const doorClickableKeyframes = {
  door1: [0.75, 1, 1.25],
  door2: [1.75, 2, 2.25],
  door3: [2.75, 3, 3.25],
  door4: [3.75, 4, 4.25],
};

/**
 * Door Content Configuration
 * Custom content for each door
 */
const doorContent = {
  door1: {
    title: "Door 1",
    text: "Welcome to the first door! This is a special entrance that leads to an amazing journey. Explore the mysteries that await behind this door.",
  },
  door2: {
    title: "Door 2",
    text: "You've discovered the second door! This passage opens to new adventures and hidden treasures. Step through to unlock the secrets within.",
  },
  door3: {
    title: "Door 3",
    text: "The third door reveals itself! Beyond this threshold lies a world of wonder and discovery. Are you ready to explore what's inside?",
  },
  door4: {
    title: "Door 4",
    text: "The final door awaits! This is the gateway to the ultimate destination. Your journey through all doors has led you to this moment.",
  },
};

/**
 * Popup Management
 */
const popup = document.getElementById("doorPopup");
const popupTitle = document.getElementById("popupTitle");
const popupText = document.getElementById("popupText");
const popupClose = document.querySelector(".popup-close");

// Function to open popup with custom content
const openPopup = (doorKey) => {
  const content = doorContent[doorKey];
  if (content) {
    popupTitle.textContent = content.title;
    popupText.textContent = content.text;
    popup.classList.add("show");
    // Prevent body scrolling when popup is open
    document.body.style.overflow = "hidden";
  } else {
    // Fallback content if door not found in configuration
    popupTitle.textContent = "Door Information";
    popupText.textContent = `You clicked on ${doorKey}. This door is available for interaction.`;
    popup.classList.add("show");
    document.body.style.overflow = "hidden";
  }
};

// Function to close popup
const closePopup = () => {
  popup.classList.remove("show");
  document.body.style.overflow = "auto";
};

// Close popup when clicking the X button
popupClose.addEventListener("click", closePopup);

// Close popup when clicking outside the popup content
popup.addEventListener("click", (event) => {
  if (event.target === popup) {
    closePopup();
  }
});

// Close popup when pressing Escape key
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && popup.classList.contains("show")) {
    closePopup();
  }
});

/**
 * Raycaster for door click detection
 */
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Helper function to find matching door key in configuration
// Matches door names like "door1", "door_1", "door-1", "door 1", "door" to key "door1"
const findDoorKey = (doorName) => {
  const lowerName = doorName.toLowerCase();

  // Try exact match first
  if (doorClickableKeyframes[doorName]) {
    return doorName;
  }

  // Try lowercase match
  if (doorClickableKeyframes[lowerName]) {
    return lowerName;
  }

  // Extract number from door name (e.g., "door1", "door_1", "door-1" -> "1")
  const numberMatch = lowerName.match(/door[_\-\s]*(\d+)/);
  if (numberMatch) {
    const number = numberMatch[1];
    const possibleKey = `door${number}`;
    if (doorClickableKeyframes[possibleKey]) {
      return possibleKey;
    }
  }

  // Try to match any key that contains the door name pattern
  for (const key in doorClickableKeyframes) {
    const keyNumber = key.match(/door(\d+)/);
    if (keyNumber) {
      const doorNumber = keyNumber[1];
      // Check if door name contains this number
      if (lowerName.includes(doorNumber) || lowerName === "door") {
        // For "door" without number, try to match by order/index
        // This is a fallback - you might need to adjust based on your actual door names
        return key;
      }
    }
  }

  return null;
};

// Check if a specific door is clickable at the current step
const isDoorClickable = (doorName, step) => {
  const doorKey = findDoorKey(doorName);

  if (!doorKey) {
    console.log(
      `Door "${doorName}" not found in configuration. Available keys:`,
      Object.keys(doorClickableKeyframes)
    );
    return false;
  }

  const doorKeyframes = doorClickableKeyframes[doorKey];
  const firstKeyframe = Math.min(...doorKeyframes);
  const lastKeyframe = Math.max(...doorKeyframes);
  const minStep = firstKeyframe;
  const maxStep = lastKeyframe;

  return step >= minStep && step <= maxStep;
};

// Mouse click event listener
canvas.addEventListener("click", (event) => {
  mouse.x = (event.clientX / sizes.width) * 2 - 1;
  mouse.y = -(event.clientY / sizes.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(doorMeshes);

  if (intersects.length > 0) {
    const clickedDoor = intersects[0].object;
    const doorName = clickedDoor.name;

    console.log(
      `Clicked door: "${doorName}", Current step: ${currentStep.toFixed(2)}`
    );

    if (isDoorClickable(doorName, currentStep)) {
      console.log(
        "✓ Door clicked:",
        doorName,
        clickedDoor.position,
        "at keyframe:",
        currentStep.toFixed(2)
      );

      // Open popup with custom content for this door
      const doorKey = findDoorKey(doorName);
      if (doorKey) {
        openPopup(doorKey);
      } else {
        // Fallback: use door name directly
        openPopup(doorName);
      }
    } else {
      console.log(
        "✗ Door",
        doorName,
        "is not clickable at keyframe:",
        currentStep.toFixed(2)
      );
    }
  }
});

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

/**
 * Animate
 */
const clock = new THREE.Clock();

const tick = () => {
  const elapsedTime = clock.getElapsedTime();

  // Update camera based on scroll
  updateCameraOnScroll();

  // Update controls
  controls.update();

  // Render
  renderer.render(scene, camera);

  // Call tick again on the next frame
  window.requestAnimationFrame(tick);
};

tick();
