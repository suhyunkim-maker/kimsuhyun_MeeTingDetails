src/
├── app/
│   ├── layout.tsx          # 전체 레이아웃 (GNB 포함)
│   ├── page.tsx            # 메인 대시보드 (회의 리스트)
│   ├── record/
│   │   └── page.tsx        # 실시간 STT 녹음 페이지
│   └── history/
│       └── [id]/
│           └── page.tsx    # 회의 상세 결과 및 AI 요약 페이지
├── components/
│   ├── ui/                 # 버튼, 카드 등 공통 컴포넌트
│   ├── record/             # 녹음 관련 전용 컴포넌트
│   └── layout/             # Navigation 등 레이아웃 컴포넌트
├── hooks/                  # useSpeechToText 등 커스텀 훅 (Step 2 예정)
└── lib/                    # 유틸리티 함수 및 API 설정