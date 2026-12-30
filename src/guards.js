    // Interseção segmento/AABB sem criar Ray, Box3 ou Vector3 por obstáculo.
    // Preserva a regra de ignorar os últimos 12 cm do segmento (alvo na parede).
    function hasLineOfSight(origin, target, colliders, ignoreCollider = null) {
      const dx = target.x - origin.x, dy = target.y - origin.y, dz = target.z - origin.z;
      const distance = Math.hypot(dx, dy, dz);
      if (distance < 0.001) return true;
      const hitLimit = 1 - 0.12 / distance;
      for (const box of colliders) {
        if (box === ignoreCollider || box.minX > box.maxX || box.minZ > box.maxZ) continue;
        const minY = box.minY ?? 0, maxY = box.maxY ?? 5;
        if (minY > maxY) continue;
        let near = -Infinity, far = Infinity, a, b;
        if (Math.abs(dx) < 1e-12) {
          if (origin.x < box.minX || origin.x > box.maxX) continue;
        } else {
          a = (box.minX - origin.x) / dx; b = (box.maxX - origin.x) / dx;
          near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
          if (near > far) continue;
        }
        if (Math.abs(dy) < 1e-12) {
          if (origin.y < minY || origin.y > maxY) continue;
        } else {
          a = (minY - origin.y) / dy; b = (maxY - origin.y) / dy;
          near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
          if (near > far) continue;
        }
        if (Math.abs(dz) < 1e-12) {
          if (origin.z < box.minZ || origin.z > box.maxZ) continue;
        } else {
          a = (box.minZ - origin.z) / dz; b = (box.maxZ - origin.z) / dz;
          near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
          if (near > far) continue;
        }
        const hit = near >= 0 ? near : far;
        if (hit >= 0 && hit < hitLimit) return false;
      }
      return true;
    }

    class GuardAgent {
      constructor(scene, spawnData, diffCfg, audio) {
        this.scene = scene;
        this.audio = audio;
        this.pos = spawnData.pos.clone();
        this.patrolPoints = spawnData.patrol.map(p => p.clone());
        this.patrolIdx = 1 % this.patrolPoints.length;

        this.hp = diffCfg.guardHp;
        this.maxHp = diffCfg.guardHp;
        this.damage = diffCfg.guardDamage;
        this.reactionDelay = diffCfg.guardReaction;

        this.state = 'PATROL'; // PATROL | SUSPICIOUS | ALERTED | DEAD
        this.yaw = 0;
        this.suspicion = 0;
        this.lastKnownPlayerPos = null;
        this.fireCooldown = 0;
        this.shotsFired = 0;
        this.burstCount = 0;
        this.reloadRemaining = 0;
        this.patrolLook = 0;
        this.scanOrigin = 0;
        this.searchTimer = 0;
        this.walkCycle = Math.random() * Math.PI * 2;
        this.hitFlashTimer = 0;
        this.canSeePlayer = false; // visão confirmada (ângulo + parede), usada pelo rádio tático.
        // Vetores temporários reutilizados para evitar lixo GC na IA.
        this._toPlayer = new THREE.Vector3();
        this._moveDir = new THREE.Vector3();
        this._visionOrigin = new THREE.Vector3();
        this.visualYaw = 0;
        this.walkBlend = 0;
        this.idlePhase = Math.random() * Math.PI * 2;

        this.mesh = this.buildCharacterMesh();
        this.mesh.position.copy(this.pos);
        this.scene.add(this.mesh);
      }

      buildCharacterMesh() {
        const group = new THREE.Group();

        // Materiais táticos detalhados
        const matUniform = new THREE.MeshStandardMaterial({ color: 0x3b4d3b, roughness: 0.72, metalness: 0.08 });
        const matPants = new THREE.MeshStandardMaterial({ color: 0x263128, roughness: 0.8 });
        const matVest = new THREE.MeshStandardMaterial({ color: 0x182026, roughness: 0.55, metalness: 0.25 });
        const matSkin = new THREE.MeshStandardMaterial({ color: 0xd6a588, roughness: 0.65 });
        const matBoots = new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.4, metalness: 0.3 });
        const matGun = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.3, metalness: 0.85 });

        this.bodyMaterials = [matUniform, matPants, matVest];

        // Pernas articuladas (pivô no quadril)
        const createLeg = (offsetX) => {
          const legPivot = new THREE.Group();
          legPivot.position.set(offsetX, 0.88, 0);

          const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.46, 10), matPants);
          thigh.position.y = -0.22;
          thigh.castShadow = true;

          const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.22), matBoots);
          boot.position.set(0, -0.64, 0.03);
          boot.castShadow = true;

          legPivot.add(thigh, boot);
          return legPivot;
        };

        this.leftLeg = createLeg(-0.13);
        this.rightLeg = createLeg(0.13);

        // Tronco & Colete Tático Soviético
        this.torsoGroup = new THREE.Group();
        this.torsoGroup.position.y = 1.24;

        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.26), matUniform);
        torso.castShadow = true;

        const vest = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.52, 0.30), matVest);
        vest.position.y = 0.03;
        vest.castShadow = true;

        // Bolsos de munição no peito + mochila tática nas costas
        [-0.13, 0.13].forEach(px => {
          const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.07), matUniform);
          pouch.position.set(px, -0.06, 0.16);
          this.torsoGroup.add(pouch);
        });

        const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.16), matPants);
        backpack.position.set(0, 0.04, -0.2);
        backpack.castShadow = true;

        // Ombreiras articuladas
        [-0.27, 0.27].forEach(sx => {
          const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.26), matVest);
          pad.position.set(sx, 0.24, 0);
          this.torsoGroup.add(pad);
        });

        // Cabeça, Rosto, Viseira & Quepe Militar
        const headGroup = new THREE.Group();
        this.headGroup = headGroup;
        headGroup.position.y = 0.48;

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 14), matSkin);
        head.scale.set(0.95, 1.08, 1.0);
        head.castShadow = true;

        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.065, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.9 })
        );
        visor.position.set(0, 0.02, 0.12);

        const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.145, 0.09, 14), matUniform);
        capCrown.position.y = 0.12;
        const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 14, 1, false, -0.8, 1.6), matBoots);
        capBrim.position.set(0, 0.08, 0.06);
        const capBadge = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.04, 0.02),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        capBadge.position.set(0, 0.12, 0.16);

        headGroup.add(head, visor, capCrown, capBrim, capBadge);

        // Braços & Fuzil KF7 com Mira e Laser Tático
        this.weaponArmGroup = new THREE.Group();
        this.weaponArmGroup.position.set(0.24, 0.16, 0.08);

        const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.44, 8), matUniform);
        rightArm.rotation.x = Math.PI / 2.2;
        rightArm.position.set(0, -0.05, 0.18);

        const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.46, 8), matUniform);
        leftArm.rotation.x = Math.PI / 2.3;
        leftArm.rotation.z = -0.35;
        leftArm.position.set(-0.24, -0.06, 0.24);

        const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.11, 0.56), matGun);
        gunBody.position.set(-0.04, -0.04, 0.38);

        const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 8), matGun);
        gunBarrel.rotation.x = Math.PI / 2;
        gunBarrel.position.set(-0.04, -0.02, 0.74);

        const gunMag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.08), matVest);
        gunMag.rotation.x = 0.25;
        gunMag.position.set(-0.04, -0.14, 0.44);

        // Feixe laser vermelho visível apenas quando em estado ALERTED
        this.laserSight = new THREE.Mesh(
          new THREE.CylinderGeometry(0.006, 0.006, 7.5, 6),
          new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55 })
        );
        this.laserSight.rotation.x = Math.PI / 2;
        this.laserSight.position.set(-0.04, -0.02, 4.5);
        this.laserSight.visible = false;

        this.weaponArmGroup.add(rightArm, leftArm, gunBody, gunBarrel, gunMag, this.laserSight);
        this.torsoGroup.add(torso, vest, backpack, headGroup, this.weaponArmGroup);

        // Indicador discreto de estado acima do quepe
        this.statusOrb = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0x22c55e })
        );
        this.statusOrb.position.set(0, 2.08, 0);

        group.add(this.leftLeg, this.rightLeg, this.torsoGroup, this.statusOrb);
        return group;
      }

      takeDamage(amount, attackerPos) {
        if (this.state === 'DEAD') return false;
        this.hp -= amount;
        this.hitFlashTimer = 0.12;
        // Um impacto interrompe a mira sem produzir um clarão de disparo.
        this.fireCooldown = Math.max(this.fireCooldown, 0.22);
        if (attackerPos) {
          this.lastKnownPlayerPos = attackerPos.clone();
          this.setAlerted();
        }
        if (this.hp <= 0) {
          this.state = 'DEAD';
          this.statusOrb.visible = false;
          if (this.laserSight) this.laserSight.visible = false;
          this.mesh.rotation.x = -Math.PI / 2;
          this.mesh.position.y = 0.25;
          return true; // Abatido
        }
        return false;
      }

      setAlerted() {
        if (this.state === 'DEAD') return;
        if (this.state !== 'ALERTED') {
          this.searchTimer = 0;
          this.patrolLook = 0;
          this.fireCooldown = Math.max(this.fireCooldown, .12 + ((this.squadIndex ?? 0) % 4) * .12);
          this.squadFireSequence = true;
        }
        this.state = 'ALERTED';
        this.statusOrb.material.color.setHex(0xef4444);
        if (this.laserSight) this.laserSight.visible = true;
      }

      hearNoise(noisePos, radius) {
        if (this.state === 'DEAD' || this.state === 'ALERTED') return;
        const dist = this.pos.distanceTo(noisePos);
        if (dist <= radius) {
          this.patrolLook = 0;
          this.lastKnownPlayerPos = noisePos.clone();
          this.state = 'SUSPICIOUS';
          this.searchTimer = 4.0;
          this.statusOrb.material.color.setHex(0xf59e0b);
          return true;
        }
      }

      update(dt, playerPos, colliders, onShootPlayer) {
        if (this.state === 'DEAD') return;

        this.reloadRemaining = Math.max(0, this.reloadRemaining - dt);
        // Flash visual rápido ao sofrer impacto
        if (this.hitFlashTimer > 0) {
          this.hitFlashTimer -= dt;
          this.bodyMaterials.forEach(m => m.emissive.setHex(this.hitFlashTimer > 0 ? 0x661111 : 0x000000));
        }

        const toPlayer = this._toPlayer.subVectors(playerPos, this.pos);
        toPlayer.y = 0;
        const distToPlayer = toPlayer.length();

        // Verifica visão (cone de 100 graus + linha de visão livre)
        let canSeePlayer = false;
        if (distToPlayer < 34) {
          const facing = distToPlayer > 0
            ? (Math.sin(this.yaw) * toPlayer.x + Math.cos(this.yaw) * toPlayer.z) / distToPlayer : 1;
          if (facing > 0.6156614753 || distToPlayer < 4.0) {
            if (hasLineOfSight(this._visionOrigin.set(this.pos.x, 1.45, this.pos.z), playerPos, colliders)) {
              canSeePlayer = true;
            }
          }
        }

        this.canSeePlayer = canSeePlayer;
        if (canSeePlayer) {
          if (this.lastKnownPlayerPos) this.lastKnownPlayerPos.copy(playerPos);
          else this.lastKnownPlayerPos = playerPos.clone();
          if (this.state !== 'ALERTED') {
            this.suspicion += dt / this.reactionDelay;
            this.statusOrb.material.color.setHex(0xf59e0b);
            if (this.suspicion >= 1.0) {
              this.setAlerted();
            }
          }
        } else if (this.state === 'ALERTED') {
          this.searchTimer += dt;
          if (this.searchTimer > 7.5) {
            this.state = 'PATROL';
            this.suspicion = 0;
            this.searchTimer = 0;
            this.statusOrb.material.color.setHex(0x22c55e);
            if (this.laserSight) this.laserSight.visible = false;
          }
        }

        if (!canSeePlayer && this.state !== 'ALERTED') {
          this.suspicion = Math.max(0, this.suspicion - dt * .65);
          if (!this.suspicion && this.state === 'PATROL') this.statusOrb.material.color.setHex(0x22c55e);
        }

        // Comportamento por estado
        let isMoving = false;
        if (this.state === 'PATROL') {
          const target = this.patrolPoints[this.patrolIdx];
          const dir = this._moveDir.subVectors(target, this.pos);
          dir.y = 0;
          if (canSeePlayer) {
            this.patrolLook = 0;
            this.yaw = Math.atan2(toPlayer.x, toPlayer.z);
          } else if (this.patrolLook > 0) {
            this.patrolLook = Math.max(0, this.patrolLook - dt);
            this.yaw = this.scanOrigin + .70 * Math.sin(2 * Math.PI * this.patrolLook / this.scanDuration);
          } else if (dir.length() < 0.4) {
            this.patrolIdx = (this.patrolIdx + 1) % this.patrolPoints.length;
            this.scanOrigin = this.yaw;
            this.scanDuration = .8 + ((this.squadIndex ?? 0) % 4) * .12;
            this.patrolLook = this.scanDuration;
          } else {
            dir.normalize();
            this.yaw = Math.atan2(dir.x, dir.z);
            this.pos.addScaledVector(dir, 1.9 * dt);
            isMoving = true;
          }
        } else if (this.state === 'SUSPICIOUS' && this.lastKnownPlayerPos) {
          const dir = this._moveDir.subVectors(this.lastKnownPlayerPos, this.pos);
          dir.y = 0;
          if (dir.length() > 1.2) {
            dir.normalize();
            this.yaw = Math.atan2(dir.x, dir.z);
            this.pos.addScaledVector(dir, 2.3 * dt);
            isMoving = true;
          }
          this.searchTimer -= dt;
          if (this.searchTimer <= 0 && !canSeePlayer) {
            this.state = 'PATROL';
            this.suspicion = 0;
            this.statusOrb.material.color.setHex(0x22c55e);
            if (this.laserSight) this.laserSight.visible = false;
          }
        } else if (this.state === 'ALERTED') {
          if (canSeePlayer) this.searchTimer = 0;
          if (this.lastKnownPlayerPos) {
            const lookDir = this._moveDir.subVectors(this.lastKnownPlayerPos, this.pos);
            lookDir.y = 0;
            if (lookDir.length() > 0.01) {
              this.yaw = Math.atan2(lookDir.x, lookDir.z);
            }
            if (this.tacticalCoverTarget && this.tacticalCoverTimer > 0) {
              // A camada tática conduz o passo. Manter a mira na última posição observada.
              isMoving = this.pos.distanceToSquared(this.tacticalCoverTarget) > .01;
            } else if (!canSeePlayer || distToPlayer > 11) {
              const distance = lookDir.length();
              if (distance > .01) {
                this.pos.addScaledVector(lookDir, Math.min(1, 3.1 * dt / distance));
                isMoving = true;
              }
            }
          }

          if (canSeePlayer) {
            this.fireCooldown -= dt;
            if (this.fireCooldown <= 0 && !this.reloadRemaining) {
              this.shotsFired++;
              this.fireCooldown = .72;
              if (++this.burstCount === 4) {
                this.burstCount = 0;
                this.reloadRemaining = 1.45;
              }
              this.audio.playShot(false, 'guard', this.pos);
              const hitChance = Math.max(0.28, 0.78 - distToPlayer * 0.015);
              if (Math.random() < hitChance) {
                onShootPlayer(this.damage);
              }
            }
          }
        }

        // Marcha e transições de combate com blend dependente do tempo real.
        // A IA usa yaw instantâneo; somente a rotação visual é suavizada.
        const smooth = (rate) => 1 - Math.exp(-rate * Math.max(0, dt));
        this.walkBlend += ((isMoving ? 1 : 0) - this.walkBlend) * smooth(isMoving ? 11 : 8);
        this.walkCycle += dt * (this.state === 'ALERTED' ? 10.5 : 7) *
          Math.max(0.2, this.walkBlend);
        this.idlePhase += dt * 1.8;
        const swing = Math.sin(this.walkCycle) * 0.55 * this.walkBlend;
        const limbBlend = smooth(14);
        this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, swing, limbBlend);
        this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, -swing, limbBlend);
        this.torsoGroup.position.y = 1.24 +
          Math.abs(Math.cos(this.walkCycle)) * 0.035 * this.walkBlend +
          Math.sin(this.idlePhase) * 0.004 * (1 - this.walkBlend);
        this.weaponArmGroup.rotation.x = THREE.MathUtils.lerp(
          this.weaponArmGroup.rotation.x, this.state === 'ALERTED' ? -0.18 : 0.12, smooth(9)
        );
        const deltaYaw = Math.atan2(Math.sin(this.yaw - this.visualYaw),
                                    Math.cos(this.yaw - this.visualYaw));
        // A cabeça antecipa curvas. O tronco compensa a passada e estabiliza a mira.
        const loading = Math.sin(Math.PI * this.reloadRemaining / 1.45);
        const observing = this.state !== 'ALERTED';
        this.headGroup.rotation.y += (THREE.MathUtils.clamp(deltaYaw,-.5,.5) -
          this.headGroup.rotation.y) * smooth(12);
        this.headGroup.rotation.x = .27 * loading + .016 * Math.sin(this.idlePhase);
        this.torsoGroup.rotation.y = swing * (observing ? -.16 : -.04);
        this.torsoGroup.rotation.x = .072 * this.walkBlend + .08 * loading;
        this.visualYaw += deltaYaw * smooth(this.state === 'ALERTED' ? 14 : 10);
        this.mesh.position.copy(this.pos);
        this.mesh.rotation.y = this.visualYaw;
      }
    }

    /**
     * =========================================================================
     * 5. CONTROLADOR PRINCIPAL DO JOGO (MÁQUINA DE ESTADOS, FPS E CUTSCENES)
     * =========================================================================
     */
