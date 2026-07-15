// src/lib/ai.ts
import { TranscriptSegment, ActionItem, SentimentAnalysis } from './db';

interface AIResult {
  summary: string;
  actionItems: ActionItem[];
  sentiment: SentimentAnalysis;
}

export function generateAISummary(transcript: TranscriptSegment[]): AIResult {
  const fullText = transcript.map((t) => t.text).join(' ');

  // Default fallback elements
  let summaryPoints = [
    '프로젝트의 진행 상황과 주요 아젠다에 대해 의견을 조율하고 공유하였습니다.',
    '업무 프로세스 효율화를 위해 구성원 간 역할 분담과 협업 계획을 수립하였습니다.',
    '제시된 아이디어들의 실현 가능성을 진단하고 차주 회의에서 추가 검토하기로 하였습니다.'
  ];
  
  let actionItems: ActionItem[] = [
    { id: '1', text: '회의에서 도출된 사항 관련 세부 실행 안 작성', completed: false },
    { id: '2', text: '담당자별 담당 업무 진행 상황 업데이트 및 공유', completed: false }
  ];

  // Simple heuristic logic to customize results based on contents
  const textLower = fullText.toLowerCase();

  // STT text analysis for specific keywords
  const hasDesign = textLower.includes('디자인') || textLower.includes('화면') || textLower.includes('ui') || textLower.includes('ux') || textLower.includes('design');
  const hasDevelopment = textLower.includes('개발') || textLower.includes('코드') || textLower.includes('서버') || textLower.includes('api') || textLower.includes('db') || textLower.includes('구현');
  const hasSchedule = textLower.includes('일정') || textLower.includes('기한') || textLower.includes('언제') || textLower.includes('마감') || textLower.includes('스케줄');
  const hasMarketing = textLower.includes('마케팅') || textLower.includes('홍보') || textLower.includes('광고') || textLower.includes('고객') || textLower.includes('출시');
  const hasIssue = textLower.includes('문제') || textLower.includes('에러') || textLower.includes('버그') || textLower.includes('오류') || textLower.includes('실패') || textLower.includes('안 됨');

  // Customize summary based on categories
  if (hasDesign || hasDevelopment || hasSchedule || hasMarketing || hasIssue) {
    summaryPoints = [];
    actionItems = [];
    let actId = 1;

    if (hasDesign) {
      summaryPoints.push('사용자 경험(UX) 향상을 위한 신규 디자인 시안과 레이아웃에 대해 논의하였습니다.');
      actionItems.push({ id: String(actId++), text: '회의 피드백을 반영한 디자인 와이어프레임/시안 수정', completed: false });
    }
    if (hasDevelopment) {
      summaryPoints.push('기능 구현 범위 설정 및 백엔드 API 연동, 데이터베이스 스키마 설계에 관해 협의하였습니다.');
      actionItems.push({ id: String(actId++), text: '주요 API 스펙 확정 및 백엔드 개발자 인터페이스 공유', completed: false });
      actionItems.push({ id: String(actId++), text: '프론트엔드 핵심 컴포넌트 마크업 및 기능 연동 작업 착수', completed: false });
    }
    if (hasSchedule) {
      summaryPoints.push('프로젝트 마일스톤에 다른 마감 기한과 파트별 개발 마일스톤 일정을 점검하고 재조정하였습니다.');
      actionItems.push({ id: String(actId++), text: '전체 프로젝트 스프린트 일정표 업데이트 및 캘린더 공유', completed: false });
    }
    if (hasMarketing) {
      summaryPoints.push('제품 홍보 채널 다각화 및 타겟 마케팅 플랜, 신규 브랜딩 캠페인 일정에 관해 이야기 나눴습니다.');
      actionItems.push({ id: String(actId++), text: '마케팅 캠페인 상세 기획안 완성 및 예산안 수립', completed: false });
    }
    if (hasIssue) {
      summaryPoints.push('최근 발생한 기술적 병목 현상 및 시스템 불안정성 유발 버그에 대한 원인 분석과 해결 방안을 검토했습니다.');
      actionItems.push({ id: String(actId++), text: '발견된 핵심 오류 로그 분석 및 긴급 핫픽스 배포', completed: false });
    }
    
    // Add a general wrap-up point
    summaryPoints.push('각 담당자는 논의된 결정 사항을 바탕으로 차주 회의 전까지 할당된 액션 아이템을 완수하기로 동의했습니다.');
  }

  // Heuristic Sentiment calculation based on positive/negative keywords
  let positiveScore = 30;
  let negativeScore = 15;
  let neutralScore = 55;

  const positiveWords = ['좋습', '맞습', '동의', '좋은', '완료', '해결', '성공', '감사', '훌륭', '통과', '다행', '기쁩', '좋다', 'ok', 'yes', 'great', 'perfect', 'awesome'];
  const negativeWords = ['안 됩', '어렵', '오류', '버그', '실패', '지연', '문제', '부족', '힘들', '리스크', '심각', '의문', '거절', '실패', 'error', 'bug', 'fail', 'bad', 'issue'];

  positiveWords.forEach((word) => {
    const matches = (fullText.match(new RegExp(word, 'gi')) || []).length;
    positiveScore += matches * 8;
  });

  negativeWords.forEach((word) => {
    const matches = (fullText.match(new RegExp(word, 'gi')) || []).length;
    negativeScore += matches * 8;
  });

  // Normalize scores to total 100%
  const total = positiveScore + negativeScore + neutralScore;
  const positiveRatio = Math.round((positiveScore / total) * 100);
  const negativeRatio = Math.round((negativeScore / total) * 100);
  const neutralRatio = 100 - positiveRatio - negativeRatio;

  let label: 'Positive' | 'Neutral' | 'Negative' = 'Neutral';
  if (positiveRatio > negativeRatio + 15) {
    label = 'Positive';
  } else if (negativeRatio > positiveRatio + 15) {
    label = 'Negative';
  }

  // Clean formatted HTML/Markdown string for UI summary
  const summaryHtml = summaryPoints
    .map((point) => `<li>${point}</li>`)
    .join('');

  return {
    summary: `<ul style="padding-left: 1.25rem; line-height: 1.7; display: flex; flex-direction: column; gap: 0.5rem;">${summaryHtml}</ul>`,
    actionItems,
    sentiment: {
      label,
      positiveRatio,
      neutralRatio,
      negativeRatio,
    },
  };
}
