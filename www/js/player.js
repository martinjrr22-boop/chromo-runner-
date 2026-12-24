import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Player {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._buildCharacterMesh();
    this._buildAccessories();
    this.reset();
  }

  _buildCharacterMesh() {
    // Low-poly PS1 Pepsiman-inspired liquid-chrome runner ("Chromo")
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe6f1ff,
      metalness: 0.78,
      roughness: 0.22,
      flatShading: true,
    });
    const cobaltMat = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.cobalt,
      metalness: 0.55,
      roughness: 0.28,
      flatShading: true,
    });
    const redMat = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.vermilion,
      metalness: 0.45,
      roughness: 0.3,
      flatShading: true,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x09162e,
      emissive: 0x24e5ff,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.8,
    });

    this.bodyPivot = new THREE.Group();
    this.group.add(this.bodyPivot);

    // Torso (faceted athletic V-shape)
    this.torso = new THREE.Group();
    this.torso.position.y = 1.12;
    this.bodyPivot.add(this.torso);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.68, 6), chromeMat);
    chest.position.y = 0.08;
    this.torso.add(chest);

    // Iconic diagonal racing sash / chest emblem (cobalt & vermilion)
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.38), cobaltMat);
    stripe.position.set(0, 0.14, 0.02);
    stripe.rotation.z = -0.35;
    this.torso.add(stripe);

    const coreBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), redMat);
    coreBadge.position.set(0, 0.16, -0.23);
    this.torso.add(coreBadge);

    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.3), cobaltMat);
    pelvis.position.y = -0.28;
    this.torso.add(pelvis);

    // Head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.58, 0);
    this.torso.add(this.headGroup);

    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), chromeMat);
    this.headGroup.add(skull);

    // Sleek cyber visor wrapping front face (facing -Z)
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.14), visorMat);
    visor.position.set(0, 0.02, -0.18);
    this.headGroup.add(visor);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.32), redMat);
    fin.position.set(0, 0.22, 0.02);
    this.headGroup.add(fin);

    // Arms
    const upperArmGeo = new THREE.BoxGeometry(0.14, 0.36, 0.14);
    const forearmGeo = new THREE.BoxGeometry(0.12, 0.34, 0.12);

    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.37, 0.3, 0);
    this.torso.add(this.leftArm);
    const lUpper = new THREE.Mesh(upperArmGeo, chromeMat);
    lUpper.position.y = -0.15;
    this.leftArm.add(lUpper);
    this.leftForearm = new THREE.Group();
    this.leftForearm.position.y = -0.32;
    this.leftArm.add(this.leftForearm);
    const lFore = new THREE.Mesh(forearmGeo, redMat);
    lFore.position.y = -0.14;
    this.leftForearm.add(lFore);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.37, 0.3, 0);
    this.torso.add(this.rightArm);
    const rUpper = new THREE.Mesh(upperArmGeo, chromeMat);
    rUpper.position.y = -0.15;
    this.rightArm.add(rUpper);
    this.rightForearm = new THREE.Group();
    this.rightForearm.position.y = -0.32;
    this.rightArm.add(this.rightForearm);
    const rFore = new THREE.Mesh(forearmGeo, cobaltMat);
    rFore.position.y = -0.14;
    this.rightForearm.add(rFore);

    // Legs
    const thighGeo = new THREE.BoxGeometry(0.17, 0.44, 0.18);
    const shinGeo = new THREE.BoxGeometry(0.14, 0.44, 0.15);
    const shoeGeo = new THREE.BoxGeometry(0.17, 0.12, 0.3);

    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.15, 0.82, 0);
    this.bodyPivot.add(this.leftLeg);
    const lThigh = new THREE.Mesh(thighGeo, cobaltMat);
    lThigh.position.y = -0.2;
    this.leftLeg.add(lThigh);
    this.leftShin = new THREE.Group();
    this.leftShin.position.y = -0.4;
    this.leftLeg.add(this.leftShin);
    const lShinMesh = new THREE.Mesh(shinGeo, chromeMat);
    lShinMesh.position.y = -0.2;
    this.leftShin.add(lShinMesh);
    const lShoe = new THREE.Mesh(shoeGeo, redMat);
    lShoe.position.set(0, -0.4, -0.06);
    this.leftShin.add(lShoe);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.15, 0.82, 0);
    this.bodyPivot.add(this.rightLeg);
    const rThigh = new THREE.Mesh(thighGeo, cobaltMat);
    rThigh.position.y = -0.2;
    this.rightLeg.add(rThigh);
    this.rightShin = new THREE.Group();
    this.rightShin.position.y = -0.4;
    this.rightLeg.add(this.rightShin);
    const rShinMesh = new THREE.Mesh(shinGeo, chromeMat);
    rShinMesh.position.y = -0.2;
    this.rightShin.add(rShinMesh);
    const rShoe = new THREE.Mesh(shoeGeo, redMat);
    rShoe.position.set(0, -0.4, -0.06);
    this.rightShin.add(rShoe);

    // Crisp blob shadow on ground (zero shadow-map GPU overhead!)
    const shadowGeo = new THREE.CircleGeometry(0.68, 12);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050914,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });
    this.blobShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.blobShadow.rotation.x = -Math.PI / 2;
    this.blobShadow.position.y = 0.03;
    this.scene.add(this.blobShadow);
  }

  _buildAccessories() {
    // 1. Comedic Trash Can jammed upside-down onto Chromo's head!
    this.trashCanHat = new THREE.Group();
    this.trashCanHat.position.set(0, 0.1, 0);
    this.trashCanHat.rotation.z = 0.14;
    this.trashCanHat.visible = false;
    this.headGroup.add(this.trashCanHat);

    const canBodyMat = new THREE.MeshStandardMaterial({
      color: 0xa4b3c4,
      metalness: 0.72,
      roughness: 0.38,
      flatShading: true,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.lime,
      emissive: 0x5c8a00,
      emissiveIntensity: 0.55,
      roughness: 0.4,
    });

    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.64, 9), canBodyMat);
    bucket.position.y = 0.12;
    this.trashCanHat.add(bucket);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.37, 0.13, 9), hazardMat);
    band.position.y = -0.02;
    this.trashCanHat.add(band);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 6, 12), canBodyMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.2;
    this.trashCanHat.add(rim);

    // Orbiting dizzy stars above the trash can
    this.dizzyRing = new THREE.Group();
    this.dizzyRing.position.y = 0.58;
    this.trashCanHat.add(this.dizzyRing);
    const starGeo = new THREE.OctahedronGeometry(0.085, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });
    for (let i = 0; i < 4; i++) {
      const star = new THREE.Mesh(starGeo, starMat);
      const a = (i / 4) * Math.PI * 2;
      star.position.set(Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48);
      this.dizzyRing.add(star);
    }

    // 2. Super Dash aerodynamic Mach aura & twin thruster streaks
    this.dashAura = new THREE.Group();
    this.dashAura.visible = false;
    this.bodyPivot.add(this.dashAura);

    const coneGeo = new THREE.ConeGeometry(0.68, 2.1, 12, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xff9f1a,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, 1.05, 0.3);
    this.dashAura.add(cone);

    const ringGeo = new THREE.RingGeometry(0.56, 0.72, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x24e5ff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.dashRing = new THREE.Mesh(ringGeo, ringMat);
    this.dashRing.position.set(0, 1.05, -0.45);
    this.dashAura.add(this.dashRing);

    const streakGeo = new THREE.BoxGeometry(0.08, 0.08, 1.7);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0x24e5ff,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streakL = new THREE.Mesh(streakGeo, streakMat);
    streakL.position.set(-0.42, 0.9, 0.95);
    const streakR = new THREE.Mesh(streakGeo, streakMat);
    streakR.position.set(0.42, 0.9, 0.95);
    this.dashAura.add(streakL, streakR);

    // 3. Temporary Energy Shield dome (activated at 100 Energy Cans)
    const shieldGeo = new THREE.IcosahedronGeometry(1.32, 1);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x24e5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.62,
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldMesh.position.y = 1.05;
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    const innerShield = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.24, 1),
      new THREE.MeshBasicMaterial({
        color: 0x1b6eff,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      })
    );
    this.shieldMesh.add(innerShield);
  }

  reset() {
    this.laneIndex = 1; // 0 = left, 1 = center, 2 = right
    this.x = CONFIG.LANE_X[1];
    this.y = 0;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.speed = CONFIG.BASE_SPEED;

    this.jumpsRemaining = 2;
    this.isGrounded = true;
    this.isSliding = false;
    this.slideTimer = 0;
    this.flipProgress = 0;
    this.isFlipping = false;

    this.dashEnergy = CONFIG.DASH_START_ENERGY;
    this.isSuperDashing = false;
    this.dashTimer = 0;

    this.trashTimer = 0;
    this.shieldTimer = 0;
    this.invulnTimer = 0;

    this.runCycle = 0;
    this.victoryTime = 0;
    this.crashed = false;

    this.trashCanHat.visible = false;
    this.dashAura.visible = false;
    this.shieldMesh.visible = false;

    this.bodyPivot.rotation.set(0, 0, 0);
    this.bodyPivot.position.set(0, 0, 0);
    this.leftArm.rotation.z = 0;
    this.rightArm.rotation.z = 0;
    this._syncTransform();
  }

  get isInverted() {
    return this.trashTimer > 0;
  }

  get hasShield() {
    return this.shieldTimer > 0;
  }

  get canSuperDash() {
    return !this.isSuperDashing && this.dashEnergy >= CONFIG.DASH_MIN_ENERGY;
  }

  get height() {
    return this.isSliding ? CONFIG.PLAYER_SLIDE_HEIGHT : CONFIG.PLAYER_STAND_HEIGHT;
  }

  moveLane(delta) {
    // Invert left/right while trash can is stuck on head
    const effectiveDelta = this.isInverted ? -delta : delta;
    const next = Math.max(0, Math.min(2, this.laneIndex + effectiveDelta));
    if (next !== this.laneIndex) {
      this.laneIndex = next;
      return true;
    }
    return false;
  }

  jump() {
    if (this.isGrounded) {
      this.isGrounded = false;
      this.isSliding = false;
      this.slideTimer = 0;
      this.vy = CONFIG.JUMP_VELOCITY;
      this.jumpsRemaining = 1;
      this.isFlipping = false;
      return 1; // First jump
    }
    if (this.jumpsRemaining > 0) {
      this.jumpsRemaining = 0;
      this.vy = CONFIG.DOUBLE_JUMP_VELOCITY;
      this.isFlipping = true;
      this.flipProgress = 0;
      return 2; // Double jump
    }
    return 0;
  }

  slide() {
    if (!this.isGrounded) {
      // Fast-fall slam into immediate slide!
      this.vy = Math.min(this.vy, CONFIG.FAST_FALL_VELOCITY);
      this.isFlipping = false;
      this.isSliding = true;
      this.slideTimer = CONFIG.SLIDE_DURATION;
      return true;
    }
    this.isSliding = true;
    this.slideTimer = CONFIG.SLIDE_DURATION;
    return true;
  }

  activateSuperDash() {
    if (!this.canSuperDash) return false;
    this.dashEnergy = Math.max(0, this.dashEnergy - CONFIG.DASH_ENERGY_COST);
    this.isSuperDashing = true;
    this.dashTimer = CONFIG.DASH_DURATION;
    return true;
  }

  addDashEnergy(amount) {
    this.dashEnergy = Math.min(100, this.dashEnergy + amount);
  }

  applyTrashCanTrap() {
    this.trashTimer = CONFIG.TRASH_HEAD_DURATION;
    this.trashCanHat.visible = true;
  }

  activateShield() {
    this.shieldTimer = CONFIG.SHIELD_DURATION;
    this.shieldMesh.visible = true;
  }

  consumeShield() {
    this.shieldTimer = 0;
    this.shieldMesh.visible = false;
    this.invulnTimer = 1.1;
  }

  update(dt, mode) {
    if (mode === 'MENU') {
      this.runCycle += dt * 4.2;
      this._animateIdleMenu(dt);
      this._syncTransform();
      return;
    }

    if (mode === 'VICTORY_ANIM' || mode === 'VICTORY') {
      this.victoryTime += dt;
      this.trashCanHat.visible = false;
      this.dashAura.visible = false;
      this._animateVictory(dt);
      this._syncTransform();
      return;
    }

    if (mode !== 'PLAYING') return;

    // Progress-based speed ramp for thrilling arcade pacing
    const progress = Math.min(1, Math.abs(this.z) / CONFIG.LEVEL_LENGTH);
    let targetSpeed = CONFIG.BASE_SPEED + (CONFIG.MAX_SPEED - CONFIG.BASE_SPEED) * progress;

    // Timers
    if (this.isSuperDashing) {
      this.dashTimer -= dt;
      targetSpeed *= CONFIG.DASH_SPEED_MULT;
      if (this.dashTimer <= 0) {
        this.isSuperDashing = false;
        this.dashTimer = 0;
      }
    } else {
      this.addDashEnergy(CONFIG.DASH_PASSIVE_REGEN * dt);
    }

    if (this.trashTimer > 0) {
      this.trashTimer = Math.max(0, this.trashTimer - dt);
      targetSpeed *= CONFIG.TRASH_SPEED_MULT;
      this.dizzyRing.rotation.y += dt * 5.4;
      this.trashCanHat.rotation.z = Math.sin(this.runCycle * 1.4) * 0.16;
      if (this.trashTimer <= 0) {
        this.trashCanHat.visible = false;
      }
    }

    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      this.shieldMesh.visible = true;
      this.shieldMesh.rotation.y += dt * 1.6;
      this.shieldMesh.rotation.x += dt * 0.9;
      const pulse = 1 + Math.sin(this.runCycle * 1.6) * 0.04;
      this.shieldMesh.scale.setScalar(pulse);
      if (this.shieldTimer <= 0) {
        this.shieldMesh.visible = false;
      }
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.bodyPivot.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.bodyPivot.visible = true;
    }

    // Smooth forward velocity
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, Math.min(1, dt * 8));
    this.z -= this.speed * dt;

    // Lateral lane spring
    const targetX = CONFIG.LANE_X[this.laneIndex];
    const prevX = this.x;
    this.x = THREE.MathUtils.lerp(this.x, targetX, Math.min(1, dt * CONFIG.LANE_SWITCH_SPEED));
    if (Math.abs(targetX - this.x) < 0.01) this.x = targetX;
    this.vx = (this.x - prevX) / Math.max(dt, 0.001);

    // Vertical physics
    if (!this.isGrounded || this.vy > 0) {
      this.vy -= CONFIG.GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.isGrounded = true;
        this.jumpsRemaining = 2;
        this.isFlipping = false;
        this.flipProgress = 0;
      }
    }

    // Slide timer
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
        this.slideTimer = 0;
      }
    }

    // Dash visual aura
    this.dashAura.visible = this.isSuperDashing;
    if (this.isSuperDashing) {
      this.dashRing.rotation.z += dt * 12;
      const s = 1 + Math.sin(this.runCycle * 3.5) * 0.1;
      this.dashAura.scale.set(s, s, 1);
    }

    // Procedural limb animation
    this.runCycle += dt * (this.speed * 0.48);
    this._animateRunning(dt);
    this._syncTransform();
  }

  _animateIdleMenu() {
    // Energetic Pepsiman-style warm-up bounce at the starting line
    const t = this.runCycle;
    this.bodyPivot.position.y = Math.abs(Math.sin(t)) * 0.12;
    this.bodyPivot.rotation.set(0.08, Math.sin(t * 0.4) * 0.25, 0);
    this.torso.rotation.x = 0.08;
    this.leftLeg.rotation.x = Math.sin(t) * 0.35;
    this.rightLeg.rotation.x = -Math.sin(t) * 0.35;
    this.leftShin.rotation.x = 0.3;
    this.rightShin.rotation.x = 0.3;
    this.leftArm.rotation.x = -0.6 + Math.cos(t) * 0.3;
    this.rightArm.rotation.x = -0.6 - Math.cos(t) * 0.3;
    this.leftForearm.rotation.x = -1.1;
    this.rightForearm.rotation.x = -1.1;
  }

  _animateRunning(dt) {
    const leanZ = THREE.MathUtils.clamp(-this.vx * 0.032, -0.34, 0.34);

    if (this.isFlipping) {
      this.flipProgress = Math.min(1, this.flipProgress + dt * 3.0);
      this.bodyPivot.rotation.set(-this.flipProgress * Math.PI * 2, 0, leanZ);
      this.bodyPivot.position.y = 0.12;
      this.leftLeg.rotation.x = 1.1;
      this.rightLeg.rotation.x = 1.1;
      this.leftShin.rotation.x = -1.5;
      this.rightShin.rotation.x = -1.5;
      this.leftArm.rotation.x = 1.1;
      this.rightArm.rotation.x = 1.1;
      return;
    }

    if (this.isSliding && this.isGrounded) {
      // Baseball/cyber slide pose
      this.bodyPivot.position.y = -0.46;
      this.bodyPivot.rotation.set(1.02, 0, leanZ * 0.4);
      this.torso.rotation.x = -0.2;
      this.leftLeg.rotation.x = -0.75;
      this.rightLeg.rotation.x = 0.35;
      this.leftShin.rotation.x = 0.15;
      this.rightShin.rotation.x = 1.15;
      this.leftArm.rotation.x = 0.65;
      this.rightArm.rotation.x = -0.5;
      this.leftForearm.rotation.x = -0.4;
      this.rightForearm.rotation.x = -0.4;
      return;
    }

    if (!this.isGrounded) {
      // Dynamic midair leap pose
      this.bodyPivot.position.y = 0;
      this.bodyPivot.rotation.set(-0.18, 0, leanZ);
      this.torso.rotation.x = -0.15;
      this.leftLeg.rotation.x = 0.72;
      this.rightLeg.rotation.x = -0.55;
      this.leftShin.rotation.x = -0.95;
      this.rightShin.rotation.x = -0.35;
      this.leftArm.rotation.x = -1.15;
      this.rightArm.rotation.x = 0.65;
      this.leftForearm.rotation.x = -0.7;
      this.rightForearm.rotation.x = -0.7;
      return;
    }

    // Full-tilt sprint cycle
    const s = Math.sin(this.runCycle);
    const c = Math.cos(this.runCycle);
    const forwardTilt = this.isSuperDashing ? -0.44 : -0.24;

    this.bodyPivot.position.y = Math.abs(c) * 0.14;
    this.bodyPivot.rotation.set(forwardTilt, 0, leanZ);
    this.torso.rotation.x = -0.06;

    this.leftLeg.rotation.x = s * 1.05;
    this.rightLeg.rotation.x = -s * 1.05;
    this.leftShin.rotation.x = Math.max(0, -c) * 1.15;
    this.rightShin.rotation.x = Math.max(0, c) * 1.15;

    this.leftArm.rotation.x = -s * 1.0;
    this.rightArm.rotation.x = s * 1.0;
    this.leftForearm.rotation.x = -1.05;
    this.rightForearm.rotation.x = -1.05;
  }

  _animateVictory(dt) {
    // Center Chromo in front of the Vending Station and celebrate!
    this.x = THREE.MathUtils.lerp(this.x, 0, Math.min(1, dt * 6));
    this.y = Math.max(0, Math.sin(this.victoryTime * 5.2) * 0.75);
    this.bodyPivot.position.y = 0;
    // Turn toward camera & throw both arms up triumphantly!
    this.bodyPivot.rotation.set(0, Math.PI, 0);
    this.torso.rotation.x = 0;
    this.leftLeg.rotation.x = -0.15;
    this.rightLeg.rotation.x = 0.15;
    this.leftShin.rotation.x = 0.1;
    this.rightShin.rotation.x = 0.1;
    const wave = Math.sin(this.victoryTime * 9) * 0.22;
    this.leftArm.rotation.x = -2.75 + wave;
    this.rightArm.rotation.x = -2.75 - wave;
    this.leftArm.rotation.z = -0.35;
    this.rightArm.rotation.z = 0.35;
    this.leftForearm.rotation.x = -0.2;
    this.rightForearm.rotation.x = -0.2;
  }

  _syncTransform() {
    this.group.position.set(this.x, this.y, this.z);
    this.blobShadow.position.set(this.x, 0.03, this.z);
    const shadowScale = Math.max(0.35, 1 - this.y * 0.16);
    this.blobShadow.scale.setScalar(shadowScale);
    this.blobShadow.material.opacity = 0.45 * shadowScale;
  }
}
