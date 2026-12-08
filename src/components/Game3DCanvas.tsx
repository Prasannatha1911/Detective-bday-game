import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Prop3D, STAGE_MAPS_3D, WorldHotspot3D } from '../data/gameMaps';
import { soundFx } from '../utils/soundFx';

interface Game3DCanvasProps {
  levelIndex: number;
  inspectedHotspots: string[];
  isPuzzleSolved: boolean;
  isQuestionAnswered: boolean;
  revealTriggered: boolean;
  modalOpen: boolean;
  onTriggerObject: (obj: WorldHotspot3D) => void;
  onStatusToast: (msg: string) => void;
}

// Module-level reusable math helpers (zero per-frame GC allocation)
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function createFloorTexture(baseHex: string, gridHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = gridHex;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDetectiveGroup(): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  compassArrow: THREE.Mesh;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xb8935c, roughness: 0.68, metalness: 0.08 });
  const coatDarkMat = new THREE.MeshStandardMaterial({ color: 0x8f6e3e, roughness: 0.72, metalness: 0.08 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.5, metalness: 0.02 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x8c242e, roughness: 0.45, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4af63, roughness: 0.3, metalness: 0.85 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1d2330, roughness: 0.78, metalness: 0.1 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2a1d17, roughness: 0.45, metalness: 0.25 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x1c202a, roughness: 0.72, metalness: 0.12 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2c201a, roughness: 0.85, metalness: 0.05 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0cfb0, roughness: 0.55, metalness: 0.04 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.2, metalness: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const torchGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Soft contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Articulated Hip-Pivoted Legs + Boots
  const makeLeg = (xOffset: number) => {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.58, 0);

    const trouser = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.26, 6, 12), pantsMat);
    trouser.position.y = -0.22;
    trouser.castShadow = true;
    hip.add(trouser);

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.18, 12), leatherMat);
    bootShaft.position.y = -0.44;
    bootShaft.castShadow = true;
    hip.add(bootShaft);

    const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.3), leatherMat);
    bootToe.position.set(0, -0.52, 0.05);
    bootToe.castShadow = true;
    hip.add(bootToe);

    return hip;
  };

  const leftLeg = makeLeg(-0.17);
  const rightLeg = makeLeg(0.17);
  bodyGroup.add(leftLeg);
  bodyGroup.add(rightLeg);

  // Flared Trench Coat Lower Skirt & Upper Torso
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.44, 0.46, 18), coatMat);
  coatSkirt.position.y = 0.72;
  coatSkirt.castShadow = true;
  bodyGroup.add(coatSkirt);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.32, 0.48, 18), coatMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Trench Coat Capelet / Shoulders
  const capelet = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.38, 0.2, 18), coatDarkMat);
  capelet.position.y = 1.24;
  capelet.castShadow = true;
  bodyGroup.add(capelet);

  // Upturned Detective Collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.15, 16, 1, true), coatDarkMat);
  collar.material.side = THREE.DoubleSide;
  collar.position.y = 1.38;
  bodyGroup.add(collar);

  // Crisp Shirt Placket & Crimson Tie (facing +Z)
  const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.06), shirtMat);
  shirtV.position.set(0, 1.2, 0.28);
  bodyGroup.add(shirtV);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.07), tieMat);
  tie.position.set(0, 1.18, 0.295);
  bodyGroup.add(tie);

  // Lapels
  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.06), coatDarkMat);
    lapel.position.set(side * 0.1, 1.2, 0.285);
    lapel.rotation.z = side * 0.22;
    bodyGroup.add(lapel);
  });

  // Coat Belt & Brass Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.09, 18), leatherMat);
  belt.position.y = 0.92;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.05), trimMat);
  buckle.position.set(0, 0.92, 0.32);
  bodyGroup.add(buckle);

  // Brass Coat Buttons
  [0.8, 0.68].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), trimMat);
    btn.position.set(0.06, by, 0.36);
    bodyGroup.add(btn);
  });

  // Crossbody Detective Satchel
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.26), leatherMat);
  pouch.position.set(-0.36, 0.8, -0.02);
  pouch.rotation.z = 0.12;
  pouch.castShadow = true;
  bodyGroup.add(pouch);

  const pouchClasp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.06), trimMat);
  pouchClasp.position.set(-0.43, 0.8, -0.02);
  bodyGroup.add(pouchClasp);

  // Articulated Shoulder-Pivoted Arms + Hands
  const makeArm = (xOffset: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 1.28, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 6, 10), coatMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.098, 0.06, 12), coatDarkMat);
    cuff.position.y = -0.32;
    shoulder.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.y = -0.39;
    shoulder.add(hand);

    return shoulder;
  };

  const leftArm = makeArm(-0.39);
  const rightArm = makeArm(0.39);
  bodyGroup.add(leftArm);
  bodyGroup.add(rightArm);

  // Detective Magnifying Glass in Left Hand
  const magHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.2, 8), leatherMat);
  magHandle.rotation.x = Math.PI / 2.4;
  magHandle.position.set(0, -0.4, 0.12);
  leftArm.add(magHandle);

  const magRim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 18), trimMat);
  magRim.position.set(0, -0.36, 0.28);
  leftArm.add(magRim);

  // Brass Flashlight in Right Hand with glowing lens
  const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.24, 12), leatherMat);
  torchBody.rotation.x = Math.PI / 2;
  torchBody.position.set(0, -0.39, 0.13);
  rightArm.add(torchBody);

  const torchHead = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.08, 12), trimMat);
  torchHead.rotation.x = Math.PI / 2;
  torchHead.position.set(0, -0.39, 0.26);
  rightArm.add(torchHead);

  const torchLens = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), torchGlowMat);
  torchLens.position.set(0, -0.39, 0.305);
  rightArm.add(torchLens);

  // Expressive Head + Hair + Facial Features
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 20), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  bodyGroup.add(head);

  // Hair back/sides peeking below fedora
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 16, 14, 0, Math.PI * 2, 0.3, 1.5),
    hairMat
  );
  hairBack.position.set(0, 1.63, -0.02);
  hairBack.rotation.x = -0.25;
  bodyGroup.add(hairBack);

  // Eyes + Eye Glints + Eyebrows
  [-0.095, 0.095].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), eyeMat);
    eye.position.set(ex, 1.63, 0.245);
    bodyGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), glintMat);
    glint.position.set(ex + 0.014, 1.644, 0.276);
    bodyGroup.add(glint);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.02, 0.025), hairMat);
    brow.position.set(ex, 1.69, 0.245);
    brow.rotation.z = ex < 0 ? 0.14 : -0.14;
    bodyGroup.add(brow);
  });

  // Subtle sculpted nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), skinMat);
  nose.position.set(0, 1.59, 0.27);
  bodyGroup.add(nose);

  // Stylish Pinched Fedora Hat
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 1.80, 0);
  hatGroup.rotation.x = -0.06;
  bodyGroup.add(hatGroup);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.04, 24), hatMat);
  brim.scale.set(1.02, 1, 1.12);
  brim.castShadow = true;
  hatGroup.add(brim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.275, 0.25, 20), hatMat);
  crown.position.y = 0.13;
  crown.scale.set(0.96, 1, 1.08);
  crown.castShadow = true;
  hatGroup.add(crown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.276, 0.055, 20), trimMat);
  hatBand.position.y = 0.045;
  hatBand.scale.set(0.97, 1, 1.09);
  hatGroup.add(hatBand);

  // Subtle floor directional guide arrow (points toward next unlocked objective)
  const arrowGeo = new THREE.ConeGeometry(0.18, 0.42, 4);
  arrowGeo.rotateX(Math.PI / 2);
  const compassArrow = new THREE.Mesh(
    arrowGeo,
    new THREE.MeshBasicMaterial({ color: 0xc5a15a, transparent: true, opacity: 0.85 })
  );
  compassArrow.position.y = 0.06;
  root.add(compassArrow);

  return { root, bodyGroup, leftArm, rightArm, leftLeg, rightLeg, compassArrow };
}

function createPropMesh(p: Prop3D): { group: THREE.Group; pendulum?: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.set(p.x, 0, p.z);

  const mainMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(p.color),
    roughness: p.kind === 'fridge' || p.kind === 'terminal' ? 0.35 : 0.78,
    metalness: p.kind === 'fridge' || p.kind === 'machine' || p.kind === 'terminal' ? 0.55 : 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc5a15a, roughness: 0.3, metalness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.7, metalness: 0.2 });

  let pendulum: THREE.Mesh | undefined;

  if (p.kind === 'carpet') {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.04, p.d), mainMat);
    mesh.position.y = 0.02;
    mesh.receiveShadow = true;
    group.add(mesh);
    return { group };
  }

  if (p.kind === 'chasm') {
    const pit = new THREE.Mesh(
      new THREE.BoxGeometry(p.w, 0.06, p.d),
      new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.95 })
    );
    pit.position.y = 0.015;
    group.add(pit);
    return { group };
  }

  // Primary body
  const body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), mainMat);
  body.position.y = p.h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Secondary composite details (3-12 part richness!)
  if (p.kind === 'desk') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.16, 0.12, p.d + 0.16), darkMat);
    top.position.y = p.h;
    group.add(top);

    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.45, 10), goldMat);
    lampStem.position.set(-p.w * 0.32, p.h + 0.25, -0.2);
    group.add(lampStem);

    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xc5a15a, emissiveIntensity: 0.8 })
    );
    lampShade.position.set(-p.w * 0.32, p.h + 0.48, -0.2);
    group.add(lampShade);
  } else if (p.kind === 'clock') {
    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.1, 18),
      new THREE.MeshStandardMaterial({ color: 0xe8ddc5, roughness: 0.5 })
    );
    face.rotation.x = Math.PI / 2;
    face.position.set(0, p.h * 0.76, p.d / 2 + 0.04);
    group.add(face);

    pendulum = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), goldMat);
    pendulum.position.set(0, p.h * 0.42, p.d / 2 + 0.08);
    group.add(pendulum);
  } else if (p.kind === 'terminal') {
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(p.w * 0.76, 0.58, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x1d4ed8, emissiveIntensity: 0.85 })
    );
    screen.position.set(0, p.h * 0.72, p.d / 2 + 0.04);
    group.add(screen);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.1, 0.12, p.d + 0.1), goldMat);
    trim.position.y = p.h + 0.05;
    group.add(trim);
  } else if (p.kind === 'crate') {
    const lid = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.22, 0.24, p.d + 0.22), mainMat);
    lid.position.y = p.h + 0.12;
    lid.castShadow = true;
    group.add(lid);

    const bracket1 = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.26, 0.16, 0.22), goldMat);
    bracket1.position.set(0, p.h * 0.55, 0);
    group.add(bracket1);

    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.16), goldMat);
    lock.position.set(0, p.h * 0.72, p.d / 2 + 0.1);
    group.add(lock);
  } else if (p.kind === 'board') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.2, p.h + 0.2, p.d * 0.5), darkMat);
    frame.position.set(0, p.h / 2, -0.08);
    group.add(frame);

    const noteMat = new THREE.MeshStandardMaterial({ color: 0xe8ddc5, roughness: 0.8 });
    [-1.4, -0.3, 0.9].forEach((nx, idx) => {
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.78, 0.06), noteMat);
      note.position.set(nx, p.h * (0.45 + (idx % 2) * 0.18), p.d / 2 + 0.04);
      note.rotation.z = (idx - 1) * 0.12;
      group.add(note);
    });
  } else if (p.kind === 'fridge') {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.14), goldMat);
    handle.position.set(-p.w * 0.3, p.h * 0.55, p.d / 2 + 0.08);
    group.add(handle);
  } else if (p.kind === 'machine') {
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.5, 16), goldMat);
    dome.position.y = p.h + 0.25;
    group.add(dome);
  }

  return { group, pendulum };
}

export const Game3DCanvas: React.FC<Game3DCanvasProps> = ({
  levelIndex,
  inspectedHotspots,
  isPuzzleSolved,
  isQuestionAnswered,
  revealTriggered,
  modalOpen,
  onTriggerObject,
  onStatusToast,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [nearbyObj, setNearbyObj] = useState<WorldHotspot3D | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Joystick state for effortless touch/drag movement
  const joystickVecRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyActiveRef = useRef(false);

  // Mutable simulation refs so Three.js scene never tears down on React state updates
  const keysRef = useRef<Record<string, boolean>>({});
  const walkTargetRef = useRef<{ x: number; z: number; triggerObj?: WorldHotspot3D } | null>(null);
  const playerPosRef = useRef<{ x: number; z: number; angle: number; walkCycle: number }>({
    x: STAGE_MAPS_3D[levelIndex]?.spawnX ?? 0,
    z: STAGE_MAPS_3D[levelIndex]?.spawnZ ?? 5.5,
    angle: Math.PI,
    walkCycle: 0,
  });
  const nearbyRef = useRef<WorldHotspot3D | null>(null);
  const laserCooldownRef = useRef(0);

  const stateRef = useRef({
    levelIndex,
    inspectedHotspots,
    isPuzzleSolved,
    isQuestionAnswered,
    revealTriggered,
    modalOpen,
    onTriggerObject,
    onStatusToast,
  });
  stateRef.current = {
    levelIndex,
    inspectedHotspots,
    isPuzzleSolved,
    isQuestionAnswered,
    revealTriggered,
    modalOpen,
    onTriggerObject,
    onStatusToast,
  };

  // Keyboard controls (WASD / Arrows / E)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && !stateRef.current.modalOpen) {
        e.preventDefault();
      }
      if (k === 'e' && !stateRef.current.modalOpen && nearbyRef.current) {
        stateRef.current.onTriggerObject(nearbyRef.current);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Build & manage Three.js WebGL scene once on mount
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL probe
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d0f14);
    scene.fog = new THREE.FogExp2(0x0d0f14, 0.022);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / container.clientHeight,
      0.1,
      120
    );
    camera.position.set(0, 12.5, 16);

    // Three-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0x8aa2c8, 0x241d18, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe0b2, 1.35);
    keyLight.position.set(8, 16, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const playerLight = new THREE.PointLight(0xffdca8, 1.6, 11);
    playerLight.position.set(0, 2.5, 5);
    scene.add(playerLight);

    const detective = createDetectiveGroup();
    scene.add(detective.root);

    // Click-to-move destination ring on the floor
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.42, 24),
      new THREE.MeshBasicMaterial({ color: 0xc5a15a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.04;
    targetRing.visible = false;
    scene.add(targetRing);

    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Dynamic room objects updated when levelIndex changes
    let builtLevel = -1;
    let builtReveal = false;
    let bridgeMesh: THREE.Mesh | null = null;
    let laserMeshes: THREE.Mesh[] = [];
    let pendulums: THREE.Mesh[] = [];
    let waypointRings: Array<{ obj: WorldHotspot3D; ring: THREE.Mesh; beacon: THREE.Mesh; hitbox: THREE.Mesh }> = [];
    let celebrationGroup: THREE.Group | null = null;
    let confettiMesh: THREE.InstancedMesh | null = null;
    let confettiSeeds: Array<{ x: number; y: number; z: number; vy: number; rot: number }> = [];
    let balloonMeshes: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];
    let flameMeshes: Array<{ mesh: THREE.Mesh; phase: number }> = [];
    const clickableMeshes: THREE.Mesh[] = [];

    const clearRoom = () => {
      clickableMeshes.length = 0;
      waypointRings = [];
      laserMeshes = [];
      pendulums = [];
      bridgeMesh = null;
      celebrationGroup = null;
      confettiMesh = null;
      balloonMeshes = [];
      flameMeshes = [];

      while (roomGroup.children.length > 0) {
        const child = roomGroup.children.pop()!;
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
      }
    };

    const rebuildRoom = (lvl: number, celebrating: boolean) => {
      clearRoom();
      const map = STAGE_MAPS_3D[lvl];
      if (!map) return;

      builtLevel = lvl;
      builtReveal = celebrating;

      playerPosRef.current = {
        x: map.spawnX,
        z: map.spawnZ,
        angle: Math.PI,
        walkCycle: 0,
      };
      walkTargetRef.current = null;
      targetRing.visible = false;

      // Update lighting mood
      if (lvl === 6 && !celebrating) {
        hemiLight.intensity = 0.25;
        keyLight.intensity = 0.4;
        scene.background = new THREE.Color(0x090a0e);
        (scene.fog as THREE.FogExp2).color.setHex(0x090a0e);
      } else if (celebrating) {
        hemiLight.intensity = 1.2;
        keyLight.intensity = 1.9;
        scene.background = new THREE.Color(0x2b1e14);
        (scene.fog as THREE.FogExp2).color.setHex(0x2b1e14);
      } else {
        hemiLight.intensity = 0.65;
        keyLight.intensity = 1.35;
        scene.background = new THREE.Color(0x0d0f14);
        (scene.fog as THREE.FogExp2).color.setHex(0x0d0f14);
      }

      // Floor
      const floorTex = createFloorTexture(
        celebrating ? '#3a291d' : map.floorColor,
        celebrating ? '#6b4d2b' : '#14171f',
        maxAnisotropy
      );
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(map.halfW * 2, map.halfD * 2),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85, metalness: 0.08 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      roomGroup.add(floor);

      // Perimeter Walls (North, West, East + low South lip so camera view is unobstructed!)
      const wallMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(map.wallColor),
        roughness: 0.85,
        metalness: 0.1,
      });
      const northWall = new THREE.Mesh(new THREE.BoxGeometry(map.halfW * 2 + 0.8, 4.4, 0.5), wallMat);
      northWall.position.set(0, 2.2, -map.halfD - 0.2);
      northWall.receiveShadow = true;
      roomGroup.add(northWall);

      const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.4, map.halfD * 2), wallMat);
      westWall.position.set(-map.halfW - 0.2, 2.2, 0);
      roomGroup.add(westWall);

      const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.4, map.halfD * 2), wallMat);
      eastWall.position.set(map.halfW + 0.2, 2.2, 0);
      roomGroup.add(eastWall);

      const southCurb = new THREE.Mesh(new THREE.BoxGeometry(map.halfW * 2 + 0.8, 0.45, 0.4), wallMat);
      southCurb.position.set(0, 0.22, map.halfD + 0.2);
      roomGroup.add(southCurb);

      // Spawn checkpoint pad
      const cpPad = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.05, 1.8),
        new THREE.MeshStandardMaterial({ color: 0x202b3a, roughness: 0.5, metalness: 0.4 })
      );
      cpPad.position.set(map.spawnX, 0.025, map.spawnZ);
      roomGroup.add(cpPad);

      // Props
      for (const p of map.props) {
        const built = createPropMesh(p);
        roomGroup.add(built.group);
        if (built.pendulum) pendulums.push(built.pendulum);
      }

      // Level 1 Moving Bridge (wide, steady platform with subtle gold rails)
      if (lvl === 1) {
        bridgeMesh = new THREE.Mesh(
          new THREE.BoxGeometry(4.6, 0.2, 2.7),
          new THREE.MeshStandardMaterial({ color: 0xc5a15a, roughness: 0.45, metalness: 0.4 })
        );
        bridgeMesh.position.set(0, 0.1, -1.6);
        bridgeMesh.castShadow = true;
        bridgeMesh.receiveShadow = true;

        const railGeo = new THREE.BoxGeometry(0.18, 0.35, 2.7);
        const railMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xc5a15a, emissiveIntensity: 0.35 });
        const leftRail = new THREE.Mesh(railGeo, railMat);
        leftRail.position.set(-2.22, 0.22, 0);
        bridgeMesh.add(leftRail);
        const rightRail = new THREE.Mesh(railGeo, railMat);
        rightRail.position.set(2.22, 0.22, 0);
        bridgeMesh.add(rightRail);

        roomGroup.add(bridgeMesh);
      }

      // Level 5 Security Laser Beams
      if (lvl === 5) {
        const laserRows = [1.4, -1.5];
        laserRows.forEach((lz) => {
          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 16.0, 12),
            new THREE.MeshStandardMaterial({
              color: 0xef4444,
              emissive: 0xef4444,
              emissiveIntensity: 1.5,
            })
          );
          beam.rotation.z = Math.PI / 2;
          beam.position.set(0, 0.95, lz);
          roomGroup.add(beam);
          laserMeshes.push(beam);
        });
      }

      // Level 6 Spotlight + Celebration Assets
      if (lvl === 6) {
        const spot = new THREE.SpotLight(0xffe0a8, celebrating ? 4 : 9, 25, Math.PI / 5, 0.55);
        spot.position.set(0, 10, 0);
        roomGroup.add(spot);
        roomGroup.add(spot.target);

        if (celebrating) {
          celebrationGroup = new THREE.Group();
          roomGroup.add(celebrationGroup);

          const partyColors = [0xc5a15a, 0xf48fb1, 0x81d4fa, 0xffd54f, 0xa5d6a7];

          // Festive Velvet Carpet Runner leading to the Cake Banquet
          const partyRunner = new THREE.Mesh(
            new THREE.BoxGeometry(4.4, 0.04, 12.2),
            new THREE.MeshStandardMaterial({ color: 0x5c1f33, roughness: 0.85 })
          );
          partyRunner.position.set(0, 0.02, -0.5);
          celebrationGroup.add(partyRunner);

          // Warm Cake Candle Point Light
          const cakeGlow = new THREE.PointLight(0xffd28a, 3.2, 14);
          cakeGlow.position.set(0, 3.6, -4.6);
          celebrationGroup.add(cakeGlow);

          // Dressed Banquet Table at North Center (0, -4.6)
          const tableSkirt = new THREE.Mesh(
            new THREE.CylinderGeometry(1.9, 2.05, 0.96, 28),
            new THREE.MeshStandardMaterial({ color: 0x7c2944, roughness: 0.75 })
          );
          tableSkirt.position.set(0, 0.48, -4.6);
          tableSkirt.castShadow = true;
          celebrationGroup.add(tableSkirt);

          const tableTop = new THREE.Mesh(
            new THREE.CylinderGeometry(2.02, 2.02, 0.1, 28),
            new THREE.MeshStandardMaterial({ color: 0xf8f3eb, roughness: 0.3, metalness: 0.08 })
          );
          tableTop.position.set(0, 1.0, -4.6);
          celebrationGroup.add(tableTop);

          const goldPlatter = new THREE.Mesh(
            new THREE.CylinderGeometry(1.42, 1.48, 0.08, 28),
            new THREE.MeshStandardMaterial({ color: 0xd4af63, roughness: 0.28, metalness: 0.82 })
          );
          goldPlatter.position.set(0, 1.08, -4.6);
          celebrationGroup.add(goldPlatter);

          // 3-Tier Frosted Birthday Cake
          const tier1 = new THREE.Mesh(
            new THREE.CylinderGeometry(1.22, 1.26, 0.56, 28),
            new THREE.MeshStandardMaterial({ color: 0xfff1e6, roughness: 0.48 })
          );
          tier1.position.set(0, 1.38, -4.6);
          tier1.castShadow = true;
          celebrationGroup.add(tier1);

          const tier2 = new THREE.Mesh(
            new THREE.CylinderGeometry(0.88, 0.91, 0.5, 28),
            new THREE.MeshStandardMaterial({ color: 0xf7b2c4, roughness: 0.45 })
          );
          tier2.position.set(0, 1.91, -4.6);
          tier2.castShadow = true;
          celebrationGroup.add(tier2);

          const tier3 = new THREE.Mesh(
            new THREE.CylinderGeometry(0.56, 0.58, 0.44, 24),
            new THREE.MeshStandardMaterial({ color: 0xffe4b5, roughness: 0.42 })
          );
          tier3.position.set(0, 2.38, -4.6);
          tier3.castShadow = true;
          celebrationGroup.add(tier3);

          // Decorative Frosting Pearls around Cake Tiers
          const icingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
          for (let p = 0; p < 16; p++) {
            const ang = (p / 16) * Math.PI * 2;
            const pearl1 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), icingMat);
            pearl1.position.set(Math.cos(ang) * 1.24, 1.13, -4.6 + Math.sin(ang) * 1.24);
            celebrationGroup.add(pearl1);

            if (p % 2 === 0) {
              const pearl2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), icingMat);
              pearl2.position.set(Math.cos(ang) * 0.9, 1.67, -4.6 + Math.sin(ang) * 0.9);
              celebrationGroup.add(pearl2);
            }
          }

          // 5 Glowing Birthday Candles on Top Tier
          const candleAngles = [0, 1, 2, 3, 4].map((idx) => (idx / 5) * Math.PI * 2);
          candleAngles.forEach((ang, idx) => {
            const cx = idx === 0 ? 0 : Math.cos(ang) * 0.3;
            const cz = -4.6 + (idx === 0 ? 0 : Math.sin(ang) * 0.3);
            const cColor = partyColors[idx % partyColors.length];

            const candle = new THREE.Mesh(
              new THREE.CylinderGeometry(0.042, 0.042, 0.34, 10),
              new THREE.MeshStandardMaterial({ color: cColor, roughness: 0.4 })
            );
            candle.position.set(cx, 2.76, cz);
            celebrationGroup!.add(candle);

            const flame = new THREE.Mesh(
              new THREE.SphereGeometry(0.075, 10, 10),
              new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 2.2 })
            );
            flame.scale.y = 1.45;
            flame.position.set(cx, 2.98, cz);
            celebrationGroup!.add(flame);
            flameMeshes.push({ mesh: flame, phase: idx * 1.3 });
          });

          // Helper for Wrapped Gift Boxes with Ribbons
          const addGiftBox = (gx: number, gz: number, w: number, h: number, d: number, boxHex: number, ribbonHex: number, rotY = 0) => {
            const gGroup = new THREE.Group();
            gGroup.position.set(gx, 0, gz);
            gGroup.rotation.y = rotY;

            const box = new THREE.Mesh(
              new THREE.BoxGeometry(w, h, d),
              new THREE.MeshStandardMaterial({ color: boxHex, roughness: 0.5 })
            );
            box.position.y = h / 2;
            box.castShadow = true;
            gGroup.add(box);

            const ribMat = new THREE.MeshStandardMaterial({ color: ribbonHex, roughness: 0.3, metalness: 0.4 });
            const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, d * 0.18), ribMat);
            rib1.position.y = h / 2;
            gGroup.add(rib1);

            const rib2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, h + 0.04, d + 0.04), ribMat);
            rib2.position.y = h / 2;
            gGroup.add(rib2);

            const bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 14), ribMat);
            bow.rotation.x = Math.PI / 2;
            bow.position.y = h + 0.05;
            gGroup.add(bow);

            celebrationGroup!.add(gGroup);
          };

          // Gift Stacks around Banquet Table & Room Corners
          addGiftBox(-2.9, -4.9, 0.9, 0.75, 0.9, 0xf48fb1, 0xffe082, 0.25);
          addGiftBox(-3.7, -4.1, 0.68, 0.52, 0.68, 0x81d4fa, 0xffffff, -0.35);
          addGiftBox(2.9, -4.9, 0.95, 0.82, 0.9, 0xa5d6a7, 0xc5a15a, -0.2);
          addGiftBox(3.75, -4.1, 0.65, 0.55, 0.65, 0xffd54f, 0xe91e63, 0.4);
          addGiftBox(-8.5, -5.8, 1.1, 0.9, 1.1, 0xc5a15a, 0x7c2944, 0.15);
          addGiftBox(8.5, -5.8, 1.1, 0.9, 1.1, 0x81d4fa, 0xc5a15a, -0.18);

          // Side Party Refreshment Tables with Party Hats & Cups
          [-7.6, 7.6].forEach((tx, sideIdx) => {
            const pTable = new THREE.Mesh(
              new THREE.CylinderGeometry(1.15, 1.15, 0.95, 20),
              new THREE.MeshStandardMaterial({ color: 0x3b2634, roughness: 0.6 })
            );
            pTable.position.set(tx, 0.475, 0.4);
            pTable.castShadow = true;
            celebrationGroup!.add(pTable);

            const pCloth = new THREE.Mesh(
              new THREE.CylinderGeometry(1.22, 1.22, 0.1, 20),
              new THREE.MeshStandardMaterial({ color: 0xf8f3eb, roughness: 0.4 })
            );
            pCloth.position.set(tx, 0.98, 0.4);
            celebrationGroup!.add(pCloth);

            // Cone Party Hats on Table
            for (let h = 0; h < 2; h++) {
              const hat = new THREE.Mesh(
                new THREE.ConeGeometry(0.18, 0.45, 14),
                new THREE.MeshStandardMaterial({ color: partyColors[(sideIdx * 2 + h) % partyColors.length], roughness: 0.4 })
              );
              hat.position.set(tx + (h === 0 ? -0.35 : 0.35), 1.25, 0.35);
              celebrationGroup!.add(hat);

              const pom = new THREE.Mesh(
                new THREE.SphereGeometry(0.06, 8, 8),
                new THREE.MeshStandardMaterial({ color: 0xffffff })
              );
              pom.position.set(tx + (h === 0 ? -0.35 : 0.35), 1.49, 0.35);
              celebrationGroup!.add(pom);
            }
          });

          // Festive Party Bunting Banner along the North Wall
          const flagCount = 15;
          for (let f = 0; f < flagCount; f++) {
            const fx = -9.8 + (f / (flagCount - 1)) * 19.6;
            const sag = Math.sin((f / (flagCount - 1)) * Math.PI) * 0.55;
            const flag = new THREE.Mesh(
              new THREE.ConeGeometry(0.42, 0.72, 3),
              new THREE.MeshStandardMaterial({
                color: partyColors[f % partyColors.length],
                emissive: partyColors[f % partyColors.length],
                emissiveIntensity: 0.25,
                roughness: 0.5,
              })
            );
            flag.rotation.z = Math.PI;
            flag.position.set(fx, 3.65 - sag, -7.45);
            celebrationGroup.add(flag);
          }

          // 14 Floating 3D Party Balloons
          const bCoords = [
            [-7, -5], [-9, 1], [-6, 5], [7, -5], [9, 1], [6, 5], [-3.8, -6.2], [3.8, -6.2],
            [-9.5, -3.5], [9.5, -3.5], [-4.8, 3.5], [4.8, 3.5], [-2.2, -5.2], [2.2, -5.2],
          ];
          bCoords.forEach(([bx, bz], i) => {
            const bGroup = new THREE.Group();
            const sphere = new THREE.Mesh(
              new THREE.SphereGeometry(0.52, 16, 16),
              new THREE.MeshStandardMaterial({
                color: partyColors[i % partyColors.length],
                roughness: 0.22,
                metalness: 0.2,
              })
            );
            sphere.scale.y = 1.22;
            bGroup.add(sphere);

            const string = new THREE.Mesh(
              new THREE.CylinderGeometry(0.015, 0.015, 2.2, 6),
              new THREE.MeshBasicMaterial({ color: 0xe8ddc5 })
            );
            string.position.y = -1.65;
            bGroup.add(string);

            const baseY = 3.1 + (i % 3) * 0.55;
            bGroup.position.set(bx, baseY, bz);
            celebrationGroup!.add(bGroup);
            balloonMeshes.push({ mesh: bGroup, baseY, phase: i * 0.8 });
          });

          // InstancedMesh 3D Confetti (120 shimmering pieces)
          const count = 120;
          confettiMesh = new THREE.InstancedMesh(
            new THREE.PlaneGeometry(0.18, 0.12),
            new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
            count
          );
          confettiMesh.frustumCulled = false;
          confettiSeeds = [];
          const col = new THREE.Color();
          for (let i = 0; i < count; i++) {
            confettiSeeds.push({
              x: (Math.random() - 0.5) * 21,
              y: Math.random() * 8 + 1,
              z: (Math.random() - 0.5) * 14,
              vy: 1.3 + Math.random() * 1.6,
              rot: Math.random() * Math.PI,
            });
            col.setHex(partyColors[i % partyColors.length]);
            confettiMesh.setColorAt(i, col);
          }
          confettiMesh.computeBoundingSphere();
          celebrationGroup.add(confettiMesh);
        }
      }

      // Interactive Waypoints & Clickable Hitboxes
      for (const obj of map.objects) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.72, 24),
          new THREE.MeshBasicMaterial({ color: 0xc5a15a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(obj.x, 0.05, obj.z);
        roomGroup.add(ring);

        const beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({ color: 0xc5a15a, emissive: 0xc5a15a, emissiveIntensity: 0.6 })
        );
        beacon.position.set(obj.x, 1.35, obj.z);
        roomGroup.add(beacon);

        // Invisible clickable proxy cylinder
        const hitbox = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 2.2, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitbox.position.set(obj.x, 1.1, obj.z);
        hitbox.userData.hotspot = obj;
        roomGroup.add(hitbox);
        clickableMeshes.push(hitbox);

        waypointRings.push({ obj, ring, beacon, hitbox });
      }
    };

    const isObjectUnlocked = (obj: WorldHotspot3D) => {
      const s = stateRef.current;
      if (obj.requiresHotspotId && !s.inspectedHotspots.includes(obj.requiresHotspotId)) {
        return false;
      }
      if (obj.requiresPuzzle && !s.isPuzzleSolved) {
        return false;
      }
      if (obj.kind === 'terminal') {
        const map = STAGE_MAPS_3D[s.levelIndex];
        const allClues = map.objects
          .filter((o) => o.kind === 'hotspot')
          .every((o) => s.inspectedHotspots.includes(o.id));
        const hasPuzzle = map.objects.some((o) => o.kind === 'puzzle');
        if (!allClues || (hasPuzzle && !s.isPuzzleSolved)) return false;
      }
      return true;
    };

    const collidesWithProps = (nx: number, nz: number, map: typeof STAGE_MAPS_3D[0]) => {
      const r = 0.36;
      if (nx < -map.halfW + 0.55 || nx > map.halfW - 0.55 || nz < -map.halfD + 0.55 || nz > map.halfD - 0.55) {
        return true;
      }
      for (const p of map.props) {
        if (!p.solid) continue;
        if (
          nx + r > p.x - p.w / 2 &&
          nx - r < p.x + p.w / 2 &&
          nz + r > p.z - p.d / 2 &&
          nz - r < p.z + p.d / 2
        ) {
          return true;
        }
      }
      if (stateRef.current.levelIndex === 6 && stateRef.current.revealTriggered) {
        if (Math.hypot(nx - 0, nz - -4.6) < 2.35) return true;
        if (Math.hypot(nx - -7.6, nz - 0.4) < 1.5) return true;
        if (Math.hypot(nx - 7.6, nz - 0.4) < 1.5) return true;
      }
      return false;
    };

    const findBlockingProp = (nx: number, nz: number, map: typeof STAGE_MAPS_3D[0]) => {
      const r = 0.36;
      for (const p of map.props) {
        if (!p.solid) continue;
        if (
          nx + r > p.x - p.w / 2 &&
          nx - r < p.x + p.w / 2 &&
          nz + r > p.z - p.d / 2 &&
          nz - r < p.z + p.d / 2
        ) {
          return p;
        }
      }
      return null;
    };

    // Click / Tap on 3D floor or object
    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.modalOpen) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_ndc, camera);

      // 1. Check direct click on a task beacon
      const objHits = _raycaster.intersectObjects(clickableMeshes, false);
      if (objHits.length > 0) {
        const hotspot = objHits[0].object.userData.hotspot as WorldHotspot3D;
        const dist = Math.hypot(
          hotspot.x - playerPosRef.current.x,
          hotspot.z - playerPosRef.current.z
        );
        if (dist <= hotspot.radius) {
          stateRef.current.onTriggerObject(hotspot);
        } else {
          walkTargetRef.current = { x: hotspot.x, z: hotspot.z, triggerObj: hotspot };
          targetRing.position.set(hotspot.x, 0.04, hotspot.z);
          targetRing.visible = true;
        }
        return;
      }

      // 2. Otherwise click-to-walk on the 3D floor
      if (_raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        const map = STAGE_MAPS_3D[stateRef.current.levelIndex];
        if (map) {
          const cx = THREE.MathUtils.clamp(_hitPoint.x, -map.halfW + 0.8, map.halfW - 0.8);
          const cz = THREE.MathUtils.clamp(_hitPoint.z, -map.halfD + 0.8, map.halfD - 0.8);
          walkTargetRef.current = { x: cx, z: cz };
          targetRing.position.set(cx, 0.04, cz);
          targetRing.visible = true;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const aspect = w / h;
      camera.aspect = aspect;
      // Slightly widen vertical FOV on narrow portrait, keep comfortable framing on wide landscape
      camera.fov = aspect < 1 ? 60 : aspect > 1.9 ? 44 : 46;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    onResize();
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const s = stateRef.current;
      const celebrating = s.levelIndex === 6 && s.revealTriggered;

      if (s.levelIndex !== builtLevel || celebrating !== builtReveal) {
        rebuildRoom(s.levelIndex, celebrating);
      }

      const map = STAGE_MAPS_3D[s.levelIndex];
      if (map) {
        // Animate moving bridge (Level 1 — gentle speed so it's easy to walk across)
        const bridgeX = Math.sin(elapsed * 0.55) * 3.5;
        if (bridgeMesh) {
          bridgeMesh.visible = s.isPuzzleSolved;
          bridgeMesh.position.x = bridgeX;
        }

        // Animate Lasers (Level 5)
        const laserCycle = Math.floor(elapsed * 1.1) % 3;
        if (laserMeshes.length === 2) {
          const beam1Active = laserCycle !== 0;
          const beam2Active = laserCycle === 1;
          laserMeshes[0].visible = beam1Active;
          laserMeshes[1].visible = beam2Active;
        }

        // Animate pendulums
        pendulums.forEach((pend) => {
          pend.position.x = Math.sin(elapsed * 2.4) * 0.28;
        });

        // Animate Celebration balloons, flickering cake candles & confetti
        balloonMeshes.forEach((b) => {
          b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.8 + b.phase) * 0.25;
        });
        flameMeshes.forEach((f) => {
          const pulse = 1 + Math.sin(elapsed * 11 + f.phase) * 0.16;
          f.mesh.scale.set(pulse, 1.45 * pulse, pulse);
        });
        if (confettiMesh) {
          for (let i = 0; i < confettiSeeds.length; i++) {
            const seed = confettiSeeds[i];
            seed.y -= seed.vy * dt;
            seed.rot += dt * 2.5;
            if (seed.y < 0.1) seed.y = 8.5;
            _dummy.position.set(seed.x, seed.y, seed.z);
            _dummy.rotation.set(seed.rot, seed.rot * 0.7, 0);
            _dummy.updateMatrix();
            confettiMesh.setMatrixAt(i, _dummy.matrix);
          }
          confettiMesh.instanceMatrix.needsUpdate = true;
        }

        // Player Movement (Keyboard + Virtual Joystick + Click-to-Move)
        if (!s.modalOpen) {
          let dx = joystickVecRef.current.x;
          let dz = joystickVecRef.current.z;
          const k = keysRef.current;
          if (k['w'] || k['arrowup']) dz -= 1;
          if (k['s'] || k['arrowdown']) dz += 1;
          if (k['a'] || k['arrowleft']) dx -= 1;
          if (k['d'] || k['arrowright']) dx += 1;

          if (Math.hypot(dx, dz) > 0.1) {
            walkTargetRef.current = null;
            targetRing.visible = false;
            const len = Math.hypot(dx, dz);
            dx /= len;
            dz /= len;
          } else if (walkTargetRef.current) {
            // In Stage 1, if click-to-walk crosses the chasm, route cleanly over the bridge span
            let aimX = walkTargetRef.current.x;
            let aimZ = walkTargetRef.current.z;
            if (s.levelIndex === 1 && s.isPuzzleSolved) {
              const pz = playerPosRef.current.z;
              const px = playerPosRef.current.x;
              if (pz > -2.75 && walkTargetRef.current.z < -2.75) {
                aimX = bridgeX;
                aimZ = pz > -0.4 && Math.abs(px - bridgeX) > 1.1 ? -0.35 : -2.85;
              } else if (pz < -0.4 && walkTargetRef.current.z > -0.4) {
                aimX = bridgeX;
                aimZ = pz < -2.75 && Math.abs(px - bridgeX) > 1.1 ? -2.85 : -0.3;
              }
            }

            const tdx = aimX - playerPosRef.current.x;
            const tdz = aimZ - playerPosRef.current.z;
            const dist = Math.hypot(tdx, tdz);
            const isFinalLeg = aimX === walkTargetRef.current.x && aimZ === walkTargetRef.current.z;
            const stopDist = isFinalLeg && walkTargetRef.current.triggerObj ? 1.4 : 0.22;
            if (dist > stopDist) {
              dx = tdx / dist;
              dz = tdz / dist;
            } else if (isFinalLeg) {
              const pendingObj = walkTargetRef.current.triggerObj;
              walkTargetRef.current = null;
              targetRing.visible = false;
              dx = 0;
              dz = 0;
              if (pendingObj) {
                s.onTriggerObject(pendingObj);
              }
            }
          }

          if (dx !== 0 || dz !== 0) {
            const speed = 6.2;
            const nx = playerPosRef.current.x + dx * speed * dt;
            const nz = playerPosRef.current.z + dz * speed * dt;
            const canMoveX = !collidesWithProps(nx, playerPosRef.current.z, map);
            const canMoveZ = !collidesWithProps(playerPosRef.current.x, nz, map);

            // Prevent walking straight into Stage 1 chasm before the bookshelf puzzle is solved
            let blockChasmEdge = false;
            if (s.levelIndex === 1 && !s.isPuzzleSolved && nz < -0.38 && playerPosRef.current.z >= -0.45) {
              blockChasmEdge = true;
              if (laserCooldownRef.current <= 0) {
                laserCooldownRef.current = 1.2;
                s.onStatusToast('Chasm blocked! Sort the Library Bookshelf first to activate the bridge.');
              }
              walkTargetRef.current = null;
              targetRing.visible = false;
            }

            if (canMoveX) {
              playerPosRef.current.x = nx;
            }
            if (canMoveZ && !blockChasmEdge) {
              playerPosRef.current.z = nz;
            }

            // Smart corner-sliding around furniture when click-to-walk hits a prop head-on
            if (walkTargetRef.current) {
              if (!canMoveZ && Math.abs(dx) < 0.25) {
                const blocker = findBlockingProp(playerPosRef.current.x, nz, map);
                if (blocker) {
                  const slideDir = playerPosRef.current.x >= blocker.x ? 1 : -1;
                  const sx = playerPosRef.current.x + slideDir * speed * 0.85 * dt;
                  if (!collidesWithProps(sx, playerPosRef.current.z, map)) {
                    playerPosRef.current.x = sx;
                  }
                }
              } else if (!canMoveX && Math.abs(dz) < 0.25) {
                const blocker = findBlockingProp(nx, playerPosRef.current.z, map);
                if (blocker) {
                  const slideDir = playerPosRef.current.z >= blocker.z ? 1 : -1;
                  const sz = playerPosRef.current.z + slideDir * speed * 0.85 * dt;
                  if (!collidesWithProps(playerPosRef.current.x, sz, map)) {
                    playerPosRef.current.z = sz;
                  }
                }
              }
            }

            playerPosRef.current.walkCycle += dt * 11;
            playerPosRef.current.angle = Math.atan2(dx, dz);
          } else {
            playerPosRef.current.walkCycle = 0;
          }

          if (s.levelIndex === 1 && laserCooldownRef.current > 0) {
            laserCooldownRef.current -= dt;
          }

          // Level 1 Moving Bridge & Chasm safety
          if (s.levelIndex === 1) {
            const pz = playerPosRef.current.z;
            const px = playerPosRef.current.x;
            if (pz > -2.7 && pz < -0.5) {
              const onBridge = s.isPuzzleSolved && Math.abs(px - bridgeX) < 2.4;
              if (onBridge) {
                const vx = Math.cos(elapsed * 0.55) * 0.55 * 3.5 * dt;
                playerPosRef.current.x = THREE.MathUtils.clamp(px + vx, -11, 11);
              } else {
                soundFx.playError();
                s.onStatusToast(
                  s.isPuzzleSolved
                    ? 'Stepped off the gold bridge! Placed back at the bridge edge.'
                    : 'Chasm blocked! Sort the Library Bookshelf first to activate the bridge.'
                );
                playerPosRef.current.x = s.isPuzzleSolved ? bridgeX : map.spawnX;
                playerPosRef.current.z = s.isPuzzleSolved ? 0.35 : map.spawnZ;
                walkTargetRef.current = null;
                targetRing.visible = false;
              }
            }
          }

          // Level 5 Security Lasers check
          if (s.levelIndex === 5) {
            if (laserCooldownRef.current > 0) laserCooldownRef.current -= dt;
            const pz = playerPosRef.current.z;
            const px = playerPosRef.current.x;
            const hit1 = laserCycle !== 0 && Math.abs(pz - 1.4) < 0.45 && Math.abs(px) < 8.0;
            const hit2 = laserCycle === 1 && Math.abs(pz - -1.5) < 0.45 && Math.abs(px) < 8.0;
            if ((hit1 || hit2) && laserCooldownRef.current <= 0) {
              laserCooldownRef.current = 0.8;
              soundFx.playError();
              s.onStatusToast('Security laser tripped! Returned to Stage 05 checkpoint.');
              playerPosRef.current.x = map.spawnX;
              playerPosRef.current.z = map.spawnZ;
              walkTargetRef.current = null;
            }
          }

          // Find closest interactable station
          let closest: WorldHotspot3D | null = null;
          let minD = Infinity;
          for (const obj of map.objects) {
            const d = Math.hypot(obj.x - playerPosRef.current.x, obj.z - playerPosRef.current.z);
            if (d <= obj.radius && d < minD) {
              closest = obj;
              minD = d;
            }
          }
          if (nearbyRef.current?.id !== closest?.id) {
            nearbyRef.current = closest;
            setNearbyObj(closest);
          }
        }

        // Update Detective 3D Transform, Walk Bob & Limb Swing
        detective.root.position.set(playerPosRef.current.x, 0, playerPosRef.current.z);
        detective.root.rotation.y = playerPosRef.current.angle;
        const isWalking = playerPosRef.current.walkCycle > 0;
        const swing = isWalking ? Math.sin(playerPosRef.current.walkCycle) * 0.55 : 0;
        const targetBob = isWalking ? Math.abs(Math.sin(playerPosRef.current.walkCycle)) * 0.055 : 0;
        const targetLean = isWalking ? 0.08 : 0;

        detective.bodyGroup.position.y = THREE.MathUtils.damp(detective.bodyGroup.position.y, targetBob, 14, dt);
        detective.bodyGroup.rotation.x = THREE.MathUtils.damp(detective.bodyGroup.rotation.x, targetLean, 12, dt);
        detective.leftLeg.rotation.x = THREE.MathUtils.damp(detective.leftLeg.rotation.x, swing, 16, dt);
        detective.rightLeg.rotation.x = THREE.MathUtils.damp(detective.rightLeg.rotation.x, -swing, 16, dt);
        detective.leftArm.rotation.x = THREE.MathUtils.damp(detective.leftArm.rotation.x, -swing * 0.75, 16, dt);
        detective.rightArm.rotation.x = THREE.MathUtils.damp(detective.rightArm.rotation.x, swing * 0.6 - 0.12, 16, dt);

        playerLight.position.set(playerPosRef.current.x, 2.5, playerPosRef.current.z + 0.5);

        // Find next active objective to point compass arrow toward
        let nextTargetObj: WorldHotspot3D | null = null;
        for (const w of waypointRings) {
          const unlocked = isObjectUnlocked(w.obj);
          const done =
            s.inspectedHotspots.includes(w.obj.id) ||
            (w.obj.kind === 'puzzle' && s.isPuzzleSolved) ||
            (w.obj.kind === 'terminal' && s.isQuestionAnswered);

          const matRing = w.ring.material as THREE.MeshBasicMaterial;
          const matBeacon = w.beacon.material as THREE.MeshStandardMaterial;

          w.beacon.rotation.y = elapsed * 1.8;
          w.beacon.position.y = 1.35 + Math.sin(elapsed * 3) * 0.14;

          if (done) {
            matRing.color.setHex(0x34d399);
            matBeacon.color.setHex(0x34d399);
            matBeacon.emissive.setHex(0x10b981);
          } else if (unlocked) {
            matRing.color.setHex(0xc5a15a);
            matBeacon.color.setHex(0xc5a15a);
            matBeacon.emissive.setHex(0xc5a15a);
            if (!nextTargetObj) nextTargetObj = w.obj;
          } else {
            matRing.color.setHex(0x475569);
            matBeacon.color.setHex(0x475569);
            matBeacon.emissive.setHex(0x1e293b);
          }
        }

        if (nextTargetObj) {
          detective.compassArrow.visible = true;
          const worldAngle = Math.atan2(
            nextTargetObj.x - playerPosRef.current.x,
            nextTargetObj.z - playerPosRef.current.z
          );
          const localAngle = worldAngle - detective.root.rotation.y;
          detective.compassArrow.position.set(Math.sin(localAngle) * 0.95, 0.08, Math.cos(localAngle) * 0.95);
          detective.compassArrow.rotation.y = localAngle;
        } else {
          detective.compassArrow.visible = false;
        }

        // Smooth Third-Person Camera Follow
        const targetCamX = playerPosRef.current.x * 0.55;
        const targetCamZ = playerPosRef.current.z * 0.55 + 11.8;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 11.5, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5.5, dt);
        camera.lookAt(playerPosRef.current.x * 0.65, 0.6, playerPosRef.current.z * 0.65 - 0.8);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      clearRoom();
      detective.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Virtual Joystick handlers (Among Us style)
  const updateJoystick = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 14;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    joystickVecRef.current = { x: dx / maxR, z: dy / maxR };
  };

  const resetJoystick = () => {
    joyActiveRef.current = false;
    setJoyKnob({ x: 0, y: 0 });
    joystickVecRef.current = { x: 0, z: 0 };
  };

  if (webglUnavailable) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#17191E] p-8 text-center">
        <p className="text-sm text-[#E8DDC5]">
          3D WebGL context could not be initialized on this device. Please enable hardware acceleration or refresh.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d0f14] touch-none">
      {/* Isolated 3D WebGL Mount Container */}
      <div ref={mountRef} className="h-full w-full cursor-pointer touch-none" />

      {/* Among Us Style Virtual Joystick (Bottom-Left, safe-area & mobile-landscape scaled) */}
      {!modalOpen && (
        <div
          onPointerDown={(e) => {
            joyActiveRef.current = true;
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            updateJoystick(e.clientX, e.clientY, e.currentTarget);
          }}
          onPointerMove={(e) => {
            if (joyActiveRef.current) {
              updateJoystick(e.clientX, e.clientY, e.currentTarget);
            }
          }}
          onPointerUp={resetJoystick}
          onPointerCancel={resetJoystick}
          aria-label="Movement joystick"
          style={{
            left: 'max(0.75rem, env(safe-area-inset-left))',
            bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
          className="fixed z-20 flex h-20 w-20 touch-none items-center justify-center rounded-full border-2 border-[#C5A15A]/50 bg-[#17191E]/85 shadow-xl lg:h-24 lg:w-24"
        >
          <div
            style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            className="h-8 w-8 rounded-full border border-[#C5A15A] bg-[#202B3A] shadow-md lg:h-10 lg:w-10"
          />
        </div>
      )}

      {/* Among Us Style Giant USE Button (Bottom-Right, safe-area & mobile-landscape scaled) */}
      {!modalOpen && (
        <button
          type="button"
          disabled={!nearbyObj}
          onClick={() => nearbyObj && onTriggerObject(nearbyObj)}
          style={{
            right: 'max(0.75rem, env(safe-area-inset-right))',
            bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
          className={`fixed z-20 flex h-20 w-24 flex-col items-center justify-center rounded-2xl border-2 px-2 text-center shadow-2xl transition-all lg:h-24 lg:w-28 ${
            nearbyObj
              ? 'border-[#C5A15A] bg-[#C5A15A] text-[#17191E] scale-105 hover:bg-[#d8b772]'
              : 'cursor-not-allowed border-white/15 bg-[#17191E]/80 text-white/35'
          }`}
        >
          <span className="font-mono text-base font-bold tracking-wider lg:text-lg">USE</span>
          <span className="mt-0.5 line-clamp-2 text-[10px] font-bold leading-tight">
            {nearbyObj ? nearbyObj.actionLabel : 'Near task'}
          </span>
        </button>
      )}
    </div>
  );
};
