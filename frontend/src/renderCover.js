import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const params = new URLSearchParams(window.location.search);
const source = params.get('src') || '/models/motostudio_sport.glb';
const style = source.match(/motostudio_(naked|sport|turismo|adventure|cruiser|enduro)/)?.[1] || 'sport';
const showHud = params.get('hud') !== '0';

const MODELS = {
  naked: {
    category: 'Naked', number: '250', name: 'FZ 2.0', brand: 'YAMAHA', year: '2024', paint: '#d7263d',
    specs: [['Motor', '249 cc · Monocilíndrico'], ['Potencia', '20.9 hp @ 8.000 rpm'], ['Torque', '20 Nm @ 6.000 rpm'], ['Peso', '148 kg'], ['Transmisión', '5 velocidades']],
    stats: { power: 42, torque: 39, braking: 68, agility: 88, touring: 58, track: 48 }
  },
  sport: {
    category: 'Deportiva', number: '400', name: 'Ninja 400', brand: 'KAWASAKI', year: '2024', paint: '#79e535',
    liveryModel: 'Ninja', liveryNumber: '400',
    specs: [['Motor', '399 cc · Bicilíndrico'], ['Potencia', '48 hp @ 10.000 rpm'], ['Torque', '38 Nm @ 8.000 rpm'], ['Peso', '168 kg'], ['Transmisión', '6 velocidades']],
    stats: { power: 78, torque: 64, braking: 91, agility: 86, touring: 49, track: 93 }
  },
  turismo: {
    category: 'Sport Touring', number: '650', name: 'Dominar GT', brand: 'BAJAJ', year: '2024', paint: '#1b4db1',
    specs: [['Motor', '649 cc · Bicilíndrico'], ['Potencia', '72 hp @ 8.500 rpm'], ['Torque', '62 Nm @ 7.000 rpm'], ['Peso', '211 kg'], ['Autonomía', '420 km']],
    stats: { power: 82, torque: 79, braking: 80, agility: 62, touring: 96, track: 65 }
  },
  adventure: {
    category: 'Adventure', number: '1250', name: 'R 1250 GS', brand: 'BMW', year: '2024', paint: '#f2c14e',
    specs: [['Motor', '1.254 cc · Bóxer'], ['Potencia', '136 hp @ 7.750 rpm'], ['Torque', '143 Nm @ 6.250 rpm'], ['Peso', '249 kg'], ['Suspensión', 'Telelever · 190 mm']],
    stats: { power: 95, torque: 98, braking: 88, agility: 63, touring: 98, track: 42 }
  },
  cruiser: {
    category: 'Cruiser', number: '350', name: 'Classic 350', brand: 'ROYAL ENFIELD', year: '2024', paint: '#4b5d3a',
    specs: [['Motor', '349 cc · Long stroke'], ['Potencia', '20.2 hp @ 6.100 rpm'], ['Torque', '27 Nm @ 4.000 rpm'], ['Peso', '195 kg'], ['Transmisión', '5 velocidades']],
    stats: { power: 38, torque: 61, braking: 57, agility: 48, touring: 81, track: 25 }
  },
  enduro: {
    category: 'Enduro', number: '450', name: '450 EXC-F', brand: 'KTM', year: '2024', paint: '#ff6b1a',
    specs: [['Motor', '449.9 cc · Monocilíndrico'], ['Potencia', '57 hp @ 9.500 rpm'], ['Torque', '43 Nm @ 7.000 rpm'], ['Peso', '108 kg'], ['Recorrido', '300 mm · WP XACT']],
    stats: { power: 84, torque: 77, braking: 76, agility: 99, touring: 36, track: 82 }
  }
};

const CBR500R = {
  ...MODELS.sport,
  number: '500',
  name: 'CBR 500R',
  brand: 'HONDA',
  paint: '#d7263d',
  liveryModel: 'CBR',
  liveryNumber: '500R',
  specs: [['Motor', '471 cc · Bicilíndrico'], ['Potencia', '47 hp @ 8.600 rpm'], ['Torque', '43 Nm @ 6.500 rpm'], ['Peso', '192 kg'], ['Transmisión', '6 velocidades']],
  stats: { power: 72, torque: 68, braking: 88, agility: 84, touring: 57, track: 86 }
};

const info = params.get('model') === 'cbr500r' && style === 'sport' ? CBR500R : MODELS[style];
let activeColor = params.get('color') || info.paint;
const stage = document.getElementById('stage');
const hud = document.getElementById('hud');
hud.hidden = !showHud;

document.getElementById('category').textContent = info.category;
document.getElementById('model-number').textContent = info.number;
document.getElementById('brand-year').textContent = `${info.brand} · ${info.year}`;
document.getElementById('model-name').textContent = info.name;
document.getElementById('spec-list').innerHTML = info.specs
  .map(([label, value]) => `<div class="spec-row"><dt>${label}</dt><dd>${value}</dd></div>`)
  .join('');
document.querySelectorAll('[data-stat]').forEach((bar) => {
  bar.style.setProperty('--value', `${info.stats[bar.dataset.stat]}%`);
});

const scene = new THREE.Scene();
scene.background = new THREE.Color('#080c12');
scene.fog = new THREE.FogExp2('#0b1018', 0.047);

const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.04, 60);
camera.position.set(2.65, 1.18, 2.08);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
const room = new RoomEnvironment();
const environment = pmrem.fromScene(room, 0.035).texture;
scene.environment = environment;
scene.environmentIntensity = 0.62;
room.dispose();
pmrem.dispose();

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.65, 0.02);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 1.65;
controls.maxDistance = 6.4;
controls.minPolarAngle = 0.14;
controls.maxPolarAngle = Math.PI * 0.475;
controls.enablePan = false;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.75;
controls.update();

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.3, 0.26, 1.35);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function canvasTexture(canvas, repeatX = 1, repeatY = 1) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function polygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
}

function drawLivery(canvas, kind, color) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);

  const sheen = ctx.createLinearGradient(0, 0, 0, h);
  sheen.addColorStop(0, '#ffffff26');
  sheen.addColorStop(0.38, '#ffffff00');
  sheen.addColorStop(1, '#00000030');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  if (kind === 'tanque') {
    polygon(ctx, [[0, h * 0.67], [w * 0.33, h * 0.52], [w * 0.65, h * 0.72], [w, h * 0.44], [w, h], [0, h]]);
    ctx.fillStyle = '#11151a';
    ctx.fill();
    polygon(ctx, [[0, h * 0.61], [w * 0.38, h * 0.46], [w * 0.66, h * 0.64], [w, h * 0.37], [w, h * 0.42], [w * 0.66, h * 0.71], [w * 0.36, h * 0.54], [0, h * 0.7]]);
    ctx.fillStyle = '#f4f5f1';
    ctx.fill();
    ctx.save();
    ctx.translate(w * 0.52, h * 0.37);
    ctx.transform(1, 0, -0.17, 1, 0, 0);
    ctx.fillStyle = '#11151a';
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 152px Arial, sans-serif';
    ctx.fillText(info.brand, 0, 0);
    ctx.restore();
  } else {
    polygon(ctx, [[w * 0.04, h * 0.16], [w * 0.52, h * 0.31], [w * 0.89, h * 0.16], [w * 0.76, h * 0.8], [w * 0.38, h * 0.92], [w * 0.09, h * 0.66]]);
    ctx.fillStyle = '#111419';
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#8f969d55';
    ctx.lineWidth = 3;
    const radius = 48;
    for (let row = -1; row < 14; row += 1) {
      for (let col = -1; col < 30; col += 1) {
        const x = col * radius * 1.74 + (row % 2) * radius * 0.87;
        const y = row * radius * 1.5;
        ctx.beginPath();
        for (let side = 0; side < 6; side += 1) {
          const angle = Math.PI / 3 * side;
          const px = x + Math.cos(angle) * radius;
          const py = y + Math.sin(angle) * radius;
          side ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();

    polygon(ctx, [[w * 0.02, h * 0.06], [w * 0.52, h * 0.25], [w * 0.94, h * 0.08], [w * 0.91, h * 0.16], [w * 0.52, h * 0.34], [w * 0.04, h * 0.16]]);
    ctx.fillStyle = '#f6f7f3';
    ctx.fill();

    ctx.save();
    ctx.translate(w * 0.48, h * 0.65);
    ctx.transform(1, 0, -0.18, 1, 0, 0);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5f5f0';
    ctx.font = 'italic 900 245px Arial, sans-serif';
    ctx.fillText(info.liveryModel, 0, 0);
    ctx.fillStyle = color;
    ctx.font = 'italic 900 80px Arial, sans-serif';
    ctx.fillText(info.brand, w * 0.18, h * 0.13);
    ctx.restore();

    ctx.fillStyle = '#f4f5f1';
    ctx.font = '900 66px Arial, sans-serif';
    ctx.fillText(info.liveryNumber, w * 0.11, h * 0.89);
  }
}

function makeLivery(kind, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  drawLivery(canvas, kind, color);
  return { canvas, texture: canvasTexture(canvas) };
}

function makeCarbonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#11151a';
  ctx.fillRect(0, 0, 512, 512);
  const size = 32;
  for (let y = -size; y < 544; y += size) {
    for (let x = -size; x < 544; x += size) {
      const alternate = ((x + y) / size) % 2 === 0;
      const gradient = ctx.createLinearGradient(x, y, x + (alternate ? size : 0), y + (alternate ? 0 : size));
      gradient.addColorStop(0, '#101318');
      gradient.addColorStop(0.45, alternate ? '#535d68' : '#323a44');
      gradient.addColorStop(0.55, alternate ? '#222932' : '#5d6670');
      gradient.addColorStop(1, '#0b0e12');
      ctx.fillStyle = gradient;
      ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
      ctx.strokeStyle = '#ffffff12';
      ctx.lineWidth = 1;
      for (let strand = 4; strand < size; strand += 5) {
        ctx.beginPath();
        if (alternate) {
          ctx.moveTo(x + strand, y + 2);
          ctx.lineTo(x + strand, y + size - 2);
        } else {
          ctx.moveTo(x + 2, y + strand);
          ctx.lineTo(x + size - 2, y + strand);
        }
        ctx.stroke();
      }
    }
  }
  return canvasTexture(canvas, 5, 5);
}

function makeTreadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#24262a';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = -70; y < 580; y += 96) {
    ctx.strokeStyle = '#08090b';
    ctx.lineWidth = 19;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(52, y);
    ctx.quadraticCurveTo(185, y + 24, 254, y + 94);
    ctx.quadraticCurveTo(330, y + 24, 462, y);
    ctx.stroke();
    ctx.strokeStyle = '#41444a';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (let x = 16; x < 512; x += 32) {
    ctx.fillStyle = x % 64 ? '#ffffff08' : '#0000000b';
    ctx.fillRect(x, 0, 2, 512);
  }
  return canvasTexture(canvas, 3, 2);
}

function makeConcreteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(512, 512);
  let seed = 71237;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const value = 27 + (seed % 17);
    image.data[i] = value;
    image.data[i + 1] = value + 4;
    image.data[i + 2] = value + 8;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvasTexture(canvas, 7, 3);
}

const carbonTexture = makeCarbonTexture();
const treadTexture = makeTreadTexture();
const liveries = {
  tanque: makeLivery('tanque', activeColor),
  carenado: makeLivery('carenado', activeColor)
};
const paintMaterials = [];

function emissiveMaterial(color, intensity) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false });
}

function addBox(size, position, material, parent = scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSpot(color, intensity, position, target, angle = 0.5, shadows = false) {
  const light = new THREE.SpotLight(color, intensity, 14, angle, 0.72, 2);
  light.position.set(...position);
  light.target.position.set(...target);
  light.castShadow = shadows;
  if (shadows) {
    light.shadow.mapSize.set(2048, 2048);
    light.shadow.bias = -0.00015;
    light.shadow.normalBias = 0.025;
    light.shadow.camera.near = 0.3;
    light.shadow.camera.far = 12;
  }
  scene.add(light, light.target);
  return light;
}

function buildGarage() {
  const concrete = makeConcreteTexture();
  const wallMaterial = new THREE.MeshStandardMaterial({ color: '#6f7884', map: concrete, roughness: 0.92, metalness: 0.08 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#141b24', roughness: 0.34, metalness: 0.82 });
  const blackMetal = new THREE.MeshStandardMaterial({ color: '#080b10', roughness: 0.44, metalness: 0.65 });

  const floor = new Reflector(new THREE.PlaneGeometry(28, 28), {
    clipBias: 0.003,
    textureWidth: Math.min(2048, window.innerWidth * renderer.getPixelRatio()),
    textureHeight: Math.min(2048, window.innerHeight * renderer.getPixelRatio()),
    color: 0x242a33,
    multisample: 4
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.012;
  scene.add(floor);

  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ color: '#000000', opacity: 0.46 }));
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = -0.004;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  addBox([13, 4.6, 0.12], [0, 2.28, -3.35], wallMaterial);
  addBox([0.12, 4.6, 10], [-4.3, 2.28, 0], wallMaterial);
  addBox([13, 0.15, 0.32], [0, 0.07, -3.2], blackMetal);
  addBox([13, 0.14, 0.35], [0, 3.45, -3.18], darkMetal);

  for (const x of [-3.2, -1.65, 1.65, 3.2]) {
    addBox([0.2, 3.5, 0.26], [x, 1.74, -3.12], darkMetal);
    const stripColor = x < 0 ? '#70cfff' : '#ff5caa';
    const strip = addBox([0.026, 2.55, 0.025], [x + 0.112, 1.75, -2.96], emissiveMaterial(stripColor, 2.8));
    strip.castShadow = false;
    const glow = new THREE.PointLight(stripColor, 1.4, 3.2, 2);
    glow.position.set(x + 0.2, 1.65, -2.65);
    scene.add(glow);
  }

  for (let x = -3.7; x <= 3.7; x += 0.48) {
    addBox([0.012, 3.15, 0.016], [x, 1.72, -3.275], blackMetal);
  }

  for (const x of [-1.75, 0, 1.75]) {
    addBox([0.95, 0.07, 0.24], [x, 3.15, -0.15], darkMetal);
    const led = addBox([0.83, 0.018, 0.15], [x, 3.108, -0.15], emissiveMaterial('#d8efff', 3.5));
    led.castShadow = false;
  }

  for (const x of [-2.7, 2.7]) {
    addBox([0.09, 0.09, 7], [x, 3.3, -0.2], darkMetal);
  }

  const floorLines = new THREE.GridHelper(18, 36, '#354454', '#202b38');
  floorLines.position.y = 0.001;
  floorLines.material.transparent = true;
  floorLines.material.opacity = 0.22;
  scene.add(floorLines);

  scene.add(new THREE.HemisphereLight('#b7d9f4', '#15141c', 0.55));
  addSpot('#e2f3ff', 18, [2.1, 4.1, 2.5], [0, 0.5, 0], 0.48, true);
  addSpot('#75bfff', 12, [-2.8, 2.8, 1.2], [0, 0.65, 0], 0.58);
  addSpot('#ff3b9d', 18, [-1.8, 2.15, -2.35], [0, 0.68, 0], 0.6);
  addSpot('#ffb277', 13, [2.25, 1.65, -2.15], [0, 0.62, 0], 0.62);

  RectAreaLightUniformsLib.init();
  const overhead = new THREE.RectAreaLight('#d7edff', 4.5, 3.8, 1.5);
  overhead.position.set(0, 3.02, 0.25);
  overhead.lookAt(0, 0, 0);
  scene.add(overhead);
  const fill = new THREE.RectAreaLight('#9bbcff', 2.8, 2.5, 1.6);
  fill.position.set(2.8, 1.5, 1.7);
  fill.lookAt(0, 0.7, 0);
  scene.add(fill);
}

buildGarage();

const componentNames = new Set(['motor', 'tanque', 'asiento', 'horquilla', 'llanta_delantera', 'llanta_trasera', 'carenado', 'escape', 'manubrio', 'guardabarro_delantero', 'guardabarro_trasero']);
const accessories = ['alforjas', 'cupula', 'escape_deportivo', 'defensas', 'baul', 'portaequipajes', 'parabrisas_alto', 'protector_carter'];
let motorcycle = null;

function findComponent(object) {
  let current = object;
  while (current) {
    if (componentNames.has(current.name)) return current.name;
    current = current.parent;
  }
  return '';
}

function prepareMaterial(sourceMaterial, component) {
  const material = sourceMaterial.clone();
  const name = sourceMaterial.name;
  if (name === 'Pintura') {
    const liveryKind = style === 'sport' && (component === 'carenado' || component === 'tanque') ? component : '';
    material.color.set(liveryKind ? '#ffffff' : activeColor);
    material.metalness = 0.28;
    material.roughness = 0.22;
    if ('clearcoat' in material) {
      material.clearcoat = 1;
      material.clearcoatRoughness = 0.08;
    }
    material.envMapIntensity = 1.35;
    if (liveryKind) {
      material.map = liveries[liveryKind].texture;
      material.userData.liveryKind = liveryKind;
    }
    paintMaterials.push(material);
  } else if (name === 'Fibra de carbono') {
    material.map = carbonTexture;
    material.bumpMap = carbonTexture;
    material.bumpScale = 0.004;
    material.color.set('#a7adb5');
    material.metalness = 0.42;
    material.roughness = 0.27;
    if ('clearcoat' in material) {
      material.clearcoat = 0.9;
      material.clearcoatRoughness = 0.12;
    }
  } else if (name === 'Caucho') {
    material.map = treadTexture;
    material.bumpMap = treadTexture;
    material.bumpScale = 0.007;
    material.color.set('#777a80');
    material.roughness = 0.9;
    material.metalness = 0;
  } else if (name === 'Faro') {
    material.color.set('#b8e5f2');
    material.emissive.set('#a7e7ff');
    material.emissiveIntensity = 2.4;
    material.toneMapped = true;
  } else if (name === 'Piloto trasero') {
    material.emissive.set('#ff1838');
    material.emissiveIntensity = 2;
    material.toneMapped = true;
  } else if (name === 'Intermitente') {
    material.emissive.set('#ff8b20');
    material.emissiveIntensity = 2.2;
    material.toneMapped = true;
  } else if (name === 'Cristal ahumado') {
    return new THREE.MeshPhysicalMaterial({
      name,
      color: '#07141c',
      metalness: 0.02,
      roughness: 0.16,
      transparent: true,
      opacity: 0.3,
      transmission: 0,
      thickness: 0.006,
      ior: 1.46,
      clearcoat: 0.3,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false
    });
  } else if (name === 'Espejo') {
    material.color.set('#dce8ef');
    material.metalness = 1;
    material.roughness = 0.025;
    material.envMapIntensity = 1.8;
  } else if (name === 'Acero inoxidable' || name === 'Cromo') {
    material.envMapIntensity = 1.5;
    material.roughness = Math.min(material.roughness, 0.24);
  }
  return material;
}

function prepareMotorcycle(root) {
  root.traverse((object) => {
    if (accessories.includes(object.name)) object.visible = false;
    if (!object.isMesh) return;
    const component = findComponent(object);
    object.material = Array.isArray(object.material)
      ? object.material.map((material) => prepareMaterial(material, component))
      : prepareMaterial(object.material, component);
    const materialNames = (Array.isArray(object.material) ? object.material : [object.material]).map((material) => material.name);
    object.castShadow = !materialNames.some((name) => ['Cristal ahumado', 'Faro', 'Piloto trasero', 'Intermitente'].includes(name));
    object.receiveShadow = true;
  });
}

function applyPaint(color) {
  activeColor = color;
  document.documentElement.style.setProperty('--accent', color);
  for (const kind of ['tanque', 'carenado']) {
    drawLivery(liveries[kind].canvas, kind, color);
    liveries[kind].texture.needsUpdate = true;
  }
  paintMaterials.forEach((material) => {
    if (!material.userData.liveryKind) material.color.set(color);
  });
  document.querySelectorAll('.swatch').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.color.toLowerCase() === color.toLowerCase());
  });
}

document.querySelectorAll('.swatch').forEach((button) => {
  button.addEventListener('click', () => applyPaint(button.dataset.color));
});
applyPaint(activeColor);

const headlightGlow = new THREE.PointLight('#a5e9ff', 0.8, 2.8, 2);
headlightGlow.position.set(0, 0.88, 0.9);
scene.add(headlightGlow);

new GLTFLoader().load(source, (gltf) => {
  motorcycle = gltf.scene;
  prepareMotorcycle(motorcycle);
  scene.add(motorcycle);
  let frames = 0;
  const markReady = () => {
    composer.render();
    frames += 1;
    if (frames < 3) {
      requestAnimationFrame(markReady);
      return;
    }
    document.body.classList.add('is-ready');
    window.__coverReady = true;
  };
  requestAnimationFrame(markReady);
}, undefined, (error) => {
  console.error('[render] No fue posible cargar el modelo:', error);
  const message = document.getElementById('error');
  message.hidden = false;
  message.textContent = 'No fue posible construir la motocicleta.';
  document.getElementById('loading').hidden = true;
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  composer.render();
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

window.__motoStudio = {
  setColor: applyPaint,
  getColor: () => activeColor,
  getModel: () => motorcycle,
  scene,
  camera,
  controls,
  renderer
};
