import { CATS, catOfWord } from './categories';

export function hash(str) {
  let h = 2166136261;
  for (const ch of str) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SUFFIXES = [
  '해주세요', '알려줘', '설명해', '분석해', '요약해', '에서는', '에서', '에게', '으로',
  '처럼', '하고', '입니다', '예요', '은', '는', '이', '가', '을', '를', '에', '의', '도', '만', '로', '와', '과',
].sort((a, b) => b.length - a.length);

const HANGUL = /^[\uac00-\ud7a3]+$/;

/** Clean subword/morpheme tokenizer */
export function tokenize(text, max = 9) {
  const words = text.normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? [];
  const out = [];
  for (const w of words) {
    const cat = catOfWord(w);
    if (HANGUL.test(w) && w.length >= 3) {
      const suf = SUFFIXES.find((s) => w.length > s.length + 1 && w.endsWith(s));
      if (suf) {
        const stem = w.slice(0, -suf.length);
        out.push({ text: stem, display: stem, cat, kind: 'word' });
        out.push({ text: suf, display: `+${suf}`, cat: 'function', kind: 'suffix' });
        continue;
      }
    }
    out.push({ text: w, display: w, cat, kind: 'word' });
  }
  return out.slice(0, max);
}

function computeEmbedPositions(tokens) {
  const n = tokens.length;
  return tokens.map((tok, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const angle = (t - 0.5) * Math.PI * 0.9;
    const radius = 3.5 + (i % 2) * 0.8;
    const x = Math.sin(angle) * radius * 1.28;
    const z = -Math.cos(angle) * radius * 0.48 + 0.3;
    const y = (tok.kind === 'suffix' ? -0.05 : 0.72) + ((i % 3) - 1) * 0.5;
    return [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)];
  });
}

function makeDecision(title, summaryReason, cands) {
  return {
    title,
    summaryReason,
    candidates: cands.map((c, idx) => ({
      rank: `0${idx + 1}`,
      selected: idx === 0,
      ...c,
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Substantive AI Architect Answer + Top-3 Candidate Probability Graph */
/* ------------------------------------------------------------------ */
export function buildReply(prompt, aiName, tokens) {
  const p = prompt.trim();
  const h = hash(p);
  const contentWords = tokens
    .filter((t) => t.kind === 'word' && t.cat !== 'function')
    .map((t) => t.text);
  const keyToks = contentWords.slice(0, 2).join(', ') || p.slice(0, 14);

  // 1. Real Math Expression Evaluation
  const mathMatch = p.match(/(-?\d+(?:\.\d+)?)\s*([+\-*/x×÷])\s*(-?\d+(?:\.\d+)?)/);
  if (mathMatch) {
    const a = parseFloat(mathMatch[1]);
    const op = mathMatch[2];
    const b = parseFloat(mathMatch[3]);
    let res = 0;
    if (op === '+') res = a + b;
    else if (op === '-') res = a - b;
    else if (op === '*' || op === 'x' || op === '×') res = a * b;
    else if (op === '/' || op === '÷') res = b !== 0 ? +(a / b).toFixed(4) : '정의되지 않음';
    return {
      matched: true,
      text: `${a} ${op} ${b}의 계산 결과는 ${res}입니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        `수치 토큰(${a}, ${b})과 연산자(${op}) 패턴이 확정적으로 매칭되어 직접 연산 경로가 92% 확률로 채택되었습니다.`,
        [
          { label: `직접 연산 결과 (${res})`, prob: 92, reason: '명확한 사칙연산 수식 구조로 결정론적 계산 우선 채택' },
          { label: '단계별 산술 풀이 과정', prob: 6, reason: '풀이 과정 요청 토큰이 없어 2순위 보류' },
          { label: '유사 연산 공식 설명', prob: 2, reason: '질문 의도와 거리가 있어 최저 확률 배정' },
        ]
      ),
    };
  }

  // 2. Real Current & Relative Future Time / Date Calculations
  const futureTimeMatch = p.match(/(\d+)\s*(분|시간|일|주|달|개월|년)\s*(뒤|후|있다가)/);
  if (futureTimeMatch || /내일|모레|글피|다음\s*주/i.test(p)) {
    const target = new Date();
    let labelDesc = '';
    if (futureTimeMatch) {
      const amount = parseInt(futureTimeMatch[1], 10);
      const unit = futureTimeMatch[2];
      labelDesc = `${amount}${unit} 뒤`;
      if (unit === '분') target.setMinutes(target.getMinutes() + amount);
      else if (unit === '시간') target.setHours(target.getHours() + amount);
      else if (unit === '일') target.setDate(target.getDate() + amount);
      else if (unit === '주') target.setDate(target.getDate() + amount * 7);
      else if (unit === '달' || unit === '개월') target.setMonth(target.getMonth() + amount);
      else if (unit === '년') target.setFullYear(target.getFullYear() + amount);
    } else if (/모레/.test(p)) {
      labelDesc = '모레';
      target.setDate(target.getDate() + 2);
    } else if (/글피/.test(p)) {
      labelDesc = '글피';
      target.setDate(target.getDate() + 3);
    } else if (/다음\s*주/.test(p)) {
      labelDesc = '다음 주 오늘';
      target.setDate(target.getDate() + 7);
    } else {
      labelDesc = '내일';
      target.setDate(target.getDate() + 1);
    }
    const targetStr = target.toLocaleString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return {
      matched: true,
      text: `현재 시각을 기준으로 계산한 ${labelDesc} 시점은 ${targetStr}입니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        `현재 시스템 시각에서 상대 시간 오프셋(${labelDesc})을 직접 가산하는 결정론적 경로가 91% 확률로 채택되었습니다.`,
        [
          { label: `${labelDesc} 시점 직접 계산`, prob: 91, reason: '시스템 기준 시각 기반의 정확한 캘린더 연산 결과' },
          { label: 'UTC 국제 표준시 병기', prob: 6, reason: '별도 타임존 요청이 없어 2순위 보류' },
          { label: '해당 시점 일정 예측 연계', prob: 3, reason: '외부 캘린더 미연동으로 낮은 가중치 배정' },
        ]
      ),
    };
  }

  if (/몇\s*시|현재\s*시간|지금\s*시간|오늘\s*날짜|무슨\s*요일|며칠/i.test(p)) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    });
    const timeStr = now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    return {
      matched: true,
      text: `현재 시스템 기준 시각은 ${dateStr} ${timeStr}입니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '시간·날짜 질의 토큰의 어텐션 집중도가 높아 실시간 시스템 클록 조회 응답이 88% 확률로 선택되었습니다.',
        [
          { label: `현재 시각 출력 (${timeStr})`, prob: 88, reason: '실시간 시점 확인 의도와 가장 직접적으로 일치' },
          { label: '글로벌 타임존 비교표', prob: 8, reason: '특정 해외 도시 토큰이 없어 2순위 보류' },
          { label: '오늘 일정 요약 연계', prob: 4, reason: '일정 조회 키워드 미포함으로 낮은 가중치' },
        ]
      ),
    };
  }

  // 3. GitHub / Commit Structure
  if (/github|깃허브|커밋|commit|브랜치|레포/i.test(p)) {
    return {
      matched: true,
      text: `최근 커밋 구조 분석 결과입니다. 3D 렌더링 계층(Scene, AiAgent, VerticalWorld) 개선 42%, 상태 및 시뮬레이션 계층(store, simulate) 33%, 공간 HUD(Hud, index.css) 25% 비중으로 구성되어 있으며, 기능별 단위가 명확하게 분리되어 있습니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        "'GitHub', '커밋', '구조', '분석' 토큰 간의 어텐션 결합도가 높아 모듈 비중 기반 구조 분석 답변이 64% 확률로 채택되었습니다.",
        [
          { label: '모듈별 커밋 비중·구조 분석', prob: 64, reason: "'구조'와 '분석' 토큰 가중치가 가장 높아 1순위 채택" },
          { label: '개별 커밋 해시 타임라인 나열', prob: 24, reason: '상세 로그보다 구조 요약 의도에 밀려 2순위 배정' },
          { label: '브랜치 전략 및 코드 리뷰 제안', prob: 12, reason: '개선 요청 토큰 부재로 낮은 확률 산출' },
        ]
      ),
    };
  }

  // 4. Transformer / Attention
  if (/transformer|어텐션|attention|메커니즘/i.test(p)) {
    return {
      matched: true,
      text: `Transformer의 셀프 어텐션은 각 토큰을 Query, Key, Value 벡터로 사영한 뒤 내적 유사도와 Softmax 정규화를 거쳐 가중치를 산출합니다. 이를 통해 문장 내에서 멀리 떨어진 단어 간의 문맥적 의존성까지 병렬로 포착합니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        "'Transformer', '어텐션', '메커니즘' 핵심 개념 토큰의 어텐션 수렴 결과, Q·K·V 원리 설명 경로가 68%로 가장 높게 예측되었습니다.",
        [
          { label: 'Q·K·V 벡터 및 Softmax 원리', prob: 68, reason: "'메커니즘'과 '설명' 토큰 간 의미 유사도 최고치" },
          { label: 'Scaled Dot-Product 수식 전개', prob: 21, reason: '수식·증명 키워드 미언급으로 2순위 보류' },
          { label: 'RNN 대비 병렬 연산 비교', prob: 11, reason: '비교 대상 모델이 명시되지 않아 3순위 배정' },
        ]
      ),
    };
  }

  // 5. LLM / Token / Embedding
  if (/토큰|임베딩|벡터|llm|신경망|인공지능|ai.*원리/i.test(p)) {
    return {
      matched: true,
      text: `언어 모델은 입력 텍스트를 서브워드 토큰(ID)으로 분할한 뒤 고차원 임베딩 벡터로 변환합니다. 이후 다중 어텐션 레이어에서 토큰 간 상관관계를 계산하고, 최종적으로 어휘 사전 전체에 대한 확률 분포(Softmax)에서 다음 토큰을 순차적으로 예측합니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '추론 파이프라인 핵심 토큰들이 고르게 활성화되어 전체 4단계(분해-임베딩-어텐션-예측) 통합 설명이 66%로 채택되었습니다.',
        [
          { label: '토큰화·임베딩·예측 전체 흐름', prob: 66, reason: '기초 아키텍처 전반을 묻는 의도와 가장 부합' },
          { label: 'BPE 토크나이저 알고리즘 상세', prob: 22, reason: '특정 토크나이저 알고리즘 지정이 없어 2순위 보류' },
          { label: '파라미터 규모별 벤치마크', prob: 12, reason: '성능 수치 질의가 아니므로 낮은 가중치 배정' },
        ]
      ),
    };
  }

  // 6. MCP
  if (/\bmcp\b|모델 컨텍스트/i.test(p)) {
    return {
      matched: true,
      text: `MCP(Model Context Protocol)는 AI 모델이 로컬 파일, 데이터베이스, 외부 API 같은 도구와 표준화된 방식으로 통신하도록 정의된 개방형 프로토콜입니다. 단일 인터페이스로 다양한 외부 컨텍스트를 안전하게 연결합니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '프로토콜 정의 질의 패턴이 감지되어 MCP 표준 인터페이스 개념 요약이 71% 확률로 선택되었습니다.',
        [
          { label: 'MCP 표준 프로토콜 개념 요약', prob: 71, reason: '핵심 정의 및 역할 설명에 가장 높은 어텐션 집중' },
          { label: 'JSON-RPC 서버 구현 스펙', prob: 19, reason: '구현 코드 요청이 없어 2순위 보류' },
          { label: '기존 Function Calling과 비교', prob: 10, reason: '비교 키워드 부재로 3순위 배정' },
        ]
      ),
    };
  }

  // 7. Local Project Folder Structure
  if (/로컬|폴더|프로젝트|디렉토리|파일.*구조|구조.*요약/i.test(p)) {
    return {
      matched: true,
      text: `현재 프로젝트는 3계층 구조로 설계되어 있습니다. src/sim(토크나이저·응답 시뮬레이션), src/three(Scene, AiAgent, TokenField, AttentionWeb, HoloStage, VerticalWorld 3D 렌더링), src/ui(Hud 공간 인터페이스)가 src/store.js 단일 상태 저장소를 중심으로 연결됩니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        "'로컬', '폴더', '구조', '요약' 토큰의 결합 가중치에 따라 3계층 아키텍처 요약 답변이 65%로 1순위 채택되었습니다.",
        [
          { label: '3계층(sim·three·ui) 아키텍처 요약', prob: 65, reason: "'구조'와 '요약' 의도를 동시에 충족하는 최고 확률 경로" },
          { label: '전체 파일 경로 트리 나열', prob: 24, reason: '단순 목록보다 역할 중심 요약이 적합하여 2순위 보류' },
          { label: 'package.json 의존성 감사', prob: 11, reason: '패키지·버전 토큰 부재로 3순위 배정' },
        ]
      ),
    };
  }

  // 8. Frontend / Coding / Tech Q&A
  if (/react|리액트|three\.?js|webgl|셰이더|python|파이썬|javascript|typescript|코딩|개발|프로그래밍|버그/i.test(p)) {
    const isThree = /three\.?js|webgl|셰이더/i.test(p);
    const isPy = /python|파이썬/i.test(p);
    const isReact = /react|리액트/i.test(p);
    const text = isThree
      ? `Three.js는 WebGL GPU 파이프라인을 추상화해 지오메트리, 물리 기반 재질(PBR), 스튜디오 조명과 카메라를 제어합니다. 프로스트 글래스는 MeshPhysicalMaterial의 transmission, roughness, ior와 Environment 반사광을 조합해 구현합니다.`
      : isPy
      ? `Python은 PyTorch, NumPy, FastAPI 같은 생태계를 기반으로 AI 추론 및 백엔드 구축에 최적화되어 있습니다. 타입 힌트와 모듈 분리를 적용하면 대규모 코드베이스에서도 안정적인 유지보수가 가능합니다.`
      : isReact
      ? `React는 UI를 독립된 컴포넌트 단위로 분해하고 상태 변화에 따라 필요한 영역만 선언적으로 갱신합니다. 본 프로젝트에서는 React Three Fiber와 결합하여 3D 씬 그래프를 상태 기반으로 제어하고 있습니다.`
      : `안정적인 개발의 핵심은 관심사 분리(상태·로직·뷰)와 작은 단위의 반복 검증입니다. 오류 발생 시 입력 데이터, 상태 전이, 렌더링 출력 순으로 범위를 좁혀 원인을 특정하는 방식이 가장 효율적입니다.`;
    return {
      matched: true,
      text,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        `기술 도메인 핵심 토큰(${keyToks})에 높은 어텐션이 형성되어 아키텍처 핵심 원리 해설이 62% 확률로 채택되었습니다.`,
        [
          { label: `${contentWords[0] || '기술'} 핵심 원리 및 설계 요약`, prob: 62, reason: '개념 이해와 실무 관점을 균형 있게 포괄하여 1순위 채택' },
          { label: '실행 가능한 예제 코드 스니펫', prob: 26, reason: '코드 작성 요청 토큰이 명시되지 않아 2순위 보류' },
          { label: '대체 프레임워크 장단점 비교', prob: 12, reason: '비교 질의가 아니므로 낮은 확률 배정' },
        ]
      ),
    };
  }

  // 9. Food / Menu Recommendations
  if (/점심|저녁|야식|뭐\s*먹|메뉴|배고파|음식|맛집|추천.*먹|식사/i.test(p)) {
    const options = [
      { label: '등심 돈카츠 & 가쓰오 우동', prob: 54, reason: '포만감과 오후 집중력 유지 균형 점수 최고치' },
      { label: '소고기 샤브샤브 · 쌀국수', prob: 29, reason: '소화 부담이 적어 따뜻한 국물 선호 시 2순위 적합' },
      { label: '구운 연어 포케 · 파스타', prob: 17, reason: '식곤증 최소화·저탄수 선호 시 3순위 대안' },
    ];
    const rot = h % 3;
    const picked = options[rot];
    const others = options.filter((_, idx) => idx !== rot);
    const ordered = [
      { ...picked, prob: 54 },
      { ...others[0], prob: 29 },
      { ...others[1], prob: 17 },
    ];
    return {
      matched: true,
      text: `식사 메뉴 후보군 분석 결과, '${ordered[0].label}' 조합을 1순위(54%)로 추천합니다. ${ordered[0].reason}로 평가되며, 차선책으로는 '${ordered[1].label}'(29%)을 고려해 보실 수 있습니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        `식사 추천 질의에 대해 포만감·소화 부담·선호도 가중치를 종합하여 '${ordered[0].label}'이 54%로 1순위 선정되었습니다.`,
        ordered
      ),
    };
  }

  // 10. Coffee / Break / Study / Travel / Empathy / Jokes / Greetings
  if (/커피|카페|음료|졸려|피곤|잠/i.test(p)) {
    return {
      matched: true,
      text: `피로가 누적된 상태라면 물 한 잔과 5분간의 원거리 시선 휴식을 먼저 권장합니다. 카페인이 필요하다면 산미가 적은 아메리카노나 따뜻한 루이보스 티가 집중력 회복에 적합합니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '피로·음료 관련 토큰에 따라 휴식과 저자극 카페인 조합 제안이 59% 확률로 채택되었습니다.',
        [
          { label: '수분 보충 + 아메리카노·루이보스', prob: 59, reason: '피로 회복과 집중 유지의 균형도가 가장 높음' },
          { label: '고카페인 에스프레소·에너지 드링크', prob: 25, reason: '일시 각성 후 피로 반동 우려로 2순위 보류' },
          { label: '20분 단기 파워냅(낮잠) 권장', prob: 16, reason: '업무 환경 제약 가능성으로 3순위 배정' },
        ]
      ),
    };
  }

  if (/우주|태양계|행성|블랙홀|은하|별|과학/i.test(p)) {
    return {
      matched: true,
      text: `관측 가능한 우주에는 약 2조 개 이상의 은하가 존재하며, 우리 태양계는 우리은하 오리온 팔 가장자리에 위치합니다. 행성들은 중심 항성의 중력장 내에서 각운동량을 보존하며 타원 궤도를 공전합니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '천문학·우주 토큰의 의미 벡터가 궤도 역학 클러스터에 수렴하여 태양계 및 은하 구조 해설이 63%로 채택되었습니다.',
        [
          { label: '은하 규모 및 중력 궤도 원리', prob: 63, reason: '핵심 우주 개념을 간결하게 전달하는 1순위 경로' },
          { label: '블랙홀 사건의 지평선 물리학', prob: 24, reason: '특수 천체 심화 주제로 2순위 배정' },
          { label: '우주 탐사선 최신 관측 이력', prob: 13, reason: '역사·시사 토큰 부재로 3순위 보류' },
        ]
      ),
    };
  }

  if (/공부|집중|생산성|계획|시간\s*관리|습관/i.test(p)) {
    return {
      matched: true,
      text: `효율적인 학습을 위해서는 25분 집중 후 5분 휴식하는 포모도로 사이클과, 읽은 내용을 자신의 문장으로 재구성하는 인출 연습(Active Recall)을 병행하는 것이 가장 높은 기억 정착률을 보입니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '학습 효율 관련 토큰 분석 결과, 검증된 인지과학 기법(포모도로+인출 연습) 제안이 61%로 선택되었습니다.',
        [
          { label: '포모도로 + 인출 연습(Active Recall)', prob: 61, reason: '단기 집중과 장기 기억 정착을 동시에 충족' },
          { label: '주간 타임블로킹 일정표 설계', prob: 26, reason: '장기 스케줄링 중심으로 2순위 보류' },
          { label: '디지털 디톡스 환경 차단법', prob: 13, reason: '보조 수단 성격으로 3순위 배정' },
        ]
      ),
    };
  }

  if (/여행|주말|놀러|어디\s*갈/i.test(p)) {
    return {
      matched: true,
      text: `짧은 휴식이 목적이라면 바다와 카페 거리가 어우러진 강릉·속초나, 고즈넉한 산책이 가능한 경주·전주를 추천합니다. 이동 피로를 줄이고 동선을 2~3곳으로 압축하는 일정이 만족도가 높습니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '휴식·이동 효율 가중치를 반영하여 근거리 동선 압축형 국내 여행지 추천이 57% 확률로 채택되었습니다.',
        [
          { label: '강릉·속초 / 경주 단기 힐링 동선', prob: 57, reason: '접근성과 휴식 밀도의 균형이 가장 우수' },
          { label: '제주도 2박 3일 자연 투어', prob: 28, reason: '항공 이동 소요로 짧은 일정에는 2순위 보류' },
          { label: '도심 호캉스 및 전시 관람', prob: 15, reason: '야외 여행 의도 대비 낮아 3순위 배정' },
        ]
      ),
    };
  }

  if (/힘들|지쳐|지치|우울|슬퍼|스트레스|불안|고민|위로|응원/i.test(p)) {
    return {
      matched: true,
      text: `지금 느끼시는 부담감은 그만큼 스스로 기준을 높게 두고 최선을 다하고 있다는 신호입니다. 당장 모든 문제를 한 번에 해결하려 하기보다, 오늘 할 수 있는 가장 작은 과제 하나만 정하고 나머지는 잠시 내려놓으셔도 괜찮습니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '감정·피로 신호 토큰의 가중치가 높아 정서적 안정과 부담 경감에 초점을 둔 공감 응답이 72%로 선택되었습니다.',
        [
          { label: '정서 공감 + 최소 단위 행동 제안', prob: 72, reason: '즉각적인 심리적 안정과 실행 부담 완화에 최적' },
          { label: '원인별 스트레스 체크리스트 분석', prob: 19, reason: '지친 상태에서 과도한 분석 요구 우려로 2순위 보류' },
          { label: '호흡 명상 및 수면 루틴 안내', prob: 9, reason: '일반 건강 가이드 성격으로 3순위 배정' },
        ]
      ),
    };
  }

  if (/농담|개그|웃긴|심심/i.test(p)) {
    const jokes = [
      '개발자가 다크 모드를 선호하는 이유는 무엇일까요. 빛이 버그를 끌어들이기 때문입니다.',
      '세상에서 가장 빠른 데이터 구조는 무엇일까요. 바로 해시(Hash)입니다. 생각할 시간 없이 O(1)에 도착합니다.',
      'AI가 가장 좋아하는 초콜릿은 무엇일까요. 한 입 크기의 바이트(Byte) 초콜릿입니다.',
    ];
    return {
      matched: true,
      text: jokes[h % jokes.length],
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '유머 요청 토큰이 감지되어 간결한 테크 언어유희 응답이 58% 확률로 샘플링되었습니다.',
        [
          { label: '간결한 테크·개발자 언어유희', prob: 58, reason: 'TOW 아키텍트 페르소나와의 일관성 최고치' },
          { label: '일반 아재개그 퀴즈 형식', prob: 27, reason: '도메인 적합도가 다소 낮아 2순위 보류' },
          { label: '짧은 코딩 에피소드 유머', prob: 15, reason: '길이가 길어 즉각적 재미가 약해 3순위 배정' },
        ]
      ),
    };
  }

  if (/^(안녕|하이|헬로|반가|누구|소개|뭐\s*할\s*수|기능)/i.test(p)) {
    return {
      matched: true,
      text: `안녕하십니까. 신경망 시각화 아키텍트 ${aiName}입니다. 기술 질문, 수식 계산, 코드 구조 분석, 메뉴·일정 추천까지 답변해 드리며, 상단 TOW 버튼에 Gemini API 키를 연결하시면 모든 자유 주제에 실시간 LLM 답변을 생성할 수 있습니다.`,
      decision: makeDecision(
        'CANDIDATE PROBABILITY DISTRIBUTION',
        '인사 및 기능 소개 토큰 패턴에 따라 시스템 정체성과 지원 기능 요약이 74% 확률로 채택되었습니다.',
        [
          { label: 'TOW 역할 및 지원 기능 안내', prob: 74, reason: '초기 인사 및 온보딩 맥락에 가장 적합' },
          { label: '3D 수직 레이어(01~03) 조작 설명', prob: 18, reason: 'UI 조작 가이드는 2순위 보조 경로로 분류' },
          { label: 'API 키 연동 절차 상세 안내', prob: 8, reason: '직접적 설정 요청 전이므로 3순위 배정' },
        ]
      ),
    };
  }

  // Honest Fallback with transparent Probability Graph
  return {
    matched: false,
    text: `현재 내장 오프라인 모드로 실행 중이어서 '${keyToks}'에 대한 실시간 지식 답변은 직접 생성하지 못했습니다. 상단 TOW 로고를 눌러 무료 Groq 또는 OpenRouter API 키를 연결하시면 모든 자유 질문에 실시간 답변을 받으실 수 있습니다.`,
    decision: makeDecision(
      'CANDIDATE PROBABILITY DISTRIBUTION',
      `로컬 지식 베이스 매칭 신뢰도가 임계치 미만이어서, 환각(Hallucination)을 방지하기 위해 오프라인 안내 및 API 연결 경로가 76%로 채택되었습니다.`,
      [
        { label: '오프라인 한계 안내 · API 연결 유도', prob: 76, reason: '근거 없는 추측 대신 정확한 상태 안내 우선 채택' },
        { label: `'${contentWords[0] || '키워드'}' 일반 패턴 추정 응답`, prob: 16, reason: '신뢰도 임계치 미달(환각 위험)로 보류' },
        { label: '추천 프롬프트 전환 제안', prob: 8, reason: '사용자 직접 입력 의도 존중을 위해 3순위 배정' },
      ]
    ),
  };
}

const DISTRACTORS = ['구조', '벡터', '가중치', '분석', '시퀀스', '토큰', '문맥', '정규화', '모델', '레이어'];

export function simulate(prompt, aiName = 'TOW') {
  const R = rng(hash(prompt + aiName) + (Date.now() % 997));

  const raw = tokenize(prompt, 9);
  if (raw.length === 0) {
    raw.push({ text: 'TOW', display: 'TOW', cat: 'neural', kind: 'word' });
  }

  const total = raw.length;
  const spacing = Math.min(1.35, 9.0 / Math.max(total, 1));
  const embedPositions = computeEmbedPositions(raw);

  const tokens = raw.map((t, i) => ({
    ...t,
    tid: 100 + (hash(t.display) % 899),
    linePos: [+((i - (total - 1) / 2) * spacing).toFixed(2), 0.25, 1.2],
    pos: embedPositions[i],
    attn: +(0.4 + R() * 0.6).toFixed(2),
  }));

  let attention = [];
  for (let i = 0; i < tokens.length; i++) {
    for (let j = i + 1; j < tokens.length; j++) {
      const isNeighbor = j - i === 1;
      const bothContent = tokens[i].kind === 'word' && tokens[j].kind === 'word';
      const w = (isNeighbor ? 0.55 : 0.25) + (bothContent ? 0.35 : 0) + R() * 0.2;
      attention.push({ a: i, b: j, w: +Math.min(1, w).toFixed(2) });
    }
  }
  attention.sort((x, y) => y.w - x.w);
  attention = attention.slice(0, Math.min(6, Math.max(3, tokens.length - 1)));

  const { text: replyText, matched, decision } = buildReply(prompt, aiName, tokens);
  const replyWords = replyText.split(' ').filter(Boolean);
  const response = replyWords.map((w) => ({
    text: w,
    display: w,
    cat: catOfWord(w),
  }));

  const steps = response.map((rt, idx) => {
    const p1 = 0.58 + R() * 0.32;
    const p2 = (1 - p1) * 0.62;
    const p3 = Math.max(0.02, 1 - p1 - p2);
    const pool = DISTRACTORS.filter((d) => d !== rt.text);
    const d1 = pool[Math.floor(R() * pool.length)];
    const d2 = pool.filter((d) => d !== d1)[Math.floor(R() * (pool.length - 1))];

    const topIdx = idx % tokens.length;
    const focus = tokens.map((_, i) => (i === topIdx ? 1 : 0));

    return {
      cands: [
        { display: rt.display, p: p1 },
        { display: d1, p: p2 },
        { display: d2, p: p3 },
      ],
      focus,
      topIdx,
    };
  });

  const skill = {
    type: 'probability_graph',
    title: decision.title,
    items: decision.candidates,
  };

  return { prompt, tokens, attention, response, steps, skill, decision, matched, source: 'local' };
}

export const detokenize = (toks) => toks.map((t) => t.text).join(' ');
