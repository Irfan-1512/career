import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Sparkles,
  Compass,
  Map,
  Briefcase,
  MessageSquare,
  Eye,
  Key,
  Play,
  RotateCcw,
} from 'lucide-react';

function createCanvasTexture(drawFn, width = 512, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export const ROOM_STATIONS = {
  center: {
    id: 'center',
    label: 'Room Center',
    pos: new THREE.Vector3(0, 1.85, 1.4),
    lookAt: new THREE.Vector3(0, 1.65, -2.5),
  },
  discovery: {
    id: 'discovery',
    label: '1. Study Desk (Discovery)',
    pos: new THREE.Vector3(0, 1.85, -0.35),
    lookAt: new THREE.Vector3(0, 1.42, -2.6),
  },
  roadmap: {
    id: 'roadmap',
    label: '2. Roadmap Wall',
    pos: new THREE.Vector3(-1.65, 1.9, -1.2),
    lookAt: new THREE.Vector3(-4.6, 2.15, -1.2),
  },
  portfolio: {
    id: 'portfolio',
    label: '3. Project Shelf & ATS',
    pos: new THREE.Vector3(1.65, 1.9, -1.2),
    lookAt: new THREE.Vector3(4.6, 2.05, -1.2),
  },
  interview: {
    id: 'interview',
    label: '4. Interview Corner',
    pos: new THREE.Vector3(1.55, 1.9, 1.55),
    lookAt: new THREE.Vector3(4.2, 1.85, 2.6),
  },
  window: {
    id: 'window',
    label: 'Night Window',
    pos: new THREE.Vector3(0, 1.9, 1.6),
    lookAt: new THREE.Vector3(0, 2.0, 5.2),
  },
};

export default function RoomWorld({
  readinessScore = 62,
  engineMode = 'Offline Fallback Engine',
  onLoadSample,
  onOpenKeyModal,
  onSelectStation,
  activeModule,
  children,
}) {
  const mountRef = useRef(null);
  const scoreRef = useRef(readinessScore);
  const redrawReadinessRef = useRef(null);
  const [currentStation, setCurrentStation] = useState('center');
  const [hoveredLabel, setHoveredLabel] = useState('');

  const targetPosRef = useRef(ROOM_STATIONS.center.pos.clone());
  const targetLookRef = useRef(ROOM_STATIONS.center.lookAt.clone());
  const autoGlideRef = useRef(true);

  const yawRef = useRef(0);
  const pitchRef = useRef(-0.04);
  const keysPressedRef = useRef({});
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });

  const goToStationRef = useRef(null);

  const goToStation = (key, openPanel = false) => {
    const st = ROOM_STATIONS[key];
    if (!st) return;
    setCurrentStation(key);
    const roomAspect = mountRef.current?.clientWidth / mountRef.current?.clientHeight;
    const stationPosition = st.pos.clone();
    const portraitView = roomAspect < 0.75;
    if (key === 'roadmap' && portraitView) {
      // Portrait screens need more distance to frame the full chart between the HUDs.
      stationPosition.set(2.2, 2.25, -1.2);
    }
    // Keep station close-ups at a shared scale so moving around the room does not
    // feel like the camera is suddenly zooming in and out between unrelated scenes.
    const viewDirection = stationPosition.clone().sub(st.lookAt).normalize();
    const viewDistance = key === 'roadmap' && portraitView ? 6.8 : portraitView ? 4.6 : 3.9;
    stationPosition.copy(st.lookAt).addScaledVector(viewDirection, viewDistance);
    targetPosRef.current.copy(stationPosition);
    targetLookRef.current.copy(st.lookAt);
    autoGlideRef.current = true;
    if (openPanel && onSelectStation) {
      onSelectStation(key);
    }
  };

  goToStationRef.current = goToStation;

  // The in-panel workflow tabs also change the room's focus so its backdrop
  // stays matched to the content being shown.
  useEffect(() => {
    if (activeModule && activeModule !== currentStation && ROOM_STATIONS[activeModule]) {
      goToStationRef.current?.(activeModule);
    }
  }, [activeModule, currentStation]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animationFrameId;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070A0F');
    scene.fog = new THREE.FogExp2('#070A0F', 0.024);

    const camera = new THREE.PerspectiveCamera(
      58,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    const roomAspect = container.clientWidth / container.clientHeight;
    const initialPosition = ROOM_STATIONS.center.pos.clone();
    if (roomAspect < 0.75) {
      const centerDirection = initialPosition.clone().sub(ROOM_STATIONS.center.lookAt).normalize();
      initialPosition.copy(ROOM_STATIONS.center.lookAt).addScaledVector(centerDirection, 4.6);
      targetPosRef.current.copy(initialPosition);
    }
    camera.position.copy(initialPosition);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // --- LIGHTING ---
    scene.add(new THREE.AmbientLight('#334155', 1.65));

    const ceilingLight = new THREE.PointLight('#F8FAFC', 4.5, 18, 1.3);
    ceilingLight.position.set(0, 4.3, 0);
    scene.add(ceilingLight);

    const deskLampLight = new THREE.PointLight('#D4AF37', 7.5, 10, 1.4);
    deskLampLight.position.set(-1.35, 2.05, -2.1);
    scene.add(deskLampLight);

    const roadmapLight = new THREE.PointLight('#D4AF37', 4.2, 8, 1.5);
    roadmapLight.position.set(-3.2, 2.5, -1.2);
    scene.add(roadmapLight);

    const portfolioLight = new THREE.PointLight('#2EA043', 3.5, 8, 1.5);
    portfolioLight.position.set(3.2, 2.4, -1.2);
    scene.add(portfolioLight);

    const moonLight = new THREE.DirectionalLight('#60A5FA', 1.2);
    moonLight.position.set(2, 6, 12);
    scene.add(moonLight);

    // --- MATERIALS ---
    const wallTexture = createCanvasTexture((ctx, w, h) => {
      const paint = ctx.createLinearGradient(0, 0, w, h);
      paint.addColorStop(0, '#D9D1C2');
      paint.addColorStop(0.52, '#D2C9B8');
      paint.addColorStop(1, '#C9C0AF');
      ctx.fillStyle = paint;
      ctx.fillRect(0, 0, w, h);

      // Fine, low-contrast variation keeps the painted walls from reading as flat panels.
      for (let i = 0; i < 1100; i += 1) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        const size = 1 + (i % 2);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(73,61,43,0.018)';
        ctx.fillRect(x, y, size, size);
      }
    });
    wallTexture.wrapS = THREE.RepeatWrapping;
    wallTexture.wrapT = THREE.RepeatWrapping;
    wallTexture.repeat.set(2, 1);

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTexture,
      color: '#F4EEE3',
      roughness: 0.96,
    });
    const wallWoodMat = new THREE.MeshStandardMaterial({
      color: '#8A694C',
      roughness: 0.72,
      metalness: 0,
    });
    const crownMat = new THREE.MeshStandardMaterial({
      color: '#E7E0D4',
      roughness: 0.82,
      metalness: 0,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#161B22',
      roughness: 0.5,
      metalness: 0.3,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#D4AF37',
      metalness: 0.78,
      roughness: 0.22,
    });
    const deskWoodTexture = createCanvasTexture((ctx, w, h) => {
      const wood = ctx.createLinearGradient(0, 0, 0, h);
      wood.addColorStop(0, '#76573D');
      wood.addColorStop(0.48, '#8B6848');
      wood.addColorStop(1, '#6E5039');
      ctx.fillStyle = wood;
      ctx.fillRect(0, 0, w, h);

      ctx.lineWidth = 1;
      for (let i = 0; i < 42; i += 1) {
        const y = (i * 37) % h;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(224,190,148,0.13)' : 'rgba(48,32,21,0.12)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.28, y - 5, w * 0.62, y + 4, w, y - 2);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(47,31,20,0.16)';
      ctx.lineWidth = 2;
      [82, 238, 401].forEach((x, index) => {
        ctx.beginPath();
        ctx.ellipse(x, 54 + index * 31, 13, 4, 0.1, 0, Math.PI * 2);
        ctx.stroke();
      });
    }, 512, 256);

    const darkWoodMat = new THREE.MeshStandardMaterial({
      map: deskWoodTexture,
      color: '#F1E5D6',
      roughness: 0.62,
      metalness: 0,
    });
    const deskEdgeMat = new THREE.MeshStandardMaterial({
      color: '#59412F',
      roughness: 0.68,
      metalness: 0,
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#A88950',
      metalness: 0.56,
      roughness: 0.34,
    });

    const floorTexture = createCanvasTexture((ctx, w, h) => {
      const plankColors = ['#A87850', '#B18259', '#A3724B', '#B88A60'];
      const plankHeight = 28;
      for (let row = 0; row < Math.ceil(h / plankHeight); row += 1) {
        const y = row * plankHeight;
        const color = plankColors[row % plankColors.length];
        ctx.fillStyle = color;
        ctx.fillRect(0, y, w, plankHeight);

        // Staggered end joints and restrained grain suggest real oak boards.
        const jointOffset = row % 2 === 0 ? 0 : 72;
        ctx.strokeStyle = 'rgba(69, 43, 27, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + plankHeight - 1);
        ctx.lineTo(w, y + plankHeight - 1);
        ctx.stroke();
        for (let x = jointOffset; x < w; x += 144) {
          ctx.beginPath();
          ctx.moveTo(x, y + 1);
          ctx.lineTo(x, y + plankHeight - 1);
          ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(255, 225, 186, 0.11)';
        ctx.lineWidth = 1;
        for (let grain = 0; grain < 4; grain += 1) {
          const grainY = y + 5 + grain * 5;
          ctx.beginPath();
          ctx.moveTo(8, grainY);
          ctx.bezierCurveTo(w * 0.28, grainY - 2, w * 0.62, grainY + 2, w - 8, grainY - 1);
          ctx.stroke();
        }
      }
    });

    const rugTexture = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#53645D';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(207, 202, 179, 0.09)';
      ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 5) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let x = 0; x < w; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(217, 211, 190, 0.35)';
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.lineWidth = 1;
      ctx.strokeRect(29, 29, w - 58, h - 58);
    }, 256, 256);

    // --- ENCLOSED 4-WALL STUDIO ROOM (9.6m x 9.6m x 4.6m) ---
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.6),
      new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.72 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // A woven, muted rug grounds the open study area without the old metallic outline.
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 4.4),
      new THREE.MeshStandardMaterial({ map: rugTexture, roughness: 0.98 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.005;
    scene.add(rug);

    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.6),
      new THREE.MeshStandardMaterial({ color: '#E9E3D8', roughness: 0.92 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4.6;
    scene.add(ceiling);

    // Low-profile flush ceiling light with a warm frosted diffuser.
    const fixtureMount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: '#B2A587', roughness: 0.48, metalness: 0.35 })
    );
    fixtureMount.position.set(0, 4.56, 0);
    const fixtureShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.34, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: '#E7DFD0', roughness: 0.55 })
    );
    fixtureShade.position.set(0, 4.48, 0);
    const fixtureDiffuser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.025, 32),
      new THREE.MeshStandardMaterial({
        color: '#FFF3D6',
        emissive: '#FFE2A8',
        emissiveIntensity: 0.22,
        roughness: 0.38,
      })
    );
    fixtureDiffuser.position.set(0, 4.415, 0);
    scene.add(fixtureMount, fixtureShade, fixtureDiffuser);

    // North Wall (Behind Desk, z = -4.8)
    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 4.6), wallMat);
    northWall.position.set(0, 2.3, -4.8);
    scene.add(northWall);

    // West Wall (Roadmap Wall, x = -4.8)
    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 4.6), wallMat);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-4.8, 2.3, 0);
    scene.add(westWall);

    // East Wall (Portfolio & Interview Wall, x = +4.8)
    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 4.6), wallMat);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(4.8, 2.3, 0);
    scene.add(eastWall);

    // South Wall (Panoramic Night Window Wall, z = +4.8)
    const southLeft = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.6), wallMat);
    southLeft.rotation.y = Math.PI;
    southLeft.position.set(-3.5, 2.3, 4.8);
    const southRight = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.6), wallMat);
    southRight.rotation.y = Math.PI;
    southRight.position.set(3.5, 2.3, 4.8);
    const southTop = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.0), wallMat);
    southTop.rotation.y = Math.PI;
    southTop.position.set(0, 4.1, 4.8);
    const southBottom = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.8), wallMat);
    southBottom.rotation.y = Math.PI;
    southBottom.position.set(0, 0.4, 4.8);
    scene.add(southLeft, southRight, southTop, southBottom);

    // Warm skirting boards and simple crown molding give the room a lived-in finish.
    const wallFinish = new THREE.Group();
    const addWallRail = (width, height, depth, x, y, z, material) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      rail.position.set(x, y, z);
      wallFinish.add(rail);
    };

    // Baseboards follow each wall, with the south rail continuing under the window.
    addWallRail(9.6, 0.18, 0.1, 0, 0.12, -4.68, wallWoodMat);
    addWallRail(0.1, 0.18, 9.6, -4.68, 0.12, 0, wallWoodMat);
    addWallRail(0.1, 0.18, 9.6, 4.68, 0.12, 0, wallWoodMat);
    addWallRail(9.6, 0.18, 0.1, 0, 0.12, 4.68, wallWoodMat);

    // A narrow ceiling molding softens the wall-to-ceiling joins.
    addWallRail(9.6, 0.12, 0.12, 0, 4.48, -4.68, crownMat);
    addWallRail(0.12, 0.12, 9.6, -4.68, 4.48, 0, crownMat);
    addWallRail(0.12, 0.12, 9.6, 4.68, 4.48, 0, crownMat);
    addWallRail(9.6, 0.12, 0.12, 0, 4.48, 4.68, crownMat);

    // A small corkboard above the study area makes the north wall feel personal.
    const pinboardTexture = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#A9774F';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i += 1) {
        const x = (i * 47) % w;
        const y = (i * 83) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,224,178,0.12)' : 'rgba(60,35,20,0.1)';
        ctx.fillRect(x, y, 2, 2);
      }

      const notes = [
        { x: 28, y: 36, width: 124, height: 142, color: '#F3E8C8', title: 'THIS WEEK', lines: ['Study', 'Build', 'Rest'] },
        { x: 174, y: 64, width: 132, height: 130, color: '#D8E3CB', title: 'PROJECT', lines: ['Plan →', 'Make →', 'Improve'] },
        { x: 328, y: 30, width: 144, height: 152, color: '#E8D3C6', title: 'REMEMBER', lines: ['Small steps', 'count too'] },
      ];
      notes.forEach((note) => {
        ctx.fillStyle = 'rgba(45,32,22,0.2)';
        ctx.fillRect(note.x + 5, note.y + 6, note.width, note.height);
        ctx.fillStyle = note.color;
        ctx.fillRect(note.x, note.y, note.width, note.height);
        ctx.beginPath();
        ctx.arc(note.x + note.width / 2, note.y + 8, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#A44738';
        ctx.fill();
        ctx.fillStyle = '#55504A';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText(note.title, note.x + 10, note.y + 26);
        ctx.font = '15px sans-serif';
        note.lines.forEach((line, index) => ctx.fillText(line, note.x + 10, note.y + 58 + index * 23));
      });
    }, 512, 224);

    const pinboardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 1.42, 0.12),
      wallWoodMat
    );
    pinboardFrame.position.set(0, 2.75, -4.69);
    const pinboardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.72, 1.24),
      new THREE.MeshStandardMaterial({ map: pinboardTexture, roughness: 0.98 })
    );
    pinboardFace.position.set(0, 2.75, -4.62);
    scene.add(wallFinish, pinboardFrame, pinboardFace);

    // A painted timber window frame, sill, and simple muntins make the opening
    // read like a real bedroom window rather than a glass display panel.
    const windowTrimMat = new THREE.MeshStandardMaterial({
      color: '#E6D9C4', roughness: 0.72,
    });
    const winFrameTop = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.14, 0.2), windowTrimMat);
    winFrameTop.position.set(0, 3.58, 4.72);
    const winFrameBot = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.18, 0.34), wallWoodMat);
    winFrameBot.position.set(0, 0.82, 4.66);
    const windowFrameSides = [-2.22, 2.22].map((x) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.86, 0.2), windowTrimMat);
      side.position.set(x, 2.2, 4.72);
      return side;
    });
    const windowMuntins = [
      new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.72, 0.12), windowTrimMat),
      new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.075, 0.12), windowTrimMat),
    ];
    windowMuntins[0].position.set(0, 2.2, 4.72);
    windowMuntins[1].position.set(0, 2.2, 4.72);
    const winGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.8),
      new THREE.MeshPhysicalMaterial({
        color: '#93C5FD',
        transparent: true,
        opacity: 0.14,
        roughness: 0.1,
      })
    );
    winGlass.rotation.y = Math.PI;
    winGlass.position.set(0, 2.2, 4.8);

    // Distant neighborhood at night: a soft sky, moon, and apartment lights
    // sit beyond the glass instead of floating career prompts in the room.
    const nightViewTexture = createCanvasTexture((ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#17283F');
      sky.addColorStop(0.62, '#34445A');
      sky.addColorStop(1, '#887B70');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(243,232,199,0.9)';
      ctx.beginPath();
      ctx.arc(w * 0.76, h * 0.23, 26, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 34; i += 1) {
        const x = (i * 97) % w;
        const y = (i * 53) % (h * 0.52);
        ctx.fillStyle = `rgba(255,245,218,${0.35 + (i % 4) * 0.12})`;
        ctx.fillRect(x, y, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      }
      const buildings = [
        { x: 0, width: 105, top: 0.43, color: '#263342' },
        { x: 92, width: 128, top: 0.34, color: '#202E3D' },
        { x: 208, width: 100, top: 0.49, color: '#2B3743' },
        { x: 302, width: 138, top: 0.29, color: '#24303F' },
        { x: 430, width: 102, top: 0.41, color: '#1D2B3A' },
        { x: 524, width: 116, top: 0.36, color: '#293645' },
      ];
      buildings.forEach((building, index) => {
        const roof = h * building.top;
        ctx.fillStyle = building.color;
        ctx.fillRect(building.x, roof, building.width, h - roof);
        for (let row = 0; row < 5; row += 1) {
          for (let col = 0; col < Math.floor(building.width / 20); col += 1) {
            if ((row * 3 + col * 5 + index) % 4 === 0) continue;
            ctx.fillStyle = (row + col + index) % 3 === 0 ? '#D8B987' : '#A9B6BC';
            ctx.globalAlpha = (row + col) % 2 === 0 ? 0.68 : 0.38;
            ctx.fillRect(building.x + 9 + col * 20, roof + 12 + row * 22, 8, 11);
          }
        }
      });
      ctx.globalAlpha = 1;
    }, 640, 320);
    const nightView = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 4.4),
      new THREE.MeshBasicMaterial({ map: nightViewTexture, fog: false })
    );
    nightView.position.set(0, 2.35, 8.9);

    // Linen curtains gathered to either side of the opening.
    const curtainTexture = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#B9A88D';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 12) {
        ctx.fillStyle = x % 24 === 0 ? 'rgba(255,248,230,0.18)' : 'rgba(67,55,43,0.1)';
        ctx.fillRect(x, 0, 6, h);
      }
      ctx.fillStyle = 'rgba(255,248,230,0.24)';
      ctx.fillRect(0, 0, w, 16);
    }, 128, 256);
    const curtainMat = new THREE.MeshStandardMaterial({ map: curtainTexture, roughness: 0.98, side: THREE.DoubleSide });
    const curtainRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 4.9, 12),
      new THREE.MeshStandardMaterial({ color: '#6D5A43', metalness: 0.28, roughness: 0.5 })
    );
    curtainRod.rotation.x = Math.PI / 2;
    curtainRod.position.set(0, 3.82, 4.46);
    const curtains = [-1.88, 1.88].map((x) => {
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 2.7, 8, 1), curtainMat);
      curtain.position.set(x, 2.14, 4.43);
      return curtain;
    });
    const tiebacks = [-1.88, 1.88].map((x) => {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 20), windowTrimMat);
      tie.position.set(x, 1.55, 4.38);
      tie.rotation.y = Math.PI / 2;
      return tie;
    });
    scene.add(nightView, winFrameTop, winFrameBot, ...windowFrameSides, ...windowMuntins,
      winGlass, curtainRod, ...curtains, ...tiebacks);

    const interactiveObjects = [];

    // =========================================================
    // STATION 1 (NORTH): STUDY DESK, LAPTOP, LAMP & BOOKS
    // =========================================================
    const deskGroup = new THREE.Group();
    deskGroup.position.set(0, 0, -2.8);

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.5), darkWoodMat);
    deskTop.position.y = 0.96;
    const deskApron = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.14, 0.07), deskEdgeMat);
    deskApron.position.set(0, 0.82, 0.69);
    const deskSideAprons = [-1.82, 1.82].map((x) => {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 1.28), deskEdgeMat);
      apron.position.set(x, 0.82, 0);
      return apron;
    });

    const legGeo = new THREE.BoxGeometry(0.1, 0.96, 0.1);
    [
      [-1.75, 0.48, -0.62],
      [1.75, 0.48, -0.62],
      [-1.75, 0.48, 0.62],
      [1.75, 0.48, 0.62],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, trimMat);
      leg.position.set(lx, ly, lz);
      deskGroup.add(leg);
    });

    // Brushed brass desk lamp
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.05, 20), lampMat);
    lampBase.position.set(-1.35, 1.06, -0.2);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 12), lampMat);
    lampStem.position.set(-1.35, 1.45, -0.2);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 20), lampMat);
    lampShade.position.set(-1.25, 1.82, -0.14);
    lampShade.rotation.z = -0.35;

    // Stacked Textbooks (DSA, DBMS, Node.js)
    [
      { title: 'DSA', color: '#1E3A8A' },
      { title: 'DBMS', color: '#7F1D1D' },
      { title: 'Node.js', color: '#065F46' },
    ].forEach((b, i) => {
      const spineTex = createCanvasTexture((ctx, w, h) => {
        ctx.fillStyle = b.color;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#F0F6FC';
        ctx.font = 'bold 24px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.title, w / 2, h / 2);
      }, 256, 64);

      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.1, 0.44),
        [
          new THREE.MeshStandardMaterial({ color: b.color }),
          new THREE.MeshStandardMaterial({ color: b.color }),
          new THREE.MeshStandardMaterial({ color: b.color }),
          new THREE.MeshStandardMaterial({ color: b.color }),
          new THREE.MeshStandardMaterial({ map: spineTex }),
          new THREE.MeshStandardMaterial({ color: b.color }),
        ]
      );
      book.position.set(1.25, 1.08 + i * 0.1, 0.08);
      book.rotation.y = (i - 1) * 0.08;
      deskGroup.add(book);
    });

    // Coffee Mug
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.075, 0.17, 20),
      new THREE.MeshStandardMaterial({ color: '#30363D', roughness: 0.35 })
    );
    mug.position.set(0.82, 1.12, 0.28);
    const mugHandle = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.012, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#30363D', roughness: 0.38 })
    );
    mugHandle.position.set(0.91, 1.12, 0.28);
    const mugCoaster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.014, 24),
      deskEdgeMat
    );
    mugCoaster.position.set(0.82, 1.027, 0.28);

    // A simple upholstered study chair sits in front of the desk.
    const chairGroup = new THREE.Group();
    chairGroup.position.set(0, 0, -1.52);
    const chairFrameMat = new THREE.MeshStandardMaterial({ color: '#343B3D', roughness: 0.72 });
    const chairFabricMat = new THREE.MeshStandardMaterial({ color: '#46534F', roughness: 0.96 });
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.56), chairFabricMat);
    chairSeat.position.set(0, 0.51, 0);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.09), chairFabricMat);
    chairBack.position.set(0, 0.88, 0.27);
    const chairLegGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.48, 10);
    [-0.23, 0.23].forEach((x) => {
      [-0.2, 0.2].forEach((z) => {
        const leg = new THREE.Mesh(chairLegGeo, chairFrameMat);
        leg.position.set(x, 0.24, z);
        chairGroup.add(leg);
      });
    });
    const chairBackSupports = [-0.24, 0.24].map((x) => {
      const support = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.62, 0.045), chairFrameMat);
      support.position.set(x, 0.78, 0.25);
      return support;
    });
    chairGroup.add(chairSeat, chairBack, ...chairBackSupports);
    scene.add(chairGroup);

    // Glowing CareerOS Laptop
    const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.04, 0.88), trimMat);
    laptopBase.position.set(0, 1.05, 0.12);

    const laptopScreenTex = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#0D1117';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#161B22';
      ctx.fillRect(0, 0, w, 54);
      ctx.fillStyle = '#D4AF37';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('CareerOS — Discovery', 22, 35);
      ctx.fillStyle = '#2EA043';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('CLICK TO OPEN', w - 145, 34);

      ctx.fillStyle = '#161B22';
      ctx.fillRect(22, 76, w - 44, 110);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 76, w - 44, 110);
      ctx.fillStyle = '#F0F6FC';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('01. Student Profile & Career Track Match', 40, 118);
      ctx.fillStyle = '#8B949E';
      ctx.font = '14px sans-serif';
      ctx.fillText('Select skills, compare top 3 roles & lock target track', 40, 152);
    }, 512, 340);

    const laptopLid = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.86, 0.04), trimMat);
    laptopLid.position.set(0, 1.46, -0.3);
    laptopLid.rotation.x = -0.14;

    const laptopDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.78),
      new THREE.MeshBasicMaterial({ map: laptopScreenTex })
    );
    laptopDisplay.position.set(0, 1.46, -0.275);
    laptopDisplay.rotation.x = -0.14;
    laptopDisplay.userData = {
      station: 'discovery',
      hoverTitle: 'Open 1. Career Discovery (Laptop)',
    };
    interactiveObjects.push(laptopDisplay);

    deskGroup.add(
      deskTop,
      deskApron,
      ...deskSideAprons,
      lampBase,
      lampStem,
      lampShade,
      mug,
      mugHandle,
      mugCoaster,
      laptopBase,
      laptopLid,
      laptopDisplay
    );
    scene.add(deskGroup);

    // =========================================================
    // STATION 2 (WEST WALL): 12-WEEK ROADMAP BOARD & STICKY NOTES
    // =========================================================
    const roadmapTex = createCanvasTexture((ctx, w, h) => {
      // Cork backing surrounds a printed planner pinned to the student-room wall.
      ctx.fillStyle = '#A97953';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i += 1) {
        const x = (i * 47) % w;
        const y = (i * 83) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,224,178,0.1)' : 'rgba(60,35,20,0.08)';
        ctx.fillRect(x, y, 2, 2);
      }

      ctx.fillStyle = 'rgba(48, 31, 20, 0.18)';
      ctx.fillRect(32, 28, w - 58, h - 48);
      ctx.fillStyle = '#F3EDE0';
      ctx.fillRect(24, 20, w - 58, h - 48);
      ctx.strokeStyle = '#D3C8B4';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 20, w - 58, h - 48);

      // Colored push pins hold the paper in place.
      [[40, 32], [w - 56, 32]].forEach(([x, y], index) => {
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fillStyle = index === 0 ? '#B65345' : '#567666';
        ctx.fill();
      });

      ctx.fillStyle = '#40564D';
      ctx.fillRect(42, 42, w - 94, 62);
      ctx.fillStyle = '#F8F4EA';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('12-WEEK STUDY PLAN', 60, 72);
      ctx.fillStyle = '#E2E6DB';
      ctx.font = '15px sans-serif';
      ctx.fillText('Learn a little • build often • review weekly', 60, 92);

      const phases = [
        {
          title: 'FOUNDATIONS',
          tint: '#E2E9DD',
          accent: '#6F8C72',
          weeks: [
            'Core concepts',
            'Problem solving',
            'SQL & data basics',
            'APIs & Git',
          ],
        },
        {
          title: 'BUILD',
          tint: '#F0E3CF',
          accent: '#B27A4D',
          weeks: [
            'Frontend features',
            'Backend practice',
            'Build a project',
            'Test & improve',
          ],
        },
        {
          title: 'GET READY',
          tint: '#DFE8EB',
          accent: '#66838A',
          weeks: [
            'Resume review',
            'System design',
            'Mock interviews',
            'Apply & reflect',
          ],
        },
      ];

      const columnWidth = 214;
      phases.forEach((phase, phaseIndex) => {
        const x = 42 + phaseIndex * 224;
        ctx.fillStyle = phase.tint;
        ctx.fillRect(x, 118, columnWidth, 276);
        ctx.fillStyle = phase.accent;
        ctx.fillRect(x, 118, columnWidth, 34);
        ctx.fillStyle = '#FFFDF8';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(phase.title, x + 12, 141);

        phase.weeks.forEach((focus, weekIndex) => {
          const week = phaseIndex * 4 + weekIndex + 1;
          const y = 160 + weekIndex * 56;
          ctx.fillStyle = '#FBF8F1';
          ctx.fillRect(x + 7, y, columnWidth - 14, 48);
          ctx.strokeStyle = '#D9D0C2';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 7, y, columnWidth - 14, 48);
          ctx.strokeStyle = '#8D9C87';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 16, y + 15, 16, 16);
          ctx.fillStyle = '#7E776D';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText(`WEEK ${String(week).padStart(2, '0')}`, x + 42, y + 19);
          ctx.fillStyle = '#3F4741';
          ctx.font = '15px sans-serif';
          ctx.fillText(focus, x + 42, y + 37);
        });
      });

      ctx.fillStyle = '#81796D';
      ctx.font = 'italic 13px sans-serif';
      ctx.fillText('Tick off each week as you go', 44, 420);
    }, 768, 460);

    const roadmapFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.2, 3.58),
      darkWoodMat
    );
    roadmapFrame.position.set(-4.67, 2.25, -1.2);
    const roadmapBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.05),
      new THREE.MeshStandardMaterial({ map: roadmapTex, roughness: 0.92 })
    );
    roadmapBoard.rotation.y = Math.PI / 2;
    roadmapBoard.position.set(-4.59, 2.25, -1.2);
    roadmapBoard.userData = {
      station: 'roadmap',
      hoverTitle: 'Open 2. Skill-Gap & 12-Week Roadmap',
    };
    scene.add(roadmapFrame, roadmapBoard);
    interactiveObjects.push(roadmapBoard);

    // =========================================================
    // STATION 3 (EAST WALL): PORTFOLIO SHOWCASE & ATS BOARD
    // =========================================================
    const portfolioTex = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#161B22';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2EA043';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, w - 28, h - 28);

      ctx.fillStyle = '#F0F6FC';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('PORTFOLIO BUILDS & ATS REWRITER', 42, 70);
      ctx.fillStyle = '#2EA043';
      ctx.font = '18px monospace';
      ctx.fillText('CLICK TO GENERATE PROJECTS & SCORE RESUME BULLETS', 42, 104);

      ['Project 01: Full-Stack SaaS', 'Project 02: Distributed API', 'ATS Keyword Fit: score your resume'].forEach(
        (item, idx) => {
          const y = 145 + idx * 92;
          ctx.fillStyle = '#0D1117';
          ctx.fillRect(42, y, w - 84, 72);
          ctx.strokeStyle = '#30363D';
          ctx.lineWidth = 2;
          ctx.strokeRect(42, y, w - 84, 72);
          ctx.fillStyle = '#D4AF37';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText(item, 64, y + 44);
        }
      );
    }, 768, 460);

    const portfolioBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.95),
      new THREE.MeshStandardMaterial({ map: portfolioTex, roughness: 0.35 })
    );
    portfolioBoard.rotation.y = -Math.PI / 2;
    portfolioBoard.position.set(4.74, 2.2, -1.2);
    portfolioBoard.userData = {
      station: 'portfolio',
      hoverTitle: 'Open 3. Resume & Gap-Closing Projects',
    };
    scene.add(portfolioBoard);
    interactiveObjects.push(portfolioBoard);

    // A student project shelf frames the portfolio board like a real display
    // shelf, with a few books and personal objects to break up the flat wall.
    const shelfGroup = new THREE.Group();
    const shelfBoard = (y) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 3.55), darkWoodMat);
      board.position.set(4.51, y, -1.2);
      shelfGroup.add(board);
      const frontLip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 3.55), deskEdgeMat);
      frontLip.position.set(4.29, y + 0.015, -1.2);
      shelfGroup.add(frontLip);
    };
    shelfBoard(1.14);
    shelfBoard(3.34);
    [-2.91, 0.51].forEach((z) => {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.12), darkWoodMat);
      upright.position.set(4.54, 2.24, z);
      shelfGroup.add(upright);
      [1.2, 3.29].forEach((y) => {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.045), deskEdgeMat);
        bracket.position.set(4.37, y, z + (z < -1 ? 0.08 : -0.08));
        shelfGroup.add(bracket);
      });
    });

    const shelfBookColors = ['#71816C', '#B47C55', '#596D7B', '#A45F50', '#D2BE91'];
    shelfBookColors.forEach((color, index) => {
      const height = 0.42 + (index % 3) * 0.09;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, height, 0.15 + (index % 2) * 0.025),
        new THREE.MeshStandardMaterial({ color, roughness: 0.86 })
      );
      book.position.set(4.43, 1.2 + height / 2, -2.38 + index * 0.19);
      book.rotation.x = (index % 2 ? 1 : -1) * 0.035;
      shelfGroup.add(book);
      const spineLine = new THREE.Mesh(new THREE.BoxGeometry(0.012, height * 0.72, 0.17), windowTrimMat);
      spineLine.position.set(4.309, book.position.y, book.position.z);
      shelfGroup.add(spineLine);
    });

    // Small potted plant and a framed snapshot on the top ledge.
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.1, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: '#B56F50', roughness: 0.88 })
    );
    pot.position.set(4.43, 3.505, 0.03);
    const plantStemMat = new THREE.MeshStandardMaterial({ color: '#56735B', roughness: 0.9 });
    const plantLeaves = [-0.18, -0.08, 0, 0.1, 0.2].map((offset, index) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), plantStemMat);
      leaf.scale.set(0.65, 1.5, 0.65);
      leaf.position.set(4.42 + (index % 2 ? 0.07 : -0.07), 3.7 + (index % 3) * 0.075, offset);
      leaf.rotation.z = offset * 2;
      return leaf;
    });
    const snapshotFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.56, 0.46),
      wallWoodMat
    );
    snapshotFrame.position.set(4.53, 3.65, -2.35);
    const snapshot = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.48),
      new THREE.MeshStandardMaterial({ color: '#B7C5B4', roughness: 0.8 })
    );
    snapshot.rotation.y = -Math.PI / 2;
    snapshot.position.set(4.475, 3.65, -2.35);
    shelfGroup.add(pot, snapshotFrame, snapshot, ...plantLeaves);
    scene.add(shelfGroup);

    // =========================================================
    // STATION 4 (SOUTH-EAST): MOCK INTERVIEW & READINESS WALL
    // =========================================================
    const drawInterview = (ctx, w, h) => {
      ctx.fillStyle = '#161B22';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 8;
      ctx.strokeRect(12, 12, w - 24, h - 24);

      ctx.fillStyle = '#D4AF37';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('AI MOCK INTERVIEW BOOTH', 36, 64);
      ctx.fillStyle = '#F0F6FC';
      ctx.font = 'bold 44px monospace';
      ctx.fillText(`READINESS: ${scoreRef.current}%`, 36, 140);
      ctx.fillStyle = '#8B949E';
      ctx.font = '18px sans-serif';
      ctx.fillText('Click booth to practice role Q&A + view 4-pillar score', 36, 200);
    };
    const interviewTex = createCanvasTexture(drawInterview, 640, 380);
    redrawReadinessRef.current = () => {
      drawInterview(interviewTex.image.getContext('2d'), 640, 380);
      interviewTex.needsUpdate = true;
    };

    const interviewPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.45),
      new THREE.MeshStandardMaterial({ map: interviewTex, roughness: 0.35 })
    );
    interviewPanel.rotation.y = -Math.PI / 2;
    interviewPanel.position.set(4.74, 2.05, 2.5);
    interviewPanel.userData = {
      station: 'interview',
      hoverTitle: 'Open 4. Mock Interview & Readiness',
    };
    scene.add(interviewPanel);
    interactiveObjects.push(interviewPanel);

    // Compact acoustic interview booth: felt side wings, a soft overhead
    // canopy, a small counter, and a waiting chair make the station feel usable.
    const boothFeltMat = new THREE.MeshStandardMaterial({ color: '#46544E', roughness: 0.98 });
    const boothWoodMat = new THREE.MeshStandardMaterial({ map: deskWoodTexture, roughness: 0.66 });
    const boothGroup = new THREE.Group();
    [1.38, 3.62].forEach((z) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.32, 0.14), boothFeltMat);
      wing.position.set(4.24, 1.9, z);
      boothGroup.add(wing);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.34, 0.17), boothWoodMat);
      edge.position.set(3.76, 1.9, z);
      boothGroup.add(edge);
    });
    const boothCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.12, 2.48),
      boothWoodMat
    );
    boothCanopy.position.set(4.27, 3.12, 2.5);
    const boothCanopyUnderside = new THREE.Mesh(
      new THREE.BoxGeometry(0.94, 0.025, 2.28),
      new THREE.MeshStandardMaterial({ color: '#D6CDBD', roughness: 0.92 })
    );
    boothCanopyUnderside.position.set(4.27, 3.045, 2.5);

    // A slim counter below the wall display keeps the booth functional but open.
    const boothCounter = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 1.22), boothWoodMat);
    boothCounter.position.set(4.48, 1.03, 2.5);
    const boothCounterApron = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 1.08), deskEdgeMat);
    boothCounterApron.position.set(4.63, 0.83, 2.5);
    const boothCounterSupports = [1.98, 3.02].map((z) => {
      const support = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.82, 0.07), deskEdgeMat);
      support.position.set(4.65, 0.47, z);
      return support;
    });

    // A simple upholstered chair faces the readiness display.
    const boothChairMat = new THREE.MeshStandardMaterial({ color: '#58635C', roughness: 0.95 });
    const boothSeat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.62), boothChairMat);
    boothSeat.position.set(3.46, 0.55, 2.5);
    const boothBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.62), boothChairMat);
    // The back faces the room entrance, leaving the seated side pointed at the counter.
    boothBack.position.set(3.15, 0.94, 2.5);
    const boothSeatLegs = [2.27, 2.73].flatMap((z) => [
      [3.24, z], [3.67, z],
    ]).map(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.5, 8), trimMat);
      leg.position.set(x, 0.27, z);
      return leg;
    });
    boothGroup.add(boothCanopy, boothCanopyUnderside, boothCounter, boothCounterApron,
      ...boothCounterSupports, boothSeat, boothBack, ...boothSeatLegs);
    scene.add(boothGroup);

    // A small tabletop mic sits on the counter, clear of the path from the chair.
    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 20), trimMat);
    micBase.position.set(4.46, 1.105, 2.5);
    const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.38, 12), goldMat);
    micPole.position.set(4.46, 1.31, 2.5);
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), goldMat);
    micHead.position.set(4.46, 1.55, 2.5);
    scene.add(micBase, micPole, micHead);

    // --- CONTROLS: WASD WALK + MOUSE DRAG LOOK + CLICK OBJECTS ---
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        return;
      }
      keysPressedRef.current[e.code] = true;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        autoGlideRef.current = false;
      }
    };
    const handleKeyUp = (e) => {
      keysPressedRef.current[e.code] = false;
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const handlePointerDown = (e) => {
      isDraggingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      downPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveObjects, false);
      if (hits.length > 0 && hits[0].object.userData?.hoverTitle) {
        setHoveredLabel(hits[0].object.userData.hoverTitle);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredLabel('');
        renderer.domElement.style.cursor = isDraggingRef.current ? 'grabbing' : 'grab';
      }

      if (!isDraggingRef.current) return;
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        autoGlideRef.current = false;
        yawRef.current -= dx * 0.0042;
        pitchRef.current = Math.max(
          -0.65,
          Math.min(0.65, pitchRef.current - dy * 0.0042)
        );
      }
    };

    const handlePointerUp = (e) => {
      isDraggingRef.current = false;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist < 5) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveObjects, false);
        if (hits.length > 0 && hits[0].object.userData?.station) {
          goToStationRef.current(hits[0].object.userData.station, true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    const currentLook = ROOM_STATIONS.center.lookAt.clone();
    const clock = new THREE.Clock();

    const animate = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (autoGlideRef.current) {
        camera.position.lerp(targetPosRef.current, delta * 3.2);
        currentLook.lerp(targetLookRef.current, delta * 3.2);
        camera.lookAt(currentLook);

        const dir = new THREE.Vector3()
          .subVectors(currentLook, camera.position)
          .normalize();
        yawRef.current = Math.atan2(-dir.x, -dir.z);
        pitchRef.current = Math.asin(Math.max(-0.99, Math.min(0.99, dir.y)));
      } else {
        const moveSpeed = 3.5 * delta;
        const forward = new THREE.Vector3(
          -Math.sin(yawRef.current),
          0,
          -Math.cos(yawRef.current)
        );
        const right = new THREE.Vector3(
          Math.cos(yawRef.current),
          0,
          -Math.sin(yawRef.current)
        );

        const keys = keysPressedRef.current;
        if (keys['KeyW'] || keys['ArrowUp']) camera.position.addScaledVector(forward, moveSpeed);
        if (keys['KeyS'] || keys['ArrowDown']) camera.position.addScaledVector(forward, -moveSpeed);
        if (keys['KeyA'] || keys['ArrowLeft']) camera.position.addScaledVector(right, -moveSpeed);
        if (keys['KeyD'] || keys['ArrowRight']) camera.position.addScaledVector(right, moveSpeed);

        // Keep actor comfortably inside the 4 walls
        camera.position.x = Math.max(-4.0, Math.min(4.0, camera.position.x));
        camera.position.z = Math.max(-1.6, Math.min(4.0, camera.position.z));
        camera.position.y = 1.85;

        const lookTarget = new THREE.Vector3(
          camera.position.x - Math.sin(yawRef.current) * Math.cos(pitchRef.current),
          camera.position.y + Math.sin(pitchRef.current),
          camera.position.z - Math.cos(yawRef.current) * Math.cos(pitchRef.current)
        );
        currentLook.copy(lookTarget);
        camera.lookAt(lookTarget);
      }

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      redrawReadinessRef.current = null;
      scene.traverse((obj) => {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          m.map?.dispose();
          m.dispose();
        });
      });
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    scoreRef.current = readinessScore;
    redrawReadinessRef.current?.();
  }, [readinessScore]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070A0F] select-none">
      {/* Full-Screen 3D Room Canvas */}
      <div
        ref={mountRef}
        role="img"
        aria-label="3D career studio room. Use the buttons at the bottom to open each station."
        className="w-full h-full"
      />

      {/* Hover Tooltip for Interactive Room Objects */}
      {hoveredLabel && !activeModule && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-[#161B22]/95 border border-[#D4AF37] text-xs font-mono text-[#D4AF37] shadow-lg">
          {hoveredLabel}
        </div>
      )}

      {/* Floating Minimal Top HUD */}
      <header className="fixed top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3 bg-[#161B22]/90 backdrop-blur-md border border-[#30363D] px-4 py-2 rounded-2xl shadow-xl">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <span className="font-bold text-sm text-[#F0F6FC]">
            Career<span className="text-[#D4AF37]">OS</span>
          </span>
          <span className="hidden lg:inline text-[11px] font-mono text-[#8B949E] border-l border-[#30363D] pl-3">
            WASD / Arrows to walk · Drag mouse to look · Click any board/laptop
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 bg-[#161B22]/90 backdrop-blur-md border border-[#30363D] px-3.5 py-2 rounded-2xl shadow-xl">
          <span className="text-[11px] uppercase tracking-wider text-[#8B949E] font-semibold">
            Readiness
          </span>
          <span className="font-mono text-sm font-bold text-[#D4AF37]">
            {readinessScore}%
          </span>

          <button
            type="button"
            onClick={onLoadSample}
            className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#D4AF37] hover:bg-[#c5a02e] text-[#0D1117] transition"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Load Sample</span>
          </button>

          <button
            type="button"
            onClick={onOpenKeyModal}
            title={engineMode}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#0D1117] border border-[#30363D] hover:border-[#D4AF37] text-[#F0F6FC] transition"
          >
            <Key className="w-3 h-3 text-[#D4AF37]" />
            <span className="hidden sm:inline">AI Key</span>
          </button>
        </div>
      </header>

      {/* Contextual In-Room Overlay Drawer (Opens ONLY when you inspect a station) */}
      {children}

      {/* Bottom Room Station Movement Bar */}
      <nav
        aria-label="Room Navigation"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 px-3 w-full max-w-4xl"
      >
        <div className="bg-[#161B22]/92 backdrop-blur-md border border-[#30363D] rounded-2xl p-2 shadow-2xl flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => goToStation('center', false)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
              currentStation === 'center' && !activeModule
                ? 'bg-[#D4AF37] text-[#0D1117] font-bold'
                : 'bg-[#0D1117] text-[#8B949E] hover:text-[#F0F6FC] border border-[#30363D]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Center</span>
          </button>

          <button
            type="button"
            onClick={() => goToStation('discovery', true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeModule === 'discovery'
                ? 'bg-[#D4AF37] text-[#0D1117]'
                : 'bg-[#0D1117] text-[#F0F6FC] border border-[#30363D] hover:border-[#D4AF37]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Desk: Discovery</span>
          </button>

          <button
            type="button"
            onClick={() => goToStation('roadmap', true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeModule === 'roadmap'
                ? 'bg-[#D4AF37] text-[#0D1117]'
                : 'bg-[#0D1117] text-[#F0F6FC] border border-[#30363D] hover:border-[#D4AF37]'
            }`}
          >
            <span>Wall: 12-Wk Roadmap</span>
          </button>

          <button
            type="button"
            onClick={() => goToStation('portfolio', true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeModule === 'portfolio'
                ? 'bg-[#D4AF37] text-[#0D1117]'
                : 'bg-[#0D1117] text-[#F0F6FC] border border-[#30363D] hover:border-[#D4AF37]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Shelf: Resume & Projects</span>
          </button>

          <button
            type="button"
            onClick={() => goToStation('interview', true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeModule === 'interview'
                ? 'bg-[#D4AF37] text-[#0D1117]'
                : 'bg-[#0D1117] text-[#F0F6FC] border border-[#30363D] hover:border-[#D4AF37]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Booth: Mock Interview</span>
          </button>

          <button
            type="button"
            onClick={() => goToStation('window', false)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
              currentStation === 'window' && !activeModule
                ? 'bg-[#D4AF37] text-[#0D1117] font-bold'
                : 'bg-[#0D1117] text-[#8B949E] hover:text-[#F0F6FC] border border-[#30363D]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Window</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
