// Restrained architectural slate/glacial palette for semantic token classes
export const CATS = {
  special: { label: 'SYSTEM', color: '#64748b', center: [0, -0.2, 0] },
  architecture: {
    label: 'SYSTEM / CODE',
    color: '#475569',
    center: [-3.2, 1.1, -1.0],
    re: /git|github|commit|커밋|코드|폴더|프로젝트|구조|아키텍처|로컬|모듈|레포/i,
  },
  neural: {
    label: 'NEURAL / LOGIC',
    color: '#526d82',
    center: [3.2, 1.1, -1.2],
    re: /transformer|어텐션|attention|토큰|신경망|벡터|임베딩|메커니즘|확률|학습|모델|추론/i,
  },
  query: {
    label: 'INQUIRY',
    color: '#64748b',
    center: [-1.8, -0.5, 1.3],
    re: /어떻게|무엇|왜|설명|분석|요약|비교|확인|구조/i,
  },
  action: {
    label: 'OPERATION',
    color: '#334155',
    center: [1.5, -0.4, 1.2],
    re: /정리|생성|계산|탐색|실행|매핑|연결|변환/i,
  },
  function: { label: 'SYNTAX', color: '#94a3b8', center: [2.2, -1.1, 0.5] },
  concept: { label: 'SEMANTIC', color: '#5c728a', center: [0, 1.5, -1.8] },
};

export const CAT_KEYS = Object.keys(CATS);

const FUNCTION_WORDS = /^(그리고|및|또|더|내|the|a|an|to|of|and|is|are|for|in|on|it)$/i;

export function catOfWord(word) {
  if (FUNCTION_WORDS.test(word)) return 'function';
  for (const key of ['architecture', 'neural', 'query', 'action']) {
    if (CATS[key].re.test(word)) return key;
  }
  return 'concept';
}
