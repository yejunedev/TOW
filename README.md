# TOW — 3D AI Visualizer

사용자의 프롬프트가 LLM 내부에서 처리되는 4단계 추론 과정을 미니멀한 3D WebGL 공간과 프로스트 글래스 HUD로 실시간 시각화하는 웹앱입니다.

## 주요 기능

### 1. 3단계 수직 3D 공간 (Vertical Chambers)
마우스 휠, 상하 드래그, 방향키 또는 우측 레일 HUD를 통해 3개의 3D 공간 레이어를 이동할 수 있으며, 좌우 드래그로 3D 씬을 회전시킬 수 있습니다.

- **01. 추론 아레나 (`NEURAL TOKEN VISUALIZER`)**: 프롬프트 입력부터 최종 답변 생성까지의 4단계 파이프라인을 실시간 3D 애니메이션으로 시연
- **02. 토폴로지 갤러리 (`ARCHITECTURAL MODULES`)**: AI 아키텍처 모듈을 3D 공간에서 탐색
- **03. 코어 인스펙터**: AI 에이전트 코어 및 시각화 옵션 인스펙션

### 2. LLM 추론 4단계 파이프라인
1. **01. 토큰 분해 (`tokenize`)**: 입력 문장을 서브워드 단위로 분할해 반투명 3D 토큰 큐브와 Token ID로 표시
2. **02. 벡터 배치 (`embed`)**: 의미 벡터를 3D 의미 공간 좌표(`X, Y, Z`)로 투영해 클러스터별로 배치
3. **03. 어텐션 연결 (`attend`)**: 연관성이 높은 토큰 큐브 간 3D 곡선(`QuadraticBezierLine`) 시냅스 연결 및 MCP 외부 게이트 연동 표현
4. **04. 확률 예측 (`generate`)**: 상위 3개 후보 응답/시나리오의 확률(%) 및 채택 근거와 함께 실시간 답변 생성

### 3. 시뮬레이터 & 라이브 AI API 지원
- 기본 내장 로컬 시뮬레이터로 별도 설정 없이 바로 체험 가능
- Gemini, Groq, OpenRouter, OpenAI API 키를 연동해 실시간 LLM 응답 및 후보 확률 분석 지원

## 실행 방법

```bash
npm install
npm run dev
```

프로덕션 빌드:

```bash
npm run build
npm run preview
```

## 기술 스택

- **Frontend**: React 19, Vite 7, Tailwind CSS v4
- **3D / WebGL**: Three.js, `@react-three/fiber`, `@react-three/drei`
- **State**: Zustand

## 주요 파일 구조

- `src/App.jsx` — 3D 씬, HUD 배치 및 드래그/휠/키보드 내비게이션 제어
- `src/store.js` — 3D 레이어, 파이프라인 단계, 라이브 LLM API 연동 및 앱 상태 관리 (`zustand`)
- `src/sim/categories.js` — 의미 클러스터 좌표 및 MCP 게이트 정의
- `src/sim/simulate.js` — 토크나이저, 3D 임베딩 투영, 어텐션 가중치 및 후보 확률 시뮬레이터
- `src/three/Scene.jsx` — 3D 캔버스, 조명, 안개 및 카메라 컨트롤
- `src/three/VerticalWorld.jsx` — 3개 수직 3D 공간 레이어 구성
- `src/three/AiAgent.jsx` — TOW 3D AI 코어 에이전트 오브젝트
- `src/three/HoloStage.jsx` — 3D 홀로그램 스테이지 및 베이스 구조
- `src/three/TokenField.jsx` — 3D 토큰 큐브 및 3D 라벨 렌더링
- `src/three/AttentionWeb.jsx` — 어텐션 시냅스 곡선 및 데이터 빔 렌더링
- `src/three/layout.js` — 3D 공간 배치 유틸리티
- `src/ui/Hud.jsx` — 상단 바, 우측 수직 3탭 레일, 하단 프롬프트 입력 및 컨트롤 Dock
