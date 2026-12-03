import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, Html, RoundedBox, useCursor } from '@react-three/drei';
import { MathUtils, Vector3 } from 'three';
import { useGlass } from '../store';

/* ------------------------------------------------------------------ */
/* 1. Raw Sequence Frosted Glass Monolith before Tokenization          */
/* ------------------------------------------------------------------ */
function RawSentenceMonolith({ prompt, splitIndex, total, showLabel }) {
  const ref = useRef();
  const progress = Math.max(0, (splitIndex + 1) / Math.max(total, 1));
  const remain = 1 - progress;

  useFrame((state, delta) => {
    if (!ref.current) return;
    const dt = Math.min(delta, 0.05);
    ref.current.scale.x = MathUtils.lerp(ref.current.scale.x, Math.max(0.001, remain), 1 - Math.exp(-dt * 10));
    ref.current.scale.y = MathUtils.lerp(ref.current.scale.y, remain > 0.02 ? 1 : 0.001, 1 - Math.exp(-dt * 10));
    ref.current.position.x = MathUtils.lerp(ref.current.position.x, progress * 3.2, 1 - Math.exp(-dt * 10));
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 5) * 0.04;
  });

  if (remain <= 0.01) return null;

  return (
    <group ref={ref} position={[0, 0.25, 1.2]}>
      <RoundedBox args={[6.4, 0.64, 0.64]} radius={0.12} smoothness={4}>
        <meshPhysicalMaterial
          color="#f8fafc"
          transmission={0.85}
          roughness={0.15}
          ior={1.45}
          thickness={1.2}
          clearcoat={0.7}
          attenuationColor="#cbd5e1"
          attenuationDistance={2.2}
          envMapIntensity={1.25}
        />
        <Edges threshold={15} color="#cbd5e1" />
      </RoundedBox>
      {showLabel && splitIndex < 0 && (
        <Html position={[0, 0.62, 0]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
          <div className="glass whitespace-nowrap rounded-full px-3.5 py-1 font-mono text-[11px] tracking-wide text-slate-700">
            RAW INPUT · &ldquo;{prompt}&rdquo;
          </div>
        </Html>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Minimal Architectural Pulse Ring on Token Split                  */
/* ------------------------------------------------------------------ */
function SliceShockwave({ pos, triggerKey }) {
  const ringRef = useRef();
  const life = useRef(0);

  useEffect(() => {
    life.current = 1.0;
  }, [triggerKey]);

  useFrame((_, delta) => {
    if (!ringRef.current) return;
    life.current = Math.max(0, life.current - delta * 2.2);
    const s = 0.35 + (1 - life.current) * 1.65;
    ringRef.current.scale.setScalar(s);
    ringRef.current.material.opacity = life.current * 0.55;
  });

  if (!pos) return null;

  return (
    <mesh ref={ringRef} position={pos} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.38, 0.41, 48]} />
      <meshBasicMaterial color="#475569" transparent opacity={0} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Frosted Glass Token Cube with Matte Ceramic Core                 */
/* ------------------------------------------------------------------ */
function TokenCube({ token, index }) {
  const groupRef = useRef();
  const coreRef = useRef();
  const orbitRingRef = useRef();

  const phase = useGlass((s) => s.phase);
  const activeTab = useGlass((s) => s.activeTab);
  const splitIndex = useGlass((s) => s.splitIndex);
  const hovered = useGlass((s) => s.hovered);
  const setHovered = useGlass((s) => s.setHovered);
  const selectedToken = useGlass((s) => s.selectedToken);
  const selectToken = useGlass((s) => s.selectToken);

  const isHovered = hovered === index;
  const isSelected = selectedToken === index;
  useCursor(isHovered && activeTab === 0);

  const linePos = useMemo(() => new Vector3(...token.linePos), [token.linePos]);
  const embedPos = useMemo(() => new Vector3(...token.pos), [token.pos]);
  const targetPos = useRef(new Vector3());

  const isRevealed = phase !== 'tokenize' || index <= splitIndex;
  const isBeingSliced = phase === 'tokenize' && index === splitIndex;

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    const inHoloStage = phase === 'generate' || phase === 'done';
    const inEmbedSpace = phase !== 'idle' && phase !== 'tokenize';
    const base = inEmbedSpace ? embedPos : linePos;

    const orbitR = inEmbedSpace ? 0.1 : 0.025;
    const floatX = Math.cos(t * 1.1 + index * 1.1) * orbitR;
    const floatY = Math.sin(t * 1.4 + index * 0.8) * 0.06;
    const floatZ = Math.sin(t * 0.9 + index * 1.4) * orbitR;

    if (inHoloStage && selectedToken === null) {
      targetPos.current.set(0, -0.2, 0.5);
    } else {
      targetPos.current.set(base.x + floatX, base.y + floatY, base.z + floatZ);
    }
    groupRef.current.position.lerp(targetPos.current, 1 - Math.exp(-dt * 4.8));

    let focusBoost = 0;
    if (isBeingSliced || isSelected) {
      focusBoost = 0.7;
    }

    const hideForHolo = inHoloStage && selectedToken === null;
    const targetScale = !isRevealed || hideForHolo
      ? 0.001
      : 1 + (isHovered ? 0.16 : 0) + focusBoost * 0.24;
    const curScale = groupRef.current.scale.x;
    groupRef.current.scale.setScalar(MathUtils.lerp(curScale, targetScale, 1 - Math.exp(-dt * 9)));

    groupRef.current.rotation.y += dt * (isSelected || isHovered ? 1.4 : 0.35);
    groupRef.current.rotation.x = Math.cos(t * 0.4 + index * 0.5) * 0.12;

    if (coreRef.current) {
      coreRef.current.scale.setScalar(0.18 + focusBoost * 0.1);
      coreRef.current.rotation.z -= dt * 1.1;
    }

    if (orbitRingRef.current) {
      orbitRingRef.current.rotation.z += dt * 1.8;
    }
  });

  return (
    <group ref={groupRef} position={[linePos.x, linePos.y + 0.45, linePos.z]} scale={0.001}>
      {/* Matte ceramic / brushed graphite inner core */}
      <mesh ref={coreRef}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={isSelected || isBeingSliced ? '#1e293b' : '#64748b'}
          roughness={0.45}
          metalness={0.25}
        />
      </mesh>

      {/* Hairline silver selection orbit */}
      {(isSelected || isBeingSliced) && (
        <mesh ref={orbitRingRef} rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[0.52, 0.009, 12, 48]} />
          <meshBasicMaterial color="#334155" transparent opacity={0.75} />
        </mesh>
      )}

      {/* High-end Frosted Glass Cube */}
      <RoundedBox
        args={[0.56, 0.56, 0.56]}
        radius={0.1}
        smoothness={4}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(index);
        }}
        onPointerOut={() => setHovered(null)}
        onClick={(e) => {
          e.stopPropagation();
          selectToken(index);
        }}
      >
        <meshPhysicalMaterial
          color="#f8fafc"
          transmission={0.85}
          roughness={0.15}
          ior={1.45}
          thickness={1.2}
          clearcoat={0.75}
          clearcoatRoughness={0.1}
          attenuationColor={isSelected ? '#94a3b8' : '#e2e8f0'}
          attenuationDistance={1.9}
          envMapIntensity={1.25}
        />
        <Edges threshold={15} color={isSelected ? '#334155' : '#ffffff'} />
      </RoundedBox>

      {/* Ultra-transparent frosted pill label */}
      {isRevealed && activeTab === 0 && !(phase === 'generate' || phase === 'done') && (
        <Html
          position={[0, 0.52, 0]}
          center
          distanceFactor={9}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`glass flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium transition-transform duration-300 ${
              isSelected
                ? 'scale-110 border-slate-700/40 bg-white/60 font-semibold text-slate-950'
                : isBeingSliced
                ? 'scale-105 text-slate-900'
                : 'text-slate-700'
            }`}
          >
            <span className="size-1.5 rounded-full bg-slate-500" />
            <span>{token.display}</span>
          </div>
        </Html>
      )}
    </group>
  );
}

export default function TokenField() {
  const run = useGlass((s) => s.run);
  const phase = useGlass((s) => s.phase);
  const activeTab = useGlass((s) => s.activeTab);
  const splitIndex = useGlass((s) => s.splitIndex);

  if (!run?.tokens?.length || phase === 'tour') return null;

  const activeSlicePos =
    phase === 'tokenize' && splitIndex >= 0 && run.tokens[splitIndex]
      ? run.tokens[splitIndex].linePos
      : null;

  return (
    <group>
      {phase === 'tokenize' && (
        <RawSentenceMonolith
          prompt={run.prompt}
          splitIndex={splitIndex}
          total={run.tokens.length}
          showLabel={activeTab === 0}
        />
      )}

      {phase === 'tokenize' && splitIndex >= 0 && (
        <SliceShockwave pos={activeSlicePos} triggerKey={splitIndex} />
      )}

      {run.tokens.map((tok, i) => (
        <TokenCube key={`${tok.tid}-${i}`} token={tok} index={i} />
      ))}
    </group>
  );
}
