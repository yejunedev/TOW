import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, Html, RoundedBox, useCursor } from '@react-three/drei';
import { MathUtils } from 'three';
import { useGlass } from '../store';
import { CANDIDATE_X, GRAPH_BASE_Y, GRAPH_Z } from './layout';

const FROSTED_GLASS = {
  color: '#f4f7fa',
  transmission: 0.85,
  roughness: 0.15,
  ior: 1.45,
  thickness: 1.2,
  clearcoat: 0.72,
  clearcoatRoughness: 0.12,
  attenuationColor: '#cbd5e1',
  attenuationDistance: 2.2,
  envMapIntensity: 1.25,
};

/* ------------------------------------------------------------------ */
/* Interactive 3D Probability Column for Each Candidate Answer         */
/* ------------------------------------------------------------------ */
function CandidatePillar({ candidate, index }) {
  const colRef = useRef();
  const coreRef = useRef();
  const [hovered, setHovered] = useState(false);

  const selectedCandidate = useGlass((s) => s.selectedCandidate);
  const setSelectedCandidate = useGlass((s) => s.setSelectedCandidate);

  const isFocused = selectedCandidate === index;
  const isWinner = candidate.selected;
  useCursor(hovered);

  const targetH = Math.max(0.55, (candidate.prob / 100) * 1.9 + 0.52);
  const x = CANDIDATE_X[index] ?? 0;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (colRef.current) {
      colRef.current.rotation.y = Math.sin(t * 0.55 + index) * 0.08;
      const targetScale = isFocused ? 1.07 : hovered ? 1.03 : 0.96;
      colRef.current.scale.x = MathUtils.lerp(colRef.current.scale.x, targetScale, 1 - Math.exp(-dt * 8));
      colRef.current.scale.z = MathUtils.lerp(colRef.current.scale.z, targetScale, 1 - Math.exp(-dt * 8));
    }
    if (coreRef.current) {
      coreRef.current.scale.y = MathUtils.lerp(coreRef.current.scale.y, 1, 1 - Math.exp(-dt * 5));
    }
  });

  return (
    <group
      position={[x, 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedCandidate(index);
      }}
    >
      {/* Subtle architectural base ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.56, 0.6, 48]} />
        <meshBasicMaterial
          color={isFocused ? '#1e293b' : '#94a3b8'}
          transparent
          opacity={isFocused ? 0.7 : 0.32}
        />
      </mesh>

      {/* Frosted Glass Pillar + Matte Ceramic/Graphite Probability Core */}
      <group ref={colRef} position={[0, targetH / 2, 0]}>
        <mesh ref={coreRef} scale={[1, 0.01, 1]}>
          <boxGeometry args={[0.4, targetH * 0.88, 0.4]} />
          <meshStandardMaterial
            color={isWinner ? '#334155' : isFocused ? '#64748b' : '#cbd5e1'}
            roughness={0.5}
            metalness={isWinner ? 0.25 : 0.12}
          />
        </mesh>

        <RoundedBox args={[0.88, targetH, 0.88]} radius={0.1} smoothness={4}>
          <meshPhysicalMaterial
            {...FROSTED_GLASS}
            attenuationColor={isWinner ? '#94a3b8' : '#e2e8f0'}
          />
          <Edges threshold={15} color={isFocused ? '#334155' : '#ffffff'} />
        </RoundedBox>
      </group>

      {/* Compact Floating Probability & Candidate Answer Tag */}
      <Html
        position={[0, targetH + 0.32, 0]}
        center
        distanceFactor={10.2}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`glass flex flex-col items-center whitespace-nowrap rounded-2xl px-2.5 py-1 text-center transition-all duration-300 ${
            isFocused
              ? 'scale-105 border-slate-700/35 bg-white/45'
              : 'opacity-85'
          }`}
        >
          <div className="flex items-center gap-1.5 font-mono text-[9.5px] tracking-widest">
            <span className={isWinner ? 'font-bold text-slate-950' : 'text-slate-500'}>
              {candidate.rank}
            </span>
            {isWinner && (
              <span className="rounded bg-slate-900/85 px-1.5 py-0.2 text-[8px] font-medium text-white">
                SELECTED
              </span>
            )}
            <span className="font-semibold text-slate-900">{candidate.prob}%</span>
          </div>
          <div className="mt-0.5 max-w-[155px] truncate text-[11px] font-medium text-slate-800">
            {candidate.label}
          </div>
        </div>
      </Html>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Stage 04: Elevated 3D Candidate Answer Probability Graph            */
/* ------------------------------------------------------------------ */
export default function HoloStage() {
  const run = useGlass((s) => s.run);
  const phase = useGlass((s) => s.phase);
  const activeTab = useGlass((s) => s.activeTab);

  const groupRef = useRef();
  const markerRef = useRef();

  const candidates = run?.decision?.candidates || [];
  const topHeight = candidates[0]
    ? Math.max(0.55, (candidates[0].prob / 100) * 1.9 + 0.52)
    : 1.8;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.scale.setScalar(
        MathUtils.lerp(groupRef.current.scale.x, 1, 1 - Math.exp(-dt * 5.5))
      );
    }
    if (markerRef.current) {
      markerRef.current.rotation.y += delta * 1.2;
      markerRef.current.position.y = topHeight + 0.8 + Math.sin(t * 2.2) * 0.04;
    }
  });

  if (activeTab !== 0 || !candidates.length || (phase !== 'generate' && phase !== 'done')) {
    return null;
  }

  return (
    <group ref={groupRef} position={[0, GRAPH_BASE_Y, GRAPH_Z]} scale={0.01}>
      {/* Brushed silver octahedron marker hovering over Rank 01 */}
      <group ref={markerRef} position={[CANDIDATE_X[0], topHeight + 0.8, 0]}>
        <mesh>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial color="#334155" roughness={0.25} metalness={0.65} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.25, 0.008, 12, 48]} />
          <meshBasicMaterial color="#64748b" transparent opacity={0.55} />
        </mesh>
      </group>

      {candidates.map((cand, idx) => (
        <CandidatePillar key={`${cand.rank}-${idx}`} candidate={cand} index={idx} />
      ))}
    </group>
  );
}
