import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Level {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.obstacles = [];
    this.cans = [];
    this.puntedProps = [];
    this.victoryBurstDone = false;

    this._createSharedAssets();
    this._buildRoadAndEnvironment();
    this._buildStartGate();
    this._buildVendingStation();
    this._populateLevel1();
  }

  _createSharedAssets() {
    // Shared materials & geometries to keep draw-call overhead & memory ultra-low on mobile
    this.mats = {
      barrierRed: new THREE.MeshStandardMaterial({
        color: 0xff364c,
        roughness: 0.35,
        metalness: 0.2,
        flatShading: true,
      }),
      barrierWhite: new THREE.MeshStandardMaterial({
        color: 0xf4f8ff,
        roughness: 0.35,
        metalness: 0.15,
      }),
      metalDark: new THREE.MeshStandardMaterial({
        color: 0x26344c,
        roughness: 0.45,
        metalness: 0.65,
        flatShading: true,
      }),
      fragileCore: new THREE.MeshStandardMaterial({
        color: 0xff9b21,
        emissive: 0xff6a00,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.82,
        roughness: 0.18,
        metalness: 0.35,
        flatShading: true,
      }),
      fragileFrame: new THREE.MeshStandardMaterial({
        color: 0xffe48f,
        emissive: 0xffa61a,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      }),
      truckBody: new THREE.MeshStandardMaterial({
        color: 0x1b6eff,
        roughness: 0.3,
        metalness: 0.45,
        flatShading: true,
      }),
      truckTop: new THREE.MeshStandardMaterial({
        color: 0xeef5ff,
        roughness: 0.3,
        metalness: 0.25,
      }),
      truckGlass: new THREE.MeshStandardMaterial({
        color: 0x102544,
        emissive: 0x24e5ff,
        emissiveIntensity: 0.35,
        roughness: 0.1,
        metalness: 0.85,
      }),
      truckLight: new THREE.MeshBasicMaterial({ color: 0xfff5b8 }),
      truckTail: new THREE.MeshBasicMaterial({ color: 0xff364c }),
      trashMetal: new THREE.MeshStandardMaterial({
        color: 0x9eb0c4,
        metalness: 0.72,
        roughness: 0.36,
        flatShading: true,
      }),
      trashLime: new THREE.MeshStandardMaterial({
        color: CONFIG.COLORS.lime,
        emissive: 0x5c8f00,
        emissiveIntensity: 0.55,
        roughness: 0.35,
      }),
      canChrome: new THREE.MeshStandardMaterial({
        color: 0xe6f4ff,
        metalness: 0.85,
        roughness: 0.16,
      }),
      canCyan: new THREE.MeshStandardMaterial({
        color: 0x24e5ff,
        emissive: 0x1188cc,
        emissiveIntensity: 0.45,
        metalness: 0.6,
        roughness: 0.22,
      }),
      canRed: new THREE.MeshStandardMaterial({
        color: 0xff364c,
        emissive: 0xaa1128,
        emissiveIntensity: 0.35,
        metalness: 0.5,
        roughness: 0.25,
      }),
      neonCyan: new THREE.MeshBasicMaterial({ color: 0x24e5ff }),
      neonAmber: new THREE.MeshBasicMaterial({ color: 0xffb020 }),
      neonRed: new THREE.MeshBasicMaterial({ color: 0xff364c }),
    };

    // Procedural asphalt texture with crisp 3-lane glowing dashes & speed chevrons
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512;
    roadCanvas.height = 512;
    const ctx = roadCanvas.getContext('2d');
    ctx.fillStyle = '#151f33';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle asphalt lane tonal variation
    ctx.fillStyle = '#19253d';
    ctx.fillRect(46, 0, 134, 512);
    ctx.fillRect(190, 0, 132, 512);
    ctx.fillRect(332, 0, 134, 512);

    // Outer glowing shoulder edges
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(16, 0, 12, 512);
    ctx.fillRect(484, 0, 12, 512);

    // Crisp dashed lane dividers (between 3 lanes)
    ctx.fillStyle = '#38e8ff';
    for (let y = 0; y < 512; y += 128) {
      ctx.fillRect(181, y + 18, 8, 74);
      ctx.fillRect(323, y + 18, 8, 74);
    }

    // Subtle center speed ticks for velocity feel
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(108, y, 10, 22);
      ctx.fillRect(251, y, 10, 22);
      ctx.fillRect(394, y, 10, 22);
    }

    const roadTex = new THREE.CanvasTexture(roadCanvas);
    roadTex.wrapS = THREE.RepeatWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, (CONFIG.LEVEL_LENGTH + 90) / 14);
    roadTex.colorSpace = THREE.SRGBColorSpace;
    this.roadTexture = roadTex;

    // Fragile glass texture with diagonal shatter chevrons
    const fragCanvas = document.createElement('canvas');
    fragCanvas.width = 256;
    fragCanvas.height = 256;
    const fctx = fragCanvas.getContext('2d');
    fctx.fillStyle = '#ff981a';
    fctx.fillRect(0, 0, 256, 256);
    fctx.strokeStyle = '#fff3c4';
    fctx.lineWidth = 14;
    for (let i = -256; i < 512; i += 48) {
      fctx.beginPath();
      fctx.moveTo(i, 0);
      fctx.lineTo(i + 256, 256);
      fctx.stroke();
    }
    // Crisp crack lines
    fctx.strokeStyle = '#3a1600';
    fctx.lineWidth = 6;
    fctx.beginPath();
    fctx.moveTo(128, 128);
    fctx.lineTo(64, 48);
    fctx.moveTo(128, 128);
    fctx.lineTo(204, 72);
    fctx.moveTo(128, 128);
    fctx.lineTo(74, 210);
    fctx.moveTo(128, 128);
    fctx.lineTo(192, 198);
    fctx.stroke();

    const fragTex = new THREE.CanvasTexture(fragCanvas);
    fragTex.colorSpace = THREE.SRGBColorSpace;
    this.mats.fragileCore.map = fragTex;

    // Overhead beam downward arrow warning texture
    const beamCanvas = document.createElement('canvas');
    beamCanvas.width = 256;
    beamCanvas.height = 128;
    const bctx = beamCanvas.getContext('2d');
    bctx.fillStyle = '#d91f3a';
    bctx.fillRect(0, 0, 256, 128);
    bctx.fillStyle = '#ffffff';
    for (let x = 24; x < 240; x += 68) {
      bctx.beginPath();
      bctx.moveTo(x, 26);
      bctx.lineTo(x + 42, 26);
      bctx.lineTo(x + 21, 98);
      bctx.closePath();
      bctx.fill();
    }
    const beamTex = new THREE.CanvasTexture(beamCanvas);
    beamTex.colorSpace = THREE.SRGBColorSpace;
    this.mats.overheadSign = new THREE.MeshStandardMaterial({
      map: beamTex,
      emissive: 0x771020,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
  }

  _buildRoadAndEnvironment() {
    const totalLen = CONFIG.LEVEL_LENGTH + 90;
    const roadGeo = new THREE.PlaneGeometry(CONFIG.ROAD_WIDTH, totalLen);
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTexture,
      roughness: 0.72,
      metalness: 0.15,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -totalLen / 2 + 28);
    this.group.add(road);

    // Sidewalks / elevated highway concrete curbs
    const curbGeo = new THREE.BoxGeometry(0.65, 0.55, totalLen);
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0x253552,
      roughness: 0.6,
      metalness: 0.25,
    });
    const leftCurb = new THREE.Mesh(curbGeo, curbMat);
    leftCurb.position.set(-CONFIG.ROAD_WIDTH / 2 - 0.32, 0.26, -totalLen / 2 + 28);
    this.group.add(leftCurb);

    const rightCurb = new THREE.Mesh(curbGeo, curbMat);
    rightCurb.position.set(CONFIG.ROAD_WIDTH / 2 + 0.32, 0.26, -totalLen / 2 + 28);
    this.group.add(rightCurb);

    // Lower deck void abyss color plane underneath the elevated expressway
    const belowGeo = new THREE.PlaneGeometry(160, totalLen + 120);
    const belowMat = new THREE.MeshBasicMaterial({ color: 0x0b152c });
    const below = new THREE.Mesh(belowGeo, belowMat);
    below.rotation.x = -Math.PI / 2;
    below.position.set(0, -10, -totalLen / 2 + 28);
    this.group.add(below);

    // Instanced side neon light pylons & cyber-city buildings for intense speed feel with minimal draw calls
    const pylonCount = Math.floor(CONFIG.LEVEL_LENGTH / 22);
    const pylonGeo = new THREE.BoxGeometry(0.32, 5.4, 0.32);
    const pylonInst = new THREE.InstancedMesh(pylonGeo, this.mats.metalDark, pylonCount * 2);
    const lightGeo = new THREE.BoxGeometry(0.18, 2.2, 0.18);
    const lightInst = new THREE.InstancedMesh(lightGeo, this.mats.neonCyan, pylonCount * 2);

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < pylonCount; i++) {
      const z = -i * 22 - 12;
      for (const side of [-1, 1]) {
        dummy.position.set(side * (CONFIG.ROAD_WIDTH / 2 + 0.65), 2.7, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pylonInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(side * (CONFIG.ROAD_WIDTH / 2 + 0.45), 3.6, z);
        dummy.updateMatrix();
        lightInst.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    this.group.add(pylonInst);
    this.group.add(lightInst);

    // Dramatic Highway Arches every 110 meters
    const archSpacing = 110;
    const archGeoTop = new THREE.BoxGeometry(CONFIG.ROAD_WIDTH + 2.2, 0.55, 0.9);
    const archStripGeo = new THREE.BoxGeometry(CONFIG.ROAD_WIDTH + 1.4, 0.16, 0.96);
    const archLegGeo = new THREE.BoxGeometry(0.55, 7.6, 0.9);

    for (let z = -90; z > -CONFIG.LEVEL_LENGTH + 40; z -= archSpacing) {
      const arch = new THREE.Group();
      arch.position.set(0, 0, z);
      const top = new THREE.Mesh(archGeoTop, this.mats.metalDark);
      top.position.y = 7.4;
      arch.add(top);

      const stripMat = Math.abs(z) % 220 === 0 ? this.mats.neonAmber : this.mats.neonCyan;
      const strip = new THREE.Mesh(archStripGeo, stripMat);
      strip.position.y = 7.12;
      arch.add(strip);

      const legL = new THREE.Mesh(archLegGeo, this.mats.metalDark);
      legL.position.set(-(CONFIG.ROAD_WIDTH / 2 + 0.8), 3.8, 0);
      arch.add(legL);

      const legR = new THREE.Mesh(archLegGeo, this.mats.metalDark);
      legR.position.set(CONFIG.ROAD_WIDTH / 2 + 0.8, 3.8, 0);
      arch.add(legR);
      this.group.add(arch);
    }

    // Flanking low-poly retro-cyberpunk buildings (instanced for 60fps!)
    const bCount = Math.floor(CONFIG.LEVEL_LENGTH / 18) * 2;
    const bGeo = new THREE.BoxGeometry(1, 1, 1);
    const bMat = new THREE.MeshStandardMaterial({
      color: 0x162647,
      roughness: 0.7,
      metalness: 0.25,
      flatShading: true,
    });
    const buildings = new THREE.InstancedMesh(bGeo, bMat, bCount);

    const accentGeo = new THREE.BoxGeometry(1, 1, 1);
    const accents = new THREE.InstancedMesh(accentGeo, this.mats.neonAmber, Math.floor(bCount / 2));

    let bi = 0;
    let ai = 0;
    // Deterministic pseudo-random for crisp repeatable skyline
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let z = 10; z > -CONFIG.LEVEL_LENGTH - 50; z -= 18) {
      for (const side of [-1, 1]) {
        if (bi >= bCount) break;
        const w = 6 + rand() * 8;
        const h = 10 + rand() * 28;
        const d = 10 + rand() * 7;
        const x = side * (CONFIG.ROAD_WIDTH / 2 + 6.5 + w * 0.5 + rand() * 5);
        dummy.position.set(x, h * 0.5 - 10, z);
        dummy.scale.set(w, h, d);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        buildings.setMatrixAt(bi++, dummy.matrix);

        if (ai < Math.floor(bCount / 2) && bi % 2 === 0) {
          dummy.position.set(x - side * (w * 0.5 + 0.08), h - 13, z);
          dummy.scale.set(0.18, 0.75, d * 0.72);
          dummy.updateMatrix();
          accents.setMatrixAt(ai++, dummy.matrix);
        }
      }
    }
    this.group.add(buildings);
    this.group.add(accents);
  }

  _buildStartGate() {
    // Crisp checkered start line stripe
    const startLine = new THREE.Mesh(
      new THREE.PlaneGeometry(CONFIG.ROAD_WIDTH, 1.1),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
    );
    startLine.rotation.x = -Math.PI / 2;
    startLine.position.set(0, 0.02, -2.5);
    this.group.add(startLine);
  }

  _buildVendingStation() {
    // Iconic Finish Line + Giant Retro-Futuristic CHROMO Vending Machine Station!
    const finishZ = -CONFIG.LEVEL_LENGTH;
    this.vendingGroup = new THREE.Group();
    this.vendingGroup.position.set(0, 0, finishZ);
    this.group.add(this.vendingGroup);

    // Checkered Finish Line Banner on the floor
    const checkCanvas = document.createElement('canvas');
    checkCanvas.width = 256;
    checkCanvas.height = 64;
    const cctx = checkCanvas.getContext('2d');
    const sq = 32;
    for (let y = 0; y < 64; y += sq) {
      for (let x = 0; x < 256; x += sq) {
        cctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#ffffff' : '#0b1326';
        cctx.fillRect(x, y, sq, sq);
      }
    }
    const checkTex = new THREE.CanvasTexture(checkCanvas);
    checkTex.colorSpace = THREE.SRGBColorSpace;
    const finishMat = new THREE.MeshBasicMaterial({ map: checkTex });
    const finishStrip = new THREE.Mesh(new THREE.PlaneGeometry(CONFIG.ROAD_WIDTH, 2.4), finishMat);
    finishStrip.rotation.x = -Math.PI / 2;
    finishStrip.position.set(0, 0.03, 0);
    this.vendingGroup.add(finishStrip);

    // Finish Arch over the line
    const archGroup = new THREE.Group();
    const pillarGeo = new THREE.BoxGeometry(0.85, 8.2, 0.85);
    const pL = new THREE.Mesh(pillarGeo, this.mats.truckBody);
    pL.position.set(-CONFIG.ROAD_WIDTH / 2 - 0.5, 4.1, 0);
    const pR = new THREE.Mesh(pillarGeo, this.mats.truckBody);
    pR.position.set(CONFIG.ROAD_WIDTH / 2 + 0.5, 4.1, 0);
    archGroup.add(pL, pR);

    // Finish Signboard
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sctx = signCanvas.getContext('2d');
    sctx.fillStyle = '#081633';
    sctx.fillRect(0, 0, 512, 128);
    sctx.strokeStyle = '#24e5ff';
    sctx.lineWidth = 8;
    sctx.strokeRect(6, 6, 500, 116);
    sctx.fillStyle = '#ffb020';
    sctx.font = 'italic 800 58px sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('META • CHROMO', 256, 66);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;

    const topBoard = new THREE.Mesh(
      new THREE.BoxGeometry(CONFIG.ROAD_WIDTH + 2, 2.1, 0.8),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    topBoard.position.set(0, 7.6, 0);
    archGroup.add(topBoard);
    this.vendingGroup.add(archGroup);

    // Giant Illuminated Vending Machine right behind the finish tape (at local z = -6.5)
    const vm = new THREE.Group();
    vm.position.set(0, 0, -6.8);
    this.vendingGroup.add(vm);

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 7.8, 3.0),
      new THREE.MeshStandardMaterial({
        color: 0x1659e8,
        metalness: 0.55,
        roughness: 0.28,
        flatShading: true,
      })
    );
    chassis.position.y = 3.9;
    vm.add(chassis);

    // Red/chrome side trim
    const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.9, 3.15), this.mats.barrierRed);
    trimL.position.set(-2.85, 3.95, 0);
    const trimR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.9, 3.15), this.mats.barrierRed);
    trimR.position.set(2.85, 3.95, 0);
    vm.add(trimL, trimR);

    // Illuminated glowing front vending display
    const dispCanvas = document.createElement('canvas');
    dispCanvas.width = 256;
    dispCanvas.height = 384;
    const dctx = dispCanvas.getContext('2d');
    dctx.fillStyle = '#091a38';
    dctx.fillRect(0, 0, 256, 384);
    // Header logo
    dctx.fillStyle = '#24e5ff';
    dctx.fillRect(14, 14, 228, 56);
    dctx.fillStyle = '#041022';
    dctx.font = 'italic 900 34px sans-serif';
    dctx.textAlign = 'center';
    dctx.fillText('CHROMO', 128, 54);
    // 4 shelves of glowing soda cans
    const canCols = ['#24e5ff', '#ff364c', '#ffb020', '#58ff8a'];
    for (let row = 0; row < 4; row++) {
      const sy = 96 + row * 56;
      dctx.fillStyle = '#1b3666';
      dctx.fillRect(18, sy + 36, 220, 6);
      for (let col = 0; col < 5; col++) {
        dctx.fillStyle = canCols[(row + col) % canCols.length];
        dctx.fillRect(28 + col * 42, sy + 6, 24, 30);
        dctx.fillStyle = '#ffffff';
        dctx.fillRect(32 + col * 42, sy + 10, 6, 18);
      }
    }
    // Dispense chute
    dctx.fillStyle = '#050b18';
    dctx.fillRect(34, 326, 188, 44);
    dctx.strokeStyle = '#24e5ff';
    dctx.lineWidth = 4;
    dctx.strokeRect(34, 326, 188, 44);

    const dispTex = new THREE.CanvasTexture(dispCanvas);
    dispTex.colorSpace = THREE.SRGBColorSpace;
    const displayPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 6.6),
      new THREE.MeshBasicMaterial({ map: dispTex })
    );
    displayPlane.position.set(0, 4.0, 1.52);
    vm.add(displayPlane);

    // Floating giant glowing CHROMO can trophy rotating on top of the Vending Machine!
    this.roofCan = this._createCanMesh(1.8);
    this.roofCan.position.set(0, 9.4, 0);
    vm.add(this.roofCan);
  }

  _createCanMesh(scale = 1) {
    const can = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.66 * scale, 10),
      this.mats.canCyan
    );
    can.add(body);

    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.248 * scale, 0.248 * scale, 0.2 * scale, 10),
      this.mats.canRed
    );
    can.add(stripe);

    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22 * scale, 0.24 * scale, 0.08 * scale, 10),
      this.mats.canChrome
    );
    topCap.position.y = 0.35 * scale;
    can.add(topCap);

    const botCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.22 * scale, 0.08 * scale, 10),
      this.mats.canChrome
    );
    botCap.position.y = -0.35 * scale;
    can.add(botCap);

    return can;
  }

  _addLowBarrier(lane, z) {
    const g = new THREE.Group();
    const x = CONFIG.LANE_X[lane];
    g.position.set(x, 0, z);

    const board = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 0.36), this.mats.barrierRed);
    board.position.y = 0.72;
    g.add(board);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.39), this.mats.barrierWhite);
    stripe.position.y = 0.72;
    g.add(stripe);

    const legGeo = new THREE.BoxGeometry(0.18, 0.9, 0.44);
    const l1 = new THREE.Mesh(legGeo, this.mats.metalDark);
    l1.position.set(-0.82, 0.45, 0);
    const l2 = new THREE.Mesh(legGeo, this.mats.metalDark);
    l2.position.set(0.82, 0.45, 0);
    g.add(l1, l2);

    const beaconGeo = new THREE.BoxGeometry(0.2, 0.16, 0.2);
    const b1 = new THREE.Mesh(beaconGeo, this.mats.neonAmber);
    b1.position.set(-0.82, 1.06, 0);
    const b2 = new THREE.Mesh(beaconGeo, this.mats.neonAmber);
    b2.position.set(0.82, 1.06, 0);
    g.add(b1, b2);

    this.group.add(g);
    this.obstacles.push({
      type: 'low',
      mesh: g,
      lane,
      x,
      z,
      halfWidth: 1.04,
      minY: 0,
      maxY: 1.05,
      halfDepth: 0.45,
      active: true,
      closeCallChecked: false,
    });
  }

  _addOverheadBeam(lanes, z) {
    // lanes: array of consecutive lanes e.g. [0,1,2] or [1]
    const minX = CONFIG.LANE_X[Math.min(...lanes)] - 1.2;
    const maxX = CONFIG.LANE_X[Math.max(...lanes)] + 1.2;
    const width = maxX - minX;
    const centerX = (minX + maxX) / 2;

    const g = new THREE.Group();
    g.position.set(centerX, 0, z);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(width, 1.35, 0.65), this.mats.overheadSign);
    beam.position.y = 2.02;
    g.add(beam);

    // Glow strip on lower edge so slide clearance is crystal clear
    const edge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.14, 0.72), this.mats.neonCyan);
    edge.position.y = 1.32;
    g.add(edge);

    const postGeo = new THREE.BoxGeometry(0.26, 2.75, 0.42);
    const pL = new THREE.Mesh(postGeo, this.mats.metalDark);
    pL.position.set(-width / 2 - 0.1, 1.375, 0);
    const pR = new THREE.Mesh(postGeo, this.mats.metalDark);
    pR.position.set(width / 2 + 0.1, 1.375, 0);
    g.add(pL, pR);

    this.group.add(g);
    this.obstacles.push({
      type: 'overhead',
      mesh: g,
      lane: lanes[0],
      x: centerX,
      z,
      halfWidth: width * 0.5 - 0.08,
      minY: 1.24,
      maxY: 3.4,
      halfDepth: 0.52,
      active: true,
      closeCallChecked: false,
    });
  }

  _addFragileWall(lane, z) {
    const x = CONFIG.LANE_X[lane];
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.18, 2.35, 0.44), this.mats.fragileCore);
    panel.position.y = 1.2;
    g.add(panel);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.54), this.mats.fragileFrame);
    topBar.position.y = 2.4;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.54), this.mats.fragileFrame);
    botBar.position.y = 0.09;
    g.add(topBar, botBar);

    this.group.add(g);
    this.obstacles.push({
      type: 'fragile',
      mesh: g,
      lane,
      x,
      z,
      halfWidth: 1.06,
      minY: 0,
      maxY: 2.5,
      halfDepth: 0.52,
      active: true,
      closeCallChecked: false,
    });
  }

  _addTruck(lane, z) {
    const x = CONFIG.LANE_X[lane];
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    // Cargo box (clean retro Pepsiman delivery truck vibe)
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.18, 2.15, 3.6), this.mats.truckTop);
    cargo.position.set(0, 1.48, -0.45);
    g.add(cargo);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.42, 3.62), this.mats.truckBody);
    stripe.position.set(0, 1.4, -0.45);
    g.add(stripe);

    const redLine = new THREE.Mesh(new THREE.BoxGeometry(2.23, 0.16, 3.63), this.mats.barrierRed);
    redLine.position.set(0, 1.72, -0.45);
    g.add(redLine);

    // Cab facing toward the player (+Z) so headlights glare dramatically
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.55, 1.35), this.mats.truckBody);
    cab.position.set(0, 1.18, 1.9);
    g.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 0.14), this.mats.truckGlass);
    windshield.position.set(0, 1.52, 2.54);
    g.add(windshield);

    const hlGeo = new THREE.BoxGeometry(0.38, 0.22, 0.12);
    const hl1 = new THREE.Mesh(hlGeo, this.mats.truckLight);
    hl1.position.set(-0.68, 0.82, 2.58);
    const hl2 = new THREE.Mesh(hlGeo, this.mats.truckLight);
    hl2.position.set(0.68, 0.82, 2.58);
    g.add(hl1, hl2);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 8);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelCoords = [
      [-1.02, 0.42, 1.7],
      [1.02, 0.42, 1.7],
      [-1.02, 0.42, -1.45],
      [1.02, 0.42, -1.45],
    ];
    for (const [wx, wy, wz] of wheelCoords) {
      const w = new THREE.Mesh(wheelGeo, this.mats.metalDark);
      w.position.set(wx, wy, wz);
      g.add(w);
    }

    this.group.add(g);
    this.obstacles.push({
      type: 'truck',
      mesh: g,
      lane,
      x,
      z,
      halfWidth: 1.05,
      minY: 0,
      maxY: 2.58,
      halfDepth: 2.48,
      active: true,
      closeCallChecked: false,
    });
  }

  _addTrashCan(lane, z, offsetX = 0) {
    const x = CONFIG.LANE_X[lane] + offsetX;
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 1.02, 10), this.mats.trashMetal);
    body.position.y = 0.52;
    g.add(body);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.385, 0.22, 10), this.mats.trashLime);
    band.position.y = 0.62;
    g.add(band);

    // Slightly tilted comical lid
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 10), this.mats.trashMetal);
    lid.position.set(0.05, 1.07, 0);
    lid.rotation.z = -0.18;
    g.add(lid);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), this.mats.metalDark);
    handle.position.set(0.08, 1.15, 0);
    g.add(handle);

    this.group.add(g);
    this.obstacles.push({
      type: 'trashcan',
      mesh: g,
      lane,
      x,
      z,
      baseX: x,
      baseZ: z,
      // Generous glancing hitbox so brushing past a trash can triggers the hilarious head-trap!
      halfWidth: 0.72,
      minY: 0,
      maxY: 1.15,
      halfDepth: 0.62,
      active: true,
      closeCallChecked: true, // Trash cans trigger the comedic gag instead of close-call
    });
  }

  _addCanLine(lane, startZ, count, spacing = 3.6, y = 0.9) {
    const x = CONFIG.LANE_X[lane];
    for (let i = 0; i < count; i++) {
      const z = startZ - i * spacing;
      const mesh = this._createCanMesh(1);
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      this.cans.push({
        mesh,
        x,
        y,
        z,
        baseY: y,
        phase: i * 0.55 + Math.abs(z) * 0.03,
        collected: false,
      });
    }
  }

  _addCanJumpArc(lane, centerZ) {
    // 5-can jump parabola guiding the player cleanly over a low barrier
    const x = CONFIG.LANE_X[lane];
    const offsets = [
      [-6.2, 0.95],
      [-3.1, 1.95],
      [0, 2.5],
      [3.1, 1.95],
      [6.2, 0.95],
    ];
    for (let i = 0; i < offsets.length; i++) {
      const [dz, y] = offsets[i];
      const z = centerZ + dz;
      const mesh = this._createCanMesh(1);
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      this.cans.push({
        mesh,
        x,
        y,
        z,
        baseY: y,
        phase: i * 0.6,
        collected: false,
      });
    }
  }

  _populateLevel1() {
    // Hand-tuned Pepsiman-style arcade pacing across 4 escalating zones (0m -> 1320m)
    // Total cans: ~148 so players reliably reach 100 cans for the Energy Shield!

    // === ZONE 1: METRO WARMUP (0m - 300m) ===
    this._addCanLine(1, -24, 6, 3.6, 0.9);
    this._addLowBarrier(1, -60);
    this._addCanJumpArc(1, -60);

    this._addCanLine(0, -82, 5, 3.5, 0.9);
    this._addTruck(1, -94);
    this._addTrashCan(2, -98, -0.35); // Glancing comedic trap on right lane!

    this._addOverheadBeam([0, 1, 2], -132);
    this._addCanLine(1, -124, 5, 3.6, 0.52); // Slide trail under gantry

    // Introduce Fragile Holo-Wall (player starts with 45% dash energy so they can smash immediately!)
    this._addFragileWall(1, -172);
    this._addCanLine(1, -162, 6, 3.6, 0.9);
    this._addLowBarrier(0, -172);
    this._addLowBarrier(2, -172);

    this._addTruck(0, -214);
    this._addCanLine(2, -206, 6, 3.5, 0.9);
    this._addTrashCan(1, -238, 0.2);

    this._addLowBarrier(2, -264);
    this._addCanJumpArc(2, -264);
    this._addTruck(1, -286);
    this._addCanLine(0, -278, 5, 3.5, 0.9);

    // === ZONE 2: NEON OVERPASS CHICANE (300m - 640m) ===
    this._addOverheadBeam([0, 1], -322);
    this._addFragileWall(2, -322);
    this._addCanLine(2, -314, 6, 3.5, 0.9);

    this._addTruck(2, -356);
    this._addLowBarrier(1, -366);
    this._addCanJumpArc(1, -366);

    this._addTrashCan(0, -396, 0.3);
    this._addCanLine(1, -392, 6, 3.5, 0.9);
    this._addTruck(1, -424);
    this._addTruck(0, -448);
    this._addCanLine(2, -438, 6, 3.5, 0.9);

    // Full 3-lane fragile wall with a slide-under or smash option right after!
    this._addFragileWall(0, -482);
    this._addFragileWall(1, -482);
    this._addLowBarrier(2, -482);
    this._addCanJumpArc(2, -482);

    this._addOverheadBeam([0, 1, 2], -516);
    this._addCanLine(0, -508, 6, 3.5, 0.52);

    this._addTruck(0, -552);
    this._addTruck(2, -552);
    this._addCanLine(1, -542, 7, 3.4, 0.9); // Juicy double close-call corridor!
    this._addTrashCan(1, -578, -0.35);

    this._addLowBarrier(0, -608);
    this._addLowBarrier(1, -608);
    this._addFragileWall(2, -608);
    this._addCanLine(2, -600, 6, 3.5, 0.9);

    // === ZONE 3: TURBO EXPRESSWAY (640m - 980m) ===
    // High rhythm jump -> slide -> weave combos + rich can lines to trigger 100-can Shield!
    this._addTruck(1, -650);
    this._addCanLine(0, -644, 6, 3.4, 0.9);
    this._addLowBarrier(0, -682);
    this._addCanJumpArc(0, -682);
    this._addOverheadBeam([0, 1, 2], -712);
    this._addCanLine(1, -704, 6, 3.4, 0.52);

    this._addTrashCan(2, -746, -0.3);
    this._addTruck(0, -756);
    this._addFragileWall(1, -764);
    this._addCanLine(1, -756, 7, 3.4, 0.9);

    this._addTruck(2, -798);
    this._addLowBarrier(1, -804);
    this._addCanJumpArc(1, -804);

    this._addTruck(1, -838);
    this._addTruck(2, -856);
    this._addCanLine(0, -834, 7, 3.5, 0.9);
    this._addTrashCan(0, -876, 0.35);

    this._addFragileWall(0, -906);
    this._addFragileWall(1, -906);
    this._addFragileWall(2, -906); // Dramatic full-width fragile barrier (Dash smash OR double-jump!)
    this._addCanLine(1, -896, 6, 3.5, 0.9);

    this._addOverheadBeam([1, 2], -946);
    this._addTruck(0, -952);
    this._addCanLine(1, -938, 6, 3.4, 0.52);

    // === ZONE 4: FINAL SPRINT TO CHROMO VENDING STATION (980m - 1320m) ===
    this._addLowBarrier(1, -990);
    this._addCanJumpArc(1, -990);
    this._addTruck(0, -1018);
    this._addTruck(2, -1018);
    this._addCanLine(1, -1010, 6, 3.4, 0.9);

    this._addTrashCan(1, -1052, 0.35);
    this._addLowBarrier(0, -1076);
    this._addFragileWall(2, -1076);
    this._addCanLine(2, -1068, 6, 3.4, 0.9);

    this._addOverheadBeam([0, 1, 2], -1114);
    this._addCanLine(1, -1106, 6, 3.4, 0.52);

    this._addTruck(1, -1152);
    this._addLowBarrier(0, -1160);
    this._addLowBarrier(2, -1160);
    this._addCanJumpArc(0, -1160);

    // Final Smash Gauntlet right before the finish plaza!
    this._addFragileWall(1, -1202);
    this._addTruck(0, -1212);
    this._addTruck(2, -1212);
    this._addCanLine(1, -1192, 7, 3.4, 0.9);

    this._addLowBarrier(1, -1252);
    this._addCanJumpArc(1, -1252);

    // Final victory runway ribbon of cans leading directly into the Vending Station!
    this._addCanLine(1, -1278, 8, 3.5, 0.9);
  }

  puntObstacle(obs) {
    obs.active = false;
    this.puntedProps.push({
      mesh: obs.mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 14, 14 + Math.random() * 5, -24),
      rot: new THREE.Vector3(8, 12, 9),
      life: 1.2,
    });
  }

  update(dt, timeElapsed, playerZ) {
    // Rotate & bob nearby Energy Cans only (saves CPU on mobile)
    for (const c of this.cans) {
      if (c.collected) continue;
      if (Math.abs(c.z - playerZ) > 95) continue;
      c.mesh.rotation.y += dt * 3.1;
      c.mesh.position.y = c.baseY + Math.sin(timeElapsed * 4.5 + c.phase) * 0.14;
    }

    // Rotate roof trophy can on Vending Station
    if (this.roofCan) {
      this.roofCan.rotation.y += dt * 1.9;
      this.roofCan.position.y = 9.4 + Math.sin(timeElapsed * 3) * 0.25;
    }

    // Update punted trash cans flying into the sky
    for (let i = this.puntedProps.length - 1; i >= 0; i--) {
      const p = this.puntedProps[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        this.puntedProps.splice(i, 1);
        continue;
      }
      p.vel.y -= 28 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rot.x * dt;
      p.mesh.rotation.y += p.rot.y * dt;
      p.mesh.rotation.z += p.rot.z * dt;
    }
  }

  reset() {
    this.puntedProps.length = 0;
    this.victoryBurstDone = false;

    for (const obs of this.obstacles) {
      obs.active = true;
      obs.closeCallChecked = obs.type === 'trashcan';
      obs.mesh.visible = true;
      obs.mesh.rotation.set(0, 0, 0);
      if (obs.type === 'trashcan') {
        obs.mesh.position.set(obs.baseX, 0, obs.baseZ);
      } else {
        obs.mesh.position.set(obs.x, 0, obs.z);
      }
    }

    for (const c of this.cans) {
      c.collected = false;
      c.mesh.visible = true;
      c.mesh.position.set(c.x, c.baseY, c.z);
    }
  }
}
