import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Grid, Html, Lightformer, Sparkles } from '@react-three/drei';
import { Color, MathUtils, Vector3 } from 'three';
import { TABS, TOUR_STOPS, useGlass } from '../store';
import AiAgent from './AiAgent';
import TokenField from './TokenField';
import AttentionWeb from './AttentionWeb';
import HoloStage from './HoloStage';
import VerticalWorld from './VerticalWorld';

/* ------------------------------------------------------------------ */
/* Studio Lighting Rig via Lightformers (soft glacial reflections)     */
/* ------------------------------------------------------------------ */
function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#dfe5ec']} />
      {/* Overhead cool architectural softbox */}
      <Lightformer
        form="rect"
        color="#ffffff"
        intensity={2.4}
        position={[0, 8, -2]}
        rotation-x={Math.PI / 2}
        scale={[16, 8, 1]}
      />
      {/* Left silver key panel */}
      <Lightformer
        form="rect"
        color="#f1f5f9"
        intensity={1.7}
        position={[-8, 2, 2]}
        rotation-y={Math.PI / 2}
        scale={[12, 5, 1]}
      />
      {/* Right cool slate fill panel */}
      <Lightformer
        form="rect"
        color="#dbeafe"
        intensity={1.5}
        position={[8, 2, 1]}
        rotation-y={-Math.PI / 2}
        scale={[12, 5, 1]}
      />
      {/* Front ring catchlight for crisp glass rim reflections */}
      <Lightformer
        form="ring"
        color="#ffffff"
        intensity={2.2}
        position={[0, 1.5, 8]}
        scale={4.5}
      />
      {/* Soft warm-ivory floor bounce */}
      <Lightformer
        form="rect"
        color="#f8fafc"
        intensity={0.9}
        position={[0, -6, 0]}
        rotation-x={-Math.PI / 2}
        scale={[14, 14, 1]}
      />
    </Environment>
  );
}

/* ------------------------------------------------------------------ */
/* igloo.inc-style Vertical Camera Rig + Synced Exponential Fog        */
/* ------------------------------------------------------------------ */
function VerticalCameraRig() {
  const { scene } = useThree();
  const smoothScroll = useRef(0);
  const lookAtVec = useRef(new Vector3(0, 0.35, 0));
  const bgColors = useMemo(() => TABS.map((t) => new Color(t.bg)), []);
  const liveBg = useMemo(() => new Color(TABS[0].bg), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { targetScroll, yawOffset } = useGlass.getState();
    const { camera, pointer, clock } = state;
    const t = clock.elapsedTime;

    const prevScroll = smoothScroll.current;
    smoothScroll.current = MathUtils.lerp(
      smoothScroll.current,
      targetScroll,
      1 - Math.exp(-dt * 5.0)
    );
    const scrollVel = (smoothScroll.current - prevScroll) / Math.max(dt, 0.001);

    const floorY = -smoothScroll.current * 15;
    const orbitYaw = smoothScroll.current < 1.6 ? MathUtils.clamp(yawOffset * 0.45, -0.7, 0.7) : 0;
    const radius = smoothScroll.current > 1.5 ? 7.6 : 10.6;

    const camX =
      Math.sin(orbitYaw) * radius +
      pointer.x * 0.85 +
      Math.sin(t * 0.14) * 0.12;
    const camZ =
      Math.cos(orbitYaw) * radius -
      Math.abs(scrollVel) * 0.2;
    const camY =
      floorY +
      1.35 +
      pointer.y * 0.42 +
      Math.cos(t * 0.12) * 0.06;

    camera.position.x = MathUtils.lerp(camera.position.x, camX, 1 - Math.exp(-dt * 6));
    camera.position.y = camY;
    camera.position.z = MathUtils.lerp(camera.position.z, camZ, 1 - Math.exp(-dt * 6));

    const targetFov = 37 + Math.min(7, Math.abs(scrollVel) * 2.8);
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-dt * 6));
      camera.updateProjectionMatrix();
    }

    lookAtVec.current.set(0, floorY + 0.05 - scrollVel * 0.32, 0);
    camera.lookAt(lookAtVec.current);

    const s = MathUtils.clamp(smoothScroll.current, 0, 2);
    if (s <= 1) {
      liveBg.copy(bgColors[0]).lerp(bgColors[1], s);
    } else {
      liveBg.copy(bgColors[1]).lerp(bgColors[2], s - 1);
    }
    if (scene.background) scene.background.copy(liveBg);
    if (scene.fog) scene.fog.color.copy(liveBg);
  });

  return null;
}

function TourBeacons() {
  const phase = useGlass((s) => s.phase);
  const activeTab = useGlass((s) => s.activeTab);
  const tourIndex = useGlass((s) => s.tourIndex);
  const ringRef = useRef();

  useFrame((_, delta) => {
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.9;
  });

  if (phase !== 'tour' || activeTab !== 0) return null;

  return (
    <group>
      {TOUR_STOPS.map((stop, idx) => {
        if (idx === 0) return null;
        const active = tourIndex === idx;
        return (
          <group key={stop.id} position={stop.beaconPos}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} ref={active ? ringRef : null}>
              <ringGeometry args={[0.42, 0.45, 48]} />
              <meshBasicMaterial
                color="#475569"
                transparent
                opacity={active ? 0.65 : 0.22}
              />
            </mesh>
            <mesh position={[0, 0.16, 0]}>
              <octahedronGeometry args={[0.24, 0]} />
              <meshPhysicalMaterial
                color="#f8fafc"
                transmission={0.85}
                roughness={0.15}
                ior={1.45}
                thickness={1.2}
                envMapIntensity={1.2}
              />
            </mesh>
            <Html
              position={[0, -0.38, 0]}
              center
              distanceFactor={10}
              zIndexRange={[8, 0]}
              style={{ pointerEvents: 'none' }}
            >
              <div
                className={`glass whitespace-nowrap rounded-full px-3 py-1 font-mono text-[10.5px] tracking-wider text-slate-700 transition ${
                  active ? 'scale-105 text-slate-950' : 'opacity-70'
                }`}
              >
                {stop.title}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export default function Scene({ eventSource }) {
  return (
    <Canvas
      eventSource={eventSource}
      eventPrefix="client"
      dpr={[1, 2]}
      camera={{ position: [0, 1.15, 9.3], fov: 37, near: 0.1, far: 90 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={[TABS[0].bg]} />
      {/* Dense Exponential Fog matching the ice-gray background so grid & depth dissolve naturally */}
      <fogExp2 attach="fog" args={[TABS[0].bg, 0.044]} />

      <ambientLight intensity={0.75} color="#f8fafc" />
      <directionalLight position={[-4, 8, 5]} intensity={1.15} color="#ffffff" />
      <directionalLight position={[5, 4, -4]} intensity={0.6} color="#cbd5e1" />

      <StudioEnvironment />
      <VerticalCameraRig />

      {/* TOW — Studio Frosted Glass & Matte Ceramic 3D Sculptural Agent */}
      <AiAgent />

      {/* Floor 01 (Y=0): Neural Arena */}
      <TourBeacons />
      <TokenField />
      <AttentionWeb />
      <HoloStage />

      {/* Ultra-subtle slate-gray architectural grid (#94A3B8 blended delicately into fog) */}
      <Grid
        position={[0, -2.05, 0]}
        infiniteGrid
        cellSize={0.8}
        cellThickness={0.35}
        cellColor="#d5dde6"
        sectionSize={3.2}
        sectionThickness={0.55}
        sectionColor="#94a3b8"
        fadeDistance={24}
        fadeStrength={2.2}
        followCamera={false}
      />
      <ContactShadows position={[0, -2.04, 0]} opacity={0.18} scale={14} blur={3.2} far={5} color="#64748b" />

      {/* Continuous Vertical Shaft + Floor 02 (Gallery) + Floor 03 (Core Inspector) */}
      <VerticalWorld />

      {/* Subtle fine silver atmospheric dust across the 3 chambers */}
      <Sparkles
        count={65}
        position={[0, -15, 0]}
        scale={[14, 38, 12]}
        size={1.2}
        speed={0.2}
        opacity={0.38}
        color="#94a3b8"
      />
    </Canvas>
  );
}
