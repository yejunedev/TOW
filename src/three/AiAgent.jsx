import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, QuadraticBezierLine } from '@react-three/drei';
import { MathUtils, Vector3 } from 'three';
import { AURA_PRESETS, GALLERY_EXHIBITS, TABS, TOUR_STOPS, useGlass } from '../store';
import { CANDIDATE_X, GRAPH_BASE_Y, GRAPH_Z } from './layout';

/* ------------------------------------------------------------------ */
/* Precision Brushed-Silver Mini Cogwheel inside TOW                   */
/* ------------------------------------------------------------------ */
function MiniGear({ radius = 0.115, teeth = 8, color = '#94a3b8', gearRef }) {
  const angles = useMemo(
    () => Array.from({ length: teeth }, (_, i) => (i * Math.PI * 2) / teeth),
    [teeth]
  );
  return (
    <group ref={gearRef}>
      <mesh>
        <torusGeometry args={[radius, radius * 0.26, 10, 24]} />
        <meshStandardMaterial color={color} metalness={0.55} roughness={0.28} />
      </mesh>
      {angles.map((a, i) => (
        <mesh
          key={i}
          position={[Math.cos(a) * (radius * 1.24), Math.sin(a) * (radius * 1.24), 0]}
          rotation={[0, 0, a]}
        >
          <boxGeometry args={[radius * 0.34, radius * 0.3, radius * 0.3]} />
          <meshStandardMaterial color={color} metalness={0.55} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Restrained Architectural Neural Lattice inside TOW's Glass Belly    */
/* ------------------------------------------------------------------ */
const BELLY_NODES = [
  { pos: [-0.24, -0.05, 0.14], color: '#475569', r: 0.042 },
  { pos: [0.22, -0.02, 0.16], color: '#64748b', r: 0.04 },
  { pos: [0.0, -0.15, 0.22], color: '#1e293b', r: 0.055 },
  { pos: [-0.17, -0.28, 0.18], color: '#64748b', r: 0.042 },
  { pos: [0.16, -0.26, 0.15], color: '#475569', r: 0.04 },
  { pos: [-0.03, -0.37, 0.11], color: '#94a3b8', r: 0.038 },
  { pos: [-0.33, -0.18, 0.02], color: '#64748b', r: 0.038 },
  { pos: [0.31, -0.14, 0.03], color: '#475569', r: 0.038 },
  { pos: [0.05, 0.02, 0.04], color: '#94a3b8', r: 0.036 },
  { pos: [-0.14, -0.13, 0.03], color: '#475569', r: 0.036 },
];

const BELLY_EDGES = [
  [0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5],
  [0, 3], [1, 4], [0, 6], [6, 3], [1, 7], [7, 4],
  [0, 8], [1, 8], [2, 8], [6, 9], [9, 2],
];

function BellyConstellation({ active, turbo }) {
  const groupRef = useRef();
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = Math.sin(t * (turbo ? 2.0 : 0.7)) * (turbo ? 0.45 : 0.16);
    const pulse = 1 + Math.sin(t * (turbo ? 8 : active ? 5 : 2.2)) * (turbo ? 0.08 : 0.04);
    groupRef.current.scale.setScalar(pulse);
  });

  return (
    <group ref={groupRef}>
      {BELLY_NODES.map((n, i) => (
        <mesh key={i} position={n.pos}>
          <sphereGeometry args={[n.r, 14, 14]} />
          <meshStandardMaterial
            color={n.color}
            roughness={0.35}
            metalness={0.35}
            emissive="#64748b"
            emissiveIntensity={turbo ? 0.6 : active ? 0.35 : 0.12}
          />
        </mesh>
      ))}
      {BELLY_EDGES.map(([a, b], i) => (
        <Line
          key={i}
          points={[BELLY_NODES[a].pos, BELLY_NODES[b].pos]}
          color="#64748b"
          lineWidth={0.85}
          transparent
          opacity={turbo ? 0.85 : 0.55}
        />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Subtle Light Thread + Micro-Particles Beam (no thick neon rods)     */
/* ------------------------------------------------------------------ */
function FineLightThread({ start, end, mid }) {
  const dotsRef = useRef([]);
  const p0 = useMemo(() => new Vector3(...start), [start]);
  const p1 = useMemo(() => new Vector3(...mid), [mid]);
  const p2 = useMemo(() => new Vector3(...end), [end]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    dotsRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const f = (t * 0.75 + i * 0.33) % 1;
      const u = 1 - f;
      mesh.position.set(
        u * u * p0.x + 2 * u * f * p1.x + f * f * p2.x,
        u * u * p0.y + 2 * u * f * p1.y + f * f * p2.y,
        u * u * p0.z + 2 * u * f * p1.z + f * f * p2.z
      );
      const s = Math.sin(f * Math.PI) * 0.042;
      mesh.scale.setScalar(Math.max(0.004, s));
    });
  });

  return (
    <group>
      <QuadraticBezierLine
        start={start}
        end={end}
        mid={mid}
        color="#64748b"
        lineWidth={0.95}
        transparent
        opacity={0.5}
      />
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => (dotsRef.current[i] = el)}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshBasicMaterial color="#334155" transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Main 3D AI Sculptural Agent (TOW) — Frosted Glass & Matte Ceramic   */
/* ------------------------------------------------------------------ */
export default function AiAgent() {
  const groupRef = useRef();
  const bodyGroupRef = useRef();
  const haloRef = useRef();
  const orbitRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const gear1Ref = useRef();
  const gear2Ref = useRef();
  const tentaclesRef = useRef([]);
  const eyeLeftRef = useRef();
  const eyeRightRef = useRef();

  const aiName = useGlass((s) => s.aiProfile.name);
  const activeTab = useGlass((s) => s.activeTab);
  const galleryIndex = useGlass((s) => s.galleryIndex);
  const studio = useGlass((s) => s.studio);
  const run = useGlass((s) => s.run);
  const phase = useGlass((s) => s.phase);
  const splitIndex = useGlass((s) => s.splitIndex);
  const attendIndex = useGlass((s) => s.attendIndex);
  const tourIndex = useGlass((s) => s.tourIndex);
  const selectedToken = useGlass((s) => s.selectedToken);
  const selectedCandidate = useGlass((s) => s.selectedCandidate);
  const trickCount = useGlass((s) => s.trickCount);
  const triggerTrick = useGlass((s) => s.triggerTrick);

  const curPos = useRef(new Vector3(0, 1.35, 0.8));
  const targetPos = useRef(new Vector3(0, 1.35, 0.8));
  const flipSpin = useRef(0);

  useMemo(() => {
    if (trickCount > 0) flipSpin.current = Math.PI * 2;
  }, [trickCount]);

  const tentaclePositions = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const ang = (i * Math.PI * 2) / 6 + 0.3;
      const r = 0.28;
      return {
        x: Math.cos(ang) * r,
        z: Math.sin(ang) * r * 0.8,
        rotZ: Math.cos(ang) * 0.26,
        rotX: -Math.sin(ang) * 0.2,
      };
    });
  }, []);

  const auraPreset = useMemo(
    () => AURA_PRESETS.find((p) => p.id === studio.aura) || AURA_PRESETS[0],
    [studio.aura]
  );

  const actionState = useMemo(() => {
    if (activeTab === 1) {
      const ex = GALLERY_EXHIBITS[galleryIndex] || GALLERY_EXHIBITS[0];
      return {
        pos: [ex.pos[0] * 0.72, TABS[1].y + 1.6, ex.pos[2] + 1.3],
        beamTo: [ex.pos[0], ex.pos[1] + 1.1, ex.pos[2]],
        badge: `${ex.code} · ${ex.title}`,
      };
    }

    if (activeTab === 2) {
      return {
        pos: [0, TABS[2].y + 0.05, 0.5],
        beamTo: null,
        badge: studio.turbo ? 'OVERDRIVE · OPTICS ACTIVE' : 'MATERIAL & OPTICS SANCTUARY',
      };
    }

    if (phase === 'tour') {
      const stop = TOUR_STOPS[tourIndex] || TOUR_STOPS[0];
      return {
        pos: stop.pos,
        beamTo: stop.beaconPos,
        badge: `GUIDE 0${tourIndex + 1}/0${TOUR_STOPS.length} · ${stop.title}`,
      };
    }

    if (!run || !run.tokens.length) {
      return { pos: [0, 1.35, 0.8], beamTo: null, badge: 'STANDBY · READY' };
    }

    if (selectedToken !== null && run.tokens[selectedToken]) {
      const tok = run.tokens[selectedToken];
      const tp = phase === 'tokenize' ? tok.linePos : tok.pos;
      return {
        pos: [tp[0] * 0.75, tp[1] + 1.35, tp[2] + 0.65],
        beamTo: tp,
        badge: `INSPECTING · "${tok.display}"`,
      };
    }

    if (phase === 'tokenize') {
      if (splitIndex < 0) {
        return {
          pos: [0, 1.45, 1.6],
          beamTo: [0, 0.25, 1.2],
          badge: '01 · TOKENIZATION',
        };
      }
      const idx = Math.min(splitIndex, run.tokens.length - 1);
      const tok = run.tokens[idx];
      const lp = tok.linePos;
      return {
        pos: [lp[0], lp[1] + 1.55, lp[2] + 0.25],
        beamTo: lp,
        badge: `01 · TOKEN ${idx + 1}/${run.tokens.length} · ${tok.display}`,
      };
    }

    if (phase === 'embed') {
      return {
        pos: [0, 2.05, 0.4],
        beamTo: null,
        badge: '02 · VECTOR PROJECTION',
      };
    }

    if (phase === 'attend') {
      const targetIdx = attendIndex % run.tokens.length;
      const tok = run.tokens[targetIdx];
      return {
        pos: [tok.pos[0] * 0.65, tok.pos[1] + 1.35, tok.pos[2] + 0.55],
        beamTo: tok.pos,
        badge: `03 · ATTENTION LINK · ${tok.display}`,
      };
    }

    if (phase === 'generate' || phase === 'done') {
      const cands = run.decision?.candidates || [];
      const cand = cands[selectedCandidate] || cands[0];
      const cx = CANDIDATE_X[selectedCandidate] ?? 0;
      const topY = cand
        ? GRAPH_BASE_Y + Math.max(0.55, (cand.prob / 100) * 1.9 + 0.52)
        : 0.8;
      return {
        pos: [cx * 0.45, 2.25, -0.1],
        beamTo: [cx, topY, GRAPH_Z],
        badge: cand
          ? `${cand.rank} · ${cand.prob}% ${cand.selected ? 'SELECTED' : 'CANDIDATE'}`
          : '04 · PROBABILITY SYNTHESIS',
      };
    }

    return {
      pos: [0, 1.9, 0.6],
      beamTo: null,
      badge: 'ANALYSIS COMPLETE',
    };
  }, [activeTab, galleryIndex, studio.turbo, run, phase, splitIndex, attendIndex, tourIndex, selectedToken, selectedCandidate]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { yawOffset } = useGlass.getState();

    let roamX = Math.sin(t * 0.95) * 0.3;
    let roamY = Math.sin(t * 2.0) * 0.16;
    let roamZ = Math.cos(t * 0.8) * 0.22;

    if (activeTab === 2) {
      roamX = Math.sin(t * 0.8) * 0.1;
      roamY = Math.sin(t * 1.9) * 0.12;
      roamZ = Math.cos(t * 0.7) * 0.08;
    } else if (activeTab === 1) {
      roamX = Math.sin(t * 1.1) * 0.38;
      roamY = Math.sin(t * 2.0) * 0.16;
      roamZ = Math.cos(t * 0.9) * 0.25;
    } else if (phase === 'embed') {
      roamX = Math.cos(t * 2.0) * 2.2;
      roamY = Math.sin(t * 2.8) * 0.45;
      roamZ = Math.sin(t * 2.0) * 1.1;
    } else if (phase === 'generate' || phase === 'done') {
      // Gentle hover above the elevated 3D probability graph so TOW never obscures the bars
      roamX = Math.sin(t * 1.1) * 0.7;
      roamY = Math.cos(t * 2.1) * 0.16;
      roamZ = Math.cos(t * 0.9) * 0.25;
    } else if (phase === 'idle' && selectedToken === null) {
      roamX = Math.sin(t * 0.95) * 1.85;
      roamY = Math.sin(t * 1.8) * 0.35;
      roamZ = Math.cos(t * 0.95) * 0.8;
    }

    targetPos.current.set(
      actionState.pos[0] + roamX,
      actionState.pos[1] + roamY,
      actionState.pos[2] + roamZ
    );

    const prevX = curPos.current.x;
    const prevY = curPos.current.y;
    const prevZ = curPos.current.z;

    curPos.current.lerp(targetPos.current, 1 - Math.exp(-dt * 4.5));
    groupRef.current.position.copy(curPos.current);

    const targetHeroScale = activeTab === 2 ? 1.28 : 1.0;
    groupRef.current.scale.setScalar(
      MathUtils.lerp(groupRef.current.scale.x, targetHeroScale, 1 - Math.exp(-dt * 4.5))
    );

    const vx = (curPos.current.x - prevX) / Math.max(dt, 0.001);
    const vy = (curPos.current.y - prevY) / Math.max(dt, 0.001);
    const vz = (curPos.current.z - prevZ) / Math.max(dt, 0.001);

    groupRef.current.rotation.z = MathUtils.lerp(
      groupRef.current.rotation.z,
      MathUtils.clamp(-vx * 0.1, -0.35, 0.35),
      0.14
    );
    groupRef.current.rotation.x = MathUtils.lerp(
      groupRef.current.rotation.x,
      MathUtils.clamp(vz * 0.05 - vy * 0.03, -0.28, 0.28),
      0.14
    );

    if (bodyGroupRef.current) {
      const flightYaw = MathUtils.clamp(vx * 0.12, -0.5, 0.5);
      const targetYaw =
        activeTab === 2
          ? yawOffset + Math.sin(t * 0.6) * 0.12
          : flightYaw + Math.sin(t * 0.9) * 0.18 + state.pointer.x * 0.22;
      bodyGroupRef.current.rotation.y = MathUtils.lerp(
        bodyGroupRef.current.rotation.y,
        targetYaw,
        0.11
      );

      if (flipSpin.current > 0.01) {
        flipSpin.current = MathUtils.lerp(flipSpin.current, 0, 1 - Math.exp(-dt * 6.5));
        bodyGroupRef.current.rotation.x = flipSpin.current;
      } else {
        bodyGroupRef.current.rotation.x = Math.sin(t * 1.8) * 0.05;
      }
    }

    const mult = studio.turbo ? 2.2 : 1.0;
    if (haloRef.current) haloRef.current.rotation.z += dt * 1.8 * mult;
    if (orbitRef.current) orbitRef.current.rotation.y += dt * 0.85 * mult;

    const flapSpeed = 4.2 * mult;
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.z = 0.42 + Math.sin(t * flapSpeed) * 0.2;
      rightArmRef.current.rotation.z = -0.42 - Math.sin(t * flapSpeed) * 0.2;
    }

    tentaclesRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const base = tentaclePositions[i];
      mesh.rotation.z = base.rotZ + Math.sin(t * 3.8 * mult + i * 1.1) * 0.16 - vx * 0.02;
      mesh.rotation.x = base.rotX + Math.cos(t * 3.2 * mult + i) * 0.14;
    });

    const gearSpeed = 1.8 * mult;
    if (gear1Ref.current) gear1Ref.current.rotation.z += dt * gearSpeed;
    if (gear2Ref.current) gear2Ref.current.rotation.z -= dt * gearSpeed * 1.3;

    const blink = Math.sin(t * 0.8) > 0.975 ? 0.12 : 1;
    if (eyeLeftRef.current && eyeRightRef.current) {
      eyeLeftRef.current.scale.y = MathUtils.lerp(eyeLeftRef.current.scale.y, blink, 0.35);
      eyeRightRef.current.scale.y = MathUtils.lerp(eyeRightRef.current.scale.y, blink, 0.35);
    }
  });

  const beamPoints = useMemo(() => {
    if (!actionState.beamTo) return null;
    const start = actionState.pos;
    const end = actionState.beamTo;
    const mid = [
      (start[0] + end[0]) * 0.5,
      Math.max(start[1], end[1]) + 0.3,
      (start[2] + end[2]) * 0.5,
    ];
    return { start, end, mid };
  }, [actionState]);

  const isBusy = phase === 'tokenize' || phase === 'attend' || phase === 'generate';
  const isCeramic = studio.aura === 'ceramic';

  return (
    <>
      <group
        ref={groupRef}
        position={[0, 1.35, 0.8]}
        onClick={(e) => {
          e.stopPropagation();
          triggerTrick();
        }}
      >
        <group ref={bodyGroupRef}>
          {/* 1. Outer Frosted Glacial Glass / Matte Ceramic Capsule Shell */}
          <mesh scale={[0.78, 0.88, 0.72]}>
            <sphereGeometry args={[1, 48, 48]} />
            {isCeramic ? (
              <meshStandardMaterial
                color="#f8fafc"
                roughness={0.48}
                metalness={0.08}
                envMapIntensity={1.1}
              />
            ) : (
              <meshPhysicalMaterial
                color={auraPreset.color}
                transmission={0.85}
                roughness={0.15}
                ior={1.45}
                thickness={1.2}
                clearcoat={0.75}
                clearcoatRoughness={0.12}
                attenuationColor={auraPreset.attenuation}
                attenuationDistance={2.2}
                envMapIntensity={1.25}
              />
            )}
          </mesh>

          {/* 2. Brushed Silver Visor Frame & Matte Ceramic Inner Faceplate */}
          <mesh position={[0, 0.17, 0.54]} scale={[0.45, 0.29, 0.18]}>
            <sphereGeometry args={[1, 32, 32]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.55} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.17, 0.62]} scale={[1.28, 0.85, 0.55]}>
            <torusGeometry args={[0.37, 0.022, 16, 48]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.6} />
          </mesh>

          {/* 3. Glossy Obsidian Eyes + Crisp Studio Catchlights */}
          <group position={[0, 0.18, 0.66]}>
            <group ref={eyeLeftRef} position={[-0.2, 0.02, 0]}>
              <mesh>
                <sphereGeometry args={[0.132, 24, 24]} />
                <meshPhysicalMaterial color="#0f172a" roughness={0.06} clearcoat={1} />
              </mesh>
              <mesh position={[-0.04, 0.048, 0.118]}>
                <sphereGeometry args={[0.028, 12, 12]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>

            <group ref={eyeRightRef} position={[0.2, 0.02, 0]}>
              <mesh>
                <sphereGeometry args={[0.132, 24, 24]} />
                <meshPhysicalMaterial color="#0f172a" roughness={0.06} clearcoat={1} />
              </mesh>
              <mesh position={[-0.04, 0.048, 0.118]}>
                <sphereGeometry args={[0.028, 12, 12]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          </group>

          {/* 4. Internal Architectural Neural Lattice */}
          {!isCeramic && <BellyConstellation active={isBusy} turbo={studio.turbo} />}

          {/* 5. Two Precision Silver Mini Gears */}
          {!isCeramic && (
            <group position={[0.22, -0.32, 0.34]} rotation={[0, -0.25, 0]}>
              <MiniGear radius={0.1} teeth={8} color="#94a3b8" gearRef={gear1Ref} />
              <group position={[0.16, 0.11, -0.02]}>
                <MiniGear radius={0.072} teeth={6} color="#64748b" gearRef={gear2Ref} />
              </group>
            </group>
          )}

          {/* 6. Frosted Glass Side Fins */}
          <group position={[-0.76, -0.06, 0]} ref={leftArmRef}>
            <mesh position={[-0.1, -0.08, 0]} scale={[0.7, 1.2, 0.55]}>
              <capsuleGeometry args={[0.13, 0.2, 12, 16]} />
              <meshPhysicalMaterial
                color={auraPreset.color}
                transmission={0.85}
                roughness={0.15}
                ior={1.45}
                thickness={1.2}
                envMapIntensity={1.2}
              />
            </mesh>
          </group>
          <group position={[0.76, -0.06, 0]} ref={rightArmRef}>
            <mesh position={[0.1, -0.08, 0]} scale={[0.7, 1.2, 0.55]}>
              <capsuleGeometry args={[0.13, 0.2, 12, 16]} />
              <meshPhysicalMaterial
                color={auraPreset.color}
                transmission={0.85}
                roughness={0.15}
                ior={1.45}
                thickness={1.2}
                envMapIntensity={1.2}
              />
            </mesh>
          </group>

          {/* 7. Six Translucent Frosted Tentacle Supports */}
          <group position={[0, -0.78, 0]}>
            {tentaclePositions.map((tp, i) => (
              <mesh
                key={i}
                ref={(el) => (tentaclesRef.current[i] = el)}
                position={[tp.x, -0.1, tp.z]}
                rotation={[tp.rotX, 0, tp.rotZ]}
              >
                <capsuleGeometry args={[0.082, 0.21, 10, 14]} />
                <meshPhysicalMaterial
                  color={auraPreset.color}
                  transmission={0.85}
                  roughness={0.15}
                  ior={1.45}
                  thickness={1.2}
                  envMapIntensity={1.2}
                />
              </mesh>
            ))}
          </group>

          {/* 8. Antenna + Brushed Silver Concentric Halo Rings */}
          <group position={[0, 0.88, 0]} rotation={[0.08, 0, -0.08]}>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.11, 0.17, 0.065, 24]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.02, 0.036, 0.2, 16]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.6} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <sphereGeometry args={[0.065, 16, 16]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.2} metalness={0.2} />
            </mesh>
            <group position={[0, 0.3, 0]} rotation={[Math.PI / 2.15, 0.12, 0]} ref={haloRef}>
              <mesh>
                <torusGeometry args={[0.46, 0.011, 12, 64]} />
                <meshStandardMaterial color="#64748b" roughness={0.25} metalness={0.65} />
              </mesh>
              <mesh>
                <torusGeometry args={[0.58, 0.009, 12, 64]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.5} />
              </mesh>
              <mesh>
                <torusGeometry args={[0.69, 0.006, 12, 64]} />
                <meshBasicMaterial color="#cbd5e1" transparent opacity={0.75} />
              </mesh>
            </group>
          </group>

          {/* 9. Outer Hairline Precision Orbit Rings + Frosted Glass Satellites */}
          {studio.showOrbits && (
            <group rotation={[0.38, 0, -0.24]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1.42, 0.006, 12, 96]} />
                <meshBasicMaterial color="#94a3b8" transparent opacity={0.5} />
              </mesh>
              <mesh rotation={[Math.PI / 2.08, 0.06, 0]}>
                <torusGeometry args={[1.56, 0.005, 12, 96]} />
                <meshBasicMaterial color="#cbd5e1" transparent opacity={0.45} />
              </mesh>

              <group ref={orbitRef}>
                <mesh position={[1.45, 0.08, 0]} rotation={[0.5, 0.6, 0.2]}>
                  <boxGeometry args={[0.16, 0.16, 0.16]} />
                  <meshPhysicalMaterial
                    color="#f8fafc"
                    transmission={0.85}
                    roughness={0.15}
                    ior={1.45}
                    thickness={1.2}
                  />
                </mesh>
                <mesh position={[-1.42, -0.05, 0.2]} rotation={[0.3, 0.9, 0.4]}>
                  <octahedronGeometry args={[0.13, 0]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.45} metalness={0.2} />
                </mesh>
                <mesh position={[0.2, 0.05, 1.46]} rotation={[0.8, 0.3, 0.5]}>
                  <cylinderGeometry args={[0.1, 0.1, 0.032, 20]} />
                  <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.45} />
                </mesh>
                <mesh position={[-0.35, -0.06, -1.44]} rotation={[1.1, 0.2, 0.8]}>
                  <cylinderGeometry args={[0.095, 0.095, 0.032, 20]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.5} metalness={0.15} />
                </mesh>
              </group>
            </group>
          )}
        </group>

        {/* Minimal Frosted Status Tag above TOW */}
        <Html
          position={[0, 1.52, 0]}
          center
          distanceFactor={10}
          zIndexRange={[15, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="glass flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1">
            <span className="size-1.5 rounded-full bg-slate-700" />
            <span className="font-mono text-[10.5px] font-semibold tracking-widest text-slate-900">
              {aiName.split(' ')[0]}
            </span>
            <span className="font-mono text-[10px] tracking-wider text-slate-500">
              {actionState.badge}
            </span>
          </div>
        </Html>
      </group>

      {/* Razor-thin light thread + flowing micro-particles */}
      {beamPoints && (
        <FineLightThread
          start={beamPoints.start}
          end={beamPoints.end}
          mid={beamPoints.mid}
        />
      )}
    </>
  );
}
