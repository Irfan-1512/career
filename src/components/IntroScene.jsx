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
    targetPosRef.current.copy(st.pos);
    targetLookRef.current.copy(st.lookAt);
    autoGlideRef.current = true;
    if (openPanel && onSelectStation) {
      onSelectStation(key);
    }
  };

  goToStationRef.current = goToStation;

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
    camera.position.copy(ROOM_STATIONS.center.pos);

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
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#131924',
      roughness: 0.85,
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
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: '#1A202C',
      roughness: 0.45,
      metalness: 0.2,
    });

    // --- ENCLOSED 4-WALL STUDIO ROOM (9.6m x 9.6m x 4.6m) ---
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.6),
      new THREE.MeshStandardMaterial({ color: '#0D1117', roughness: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Subtle architectural rug / grid in center
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshStandardMaterial({ color: '#111620', roughness: 0.9 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.005;
    scene.add(rug);

    const rugBorder = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(5.6, 0.01, 5.6)),
      new THREE.LineBasicMaterial({ color: '#D4AF37' })
    );
    rugBorder.position.y = 0.01;
    scene.add(rugBorder);

    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.6),
      new THREE.MeshStandardMaterial({ color: '#0B0F17', roughness: 0.9 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4.6;
    scene.add(ceiling);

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

    // South Window Frame & Outside Night Confusion Tags
    const winFrameTop = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.16, 0.25), goldMat);
    winFrameTop.position.set(0, 3.6, 4.78);
    const winFrameBot = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.18, 0.3), goldMat);
    winFrameBot.position.set(0, 0.8, 4.78);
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
    scene.add(winFrameTop, winFrameBot, winGlass);

    const outsideTags = [
      { text: 'AI or Web?', pos: [-1.4, 2.8, 6.8] },
      { text: 'What projects?', pos: [1.5, 2.4, 7.2] },
      { text: 'No roadmap', pos: [-0.4, 1.5, 6.5] },
    ].map(({ text, pos }) => {
      const tex = createCanvasTexture((ctx, w, h) => {
        ctx.fillStyle = 'rgba(22, 27, 34, 0.9)';
        ctx.fillRect(6, 6, w - 12, h - 12);
        ctx.strokeStyle = '#30363D';
        ctx.lineWidth = 4;
        ctx.strokeRect(6, 6, w - 12, h - 12);
        ctx.fillStyle = '#8B949E';
        ctx.font = 'bold 30px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, w / 2, h / 2);
      }, 340, 90);
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true })
      );
      sprite.position.set(...pos);
      sprite.scale.set(1.6, 0.45, 1);
      scene.add(sprite);
      return { sprite, baseY: pos[1] };
    });

    const interactiveObjects = [];

    // =========================================================
    // STATION 1 (NORTH): STUDY DESK, LAPTOP, LAMP & BOOKS
    // =========================================================
    const deskGroup = new THREE.Group();
    deskGroup.position.set(0, 0, -2.8);

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.5), darkWoodMat);
    deskTop.position.y = 0.96;
    const deskTrim = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.03, 1.52), goldMat);
    deskTrim.position.y = 1.02;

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

    // Gold Desk Lamp
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.05, 20), goldMat);
    lampBase.position.set(-1.35, 1.06, -0.2);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 12), goldMat);
    lampStem.position.set(-1.35, 1.45, -0.2);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 20), goldMat);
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
      deskTrim,
      lampBase,
      lampStem,
      lampShade,
      mug,
      laptopBase,
      laptopLid,
      laptopDisplay
    );
    scene.add(deskGroup);

    // =========================================================
    // STATION 2 (WEST WALL): 12-WEEK ROADMAP BOARD & STICKY NOTES
    // =========================================================
    const roadmapTex = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#161B22';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, w - 28, h - 28);

      ctx.fillStyle = '#D4AF37';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText('12-WEEK PLACEMENT ROADMAP', 44, 72);
      ctx.fillStyle = '#8B949E';
      ctx.font = '18px monospace';
      ctx.fillText('CLICK WALL BOARD TO OPEN CHECKLIST & SKILL GAP', 44, 106);

      const nodes = [
        { x: 130, y: 210, label: 'WK 1-4: Foundations', done: true },
        { x: 380, y: 290, label: 'WK 5-8: Core Stack', done: true },
        { x: 630, y: 210, label: 'WK 9-12: Interviews', done: false },
      ];

      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      ctx.lineTo(nodes[1].x, nodes[1].y);
      ctx.lineTo(nodes[2].x, nodes[2].y);
      ctx.stroke();

      nodes.forEach((n) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, 24, 0, Math.PI * 2);
        ctx.fillStyle = n.done ? '#D4AF37' : '#0D1117';
        ctx.fill();
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = '#F0F6FC';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(n.label, n.x - 80, n.y + 52);
      });
    }, 768, 460);

    const roadmapBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.05),
      new THREE.MeshStandardMaterial({ map: roadmapTex, roughness: 0.35 })
    );
    roadmapBoard.rotation.y = Math.PI / 2;
    roadmapBoard.position.set(-4.74, 2.25, -1.2);
    roadmapBoard.userData = {
      station: 'roadmap',
      hoverTitle: 'Open 2. Skill-Gap & 12-Week Roadmap',
    };
    scene.add(roadmapBoard);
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

    // Studio Mic Stand next to Interview Booth
    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 20), trimMat);
    micBase.position.set(3.9, 0.025, 2.5);
    const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 12), goldMat);
    micPole.position.set(3.9, 0.75, 2.5);
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), goldMat);
    micHead.position.set(3.9, 1.5, 2.5);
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

      outsideTags.forEach((item, idx) => {
        item.sprite.position.y =
          item.baseY + Math.sin(elapsed * 1.5 + idx * 1.3) * 0.08;
      });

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