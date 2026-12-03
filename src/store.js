import { create } from 'zustand';
import { simulate } from './sim/simulate';

export const STAGES = ['tokenize', 'embed', 'attend', 'generate', 'done'];

/* ------------------------------------------------------------------ */
/* Gemini Live API helper with automatic model fallback & error detail */
/* ------------------------------------------------------------------ */
const FALLBACK_GEMINI_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash',
  'gemma-3-27b-it',
];

function sanitizeApiKey(raw) {
  return String(raw || '')
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();
}

function scoreModelForFreeTier(name) {
  const n = name.toLowerCase();
  // Exclude non-text / specialized models
  if (/embed|imagen|veo|tts|audio|image|robotics|computer-use|live|aqa|bisheng|learnlm/.test(n)) {
    return -1;
  }
  let score = 0;
  // Prefer newer numeric version (e.g. 3.8 > 3.0 > 2.5 > 2.0)
  const ver = n.match(/gemini-(\d+(?:\.\d+)?)/);
  if (ver) score += parseFloat(ver[1]) * 100;
  if (n.includes('flash-lite')) score += 65;
  else if (n.includes('flash')) score += 55;
  else if (n.startsWith('gemma-3')) score += 45;
  else if (n.includes('gemma')) score += 30;
  else if (n.includes('pro')) score += 10;
  if (n.includes('latest')) score += 15;
  if (n.includes('exp') || n.includes('preview')) score -= 12;
  if (n.includes('thinking')) score -= 20;
  return score;
}

async function discoverGeminiModels(apiKey) {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `HTTP ${res.status}`;
      return { ok: false, error: msg, status: res.status, models: [] };
    }
    const ranked = (data?.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m) => m.name.replace(/^models\//, ''))
      .map((name) => ({ name, score: scoreModelForFreeTier(name) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.name);

    return { ok: true, models: ranked };
  } catch (err) {
    return { ok: false, error: err?.message || '네트워크 연결 오류', models: [] };
  }
}

async function callSingleGeminiModel(apiKey, model, promptText) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
      }),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: data?.error?.message || `HTTP ${res.status}`,
    };
  }
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) return { ok: false, status: 200, error: '모델 응답이 비어 있습니다.' };
  return { ok: true, text, model };
}

async function requestGemini(rawKey, promptText, preferredModel = '') {
  const apiKey = sanitizeApiKey(rawKey);
  if (!apiKey) return { ok: false, error: 'API 키가 비어 있습니다.' };

  // 1. If we already know a working model for this key, try it first!
  if (preferredModel) {
    try {
      const fast = await callSingleGeminiModel(apiKey, preferredModel, promptText);
      if (fast.ok) return fast;
    } catch {
      // fall through to live discovery
    }
  }

  // 2. Discover live active models for this exact API key first (handles 2026 model changes!)
  const disc = await discoverGeminiModels(apiKey);
  if (!disc.ok && /api key not valid|invalid/i.test(disc.error || '')) {
    return { ok: false, error: disc.error };
  }

  const unique = [];
  for (const m of [...(disc.models || []), ...FALLBACK_GEMINI_MODELS]) {
    if (m && m !== preferredModel && !unique.includes(m)) unique.push(m);
  }

  let lastError = disc.error || '사용 가능한 무료 모델을 찾지 못했습니다.';
  const toTry = unique.slice(0, 7);

  for (const model of toTry) {
    try {
      const r = await callSingleGeminiModel(apiKey, model, promptText);
      if (r.ok) return r;
      lastError = `[${model}] ${r.error}`;
      // Only stop early if the API key itself is invalid
      if (/api key not valid|api_key_invalid/i.test(r.error || '')) {
        return { ok: false, error: r.error };
      }
      // Otherwise (model-specific 403/404/429) keep trying the next discovered model!
    } catch (err) {
      lastError = err?.message || '네트워크 연결 오류';
    }
  }

  return { ok: false, error: lastError };
}

function detectProvider(apiKey) {
  const k = sanitizeApiKey(apiKey);
  if (k.startsWith('gsk_')) return 'groq';
  if (k.startsWith('sk-or-')) return 'openrouter';
  if (k.startsWith('sk-')) return 'openai';
  return 'gemini';
}

function scoreGroqModel(id) {
  const n = id.toLowerCase();
  // Exclude audio / speech / safety-guard / embedding / vision-only non-chat models
  if (/whisper|tts|playai|orpheus|guard|safeguard|embed|rerank|distil-whisper|allam/.test(n)) {
    return -1;
  }
  let score = 50;
  if (/llama-4|llama4/.test(n)) score += 120;
  else if (/llama-3\.3|llama-3\.2|llama-3\.1|llama/.test(n)) score += 90;
  if (/gpt-oss|qwen|deepseek|kimi|compound/.test(n)) score += 80;
  if (/70b|120b|90b|32b/.test(n)) score += 30;
  if (/versatile|instruct|instant|chat/.test(n)) score += 20;
  if (/preview/.test(n)) score -= 5;
  return score;
}

async function discoverGroqModels(apiKey) {
  const urls = ['/api/groq/models', 'https://api.groq.com/openai/v1/models'];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!res.ok) continue;
      const data = await res.json();
      const ids = (data?.data || [])
        .filter((m) => m?.id && m.active !== false)
        .map((m) => ({ id: m.id, score: scoreGroqModel(m.id) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.id);
      if (ids.length) return ids;
    } catch {
      // try next url
    }
  }
  return [];
}

async function requestOpenAICompatible(apiKey, promptText, provider, preferredModel = '') {
  const configs = {
    groq: {
      urls: ['/api/groq/chat/completions', 'https://api.groq.com/openai/v1/chat/completions'],
      models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'openai/gpt-oss-20b'],
      extraHeaders: {},
    },
    openrouter: {
      urls: ['https://openrouter.ai/api/v1/chat/completions'],
      models: [
        'openrouter/free',
        'google/gemma-3-27b-it:free',
        'meta-llama/llama-3.3-70b-instruct:free',
      ],
      extraHeaders: {
        'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173',
        'X-Title': 'TOW Neural Token Visualizer',
      },
    },
    openai: {
      urls: ['https://api.openai.com/v1/chat/completions'],
      models: ['gpt-4o-mini'],
      extraHeaders: {},
    },
  };

  const cfg = configs[provider];
  let modelsToTry = [...cfg.models];

  if (provider === 'groq') {
    const liveModels = await discoverGroqModels(apiKey);
    const merged = [];
    for (const m of [preferredModel, ...liveModels, ...cfg.models]) {
      if (m && !merged.includes(m)) merged.push(m);
    }
    modelsToTry = merged.slice(0, 7);
  } else if (preferredModel) {
    modelsToTry = [preferredModel, ...cfg.models.filter((m) => m !== preferredModel)];
  }

  let lastError = 'API 요청에 실패했습니다.';

  for (const model of modelsToTry) {
    for (const url of cfg.urls) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            ...cfg.extraHeaders,
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: promptText }],
            temperature: 0.6,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = data?.error?.message || `HTTP ${res.status}`;
          lastError = `[${provider}/${model}] ${msg}`;
          // Auth error -> stop immediately
          if (res.status === 401) {
            return { ok: false, error: msg, provider };
          }
          // Try next model on 400/403/404/429
          break;
        }
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) {
          const usedModel = data?.model || model;
          return { ok: true, text, model: usedModel, provider };
        }
        lastError = '모델 응답이 비어 있습니다.';
        break;
      } catch (err) {
        lastError = err?.message || '네트워크 연결 오류';
      }
    }
  }
  return { ok: false, error: lastError, provider };
}

async function requestAnyLLM(rawKey, promptText, preferredModel = '') {
  const apiKey = sanitizeApiKey(rawKey);
  if (!apiKey) return { ok: false, error: 'API 키가 비어 있습니다.', provider: 'local' };
  const provider = detectProvider(apiKey);
  if (provider === 'gemini') {
    const r = await requestGemini(apiKey, promptText, preferredModel);
    return { ...r, provider: 'gemini' };
  }
  return requestOpenAICompatible(apiKey, promptText, provider, preferredModel);
}

function buildGeminiInstruction(aiShortName, prompt) {
  const now = new Date();
  const nowStr = now.toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return `당신은 '${aiShortName}'라는 이름의 차분하고 지적인 AI 아키텍트입니다.
현재 시스템 기준 시각: ${nowStr}

핵심 지침:
1. 이모지를 절대 사용하지 말고, 절제된 전문가 어조("~입니다", "~로 분석됩니다", "~로 예측됩니다")로 2~3문장 이내로 명확하게 답변하십시오.
2. 미래 시각·날짜 계산(예: N분/N시간/N일 뒤, 내일, 다음 주 등)은 반드시 위의 현재 기준 시각을 바탕으로 정확히 계산해 답하십시오.
3. 미래 사건·트렌드·결과 예측 질문을 받으면 "미래는 예측할 수 없다"고 단정적으로 거절하지 마십시오. 대신 현재 추세와 논리적 근거를 바탕으로 가장 가능성 높은 3가지 미래 시나리오를 확률(%)로 추정하여 candidates에 담고, 1순위 시나리오를 중심으로 분석하십시오.

반드시 아래 JSON 형식으로만 응답하십시오(코드블록 없이 순수 JSON):
{
  "answer": "질문에 대한 명확하고 실질적인 답변 또는 미래 확률 예측 분석 (2~3문장)",
  "summaryReason": "왜 01번 후보/시나리오가 가장 높은 확률로 채택되었는지 1문장 근거",
  "candidates": [
    { "label": "1순위 채택 답변/시나리오 요약(18자 이내)", "prob": 64, "reason": "채택 근거 1문장" },
    { "label": "2순위 대안/시나리오 요약(18자 이내)", "prob": 24, "reason": "보류 또는 차선 사유 1문장" },
    { "label": "3순위 대안/시나리오 요약(18자 이내)", "prob": 12, "reason": "낮은 확률 사유 1문장" }
  ]
}

사용자 질문: ${prompt}`;
}

function parseGeminiStructured(rawText) {
  try {
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      const obj = JSON.parse(cleaned.slice(start, end + 1));
      if (obj?.answer && Array.isArray(obj.candidates) && obj.candidates.length >= 3) {
        const total = obj.candidates.slice(0, 3).reduce((s, c) => s + (Number(c.prob) || 10), 0) || 100;
        const norm = obj.candidates.slice(0, 3).map((c, idx) => ({
          rank: `0${idx + 1}`,
          selected: idx === 0,
          label: String(c.label || `후보 0${idx + 1}`).slice(0, 26),
          prob: Math.max(5, Math.round(((Number(c.prob) || 20) / total) * 100)),
          reason: String(c.reason || '문맥 유사도 평가 결과'),
        }));
        // Ensure exact sum of 100%
        const sum = norm[0].prob + norm[1].prob + norm[2].prob;
        norm[0].prob += 100 - sum;
        return {
          answer: String(obj.answer).trim(),
          summaryReason: String(obj.summaryReason || norm[0].reason),
          candidates: norm,
        };
      }
    }
  } catch {
    // fallback to plain text below
  }
  const plain = rawText.replace(/```[\s\S]*?```/g, '').trim();
  const snippet = plain.length > 22 ? `${plain.slice(0, 22)}...` : plain;
  return {
    answer: plain,
    summaryReason: 'Gemini 실시간 모델이 입력 문맥의 어텐션 분포를 바탕으로 가장 적합한 응답을 1순위로 채택했습니다.',
    candidates: [
      { rank: '01', selected: true, label: snippet, prob: 74, reason: '최고 문맥 적합도로 채택된 최종 응답' },
      { rank: '02', selected: false, label: '세부 기술·배경 확장 해설', prob: 18, reason: '간결한 답변 제약으로 2순위 보류' },
      { rank: '03', selected: false, label: '대안 관점 비교 요약', prob: 8, reason: '직접 답변 대비 낮은 우선순위' },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* 3 Vertical 3D Chambers (igloo.inc ice-gray / silver architectural)  */
/* ------------------------------------------------------------------ */
export const TABS = [
  {
    index: 0,
    id: 'arena',
    num: '01',
    name: '추론 아레나',
    sub: 'NEURAL TOKEN VISUALIZER',
    y: 0,
    bg: '#e8edf2',
    accent: '#475569',
  },
  {
    index: 1,
    id: 'gallery',
    num: '02',
    name: '토폴로지 갤러리',
    sub: 'ARCHITECTURAL MODULES',
    y: -15,
    bg: '#e1e7ee',
    accent: '#64748b',
  },
  {
    index: 2,
    id: 'studio',
    num: '03',
    name: '코어 인스펙터',
    sub: 'MATERIAL & OPTICS LAB',
    y: -30,
    bg: '#dce2e8',
    accent: '#334155',
  },
];

export const GALLERY_EXHIBITS = [
  {
    id: 'cosmos',
    code: 'MOD-01',
    title: '어텐션 궤도 토폴로지',
    badge: 'ATTENTION TOPOLOGY',
    desc: 'Query-Key-Value 벡터의 위상 관계와 다중 헤드 어텐션 궤도를 프로스트 글래스 구면 모델로 투영합니다.',
    prompt: 'Transformer 어텐션 메커니즘 설명해 줘',
    color: '#64748b',
    pos: [-3.5, -15.3, -0.4],
  },
  {
    id: 'recommend',
    code: 'MOD-02',
    title: '모듈 구조 분포 매트릭스',
    badge: 'STRUCTURAL METRICS',
    desc: '저장소 커밋 이력과 로컬 프로젝트 디렉토리의 모듈별 비중 및 의존성 분포를 수직 글래스 컬럼으로 시각화합니다.',
    prompt: '내 GitHub 최근 커밋 구조 분석해 줘',
    color: '#475569',
    pos: [0, -15.3, -1.2],
  },
  {
    id: 'empathy',
    code: 'MOD-03',
    title: '하모닉 공명 코어',
    badge: 'HARMONIC FIELD',
    desc: '정규화된 토큰 가중치와 확률 밀도 수렴 과정을 동심원 파동 링과 세라믹 다면체 코어로 표현합니다.',
    prompt: '로컬 프로젝트 폴더 구조 요약해 줘',
    color: '#526d82',
    pos: [3.5, -15.3, -0.4],
  },
];

export const AURA_PRESETS = [
  {
    id: 'glacier',
    name: '글레이셔 글래스',
    color: '#f1f5f9',
    attenuation: '#cbd5e1',
    accent: '#64748b',
    swatch: 'linear-gradient(135deg, #f8fafc, #cbd5e1)',
  },
  {
    id: 'ceramic',
    name: '세라믹 화이트',
    color: '#f8fafc',
    attenuation: '#e2e8f0',
    accent: '#475569',
    swatch: 'linear-gradient(135deg, #ffffff, #e2e8f0)',
  },
  {
    id: 'silver',
    name: '브러시드 실버',
    color: '#e2e8f0',
    attenuation: '#94a3b8',
    accent: '#334155',
    swatch: 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
  },
  {
    id: 'obsidian',
    name: '스모크 슬레이트',
    color: '#cbd5e1',
    attenuation: '#64748b',
    accent: '#1e293b',
    swatch: 'linear-gradient(135deg, #94a3b8, #475569)',
  },
];

export const TOUR_STOPS = [
  {
    id: 'intro',
    title: '00 · TOW ARCHITECTURAL OVERVIEW',
    speech: 'TOW 신경망 토큰 시각화 엔진입니다. 수직 드래그 또는 스크롤로 3개의 공간 레이어를 이동하며 토큰 분해부터 확률 예측까지의 전 과정을 관찰할 수 있습니다.',
    pos: [0, 1.15, 1.8],
    beaconPos: [0, 0.2, 0.5],
    color: '#475569',
  },
  {
    id: 'tokenizer',
    title: '01 · 토큰 분해 (TOKENIZATION)',
    speech: '입력 시퀀스는 형태소 및 서브워드 단위로 분할되어 반투명 프로스트 글래스 노드로 인스턴스화됩니다.',
    pos: [-2.8, 1.25, 0.8],
    beaconPos: [-2.8, -0.3, 0.8],
    color: '#64748b',
  },
  {
    id: 'memory',
    title: '02 · 벡터 배치 및 어텐션 연결',
    speech: '분해된 토큰은 3차원 의미 공간 좌표로 투영되며, 상관도가 높은 노드 간에 미세 광섬유 어텐션 경로가 연결됩니다.',
    pos: [2.8, 1.35, 0.6],
    beaconPos: [2.8, -0.2, 0.6],
    color: '#526d82',
  },
  {
    id: 'decoder',
    title: '03 · 확률 예측 및 구조 투영',
    speech: '정규화된 가중치 분포를 바탕으로 다음 토큰 확률을 계산하고 최종 분석 결과를 3차원 토폴로지 모델로 투영합니다.',
    pos: [0, 1.3, 1.2],
    beaconPos: [0, -0.3, 1.2],
    color: '#334155',
  },
];

export const useGlass = create((set, get) => ({
  aiProfile: {
    name: 'TOW',
    theme: 'glacier',
  },
  apiKey: localStorage.getItem('tow_api_key') || localStorage.getItem('tow_gemini_key') || '',
  activeModel: '',
  activeProvider: '',

  activeTab: 0,
  targetScroll: 0,
  yawOffset: 0,
  galleryIndex: 0,
  studio: {
    aura: 'glacier',
    showOrbits: true,
    turbo: false,
  },

  run: null,
  runId: 0,
  llmStatus: 'local', // local | loading | live | error
  llmError: '',
  settingsOpen: false,
  phase: 'idle',
  splitIndex: -1,
  attendIndex: 0,
  genIndex: 0,
  tourIndex: 0,
  hovered: null,
  selectedToken: null,
  selectedCandidate: 0,
  trickCount: 0,

  setSelectedCandidate: (selectedCandidate) => set({ selectedCandidate }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  toggleSettings: () => set((s) => ({ settingsOpen: !s.settingsOpen })),

  setTab: (idx) => {
    const clamped = Math.max(0, Math.min(TABS.length - 1, idx));
    set({ activeTab: clamped, targetScroll: clamped });
  },

  setTargetScroll: (val) => {
    // Allow subtle elastic overscroll [-0.22 .. 2.22] so dragging at top/bottom still moves 3D camera visibly
    const elastic = Math.max(-0.22, Math.min(TABS.length - 1 + 0.22, val));
    const tabIdx = Math.max(0, Math.min(TABS.length - 1, Math.round(elastic)));
    set({ targetScroll: elastic, activeTab: tabIdx });
  },

  snapToNearestTab: (bias = 0) => {
    const { targetScroll } = get();
    const snapped = Math.max(0, Math.min(TABS.length - 1, Math.round(targetScroll + bias)));
    set({ targetScroll: snapped, activeTab: snapped });
  },

  addYawOffset: (delta) =>
    set((s) => ({ yawOffset: s.yawOffset + delta })),

  setGalleryIndex: (galleryIndex) => set({ galleryIndex }),

  setStudio: (patch) =>
    set((s) => ({ studio: { ...s.studio, ...patch } })),

  setAiProfile: (patch) =>
    set((s) => ({ aiProfile: { ...s.aiProfile, ...patch } })),

  setApiKey: (key) => {
    const clean = sanitizeApiKey(key);
    localStorage.setItem('tow_api_key', clean);
    localStorage.setItem('tow_gemini_key', clean);
    set({
      apiKey: clean,
      llmError: '',
      llmStatus: clean ? get().llmStatus : 'local',
      activeProvider: clean ? detectProvider(clean) : '',
    });
  },

  /** Single-shot verify & apply for Groq / OpenRouter / OpenAI / Gemini */
  verifyAndApplyApiKey: async () => {
    const { apiKey, aiProfile, run, activeModel, runId } = get();
    const clean = sanitizeApiKey(apiKey);
    if (!clean) {
      set({ llmStatus: 'local', llmError: 'API 키를 입력해 주십시오.', activeModel: '', activeProvider: '' });
      return;
    }
    const provider = detectProvider(clean);
    localStorage.setItem('tow_api_key', clean);
    localStorage.setItem('tow_gemini_key', clean);
    set({ apiKey: clean, llmStatus: 'loading', llmError: '', activeProvider: provider });

    const aiShortName = aiProfile.name.split(' ')[0];
    const targetPrompt = run?.prompt || 'Transformer 어텐션 메커니즘 설명해 줘';
    const instruction = buildGeminiInstruction(aiShortName, targetPrompt);

    const result = await requestAnyLLM(clean, instruction, provider === 'gemini' ? activeModel : '');
    if (result.ok) {
      const parsed = parseGeminiStructured(result.text);
      const words = parsed.answer.split(/\s+/).filter(Boolean);
      const baseRun = run || simulate(targetPrompt, aiShortName);
      set({
        llmStatus: 'live',
        llmError: '',
        activeModel: result.model,
        activeProvider: result.provider,
        runId: runId + 1,
        phase: 'done',
        genIndex: words.length,
        selectedCandidate: 0,
        run: {
          ...baseRun,
          matched: true,
          source: result.provider,
          response: words.map((w) => ({ text: w, display: w, cat: 'concept' })),
          decision: {
            ...baseRun.decision,
            summaryReason: parsed.summaryReason,
            candidates: parsed.candidates,
          },
        },
      });
    } else {
      set({ llmStatus: 'error', llmError: result.error || '인증 실패', activeModel: '' });
    }
  },

  triggerTrick: () =>
    set((s) => ({ trickCount: s.trickCount + 1 })),

  selectToken: (idx) =>
    set((s) => ({ selectedToken: s.selectedToken === idx ? null : idx })),

  submit: async (prompt) => {
    const { aiProfile, apiKey, runId } = get();
    const nextId = runId + 1;
    const aiShortName = aiProfile.name.split(' ')[0];
    const run = simulate(prompt, aiShortName);

    set({
      run,
      runId: nextId,
      llmStatus: apiKey ? 'loading' : 'local',
      llmError: '',
      activeTab: 0,
      targetScroll: 0,
      phase: 'tokenize',
      splitIndex: -1,
      attendIndex: 0,
      genIndex: 0,
      hovered: null,
      selectedToken: null,
      selectedCandidate: 0,
    });

    if (apiKey) {
      const instruction = buildGeminiInstruction(aiShortName, prompt);
      const result = await requestAnyLLM(apiKey, instruction, get().activeModel);
      if (get().runId !== nextId) return;

      if (result.ok) {
        const parsed = parseGeminiStructured(result.text);
        const words = parsed.answer.split(/\s+/).filter(Boolean);
        set((s) => ({
          llmStatus: 'live',
          llmError: '',
          activeModel: result.model,
          activeProvider: result.provider,
          run: {
            ...s.run,
            matched: true,
            source: result.provider,
            response: words.map((w) => ({ text: w, display: w, cat: 'concept' })),
            decision: {
              ...s.run.decision,
              summaryReason: parsed.summaryReason,
              candidates: parsed.candidates,
            },
          },
        }));
      } else {
        set({ llmStatus: 'error', llmError: result.error });
      }
    }
  },

  startTour: () => {
    set({ activeTab: 0, targetScroll: 0, phase: 'tour', tourIndex: 0, selectedToken: null });
  },

  nextTourStop: () => {
    const { tourIndex } = get();
    if (tourIndex < TOUR_STOPS.length - 1) {
      set({ tourIndex: tourIndex + 1 });
    } else {
      get().submit('Transformer 어텐션 메커니즘 설명해 줘');
    }
  },

  next: () => {
    const { phase, splitIndex, attendIndex, genIndex, tourIndex, run } = get();
    if (phase === 'tour') {
      if (tourIndex < TOUR_STOPS.length - 1) {
        set({ tourIndex: tourIndex + 1 });
      }
      return;
    }
    if (!run) return;

    if (phase === 'tokenize') {
      if (splitIndex < run.tokens.length - 1) {
        set({ splitIndex: splitIndex + 1 });
      } else {
        set({ phase: 'embed' });
      }
      return;
    }

    if (phase === 'embed') {
      set({ phase: 'attend', attendIndex: 0 });
      return;
    }

    if (phase === 'attend') {
      const maxStops = Math.min(run.tokens.length, 5);
      if (attendIndex < maxStops - 1) {
        set({ attendIndex: attendIndex + 1 });
      } else {
        set({ phase: 'generate', genIndex: 0 });
      }
      return;
    }

    if (phase === 'generate') {
      if (genIndex < run.response.length) {
        set({ genIndex: genIndex + 1 });
      } else {
        set({ phase: 'done' });
      }
    }
  },

  setPhase: (phase) => {
    const { run } = get();
    if (phase === 'tour') {
      set({ activeTab: 0, targetScroll: 0, phase: 'tour', tourIndex: 0, selectedToken: null });
      return;
    }
    if (!run) return;
    set({
      activeTab: 0,
      targetScroll: 0,
      phase,
      splitIndex: phase === 'tokenize' ? -1 : run.tokens.length - 1,
      attendIndex: 0,
      genIndex: phase === 'done' ? run.response.length : 0,
      selectedToken: null,
    });
  },

  replay: () =>
    get().run &&
    set({
      activeTab: 0,
      targetScroll: 0,
      phase: 'tokenize',
      splitIndex: -1,
      attendIndex: 0,
      genIndex: 0,
      selectedToken: null,
    }),

  setHovered: (hovered) => set({ hovered }),
}));

// Prevent Vite HMR from creating a split store between DOM React and R3F Canvas reconciler
if (import.meta.hot) {
  import.meta.hot.decline();
}
