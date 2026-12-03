import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, Float, Grid, Html, RoundedBox, useCursor } from '@react-three/drei';
import { MathUtils } from 'three';
import { GALLERY_EXHIBITS, TABS, useGlass } from '../store';

const FROSTED_GLASS = {
  color: '#f4f7fa',
  transmission: 0.85,
  roughness: 0.15,
  ior: 1.45,
  thickness: 1.2,
  clearcoat: 0.65,
  clearcoatRoughness: 0.12,
  attenuationColor: '#cbd5e1',
  attenuationDistance: 2.2,
  envMapIntensity: 1.2,
};

/* ------------------------------------------------------------------ */
/* 1. igloo.inc-style Vertical Glacial Shaft & Floating Ice Monoliths  */
/* ------------------------------------------------------------------ */
const SHAFT_SHARDS = [
  { pos: [-5.8, -5.5, -2.2], scale: [0.9, 2.8, 0.9], rot: [0.18, 0.4, 0.12] },
  { pos: [5.9, -7.2, -1.8], scale: [1.1, 3.2, 0.85], rot: [-0.15, -0.5, -0.1] },
  { pos: [-4.2, -9.8, -3.5], scale: [0.7, 1.9, 0.7], rot: [0.3, 0.8, 0.2] },
  { pos: [4.5, -11.0, -3.2], scale: [0.8, 2.2, 0.8], rot: [-0.2, 0.6, 0.25] },
  { pos: [-6.0, -20.5, -2.0], scale: [1.0, 3.1, 0.9], rot: [0.12, 0.5, -0.14] },
  { pos: [5.8, -22.4, -2.5], scale: [0.95, 2.9, 0.9], rot: [-0.18, -0.4, 0.16] },
  { pos: [-4.4, -25.2, -3.6], scale: [0.75, 2.1, 0.75], rot: [0.22, 0.7, 0.1] },
  { pos: [4.6, -26.4, -3.1], scale: [0.85, 2.4, 0.8], rot: [-0.25, -0.3, -0.18] },
];

function VerticalLightShaft() {
  const helixRef = useRef();
  const portalsRef = useRef([]);

  const helixNodes = useMemo(() => {
    return Array.from({ length: 36 }, (_, i) => {
      const y = 3.5 - i * 1.05;
      const ang = i * 0.48;
      const r = 6.8;
      return [Math.cos(ang) * r, y, Math.sin(ang) * r - 3.5];
    });
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (helixRef.current) {
      helixRef.current.rotation.y = t * 0.08;
    }
    portalsRef.current.forEach((p, idx) => {
      if (p) p.rotation.z += delta * (idx % 2 === 0 ? 0.22 : -0.22);
    });
  });

  return (
    <group>
      {/* Subtle Twin Vertical Guide Filaments */}
      {[-7.2, 7.2].map((x, idx) => (
        <mesh key={idx} position={[x, -15, -4.5]}>
          <cylinderGeometry args={[0.012, 0.012, 42, 8]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={0.28} />
        </mesh>
      ))}

      {/* Minimal Architectural Portal Rings between Floors */}
      {[-7.5, -22.5].map((y, idx) => (
        <group key={y} position={[0, y, -0.5]}>
          <mesh
            ref={(el) => (portalsRef.current[idx] = el)}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[5.4, 0.014, 12, 96]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.5} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[4.88, 4.91, 64]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.4} side={2} />
          </mesh>
        </group>
      ))}

      {/* Floating Frosted Crystal Monoliths lining the descent */}
      {SHAFT_SHARDS.map((sh, i) => (
        <Float key={i} speed={1.0 + (i % 3) * 0.2} rotationIntensity={0.18} floatIntensity={0.45}>
          <mesh position={sh.pos} scale={sh.scale} rotation={sh.rot}>
            <octahedronGeometry args={[1, 0]} />
            <meshPhysicalMaterial {...FROSTED_GLASS} />
            <Edges threshold={12} color="#ffffff" />
          </mesh>
        </Float>
      ))}

      {/* Subtle Brushed Silver Spiral Reference Dots */}
      <group ref={helixRef} position={[0, 0, -2]}>
        {helixNodes.map((pos, i) => (
          <mesh key={i} position={pos}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Chamber 02 (Y = -15): Architectural Topology Gallery             */
/* ------------------------------------------------------------------ */
function MiniCosmosSculpture({ active }) {
  const p1 = useRef();
  const p2 = useRef();
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const spd = active ? 1.4 : 0.7;
    if (p1.current) {
      p1.current.position.set(Math.cos(t * spd) * 0.72, Math.sin(t * 1.6) * 0.06, Math.sin(t * spd) * 0.72);
    }
    if (p2.current) {
      p2.current.position.set(Math.cos(t * spd * 0.6 + 2) * 1.15, Math.cos(t * 1.2) * 0.08, Math.sin(t * spd * 0.6 + 2) * 1.15);
      p2.current.rotation.y += delta * 1.1;
    }
  });
  return (
    <group position={[0, 1.15, 0]}>
      <mesh>
        <sphereGeometry args={[0.28, 24, 24]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} metalness={0.1} />
      </mesh>
      {[0.72, 1.15].map((r, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.008, r + 0.008, 48]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={0.45} side={2} />
        </mesh>
      ))}
      <mesh ref={p1}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshPhysicalMaterial {...FROSTED_GLASS} />
      </mesh>
      <group ref={p2}>
        <mesh>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.25} />
        </mesh>
        <mesh rotation={[Math.PI / 2.5, 0.3, 0]}>
          <ringGeometry args={[0.23, 0.34, 32]} />
          <meshPhysicalMaterial {...FROSTED_GLASS} side={2} />
        </mesh>
      </group>
    </group>
  );
}

function MiniTowersSculpture({ active }) {
  const crown = useRef();
  useFrame((state, delta) => {
    if (crown.current) {
      crown.current.rotation.y += delta * (active ? 1.8 : 0.9);
      crown.current.position.y = 1.6 + Math.sin(state.clock.elapsedTime * 2.5) * 0.06;
    }
  });
  const bars = [
    { x: -0.56, h: 1.05 },
    { x: 0, h: 0.78 },
    { x: 0.56, h: 0.6 },
  ];
  return (
    <group position={[0, 0.25, 0]}>
      <mesh ref={crown} position={[-0.56, 1.6, 0]}>
        <octahedronGeometry args={[0.15, 0]} />
        <meshStandardMaterial color="#475569" roughness={0.25} metalness={0.6} />
      </mesh>
      {bars.map((b, i) => (
        <RoundedBox key={i} args={[0.38, b.h, 0.38]} position={[b.x, b.h / 2, 0]} radius={0.05} smoothness={3}>
          <meshPhysicalMaterial {...FROSTED_GLASS} />
          <Edges threshold={15} color="#ffffff" />
        </RoundedBox>
      ))}
    </group>
  );
}

function MiniEmpathySculpture({ active }) {
  const gem = useRef();
  const r1 = useRef();
  const r2 = useRef();
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (gem.current) {
      gem.current.rotation.y += delta * (active ? 1.5 : 0.8);
      gem.current.scale.setScalar(1 + Math.sin(t * 3.0) * 0.05);
    }
    if (r1.current) r1.current.rotation.z += delta * 0.8;
    if (r2.current) r2.current.rotation.z -= delta * 0.6;
  });
  return (
    <group position={[0, 1.1, 0]}>
      <mesh ref={gem}>
        <octahedronGeometry args={[0.4, 0]} />
        <meshPhysicalMaterial {...FROSTED_GLASS} />
        <Edges threshold={12} color="#ffffff" />
      </mesh>
      <mesh ref={r1} rotation={[Math.PI / 2.4, 0.3, 0]}>
        <torusGeometry args={[0.72, 0.012, 12, 48]} />
        <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.55} />
      </mesh>
      <mesh ref={r2} rotation={[Math.PI / 2.2, -0.4, 0]}>
        <torusGeometry args={[0.95, 0.009, 12, 48]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.45} />
      </mesh>
    </group>
  );
}

function GalleryPedestal({ exhibit, index }) {
  const galleryIndex = useGlass((s) => s.galleryIndex);
  const setGalleryIndex = useGlass((s) => s.setGalleryIndex);
  const activeTab = useGlass((s) => s.activeTab);
  const [hovered, setHovered] = useState(false);
  const pedestalRef = useRef();

  const isSelected = galleryIndex === index;
  useCursor(hovered && activeTab === 1);

  useFrame((_, delta) => {
    if (!pedestalRef.current) return;
    const targetScale = isSelected ? 1.1 : hovered ? 1.04 : 0.94;
    pedestalRef.current.scale.setScalar(
      MathUtils.lerp(pedestalRef.current.scale.x, targetScale, 1 - Math.exp(-delta * 6))
    );
  });

  return (
    <group
      ref={pedestalRef}
      position={exhibit.pos}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        setGalleryIndex(index);
      }}
    >
      {/* Matte Ceramic Hexagonal Pedestal */}
      <mesh position={[0, -0.32, 0]}>
        <cylinderGeometry args={[1.12, 1.28, 0.44, 6]} />
        <meshStandardMaterial
          color={isSelected ? '#f8fafc' : '#e2e8f0'}
          roughness={0.58}
          metalness={0.12}
        />
        <Edges threshold={12} color={isSelected ? '#64748b' : '#cbd5e1'} />
      </mesh>

      {/* Hairline Rim Ring */}
      <mesh position={[0, -0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.08, 1.12, 48]} />
        <meshBasicMaterial color="#64748b" transparent opacity={isSelected ? 0.65 : 0.22} />
      </mesh>

      {exhibit.id === 'cosmos' && <MiniCosmosSculpture active={isSelected} />}
      {exhibit.id === 'recommend' && <MiniTowersSculpture active={isSelected} />}
      {exhibit.id === 'empathy' && <MiniEmpathySculpture active={isSelected} />}

      {activeTab === 1 && (
        <Html position={[0, -0.92, 0.4]} center distanceFactor={10} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`glass flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-0.5 transition ${
              isSelected ? 'scale-105 border-slate-700/30 bg-white/45 text-slate-950' : 'text-slate-700 opacity-80'
            }`}
          >
            <span className="font-mono text-[9.5px] font-semibold tracking-widest text-slate-500">
              {exhibit.code}
            </span>
            <span className="text-[11.5px] font-medium">{exhibit.title}</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function NeuralGalleryChamber() {
  const y = TABS[1].y;
  return (
    <group>
      <Grid
        position={[0, y - 2.1, 0]}
        args={[26, 26]}
        cellSize={0.8}
        cellThickness={0.35}
        cellColor="#cfd8e3"
        sectionSize={3.2}
        sectionThickness={0.55}
        sectionColor="#94a3b8"
        fadeDistance={24}
        fadeStrength={2.2}
      />
      <mesh position={[0, y - 2.08, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.45, 4.49, 72]} />
        <meshBasicMaterial color="#94a3b8" transparent opacity={0.35} />
      </mesh>

      {GALLERY_EXHIBITS.map((ex, i) => (
        <GalleryPedestal key={ex.id} exhibit={ex} index={i} />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Chamber 03 (Y = -30): Core Material & Optics Sanctuary           */
/* ------------------------------------------------------------------ */
function TowStudioChamber() {
  const y = TABS[2].y;
  const ring1 = useRef();
  const ring2 = useRef();
  const spiresRef = useRef();

  const spires = useMemo(() => {
    return Array.from({ length: 8 }, (_, i) => {
      const ang = (i * Math.PI * 2) / 8 + Math.PI / 8;
      const r = 4.6;
      return {
        pos: [Math.cos(ang) * r, y - 0.1 + (i % 2) * 0.4, Math.sin(ang) * r - 0.6],
        h: 2.2 + (i % 3) * 0.85,
      };
    });
  }, [y]);

  useFrame((_, delta) => {
    if (ring1.current) ring1.current.rotation.z += delta * 0.35;
    if (ring2.current) ring2.current.rotation.z -= delta * 0.22;
    if (spiresRef.current) spiresRef.current.rotation.y += delta * 0.04;
  });

  return (
    <group>
      <Grid
        position={[0, y - 2.1, 0]}
        args={[26, 26]}
        cellSize={0.8}
        cellThickness={0.35}
        cellColor="#cad4df"
        sectionSize={3.2}
        sectionThickness={0.55}
        sectionColor="#94a3b8"
        fadeDistance={24}
        fadeStrength={2.2}
      />

      {/* Matte Ceramic & Brushed Silver Turntable Dais */}
      <group position={[0, y - 1.65, 0.5]}>
        <mesh>
          <cylinderGeometry args={[2.05, 2.38, 0.38, 8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.55} metalness={0.12} />
          <Edges threshold={12} color="#cbd5e1" />
        </mesh>

        <mesh ref={ring1} position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.68, 1.71, 64]} />
          <meshBasicMaterial color="#64748b" transparent opacity={0.55} />
        </mesh>
        <mesh ref={ring2} position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.55, 2.58, 72]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={0.4} />
        </mesh>
      </group>

      {/* Cathedral Ring of Frosted Ice Spires */}
      <group ref={spiresRef}>
        {spires.map((sp, i) => (
          <mesh key={i} position={sp.pos}>
            <coneGeometry args={[0.45, sp.h, 5]} />
            <meshPhysicalMaterial {...FROSTED_GLASS} />
            <Edges threshold={12} color="#ffffff" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function VerticalWorld() {
  return (
    <group>
      <VerticalLightShaft />
      <NeuralGalleryChamber />
      <TowStudioChamber />
    </group>
  );
}
