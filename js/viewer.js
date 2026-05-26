// --- XIMOBI 3D PHONE VIEWER ENGINE (THREE.JS) ---

let scene, camera, renderer, controls;
let phoneGroup, chassisMesh, cameraPlateMesh;
let activeColor = 'aurora';
let isAutoRotating = true;

// Material References
let chassisMaterial, chromeMaterial, glassMaterial, screenMaterial, cameraLensMaterial, darkRecessMaterial;

// Color Configurations matching style.css design tokens
const COLORS = {
    aurora: {
        chassis: '#3b5a80', // Lighter Slate/Aurora Titanium Blue
        accent: '#00f0ff',  // Cyan Highlight
        roughness: 0.32,    // Damped specular reflection to diffuse lighting
        metalness: 0.58     // Solid glowing metallic texture
    },
    gray: {
        chassis: '#b0b5b8', // Bright Satin Titanium Silver
        accent: '#cbd5e1',  // Silver Gray Highlight
        roughness: 0.28,
        metalness: 0.62
    },
    emerald: {
        chassis: '#2e6b4f', // Vibrant Forest Emerald Green
        accent: '#10b981',  // Emerald Green Highlight
        roughness: 0.32,
        metalness: 0.58
    },
    obsidian: {
        chassis: '#4b5563', // Brushed Obsidian Space Gray (lighter than solid black)
        accent: '#ff0055',  // Crimson Accent
        roughness: 0.35,
        metalness: 0.5
    }
};

// Hotspot Camera Positions & Look-At Coordinates
const CAMERA_VIEWS = {
    default: {
        pos: { x: 0, y: 0, z: 8 },
        lookAt: { x: 0, y: 0, z: 0 }
    },
    camera: {
        pos: { x: -1.2, y: 1.8, z: -3.5 },
        lookAt: { x: -0.6, y: 1.8, z: -1.2 }
    },
    display: {
        pos: { x: 0, y: 0, z: 5.5 },
        lookAt: { x: 0, y: 0, z: 0.1 }
    },
    battery: {
        pos: { x: 0, y: -4.5, z: 1.5 },
        lookAt: { x: 0, y: -3.25, z: 0 }
    },
    chassis: {
        pos: { x: 3.5, y: 0, z: 2.5 },
        lookAt: { x: 0, y: 0, z: 0 }
    }
};

// Initialize WebGL Scene
function init3D() {
    const container = document.getElementById('canvas-container');
    if (!container) return;

    // Create Scene
    scene = new THREE.Scene();
    scene.background = null; // Transparent to inherit glowing CSS backgrounds

    // Create Camera
    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(CAMERA_VIEWS.default.pos.x, CAMERA_VIEWS.default.pos.y, CAMERA_VIEWS.default.pos.z);

    // Create WebGL Renderer with Shadows & Antialiasing enabled
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    // Create OrbitControls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 3.5;
    controls.maxDistance = 12;
    controls.enablePan = false; // Keep fixed on the phone
    controls.autoRotate = isAutoRotating;
    controls.autoRotateSpeed = 2.0;

    // Build Studio Lighting Setup
    setupLighting();

    // Generate Procedural Phone Model
    createPhoneModel();

    // Ground shadow receiver
    createShadowPlane();

    // Event Listeners
    window.addEventListener('resize', onWindowResize);

    // Initial render trigger
    animate();

    // Hide Loader immediately after scene compiles
    setTimeout(() => {
        const loader = document.getElementById('viewer-loader');
        if (loader) {
            loader.style.opacity = '0';
            setTimeout(() => loader.style.display = 'none', 500);
        }
    }, 1000);
}

// Studio Lighting Configuration
function setupLighting() {
    // Hemispherical Ambient Light (Provides natural soft sky-ground gradients)
    const hemiLight = new THREE.HemisphereLight('#ffffff', '#3c3c43', 1.6);
    scene.add(hemiLight);

    // Base Global Ambient Light (raised intensity to clear shadow occlusion)
    const ambientLight = new THREE.AmbientLight('#ffffff', 0.9);
    scene.add(ambientLight);

    // 1. Strong Front-Right Key Light
    const keyLight = new THREE.DirectionalLight('#ffffff', 2.8);
    keyLight.position.set(6, 6, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // 2. High-Intensity Front-Left Fill Light (using clean white to avoid heavy color tints)
    const fillLight = new THREE.DirectionalLight('#ffffff', 2.0);
    fillLight.position.set(-6, 4, 6);
    scene.add(fillLight);

    // 3. Direct Front-Center Camera Flash Light (guarantees perfect front visibility)
    const frontFlashLight = new THREE.DirectionalLight('#ffffff', 1.5);
    frontFlashLight.position.set(0, 0, 8);
    scene.add(frontFlashLight);

    // 4. Back Silhouette Rim Light (beautifully profiles the round frames)
    const rimLight = new THREE.DirectionalLight('#ff007f', 1.6);
    rimLight.position.set(0, 6, -6);
    scene.add(rimLight);

    // 5. Floor Bounce Light (to illuminate the lower metallic components)
    const floorLight = new THREE.DirectionalLight('#ffffff', 0.8);
    floorLight.position.set(0, -6, 0);
    scene.add(floorLight);
}

// Create Soft Blurred Shadow Plane
function createShadowPlane() {
    const shadowGeo = new THREE.PlaneGeometry(10, 10);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.4 });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -3.8;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);
}

// Build Procedural High-Fidelity Phone Parts
function createPhoneModel() {
    phoneGroup = new THREE.Group();

    // Define Global Materials
    chassisMaterial = new THREE.MeshStandardMaterial({
        color: COLORS.aurora.chassis,
        roughness: COLORS.aurora.roughness,
        metalness: COLORS.aurora.metalness,
        name: 'chassisMat'
    });

    chromeMaterial = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.1,
        metalness: 0.95
    });

    glassMaterial = new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.35,
        transmission: 0.9,
        roughness: 0.05,
        ior: 1.5,
        thickness: 0.1
    });

    cameraLensMaterial = new THREE.MeshPhysicalMaterial({
        color: '#050508',
        roughness: 0.05,
        metalness: 0.95,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05
    });

    darkRecessMaterial = new THREE.MeshStandardMaterial({
        color: '#08080c',
        roughness: 0.8,
        metalness: 0.1
    });

    // 1. EXTENDED ROUNDED CHASSIS (Shape Extrusion)
    const width = 3.1;
    const height = 6.4;
    const radius = 0.45;
    const depth = 0.22;

    const shape = new THREE.Shape();
    shape.moveTo(-width/2 + radius, -height/2);
    shape.lineTo(width/2 - radius, -height/2);
    shape.quadraticCurveTo(width/2, -height/2, width/2, -height/2 + radius);
    shape.lineTo(width/2, height/2 - radius);
    shape.quadraticCurveTo(width/2, height/2, width/2 - radius, height/2);
    shape.lineTo(-width/2 + radius, height/2);
    shape.quadraticCurveTo(-width/2, height/2, -width/2, height/2 - radius);
    shape.lineTo(-width/2, -height/2 + radius);
    shape.quadraticCurveTo(-width/2, -height/2, -width/2 + radius, -height/2);

    const extrudeSettings = {
        steps: 1,
        depth: depth,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 10
    };

    const chassisGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    chassisGeo.center();
    chassisMesh = new THREE.Mesh(chassisGeo, chassisMaterial);
    chassisMesh.castShadow = true;
    chassisMesh.receiveShadow = true;
    phoneGroup.add(chassisMesh);

    // 2. FRONT DISPLAY PANEL
    createOLEDDisplay(width, height, radius, depth);

    // 3. REAR CAMERA BUMP & LENSES
    createCameraBump(depth);

    // 4. BUTTONS & HARDWARE PORTS
    createHardwareDetails(width, height, depth);

    // Scale up the entire phone group slightly for better canvas presentation
    phoneGroup.scale.set(1.05, 1.05, 1.05);
    scene.add(phoneGroup);
}

// Generate Screen Screen with Dynamic Canvas Wallpaper Texture
function createOLEDDisplay(w, h, r, d) {
    const screenW = w - 0.08;
    const screenH = h - 0.08;
    
    // Draw Abstract Luxury Screen Canvas
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    
    // Radial Background Tech Shader
    const grad = ctx.createRadialGradient(256, 512, 10, 256, 512, 600);
    grad.addColorStop(0, '#100d2e');
    grad.addColorStop(0.5, '#050410');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    // Glowing Neon Cyber Swooshes
    ctx.filter = 'blur(60px)';
    ctx.fillStyle = COLORS[activeColor].accent;
    ctx.beginPath();
    ctx.arc(200, 300, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff007f';
    ctx.beginPath();
    ctx.arc(380, 800, 280, 0, Math.PI * 2);
    ctx.fill();

    // High Tech Matrix Dots & Lines overlays
    ctx.filter = 'none';
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for(let i=0; i<512; i+=32) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i*2); ctx.lineTo(512, i*2); ctx.stroke();
    }

    // Dynamic Island & Interface UI indicators on canvas
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '800 28px sans-serif';
    ctx.fillText('9:41', 80, 100);
    
    // Signal/Battery status drawings
    ctx.fillRect(390, 82, 4, 16);
    ctx.fillRect(397, 76, 4, 22);
    ctx.fillRect(404, 70, 4, 28);
    ctx.strokeRect(415, 70, 30, 20);
    ctx.fillRect(417, 72, 22, 16);

    // Elegant XIMOBI central brand overlay
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 45px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('XIMOBI', 256, 520);
    ctx.font = '300 20px sans-serif';
    ctx.fillText('HORIZON PRO', 256, 565);

    // Bezel screen geometry
    const screenShape = new THREE.Shape();
    screenShape.moveTo(-screenW/2 + r, -screenH/2);
    screenShape.lineTo(screenW/2 - r, -screenH/2);
    screenShape.quadraticCurveTo(screenW/2, -screenH/2, screenW/2, -screenH/2 + r);
    screenShape.lineTo(screenW/2, screenH/2 - r);
    screenShape.quadraticCurveTo(screenW/2, screenH/2, screenW/2 - r, screenH/2);
    screenShape.lineTo(-screenW/2 + r, screenH/2);
    screenShape.quadraticCurveTo(-screenW/2, screenH/2, -screenW/2, screenH/2 - r);
    screenShape.lineTo(-screenW/2, -screenH/2 + r);
    screenShape.quadraticCurveTo(-screenW/2, -screenH/2, -screenW/2 + r, -screenH/2);

    const screenGeo = new THREE.ExtrudeGeometry(screenShape, { steps: 1, depth: 0.01, bevelEnabled: false });
    screenGeo.center();

    // Map canvas as a texture
    const texture = new THREE.CanvasTexture(canvas);
    screenMaterial = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.05,
        metalness: 0.05,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: texture,
        emissiveIntensity: 0.2
    });

    const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
    // Position slightly in front of chassis
    screenMesh.position.z = d/2 + 0.02;
    phoneGroup.add(screenMesh);

    // Dynamic Island overlay box
    const islandGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.6, 32);
    islandGeo.rotateZ(Math.PI / 2);
    const islandMesh = new THREE.Mesh(islandGeo, darkRecessMaterial);
    islandMesh.position.set(0, h/2 - 0.45, d/2 + 0.03);
    phoneGroup.add(islandMesh);
}

// Generate Premium Triple Camera Bump on Back
function createCameraBump(d) {
    // Camera Plate base (Rounded Square)
    const pW = 1.35;
    const pRadius = 0.22;
    const plateShape = new THREE.Shape();
    
    plateShape.moveTo(-pW/2 + pRadius, -pW/2);
    plateShape.lineTo(pW/2 - pRadius, -pW/2);
    plateShape.quadraticCurveTo(pW/2, -pW/2, pW/2, -pW/2 + pRadius);
    plateShape.lineTo(pW/2, pW/2 - pRadius);
    plateShape.quadraticCurveTo(pW/2, pW/2, pW/2 - pRadius, pW/2);
    plateShape.lineTo(-pW/2 + pRadius, pW/2);
    plateShape.quadraticCurveTo(-pW/2, pW/2, -pW/2, pW/2 - pRadius);
    plateShape.lineTo(-pW/2, -pW/2 + pRadius);
    plateShape.quadraticCurveTo(-pW/2, -pW/2, -pW/2 + pRadius, -pW/2);

    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
        steps: 1,
        depth: 0.07,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.015,
        bevelSegments: 8
    });
    plateGeo.center();

    cameraPlateMesh = new THREE.Mesh(plateGeo, chassisMaterial);
    // Align on back of phone
    cameraPlateMesh.position.set(-0.65, 2.15, -d/2 - 0.05);
    cameraPlateMesh.rotation.y = Math.PI; // Face outwards
    phoneGroup.add(cameraPlateMesh);

    // Set up 3 Pro camera lenses (Triangle formation)
    const positions = [
        { x: -0.34, y: 2.5, z: -d/2 - 0.12 },  // Top lens
        { x: -0.96, y: 2.15, z: -d/2 - 0.12 }, // Left lens
        { x: -0.34, y: 1.8, z: -d/2 - 0.12 }   // Bottom lens
    ];

    positions.forEach((pos) => {
        // 1. Chrome lens housing tube
        const ringGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.1, 32);
        ringGeo.rotateX(Math.PI / 2);
        const ringMesh = new THREE.Mesh(ringGeo, chromeMaterial);
        ringMesh.position.set(pos.x, pos.y, pos.z);
        phoneGroup.add(ringMesh);

        // 2. Inner camera element recess
        const innerGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.09, 32);
        innerGeo.rotateX(Math.PI / 2);
        const innerMesh = new THREE.Mesh(innerGeo, cameraLensMaterial);
        innerMesh.position.set(pos.x, pos.y, pos.z - 0.01);
        phoneGroup.add(innerMesh);

        // 3. Shiny Glass element cover
        const glassGeo = new THREE.SphereGeometry(0.18, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2.5);
        glassGeo.rotateX(Math.PI);
        const glassMesh = new THREE.Mesh(glassGeo, glassMaterial);
        glassMesh.position.set(pos.x, pos.y, pos.z - 0.04);
        phoneGroup.add(glassMesh);
    });

    // Add tiny Flash module
    const flashRing = new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16);
    flashRing.rotateX(Math.PI / 2);
    const flashRingMesh = new THREE.Mesh(flashRing, chromeMaterial);
    flashRingMesh.position.set(-0.96, 2.5, -d/2 - 0.1);
    phoneGroup.add(flashRingMesh);

    const flashCore = new THREE.CylinderGeometry(0.07, 0.07, 0.01, 16);
    flashCore.rotateX(Math.PI / 2);
    const flashCoreMat = new THREE.MeshBasicMaterial({ color: '#fef08a' }); // Amber white
    const flashCoreMesh = new THREE.Mesh(flashCore, flashCoreMat);
    flashCoreMesh.position.set(-0.96, 2.5, -d/2 - 0.11);
    phoneGroup.add(flashCoreMesh);

    // LiDAR Sensor dot
    const lidarGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.02, 16);
    lidarGeo.rotateX(Math.PI / 2);
    const lidarMesh = new THREE.Mesh(lidarGeo, darkRecessMaterial);
    lidarMesh.position.set(-0.96, 1.8, -d/2 - 0.1);
    phoneGroup.add(lidarMesh);
}

// Generate Buttons, Speaker grills and USB-C port
function createHardwareDetails(w, h, d) {
    // 1. Right Side: Power Button
    const powerGeo = new THREE.BoxGeometry(0.04, 0.6, 0.08);
    const powerMesh = new THREE.Mesh(powerGeo, chassisMaterial);
    powerMesh.position.set(w/2 + 0.03, 1.0, 0);
    phoneGroup.add(powerMesh);

    // 2. Left Side: Volume Buttons
    const volUpGeo = new THREE.BoxGeometry(0.04, 0.35, 0.08);
    const volUpMesh = new THREE.Mesh(volUpGeo, chassisMaterial);
    volUpMesh.position.set(-w/2 - 0.03, 1.4, 0);
    phoneGroup.add(volUpMesh);

    const volDownMesh = volUpMesh.clone();
    volDownMesh.position.y = 0.95;
    phoneGroup.add(volDownMesh);

    // 3. Bottom: USB-C port (rounded pill shape recess)
    const portGeo = new THREE.BoxGeometry(0.35, 0.07, 0.04);
    const portMesh = new THREE.Mesh(portGeo, darkRecessMaterial);
    portMesh.position.set(0, -h/2 - 0.02, 0);
    phoneGroup.add(portMesh);

    const connectorGeo = new THREE.BoxGeometry(0.25, 0.02, 0.01);
    const connectorMesh = new THREE.Mesh(connectorGeo, chromeMaterial);
    connectorMesh.position.set(0, -h/2 - 0.02, 0);
    phoneGroup.add(connectorMesh);

    // Speaker speaker grills (multiple small cylinder cuts simulated)
    for (let i = -4; i <= 4; i++) {
        if (i === 0) continue; // Skip center where USB port lies
        const hole = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), darkRecessMaterial);
        hole.position.set(0.4 + i*0.09, -h/2 - 0.01, 0);
        phoneGroup.add(hole);
    }
}

// Handle Window Resizing properly
function onWindowResize() {
    const container = document.getElementById('canvas-container');
    if (!container) return;

    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(container.clientWidth, container.clientHeight);
}

// WebGL Render Loop
function animate() {
    requestAnimationFrame(animate);

    if (controls) {
        controls.update();
    }

    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

// Change phone chassis color dynamically
function updateChassisColor(colorKey) {
    if (!COLORS[colorKey]) return;
    activeColor = colorKey;

    const data = COLORS[colorKey];
    const threeColor = new THREE.Color(data.chassis);

    // Smoothly transition colors using GSAP
    gsap.to(chassisMaterial.color, {
        r: threeColor.r,
        g: threeColor.g,
        b: threeColor.b,
        duration: 0.5,
        ease: 'power2.out'
    });

    // Update material roughness/metalness parameters dynamically
    gsap.to(chassisMaterial, {
        roughness: data.roughness,
        metalness: data.metalness,
        duration: 0.5
    });

    // Refresh dynamic screen canvas coordinates with active accents
    setTimeout(() => {
        rebuildScreenCanvasTexture(data.accent);
    }, 10);
}

// Redraw Abstract Screen Gradient with active accent color
function rebuildScreenCanvasTexture(accentHex) {
    if (!screenMaterial) return;

    const canvas = screenMaterial.map.image;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    // Smooth fade redrawing
    const grad = ctx.createRadialGradient(256, 512, 10, 256, 512, 600);
    grad.addColorStop(0, '#100d2e');
    grad.addColorStop(0.5, '#050410');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    // Glowing Neon Swatch Color Accent
    ctx.filter = 'blur(60px)';
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(200, 300, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff007f';
    ctx.beginPath();
    ctx.arc(380, 800, 280, 0, Math.PI * 2);
    ctx.fill();

    // High Tech grid overlays
    ctx.filter = 'none';
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for(let i=0; i<512; i+=32) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i*2); ctx.lineTo(512, i*2); ctx.stroke();
    }

    // Dynamic Island UI
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '800 28px sans-serif';
    ctx.fillText('9:41', 80, 100);
    
    ctx.fillRect(390, 82, 4, 16);
    ctx.fillRect(397, 76, 4, 22);
    ctx.fillRect(404, 70, 4, 28);
    ctx.strokeRect(415, 70, 30, 20);
    ctx.fillRect(417, 72, 22, 16);

    // Central Brand
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 45px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('XIMOBI', 256, 520);
    ctx.font = '300 20px sans-serif';
    ctx.fillText('HORIZON PRO', 256, 565);

    // Notify Three.js that texture content has updated
    screenMaterial.map.needsUpdate = true;
    screenMaterial.needsUpdate = true;
}

// Animate Camera Position and Orbit Target Smoothly
function animateCameraTo(targetCoords, targetLookAt, duration = 1.5) {
    if (!camera || !controls) return;

    // Temporarily pause OrbitControls interaction during auto-fly transitions
    controls.enabled = false;

    // Animate camera eye coordinate
    gsap.to(camera.position, {
        x: targetCoords.x,
        y: targetCoords.y,
        z: targetCoords.z,
        duration: duration,
        ease: 'power3.inOut',
        onUpdate: () => {
            camera.lookAt(controls.target);
        }
    });

    // Animate camera orbital lookup target point
    gsap.to(controls.target, {
        x: targetLookAt.x,
        y: targetLookAt.y,
        z: targetLookAt.z,
        duration: duration,
        ease: 'power3.inOut',
        onComplete: () => {
            controls.enabled = true;
        }
    });
}

// Transition camera focus to highlight details (Camera, Screen, Port)
function focusOnFeature(featureKey) {
    if (!CAMERA_VIEWS[featureKey]) return;
    
    // Disable auto-rotation immediately when user forces focus
    toggleAutoRotate(false);

    const view = CAMERA_VIEWS[featureKey];
    animateCameraTo(view.pos, view.lookAt, 1.4);
}

// Toggle continuous scene rotation
function toggleAutoRotate(forceState = null) {
    if (forceState !== null) {
        isAutoRotating = forceState;
    } else {
        isAutoRotating = !isAutoRotating;
    }

    if (controls) {
        controls.autoRotate = isAutoRotating;
    }

    const btn = document.getElementById('btn-auto-rotate');
    if (btn) {
        if (isAutoRotating) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    }
}

// Reset view angle to face the phone front-on
function resetView() {
    focusOnFeature('default');
    
    // Re-enable rotation automatically on resetting view
    toggleAutoRotate(true);
}

// Kick off WebGL initializer on load
window.addEventListener('DOMContentLoaded', () => {
    init3D();
});
