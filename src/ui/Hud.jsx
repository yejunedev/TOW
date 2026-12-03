import { useEffect, useRef, useState } from 'react';
import { CATS } from '../sim/categories';
import { AURA_PRESETS, GALLERY_EXHIBITS, STAGES, TABS, TOUR_STOPS, useGlass } from '../store';

const STAGE_STEPS = [
  { key: 'tokenize', label: '01. 토큰 분해' },
  { key: 'embed', label: '02. 벡터 배치' },
  { key: 'attend', label: '03. 어텐션 연결' },
  { key: 'generate', label: '04. 확률 예측' },
];

const SAMPLE_PROMPTS = [
  '내 GitHub 최근 커밋 구조 분석해 줘',
  'Transformer 어텐션 메커니즘 설명해 줘',
  '로컬 프로젝트 폴더 구조 요약해 줘',
];

function ChevronIcon({ dir = 'up', className = 'size-3.5' }) {
  const rotate =
    dir === 'down'
      ? 'rotate-180'
      : dir === 'right'
      ? 'rotate-90'
      : dir === 'left'
      ? '-rotate-90'
      : '';
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} ${rotate}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
    >
      <path d="M6 15l6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Right-side igloo.inc Vertical 3-Tab Spatial Rail                    */
/* ------------------------------------------------------------------ */
export function VerticalTabRail() {
  const activeTab = useGlass((s) => s.activeTab);
  const targetScroll = useGlass((s) => s.targetScroll);
  const setTab = useGlass((s) => s.setTab);

  const progressPct = (targetScroll / (TABS.length - 1)) * 100;

  return (
    <nav
      data-ui-interactive="true"
      aria-label="3D 공간 레이어 이동"
      className="pointer-events-auto absolute right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col items-end gap-2 sm:right-6"
    >
      <div className="glass-soft mb-1 rounded-full px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">
        SCROLL / DRAG
      </div>

      <div className="relative flex flex-col gap-2 pr-4">
        <div className="absolute bottom-3 right-1 top-3 w-px bg-slate-400/35">
          <div
            className="w-full bg-slate-700 transition-all duration-300"
            style={{ height: `${Math.max(12, progressPct)}%` }}
          />
        </div>

        {TABS.map((tab) => {
          const isCurrent = activeTab === tab.index;
          return (
            <button
              key={tab.id}
              onClick={() => setTab(tab.index)}
              className={`group flex items-center gap-2.5 rounded-2xl border px-3 py-2 text-right transition-all duration-300 ${
                isCurrent
                  ? 'border-white/60 bg-white/40 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]'
                  : 'border-white/30 bg-white/15 backdrop-blur-lg hover:bg-white/30'
              }`}
            >
              <div className="flex flex-col items-end">
                <span className="font-mono text-[9px] tracking-[0.2em] text-slate-400">
                  {tab.num}
                </span>
                <span
                  className={`text-[12px] tracking-tight ${
                    isCurrent ? 'font-semibold text-slate-900' : 'font-medium text-slate-600'
                  }`}
                >
                  {tab.name}
                </span>
              </div>
              <span
                className={`size-1.5 shrink-0 rounded-full transition-all duration-300 ${
                  isCurrent ? 'scale-125 bg-slate-900' : 'bg-slate-400/70'
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-1 flex items-center gap-1.5 pr-1">
        <button
          onClick={() => setTab(activeTab - 1)}
          disabled={activeTab === 0}
          aria-label="이전 레이어"
          className="glass grid size-7 place-items-center rounded-full text-slate-600 transition hover:bg-white/45 hover:text-slate-900 disabled:opacity-30"
        >
          <ChevronIcon dir="up" />
        </button>
        <button
          onClick={() => setTab(activeTab + 1)}
          disabled={activeTab === TABS.length - 1}
          aria-label="다음 레이어"
          className="glass grid size-7 place-items-center rounded-full text-slate-600 transition hover:bg-white/45 hover:text-slate-900 disabled:opacity-30"
        >
          <ChevronIcon dir="down" />
        </button>
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Top Bar: Ultra-transparent Frosted Glass HUD                        */
/* ------------------------------------------------------------------ */
export function TopBar() {
  const aiProfile = useGlass((s) => s.aiProfile);
  const setAiProfile = useGlass((s) => s.setAiProfile);
  const apiKey = useGlass((s) => s.apiKey);
  const setApiKey = useGlass((s) => s.setApiKey);
  const verifyAndApplyApiKey = useGlass((s) => s.verifyAndApplyApiKey);
  const llmStatus = useGlass((s) => s.llmStatus);
  const llmError = useGlass((s) => s.llmError);
  const activeModel = useGlass((s) => s.activeModel);
  const activeProvider = useGlass((s) => s.activeProvider);
  const activeTab = useGlass((s) => s.activeTab);
  const setTab = useGlass((s) => s.setTab);
  const phase = useGlass((s) => s.phase);
  const splitIndex = useGlass((s) => s.splitIndex);
  const run = useGlass((s) => s.run);
  const setPhase = useGlass((s) => s.setPhase);
  const startTour = useGlass((s) => s.startTour);
  const editOpen = useGlass((s) => s.settingsOpen);
  const toggleSettings = useGlass((s) => s.toggleSettings);

  const activeIdx = phase === 'done' ? 3 : STAGES.indexOf(phase);
  const tokenCount = run
    ? phase === 'tokenize'
      ? Math.max(0, splitIndex + 1)
      : run.tokens.length
    : 0;
  const curTab = TABS[activeTab] || TABS[0];

  return (
    <header
      data-ui-interactive="true"
      className="pointer-events-none absolute inset-x-0 top-5 z-30 flex flex-col items-center px-4"
    >
      <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-full border border-white/40 bg-white/25 px-4 py-2 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
        {/* TOW Brand Wordmark + Wide-tracked Technical Sub-label */}
        <button
          onClick={toggleSettings}
          className="flex items-center gap-2.5 rounded-full px-1.5 py-0.5 text-left transition hover:opacity-80"
        >
          <span
            className={`size-2 rounded-full ${
              llmStatus === 'live' ? 'bg-emerald-600' : 'bg-slate-800'
            }`}
          />
          <span className="text-[13.5px] font-semibold tracking-[0.14em] text-slate-900">
            {aiProfile.name}
          </span>
          <span className="hidden font-mono text-[10px] uppercase tracking-widest text-slate-500 sm:inline">
            {llmStatus === 'live'
              ? `${(activeProvider || 'AI').toUpperCase()} LIVE`
              : 'NEURAL TOKEN VISUALIZER'}
          </span>
        </button>

        <span className="h-4 w-px bg-slate-900/10" />

        {/* Floor 01 Stage Controls */}
        {activeTab === 0 && (
          <>
            <div className="flex flex-wrap items-center gap-1">
              {STAGE_STEPS.map((st, idx) => {
                const isCurrent = phase !== 'tour' && activeIdx === idx;
                return (
                  <button
                    key={st.key}
                    onClick={() => setPhase(st.key)}
                    disabled={!run}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] tracking-tight transition ${
                      isCurrent
                        ? 'bg-slate-900/85 font-medium text-white'
                        : 'text-slate-600 hover:bg-white/40 hover:text-slate-900'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            <span className="hidden h-4 w-px bg-slate-900/10 lg:block" />

            <button
              onClick={startTour}
              className={`hidden rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest transition lg:inline-block ${
                phase === 'tour'
                  ? 'bg-slate-900/85 text-white'
                  : 'text-slate-500 hover:bg-white/40 hover:text-slate-900'
              }`}
            >
              GUIDE
            </button>

            {phase !== 'tour' && (
              <span className="hidden font-mono text-[10px] tracking-widest text-slate-500 xl:inline-block">
                TOKENS {String(tokenCount).padStart(2, '0')}
              </span>
            )}
          </>
        )}

        {/* Floor 02 Header */}
        {activeTab === 1 && (
          <div className="flex items-center gap-3 px-1">
            <span className="font-mono text-[10.5px] uppercase tracking-widest text-slate-700">
              {curTab.num} · {curTab.sub}
            </span>
            <button
              onClick={() => setTab(0)}
              className="rounded-full border border-slate-900/15 px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-slate-700 transition hover:bg-white/40"
            >
              ARENA
            </button>
          </div>
        )}

        {/* Floor 03 Header */}
        {activeTab === 2 && (
          <div className="flex items-center gap-3 px-1">
            <span className="font-mono text-[10.5px] uppercase tracking-widest text-slate-700">
              {curTab.num} · {curTab.sub}
            </span>
            <button
              onClick={() => setTab(0)}
              className="rounded-full border border-slate-900/15 px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-slate-700 transition hover:bg-white/40"
            >
              ARENA
            </button>
          </div>
        )}
      </div>

      {/* Restrained Technical Guidance Caption */}
      <p className="mt-2 font-mono text-[10.5px] tracking-wide text-slate-500">
        {activeTab === 0 && '드래그하여 시점 회전 · 토큰 노드를 선택해 어텐션 가중치 확인'}
        {activeTab === 1 && '토폴로지 모듈을 선택해 구조 상세 확인 · 수직 드래그로 레이어 전환'}
        {activeTab === 2 && '좌우 드래그하여 코어 360도 회전 · 하단에서 광학 재질 및 궤도 제어'}
      </p>

      {/* Inline Settings & Gemini API Connection Popover */}
      {editOpen && (
        <div className="pointer-events-auto mt-2.5 flex flex-col gap-2 rounded-2xl border border-white/40 bg-white/30 px-4 py-3 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyAndApplyApiKey();
            }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                AI NAME
              </span>
              <input
                value={aiProfile.name}
                onChange={(e) => setAiProfile({ name: e.target.value })}
                placeholder="TOW"
                className="w-20 select-text rounded-lg border border-white/50 bg-white/35 px-2 py-1 font-mono text-[12px] font-medium text-slate-900 outline-none focus:bg-white/55"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                API KEY
              </span>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Groq(gsk_) / OpenRouter(sk-or-) / Gemini"
                className="w-60 select-text rounded-lg border border-white/50 bg-white/35 px-2.5 py-1 font-mono text-[11px] text-slate-900 outline-none focus:bg-white/55"
              />
              <button
                type="submit"
                disabled={llmStatus === 'loading'}
                className="rounded-lg bg-slate-900/85 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-white transition hover:bg-slate-950 disabled:opacity-40"
              >
                {llmStatus === 'loading' ? 'VERIFYING...' : '연결 및 적용'}
              </button>
            </div>
          </form>

          {(llmError || llmStatus === 'live') && (
            <p className="font-mono text-[10.5px] text-slate-700">
              {llmStatus === 'live'
                ? `CONNECTED · ${(activeProvider || '').toUpperCase()} (${activeModel || 'live'}) 실시간 연결 완료`
                : `API ERROR · ${llmError}`}
            </p>
          )}
        </div>
      )}
    </header>
  );
}

function SmoothReplyText({ fullText }) {
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    setCharCount(0);
    if (!fullText) return;
    const id = setInterval(() => {
      setCharCount((c) => {
        if (c >= fullText.length) {
          clearInterval(id);
          return fullText.length;
        }
        return c + 1;
      });
    }, 18);
    return () => clearInterval(id);
  }, [fullText]);

  const shown = fullText.slice(0, charCount);
  const typing = charCount < fullText.length;

  return (
    <span>
      {shown}
      {typing && (
        <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-slate-700 align-middle" />
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Bottom Dock: Ultra-transparent Frosted Glass HUD per 3D Layer       */
/* ------------------------------------------------------------------ */
export function BottomDock() {
  const activeTab = useGlass((s) => s.activeTab);
  const aiProfile = useGlass((s) => s.aiProfile);
  const setAiProfile = useGlass((s) => s.setAiProfile);
  const apiKey = useGlass((s) => s.apiKey);
  const setApiKey = useGlass((s) => s.setApiKey);
  const galleryIndex = useGlass((s) => s.galleryIndex);
  const setGalleryIndex = useGlass((s) => s.setGalleryIndex);
  const studio = useGlass((s) => s.studio);
  const setStudio = useGlass((s) => s.setStudio);
  const triggerTrick = useGlass((s) => s.triggerTrick);

  const run = useGlass((s) => s.run);
  const runId = useGlass((s) => s.runId);
  const llmStatus = useGlass((s) => s.llmStatus);
  const llmError = useGlass((s) => s.llmError);
  const activeModel = useGlass((s) => s.activeModel);
  const activeProvider = useGlass((s) => s.activeProvider);
  const verifyAndApplyApiKey = useGlass((s) => s.verifyAndApplyApiKey);
  const setSettingsOpen = useGlass((s) => s.setSettingsOpen);
  const phase = useGlass((s) => s.phase);
  const tourIndex = useGlass((s) => s.tourIndex);
  const selectedToken = useGlass((s) => s.selectedToken);
  const selectToken = useGlass((s) => s.selectToken);
  const selectedCandidate = useGlass((s) => s.selectedCandidate);
  const setSelectedCandidate = useGlass((s) => s.setSelectedCandidate);
  const nextTourStop = useGlass((s) => s.nextTourStop);
  const submit = useGlass((s) => s.submit);
  const replay = useGlass((s) => s.replay);

  const [value, setValue] = useState('');
  const [replyCollapsed, setReplyCollapsed] = useState(false);
  const inputRef = useRef(null);

  // Auto-open the reply card whenever a new run starts
  useEffect(() => {
    setReplyCollapsed(false);
  }, [runId]);

  const aiName = aiProfile.name;
  const fullReply = run ? run.response.map((t) => t.text).join(' ') : '';
  const tourStop = TOUR_STOPS[tourIndex] || TOUR_STOPS[0];
  const inspectedTok =
    run && selectedToken !== null ? run.tokens[selectedToken] : null;

  const linkedWords =
    run && selectedToken !== null
      ? run.attention
          .filter((e) => e.a === selectedToken || e.b === selectedToken)
          .map((e) => {
            const otherIdx = e.a === selectedToken ? e.b : e.a;
            return { word: run.tokens[otherIdx]?.display, w: e.w };
          })
      : [];

  const handleSend = (text) => {
    const p = text.trim();
    if (!p) return;
    submit(p);
    setValue('');
  };

  /* -------------------- TAB 02: TOPOLOGY GALLERY DOCK -------------------- */
  if (activeTab === 1) {
    const ex = GALLERY_EXHIBITS[galleryIndex] || GALLERY_EXHIBITS[0];
    return (
      <div
        data-ui-interactive="true"
        className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2.5 px-4"
      >
        <div className="pointer-events-auto flex flex-wrap justify-center gap-2">
          {GALLERY_EXHIBITS.map((item, idx) => (
            <button
              key={item.id}
              onClick={() => setGalleryIndex(idx)}
              className={`rounded-full border px-4 py-1.5 text-[12px] transition backdrop-blur-xl ${
                galleryIndex === idx
                  ? 'border-slate-800/30 bg-slate-900/85 font-medium text-white'
                  : 'border-white/40 bg-white/25 text-slate-700 hover:bg-white/45'
              }`}
            >
              <span className="mr-2 font-mono text-[10px] opacity-70">{item.code}</span>
              <span>{item.title}</span>
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex w-full max-w-[640px] flex-col gap-3 rounded-2xl border border-white/40 bg-white/25 px-5 py-4 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[10px] tracking-widest text-slate-500">
                {ex.badge}
              </span>
            </div>
            <h3 className="mt-0.5 text-[14px] font-semibold text-slate-900">{ex.title}</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{ex.desc}</p>
          </div>
          <button
            onClick={() => submit(ex.prompt)}
            className="shrink-0 rounded-full bg-slate-900/85 px-4 py-2 font-mono text-[11px] tracking-wider text-white transition hover:bg-slate-900"
          >
            시뮬레이션 실행
          </button>
        </div>
      </div>
    );
  }

  /* -------------------- TAB 03: CORE INSPECTOR DOCK -------------------- */
  if (activeTab === 2) {
    return (
      <div
        data-ui-interactive="true"
        className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2.5 px-4"
      >
        <div className="pointer-events-auto flex w-full max-w-[680px] flex-col gap-3 rounded-3xl border border-white/40 bg-white/25 px-5 py-4 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
              OPTICAL MATERIAL
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {AURA_PRESETS.map((preset) => {
                const active = studio.aura === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setStudio({ aura: preset.id })}
                    className={`flex items-center gap-2 rounded-full border px-3 py-1 text-[11.5px] transition ${
                      active
                        ? 'border-slate-900/30 bg-slate-900/85 font-medium text-white'
                        : 'border-white/45 bg-white/30 text-slate-700 hover:bg-white/50'
                    }`}
                  >
                    <span
                      className="size-3 rounded-full border border-slate-400/40"
                      style={{ background: preset.swatch }}
                    />
                    <span>{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setStudio({ showOrbits: !studio.showOrbits })}
                className={`rounded-full border px-3 py-1 font-mono text-[10.5px] tracking-wider transition ${
                  studio.showOrbits
                    ? 'border-slate-900/20 bg-slate-900/85 text-white'
                    : 'border-white/40 bg-white/25 text-slate-600 hover:bg-white/45'
                }`}
              >
                ORBIT {studio.showOrbits ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={() => setStudio({ turbo: !studio.turbo })}
                className={`rounded-full border px-3 py-1 font-mono text-[10.5px] tracking-wider transition ${
                  studio.turbo
                    ? 'border-slate-900/20 bg-slate-900/85 text-white'
                    : 'border-white/40 bg-white/25 text-slate-600 hover:bg-white/45'
                }`}
              >
                OVERDRIVE {studio.turbo ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={triggerTrick}
                className="rounded-full border border-white/45 bg-white/30 px-3 py-1 font-mono text-[10.5px] tracking-wider text-slate-700 transition hover:bg-white/50"
              >
                AXIS ROTATE
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                verifyAndApplyApiKey();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                value={aiProfile.name}
                onChange={(e) => setAiProfile({ name: e.target.value })}
                placeholder="TOW"
                className="w-16 rounded-lg border border-white/50 bg-white/35 px-2 py-1 font-mono text-[11px] font-medium text-slate-900 outline-none"
              />
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Groq / OpenRouter Key"
                className="w-36 select-text rounded-lg border border-white/50 bg-white/35 px-2 py-1 font-mono text-[11px] text-slate-900 outline-none"
              />
              <button
                type="submit"
                disabled={llmStatus === 'loading'}
                className="rounded-lg bg-slate-900/85 px-2.5 py-1 font-mono text-[10px] tracking-wider text-white transition hover:bg-slate-950 disabled:opacity-40"
              >
                {llmStatus === 'loading' ? '...' : '적용'}
              </button>
            </form>
          </div>
          {(llmError || llmStatus === 'live') && (
            <p className="border-t border-slate-900/10 pt-2 font-mono text-[10.5px] text-slate-700">
              {llmStatus === 'live'
                ? `CONNECTED · ${activeModel || 'gemini'} 실시간 연결 완료`
                : `API ERROR · ${llmError}`}
            </p>
          )}
        </div>
      </div>
    );
  }

  /* -------------------- TAB 01: NEURAL ARENA DOCK -------------------- */
  return (
    <div
      data-ui-interactive="true"
      className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2.5 px-4"
    >
      {/* Token Attention Weight Inspector Card */}
      {inspectedTok && (
        <div className="pointer-events-auto flex w-full max-w-[640px] items-center justify-between gap-4 rounded-2xl border border-white/50 bg-white/30 px-4 py-3 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-900/85 px-2.5 py-0.5 font-mono text-[10.5px] tracking-wider text-white">
                TOKEN · {inspectedTok.display}
              </span>
              <span className="font-mono text-[10.5px] text-slate-500">
                ID #{inspectedTok.tid} · {CATS[inspectedTok.cat]?.label} · [{inspectedTok.pos.join(', ')}]
              </span>
            </div>
            <p className="mt-1.5 text-[12.5px] text-slate-700">
              {linkedWords.length > 0 ? (
                <>
                  주요 어텐션 연결 경로:{' '}
                  {linkedWords.map((lw, i) => (
                    <span key={i} className="mx-1 font-mono text-[11.5px] font-semibold text-slate-900">
                      {lw.word} ({(lw.w * 100).toFixed(0)}%)
                    </span>
                  ))}
                </>
              ) : (
                '구문 연결을 보조하는 기능 형태소 노드로 분석됩니다.'
              )}
            </p>
          </div>
          <button
            onClick={() => selectToken(null)}
            className="shrink-0 rounded-full border border-slate-900/15 px-3 py-1 font-mono text-[10px] tracking-wider text-slate-700 transition hover:bg-white/45"
          >
            CLOSE
          </button>
        </div>
      )}

      {/* Architectural Guide Card */}
      {phase === 'tour' && (
        <div className="pointer-events-auto w-full max-w-[620px] rounded-2xl border border-white/40 bg-white/25 px-5 py-4 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold tracking-widest text-slate-800">
              {tourStop.title}
            </span>
            <span className="font-mono text-[10px] tracking-widest text-slate-500">
              0{tourIndex + 1} / 0{TOUR_STOPS.length}
            </span>
          </div>
          <p className="text-[13.5px] leading-relaxed text-slate-700">
            <SmoothReplyText key={tourStop.id} fullText={tourStop.speech} />
          </p>
          <div className="mt-3 flex justify-end">
            <button
              onClick={nextTourStop}
              className="rounded-full bg-slate-900/85 px-4 py-1.5 font-mono text-[11px] tracking-wider text-white transition hover:bg-slate-900"
            >
              {tourIndex < TOUR_STOPS.length - 1 ? 'NEXT STEP' : 'START SIMULATION'}
            </button>
          </div>
        </div>
      )}

      {/* Slim, Unobtrusive Architect Reply + Inline Candidate Selector (never blocks the 3D graph!) */}
      {run && !inspectedTok && (phase === 'generate' || phase === 'done') && (() => {
        const decision = run.decision;
        const cands = decision?.candidates || [];
        const focusedCand = cands[selectedCandidate] || cands[0];

        if (replyCollapsed) {
          return (
            <button
              onClick={() => setReplyCollapsed(false)}
              className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/40 bg-white/25 px-4 py-1.5 font-mono text-[10.5px] tracking-wider text-slate-700 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)] transition hover:bg-white/45"
            >
              <span>SHOW ANALYSIS · {focusedCand ? `${focusedCand.rank} (${focusedCand.prob}%)` : 'TOW'}</span>
            </button>
          );
        }

        return (
          <div className="pointer-events-auto w-full max-w-[650px] rounded-2xl border border-white/40 bg-white/25 px-4 py-2.5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
            {/* Single compact header bar: TOW + Inline 01/02/03 probability pills + Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-800">
                  {aiName.split(' ')[0]}
                </span>
                <span className="rounded-full border border-slate-900/10 bg-white/30 px-2 py-0.2 font-mono text-[8.5px] uppercase tracking-widest text-slate-600">
                  {llmStatus === 'live'
                    ? `${(activeProvider || 'AI').toUpperCase()} LIVE`
                    : llmStatus === 'loading'
                    ? 'SYNCING AI'
                    : llmStatus === 'error'
                    ? 'API ERROR'
                    : 'LOCAL'}
                </span>

                {cands.length > 0 && <span className="mx-0.5 h-3 w-px bg-slate-900/15" />}

                {cands.map((c, idx) => {
                  const isActive = selectedCandidate === idx;
                  return (
                    <button
                      key={c.rank}
                      onClick={() => setSelectedCandidate(idx)}
                      className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] transition ${
                        isActive
                          ? 'bg-slate-900/85 font-medium text-white'
                          : 'border border-white/40 bg-white/20 text-slate-600 hover:bg-white/45'
                      }`}
                    >
                      {c.rank} {c.prob}%
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                {!run.matched && !apiKey && (
                  <button
                    onClick={() => setSettingsOpen(true)}
                    className="rounded-full bg-slate-900/85 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white transition hover:bg-slate-950"
                  >
                    API KEY
                  </button>
                )}
                <button
                  onClick={replay}
                  className="rounded-full border border-slate-900/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-600 transition hover:bg-white/45 hover:text-slate-900"
                >
                  REPLAY
                </button>
                <button
                  onClick={() => setReplyCollapsed(true)}
                  className="rounded-full border border-slate-900/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-600 transition hover:bg-white/45 hover:text-slate-900"
                >
                  HIDE
                </button>
              </div>
            </div>

            {/* Single concise rationale line for the clicked 3D pillar */}
            {focusedCand && (
              <p className="mt-1.5 border-t border-slate-900/10 pt-1.5 text-[11.5px] leading-snug text-slate-600">
                <span className="mr-1.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-slate-800">
                  RATIONALE {focusedCand.rank}
                </span>
                {focusedCand.selected
                  ? decision.summaryReason
                  : `${focusedCand.label} (${focusedCand.prob}%): ${focusedCand.reason}`}
              </p>
            )}

            {/* Show exact Gemini API error reason if connection failed */}
            {llmStatus === 'error' && llmError && (
              <p className="mt-1.5 border-t border-slate-900/10 pt-1 font-mono text-[10.5px] text-slate-700">
                API ERROR: {llmError}
              </p>
            )}

            {/* Actual Full Answer Text */}
            <p className="mt-1.5 border-t border-slate-900/10 pt-1.5 text-[13px] leading-relaxed text-slate-900">
              <SmoothReplyText key={`${runId}-${fullReply}`} fullText={fullReply} />
            </p>
          </div>
        );
      })()}

      {/* Show 3 Sample Prompt Chips only when the reply card is not open (keeps vertical footprint minimal!) */}
      {(!run || replyCollapsed || (phase !== 'generate' && phase !== 'done')) && (
        <div className="pointer-events-auto flex flex-wrap justify-center gap-2">
          {SAMPLE_PROMPTS.map((text) => (
            <button
              key={text}
              onClick={() => handleSend(text)}
              className="rounded-full border border-white/40 bg-white/20 px-3.5 py-1.5 text-[11.5px] font-medium text-slate-700 backdrop-blur-lg transition hover:bg-white/45 hover:text-slate-950"
            >
              {text}
            </button>
          ))}
        </div>
      )}

      {/* Ultra-Transparent Frosted Glass Prompt Input Pill */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(value);
        }}
        className="pointer-events-auto flex w-full max-w-[640px] items-center gap-3 rounded-full border border-white/40 bg-white/25 py-1.5 pl-5 pr-1.5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)] transition focus-within:border-white/70 focus-within:bg-white/35"
      >
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="분석할 프롬프트 또는 아키텍처 질의를 입력하세요"
          aria-label="프롬프트 입력"
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-slate-900 outline-none placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={!value.trim()}
          aria-label="실행"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-900/85 text-white transition hover:bg-slate-950 disabled:opacity-35"
        >
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </form>
    </div>
  );
}
