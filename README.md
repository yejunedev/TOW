# GlassBox AI — 3D LLM 신경망 시각화 웹앱

`igloo.inc`의 미니멀하고 몽환적인 3D WebGL 공간감과 프로스트 글래스 HUD를 역설계하여, 사용자의 프롬프트가 LLM 내부에서 처리되는 4단계 과정을 3D 공간 애니메이션으로 실시간 시연하는 웹앱입니다.

## 핵심 파이프라인 (4단계)

1. **Tokenize (`01`)**: 입력 문장을 형태소/서브워드 단위로 쪼개어 반투명 얼음·크리스탈 큐브(`MeshPhysicalMaterial`)로 생성하고, 각 큐브 위에 토큰 텍스트와 가상 Token ID(`#tid`)를 3D HTML 라벨로 띄웁니다.
2. **3D Embedding (`02`)**: 768차원 의미 벡터를 3D 의미 공간 좌표(`X, Y, Z`)로 투영해 토큰 큐브들이 각자의 의미 클러스터로 유영하며 배치됩니다.
3. **Attention & MCP Gate (`03`)**: 연관성이 높은 토큰 큐브들 사이에 빛나는 3D 곡선(`QuadraticBezierLine`) 시냅스를 연결합니다. `GitHub`, `파일`, `일정` 관련 키워드가 포함되면 외곽의 **MCP 외부 데이터 게이트**와 굵은 에너지 빔 및 데이터 패킷이 연결됩니다.
4. **Next-Token Prob (`04`)**: 우측 프로스트 글래스 HUD 패널에서 답변을 한 토큰씩 생성하며, 매 스텝 고민 중인 상위 3개 후보 단어의 Softmax 확률(%) 막대 그래프를 실시간으로 보여줍니다.

## 주요 파일

- `src/sim/categories.js` — 의미 클러스터 좌표 및 MCP 게이트 정의
- `src/sim/simulate.js` — 한국어·영어 서브워드 토크나이저, 3D 임베딩 투영, 어텐션 가중치 행렬, 다음 토큰 확률 분포 시뮬레이터
- `src/store.js` — 파이프라인 단계, 자동/단계별 재생, 역설계 인스펙터 상태 관리 (`zustand`)
- `src/three/TokenField.jsx` — 반투명 크리스탈 3D 토큰 큐브 및 3D HTML 라벨
- `src/three/AttentionWeb.jsx` — `QuadraticBezierLine` 기반 어텐션 시냅스 및 MCP 외부 게이트 에너지 빔
- `src/three/Scene.jsx` — 안개(`fogExp2`), 무한 그리드, 조명(`Lightformer`), 마우스 패럴랙스 및 인스펙터 카메라 리그
- `src/ui/Hud.jsx` — 좌측 4단계 파이프라인 스테퍼, 우측 상단 역설계 인스펙터, 하단 프롬프트 입력창 및 재생 컨트롤러
- `src/ui/ResultPanel.jsx` — 우측 디코더 패널 (토큰 분해 칩, MCP 게이트 상태, 상위 3개 후보 단어 확률 막대 그래프, 실시간 생성 스트림)
