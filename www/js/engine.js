import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(CONFIG.COLORS.fog, 55, 195);

    this.camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.2, 260);
    this.baseFov = 62;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
      });
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Camera dynamics
    this.camPos = new THREE.Vector3(0, 4.1, 7.2);
    this.camLook = new THREE.Vector3(0, 1.5, -12);
    this.shakeIntensity = 0;
    this.shakeTime = 0;
    this.currentRoll = 0;
    this.victoryAngle = 0;

    // Particle pools (lightweight low-poly sparks, shatter debris, confetti)
    this.particles = [];
    this.speedLines = [];

    this._setupLights();
    this._setupBackdrop();
    this._setupSpeedLines();
    this.resize();
  }

  _setupLights() {
    // Lightweight, shadow-map-free arcade lighting for steady 60fps on mobile
    const hemi = new THREE.HemisphereLight(0xaee6ff, 0x1a2038, 1.25);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1dc, 1.85);
    sun.position.set(16, 28, 18);
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x24e5ff, 0.9);
    rim.position.set(-18, 10, -24);
    this.scene.add(rim);
  }

  _setupBackdrop() {
    // Gradient sky dome attached to camera-follow group so horizon never moves away
    this.backdropGroup = new THREE.Group();
    this.scene.add(this.backdropGroup);

    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 16;
    skyCanvas.height = 256;
    const ctx = skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#071128');
    grad.addColorStop(0.38, '#123163');
    grad.addColorStop(0.62, '#1f5e94');
    grad.addColorStop(0.76, '#f47b60');
    grad.addColorStop(0.84, '#ffc46b');
    grad.addColorStop(1.0, '#0c1830');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);

    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyGeo = new THREE.SphereGeometry(220, 16, 12);
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.backdropGroup.add(skyMesh);

    // Iconic retro-arcade horizon sun disk with horizontal scan bands
    const sunCanvas = document.createElement('canvas');
    sunCanvas.width = 256;
    sunCanvas.height = 256;
    const sctx = sunCanvas.getContext('2d');
    const sGrad = sctx.createLinearGradient(0, 0, 0, 256);
    sGrad.addColorStop(0, '#fff3a1');
    sGrad.addColorStop(0.5, '#ff8e47');
    sGrad.addColorStop(1, '#ff355e');
    sctx.fillStyle = sGrad;
    sctx.beginPath();
    sctx.arc(128, 128, 120, 0, Math.PI * 2);
    sctx.fill();
    // Clean arcade scan cuts on lower half
    sctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 6; i++) {
      const y = 148 + i * 18;
      const h = 3 + i * 1.4;
      sctx.fillRect(0, y, 256, h);
    }
    const sunTex = new THREE.CanvasTexture(sunCanvas);
    sunTex.colorSpace = THREE.SRGBColorSpace;
    const sunPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 66),
      new THREE.MeshBasicMaterial({
        map: sunTex,
        transparent: true,
        fog: false,
        depthWrite: false,
      })
    );
    sunPlane.position.set(0, 22, -185);
    this.backdropGroup.add(sunPlane);

    // Distant stylized skyline silhouettes framing the horizon
    const skylineMat = new THREE.MeshBasicMaterial({
      color: 0x0d1c3a,
      fog: false,
    });
    const winMat = new THREE.MeshBasicMaterial({
      color: 0x2ce6ff,
      fog: false,
    });
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);

    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (20 + Math.random() * 68);
      const w = 6 + Math.random() * 10;
      const h = 16 + Math.random() * 44;
      const z = -155 - Math.random() * 25;
      const tower = new THREE.Mesh(towerGeo, skylineMat);
      tower.scale.set(w, h, 8);
      tower.position.set(x, h * 0.5 - 12, z);
      this.backdropGroup.add(tower);

      if (i % 3 === 0) {
        const strip = new THREE.Mesh(towerGeo, winMat);
        strip.scale.set(w * 0.72, 0.7, 0.4);
        strip.position.set(x, h - 14, z + 4.2);
        this.backdropGroup.add(strip);
      }
    }
  }

  _setupSpeedLines() {
    // Lightweight 3D velocity streaks rushing past camera edges
    this.speedLineGroup = new THREE.Group();
    this.scene.add(this.speedLineGroup);

    const geo = new THREE.BoxGeometry(0.05, 0.05, 4.8);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x9df3ff,
      transparent: true,
      opacity: 0.45,
      fog: false,
    });

    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(geo, mat);
      const angle = (i / 24) * Math.PI * 2;
      const radius = 5.4 + Math.random() * 3.2;
      m.position.set(
        Math.cos(angle) * radius,
        2.5 + Math.sin(angle) * (radius * 0.65),
        -Math.random() * 42
      );
      m.userData = { speedMult: 0.85 + Math.random() * 0.5 };
      this.speedLineGroup.add(m);
      this.speedLines.push(m);
    }
    this.speedLineMat = mat;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  addShake(intensity = 0.25, duration = 0.2) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  spawnSparks(origin, count = 18, color = 0xffd24c, speed = 11) {
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : color,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      const vx = (Math.random() - 0.5) * speed * 1.4;
      const vy = 2.2 + Math.random() * speed * 0.85;
      const vz = (Math.random() - 0.5) * speed * 1.2;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(vx, vy, vz),
        rot: new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12),
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        gravity: 26,
      });
    }
  }

  spawnShatter(origin, count = 22, color = 0xff9b26) {
    const geo = new THREE.TetrahedronGeometry(0.32, 0);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? color : 0xffe49e,
        emissive: color,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.3,
        flatShading: true,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 1.8,
        origin.y + Math.random() * 1.6,
        origin.z + (Math.random() - 0.5) * 0.6
      );
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 14,
        4 + Math.random() * 9,
        -12 - Math.random() * 18
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel,
        rot: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14),
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.1,
        gravity: 30,
      });
    }
  }

  spawnConfetti(origin, count = 36) {
    const colors = [0x24e5ff, 0xff364c, 0xffb020, 0xffffff, 0x1b6eff];
    const geo = new THREE.BoxGeometry(0.18, 0.32, 0.06);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const spread = 2 + Math.random() * 7;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(angle) * spread,
          7 + Math.random() * 9,
          Math.sin(angle) * spread
        ),
        rot: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        life: 1.6 + Math.random() * 1.1,
        maxLife: 2.7,
        gravity: 13,
      });
    }
  }

  clearParticles() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    }
    this.particles.length = 0;
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rot.x * dt;
      p.mesh.rotation.y += p.rot.y * dt;
      p.mesh.rotation.z += p.rot.z * dt;
      const scale = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(scale);
    }
  }

  updateCamera(dt, mode, player, timeElapsed) {
    // Keep sky dome anchored to player Z
    this.backdropGroup.position.set(0, 0, player.z);

    if (mode === 'MENU') {
      // Heroic arcade turntable showcase around Chromo at the starting line
      const angle = Math.sin(timeElapsed * 0.45) * 0.48;
      const targetPos = new THREE.Vector3(
        Math.sin(angle) * 5.6,
        3.1 + Math.sin(timeElapsed * 1.2) * 0.14,
        player.z + Math.cos(angle) * 5.6
      );
      this.camPos.lerp(targetPos, Math.min(1, dt * 4));
      this.camLook.set(0, 1.45, player.z - 5);
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 56, dt * 4);
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.speedLineGroup.visible = false;
      return;
    }

    if (mode === 'VICTORY_ANIM' || mode === 'VICTORY') {
      this.victoryAngle += dt * 0.65;
      const radius = 6.8;
      const targetPos = new THREE.Vector3(
        player.x + Math.sin(this.victoryAngle) * radius,
        3.15,
        player.z + Math.cos(this.victoryAngle) * radius
      );
      this.camPos.lerp(targetPos, Math.min(1, dt * 3.5));
      this.camLook.lerp(new THREE.Vector3(0, 2.2, player.z - 3.0), Math.min(1, dt * 4));
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 56, dt * 3);
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.speedLineGroup.visible = false;
      return;
    }

    // Active third-person arcade chase camera
    const isDash = player.isSuperDashing;
    const speedRatio = Math.max(0, (player.speed - CONFIG.BASE_SPEED) / (CONFIG.MAX_SPEED - CONFIG.BASE_SPEED));
    const targetFov = this.baseFov + speedRatio * 9 + (isDash ? 12 : 0);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 8));
    this.camera.updateProjectionMatrix();

    const targetCamX = player.x * 0.62;
    const targetCamY = 3.75 + Math.max(0, player.y * 0.34) - (player.isSliding ? 0.42 : 0);
    const targetCamZ = player.z + (isDash ? 6.4 : 7.0);

    this.camPos.x = THREE.MathUtils.lerp(this.camPos.x, targetCamX, Math.min(1, dt * 10));
    this.camPos.y = THREE.MathUtils.lerp(this.camPos.y, targetCamY, Math.min(1, dt * 9));
    this.camPos.z = targetCamZ;

    // Screen shake & comedic trash-can wobble
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const mag = this.shakeIntensity * Math.max(0, this.shakeTime / 0.25);
      sx = (Math.random() - 0.5) * mag;
      sy = (Math.random() - 0.5) * mag;
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);

    this.camLook.set(
      player.x * 0.42,
      1.55 + Math.max(0, player.y * 0.28),
      player.z - 14.5
    );
    this.camera.lookAt(this.camLook);

    // Subtle dynamic roll on lane turns + dizzy sway when trash can is on head
    const targetRoll = -player.vx * 0.0042 + (player.trashTimer > 0 ? Math.sin(timeElapsed * 7.5) * 0.048 : 0);
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, Math.min(1, dt * 10));
    this.camera.rotation.z += this.currentRoll;

    // Speed lines
    this.speedLineGroup.visible = true;
    this.speedLineGroup.position.set(this.camPos.x * 0.5, 0, player.z);
    this.speedLineMat.opacity = isDash ? 0.72 : 0.16 + speedRatio * 0.26;
    this.speedLineMat.color.setHex(isDash ? 0xffc14d : 0x8ef2ff);

    const streakSpeed = player.speed * (isDash ? 2.4 : 1.5);
    for (const line of this.speedLines) {
      line.position.z += streakSpeed * line.userData.speedMult * dt;
      if (line.position.z > 8) {
        line.position.z = -36 - Math.random() * 14;
      }
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
