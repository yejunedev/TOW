import { useEffect, useRef, useState } from 'react';
import Scene from './three/Scene';
import { BottomDock, TopBar, VerticalTabRail } from './ui/Hud';
import { TABS, TOUR_STOPS, useGlass } from './store';

const INITIAL_PROMPT = 'Transformer 어텐션 메커니즘 설명해 줘';

export default function App() {
  const root = useRef(null);
  const [dragging, setDragging] = useState(false);

  const run = useGlass((s) => s.run);
  const activeTab = useGlass((s) => s.activeTab);
  const phase = useGlass((s) => s.phase);
  const splitIndex = useGlass((s) => s.splitIndex);
  const attendIndex = useGlass((s) => s.attendIndex);
  const genIndex = useGlass((s) => s.genIndex);
  const tourIndex = useGlass((s) => s.tourIndex);
  const submit = useGlass((s) => s.submit);
  const next = useGlass((s) => s.next);
  const nextTourStop = useGlass((s) => s.nextTourStop);

  useEffect(() => {
    submit(INITIAL_PROMPT);
  }, [submit]);

  // Automatic progression on Floor 01
  useEffect(() => {
    if (activeTab !== 0) return;
    if (phase === 'tour') {
      if (tourIndex < TOUR_STOPS.length - 1) {
        const id = setTimeout(() => nextTourStop(), 4200);
        return () => clearTimeout(id);
      }
      return;
    }

    if (!run || phase === 'done' || phase === 'idle') return;
    const delay =
      phase === 'tokenize'
        ? 380
        : phase === 'embed'
        ? 1200
        : phase === 'attend'
        ? 450
        : 110;
    const id = setTimeout(() => next(), delay);
    return () => clearTimeout(id);
  }, [activeTab, run, phase, splitIndex, attendIndex, genIndex, tourIndex, next, nextTourStop]);

  // Capture-phase Vertical & Horizontal Drag + Wheel + Arrow Keys
  useEffect(() => {
    let pointerActive = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let startScroll = 0;
    let startTab = 0;
    let snapTimer = null;
    let wheelAccum = 0;

    const isInteractiveControl = (target) =>
      target instanceof Element &&
      Boolean(target.closest('button, input, textarea, a, select, label'));

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (isInteractiveControl(e.target)) return;
      pointerActive = true;
      moved = false;
      startX = lastX = e.clientX;
      startY = e.clientY;
      const state = useGlass.getState();
      startScroll = state.targetScroll;
      startTab = state.activeTab;
      clearTimeout(snapTimer);
    };

    const onPointerMove = (e) => {
      if (!pointerActive) return;
      const dx = e.clientX - lastX;
      const totalDx = e.clientX - startX;
      const totalDy = e.clientY - startY;

      if (!moved && (Math.abs(totalDy) > 5 || Math.abs(totalDx) > 5)) {
        moved = true;
        setDragging(true);
      }

      if (moved) {
        // Horizontal movement always smoothly orbits the 3D scene / spins TOW
        if (Math.abs(dx) > 0) {
          useGlass.getState().addYawOffset(dx * 0.009);
        }
        // Vertical movement always smoothly glides through the 3D vertical layers (0 -> 1 -> 2)
        if (Math.abs(totalDy) > 6) {
          const nextScroll = startScroll - totalDy / 200;
          useGlass.getState().setTargetScroll(nextScroll);
        }
      }

      lastX = e.clientX;
    };

    const onPointerUp = (e) => {
      if (!pointerActive) return;
      const totalDy = e.clientY - startY;
      pointerActive = false;
      setDragging(false);

      if (moved) {
        const { targetScroll, setTab } = useGlass.getState();
        if (Math.abs(totalDy) > 35 && Math.abs(targetScroll - startTab) < 1.35) {
          const step = totalDy < 0 ? 1 : -1;
          setTab(Math.max(0, Math.min(TABS.length - 1, startTab + step)));
        } else {
          setTab(Math.max(0, Math.min(TABS.length - 1, Math.round(targetScroll))));
        }
      }
      moved = false;
    };

    const onWheel = (e) => {
      if (isInteractiveControl(e.target)) return;
      e.preventDefault();
      const { targetScroll, setTargetScroll, setTab } = useGlass.getState();
      wheelAccum += e.deltaY;
      setTargetScroll(targetScroll + e.deltaY * 0.0024);

      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        const cur = useGlass.getState().targetScroll;
        const bias = Math.abs(wheelAccum) > 35 ? (wheelAccum > 0 ? 0.3 : -0.3) : 0;
        setTab(Math.max(0, Math.min(TABS.length - 1, Math.round(cur + bias))));
        wheelAccum = 0;
      }, 130);
    };

    const onKeyDown = (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      const { activeTab: cur, setTab } = useGlass.getState();
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        setTab(Math.min(TABS.length - 1, cur + 1));
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        setTab(Math.max(0, cur - 1));
      }
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointermove', onPointerMove, true);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerUp, true);
    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(snapTimer);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerUp, true);
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div
      ref={root}
      onDragStart={(e) => e.preventDefault()}
      className={`relative h-dvh w-full select-none overflow-hidden bg-mist-100 font-sans touch-none ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <Scene eventSource={root} />

      {/* Subtle glacial silver vignette + fine grain */}
      <div className="atmosphere pointer-events-none absolute inset-0 z-10" />
      <div className="grain pointer-events-none absolute inset-0 z-10" />

      {/* Spatial HUD + Right-side igloo.inc 3-Tab Vertical Elevator Rail */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <TopBar />
        <VerticalTabRail />
        <BottomDock />
      </div>
    </div>
  );
}
