import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { QuadraticBezierLine } from '@react-three/drei';
import { Vector3 } from 'three';
import { useGlass } from '../store';

/* ------------------------------------------------------------------ */
/* Hairline Attention Light Thread + Fine Drifting Micro-Particle      */
/* ------------------------------------------------------------------ */
function SynapseArc({ edge, tokens, activeFocus, selectedToken }) {
  const { a, b } = edge;
  const tokA = tokens[a];
  const tokB = tokens[b];
  const packetRef = useRef();

  const { start, end, mid, pA, pB, m } = useMemo(() => {
    const vA = new Vector3(...tokA.pos);
    const vB = new Vector3(...tokB.pos);
    const vM = new Vector3().addVectors(vA, vB).multiplyScalar(0.5);
    vM.y += 0.5;
    return {
      start: vA.toArray(),
      end: vB.toArray(),
      mid: vM.toArray(),
      pA: vA,
      pB: vB,
      m: vM,
    };
  }, [tokA, tokB]);

  const touchesSelected = selectedToken === a || selectedToken === b;
  const highlighted =
    touchesSelected || (activeFocus?.[a] || 0) + (activeFocus?.[b] || 0) > 0.2;

  useFrame((state) => {
    if (!packetRef.current) return;
    const t = (state.clock.elapsedTime * 0.65 + a * 0.23) % 1;
    const u = 1 - t;
    packetRef.current.position.set(
      u * u * pA.x + 2 * u * t * m.x + t * t * pB.x,
      u * u * pA.y + 2 * u * t * m.y + t * t * pB.y,
      u * u * pA.z + 2 * u * t * m.z + t * t * pB.z
    );
  });

  return (
    <group>
      <QuadraticBezierLine
        start={start}
        end={end}
        mid={mid}
        color={highlighted ? '#334155' : '#94a3b8'}
        lineWidth={highlighted ? 1.4 : 0.75}
        transparent
        opacity={highlighted ? 0.78 : 0.42}
      />
      {/* Delicate micro-particle gliding along the light thread */}
      <mesh ref={packetRef}>
        <sphereGeometry args={[0.032, 10, 10]} />
        <meshBasicMaterial color={highlighted ? '#0f172a' : '#64748b'} transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Subtle Micro-Particle Flow drawn from Tokens into TOW's Core        */
/* ------------------------------------------------------------------ */
function HarvestEnergyOrbs({ tokens }) {
  const orbsRef = useRef([]);
  const towPos = useMemo(() => new Vector3(0, 1.85, 0.6), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    orbsRef.current.forEach((mesh, i) => {
      if (!mesh || !tokens[i]) return;
      const f = (t * 0.65 + i * 0.28) % 1;
      const start = tokens[i].pos;
      const u = 1 - f;
      const midY = Math.max(start[1], towPos.y) + 0.75;
      mesh.position.set(
        u * u * start[0] + 2 * u * f * (start[0] * 0.4) + f * f * towPos.x,
        u * u * start[1] + 2 * u * f * midY + f * f * towPos.y,
        u * u * start[2] + 2 * u * f * (start[2] * 0.5) + f * f * towPos.z
      );
      const s = Math.sin(f * Math.PI) * 0.048;
      mesh.scale.setScalar(Math.max(0.005, s));
    });
  });

  return (
    <group>
      {tokens.map((_, i) => (
        <mesh key={i} ref={(el) => (orbsRef.current[i] = el)}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export default function AttentionWeb() {
  const run = useGlass((s) => s.run);
  const phase = useGlass((s) => s.phase);
  const attendIndex = useGlass((s) => s.attendIndex);
  const genIndex = useGlass((s) => s.genIndex);
  const selectedToken = useGlass((s) => s.selectedToken);

  if (!run || phase === 'tour') return null;

  const showAttention = phase === 'attend';
  if (!showAttention) return null;

  const maxStops = Math.min(run.tokens.length, 5);
  const ratio = phase === 'attend' ? (attendIndex + 1) / Math.max(maxStops, 1) : 1;
  const visibleEdges = run.attention.slice(0, Math.ceil(run.attention.length * ratio));

  const activeFocus =
    phase === 'generate' && run.steps?.[genIndex] ? run.steps[genIndex].focus : null;

  return (
    <group>
      {visibleEdges.map((edge) => (
        <SynapseArc
          key={`${edge.a}-${edge.b}`}
          edge={edge}
          tokens={run.tokens}
          activeFocus={activeFocus}
          selectedToken={selectedToken}
        />
      ))}

      {phase === 'attend' && <HarvestEnergyOrbs tokens={run.tokens} />}
    </group>
  );
}
