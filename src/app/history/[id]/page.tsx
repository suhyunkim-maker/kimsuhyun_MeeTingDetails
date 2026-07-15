// src/app/history/[id]/page.tsx
'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getMeetingById, saveMeeting, deleteMeeting, toggleActionItem, Meeting, TranscriptSegment } from '../../../lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function MeetingDetailPage({ params }: PageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const meetingId = resolvedParams.id;

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'transcript'>('summary');
  const [transcriptSearch, setTranscriptSearch] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  
  // Quick edit for transcript segment
  const [editingSegmentIndex, setEditingSegmentIndex] = useState<number | null>(null);
  const [editingSegmentText, setEditingSegmentText] = useState('');

  useEffect(() => {
    if (meetingId) {
      const data = getMeetingById(meetingId);
      if (data) {
        setMeeting(data);
        setEditedTitle(data.title);
      }
    }
  }, [meetingId]);

  if (!meeting) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>회의 기록을 찾을 수 없습니다</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>해당 회의 ID는 존재하지 않거나 이미 삭제되었습니다.</p>
        <Link href="/" className="btn btn-primary">
          대시보드로 돌아가기
        </Link>
      </div>
    );
  }

  const handleDelete = () => {
    if (confirm('이 회의 기록을 정말 삭제하시겠습니까? 삭제 후에는 복구할 수 없습니다.')) {
      deleteMeeting(meeting.id);
      router.push('/');
    }
  };

  const handleToggleAction = (itemId: string) => {
    const updated = toggleActionItem(meeting.id, itemId);
    if (updated) {
      setMeeting(updated);
    }
  };

  const handleSaveTitle = () => {
    if (!editedTitle.trim()) return;
    const updated: Meeting = {
      ...meeting,
      title: editedTitle.trim(),
    };
    saveMeeting(updated);
    setMeeting(updated);
    setIsEditingTitle(false);
  };

  const handleStartEditSegment = (index: number, currentText: string) => {
    setEditingSegmentIndex(index);
    setEditingSegmentText(currentText);
  };

  const handleSaveSegment = (index: number) => {
    if (!editingSegmentText.trim()) return;
    const updatedTranscript = [...meeting.transcript];
    updatedTranscript[index] = {
      ...updatedTranscript[index],
      text: editingSegmentText.trim(),
    };
    
    const updated: Meeting = {
      ...meeting,
      transcript: updatedTranscript,
    };
    
    saveMeeting(updated);
    setMeeting(updated);
    setEditingSegmentIndex(null);
  };

  // Export functions
  const handleExportTxt = () => {
    const fileTitle = `Meeting_Summary_${meeting.title.replace(/\s+/g, '_')}`;
    
    // Build textual report
    let content = `=========================================\n`;
    content += `MEETING AI REPORT: ${meeting.title}\n`;
    content += `=========================================\n\n`;
    content += `일시: ${new Date(meeting.date).toLocaleString('ko-KR')}\n`;
    content += `시간: ${Math.floor(meeting.duration / 60)}분 ${meeting.duration % 60}초\n`;
    content += `종합 감정: ${
      meeting.sentiment.label === 'Positive' ? '긍정적' : meeting.sentiment.label === 'Negative' ? '부정적' : '중립적'
    }\n\n`;

    content += `-----------------------------------------\n`;
    content += `1. AI 요약 브리핑\n`;
    content += `-----------------------------------------\n`;
    // Clean list bullet tags
    const cleanSummary = meeting.summary
      .replace(/<ul[^>]*>/g, '')
      .replace(/<\/ul>/g, '')
      .replace(/<li[^>]*>/g, '- ')
      .replace(/<\/li>/g, '\n');
    content += cleanSummary + `\n`;

    content += `-----------------------------------------\n`;
    content += `2. 결정된 액션 아이템\n`;
    content += `-----------------------------------------\n`;
    meeting.actionItems.forEach((item) => {
      content += `[${item.completed ? 'V' : ' '}] ${item.text}\n`;
    });
    content += `\n`;

    content += `-----------------------------------------\n`;
    content += `3. 회의록 전문 스크립트\n`;
    content += `-----------------------------------------\n`;
    meeting.transcript.forEach((t) => {
      content += `[${t.timestamp}] ${t.speaker}: ${t.text}\n`;
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileTitle}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const fileTitle = `Meeting_Raw_${meeting.title.replace(/\s+/g, '_')}`;
    const blob = new Blob([JSON.stringify(meeting, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileTitle}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Format Helper
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}분 ${secs}초`;
  };

  // Highlights search query in transcript strings
  const highlightSearchText = (text: string, search: string) => {
    if (!search.trim()) return text;
    const parts = text.split(new RegExp(`(${search})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === search.toLowerCase() ? (
            <mark key={i} style={{ backgroundColor: 'rgba(251, 191, 36, 0.4)', color: 'var(--text-primary)', padding: '0.1rem 0.25rem', borderRadius: '4px' }}>
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  // Filter transcript segments
  const filteredTranscript = meeting.transcript.filter((t) =>
    t.text.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
    t.speaker.toLowerCase().includes(transcriptSearch.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Back button and Action triggers */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.1rem', height: '1.1rem' }}>
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          대시보드로 돌아가기
        </Link>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={handleExportTxt} className="btn btn-secondary">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1rem', height: '1rem' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            TXT 다운로드
          </button>
          <button onClick={handleExportJson} className="btn btn-secondary">
            RAW JSON
          </button>
          <button onClick={handleDelete} className="btn btn-secondary" style={{ borderColor: 'var(--danger-light)', color: 'var(--danger)' }}>
            삭제
          </button>
        </div>
      </div>

      {/* Meeting Header Title */}
      <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-primary)', padding: '1.5rem', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ flex: 1 }}>
          {isEditingTitle ? (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', width: '100%', maxWidth: '600px' }}>
              <input
                type="text"
                className="input-text"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                style={{ fontSize: '1.5rem', fontWeight: 800, padding: '0.5rem 0.75rem' }}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                autoFocus
              />
              <button onClick={handleSaveTitle} className="btn btn-primary" style={{ padding: '0.6rem 1rem' }}>저장</button>
              <button onClick={() => { setIsEditingTitle(false); setEditedTitle(meeting.title); }} className="btn btn-secondary" style={{ padding: '0.6rem 1rem' }}>취소</button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>{meeting.title}</h1>
              <button
                onClick={() => setIsEditingTitle(true)}
                style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="제목 수정"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.1rem', height: '1.1rem' }}>
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </button>
            </div>
          )}
          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
            <span>
              <strong>일시:</strong> {new Date(meeting.date).toLocaleString('ko-KR')}
            </span>
            <span>
              <strong>녹음 시간:</strong> {formatDuration(meeting.duration)}
            </span>
          </div>
        </div>

        {/* Sentiment score indicator summary card */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>종합 회의 감정</span>
          <span style={{
            fontSize: '1rem',
            fontWeight: 800,
            padding: '0.4rem 1rem',
            borderRadius: '9999px',
            backgroundColor: meeting.sentiment.label === 'Positive' ? 'var(--success-light)' : meeting.sentiment.label === 'Negative' ? 'var(--danger-light)' : 'var(--warning-light)',
            color: meeting.sentiment.label === 'Positive' ? 'var(--success)' : meeting.sentiment.label === 'Negative' ? 'var(--danger)' : 'var(--warning)',
            textTransform: 'uppercase'
          }}>
            {meeting.sentiment.label === 'Positive' ? '😊 긍정적 회의' : meeting.sentiment.label === 'Negative' ? '⚠️ 부정/긴장 상태' : '😐 중립적 분위기'}
          </span>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="tabs-container">
        <button
          onClick={() => setActiveTab('summary')}
          className={`tab-btn ${activeTab === 'summary' ? 'active' : ''}`}
        >
          AI 요약 리포트
        </button>
        <button
          onClick={() => setActiveTab('transcript')}
          className={`tab-btn ${activeTab === 'transcript' ? 'active' : ''}`}
        >
          회의록 전문 ({meeting.transcript.length})
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'summary' ? (
        // AI Summary Tab Content
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
          
          {/* Summary Box */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <Card style={{ height: 'fit-content' }}>
              <CardHeader>
                <CardTitle style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.25rem', height: '1.25rem', color: 'var(--accent-primary)' }}>
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                  AI 요약 브리핑
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}
                  dangerouslySetInnerHTML={{ __html: meeting.summary }}
                />
              </CardContent>
            </Card>

            {/* Sentiment Detail Analysis */}
            <Card>
              <CardHeader>
                <CardTitle style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.25rem', height: '1.25rem', color: 'var(--accent-primary)' }}>
                    <path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z" />
                    <path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                  대화 감정 분석 통계
                </CardTitle>
              </CardHeader>
              <CardContent style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Visual Ratio Bar */}
                <div style={{ display: 'flex', height: '18px', width: '100%', borderRadius: '9px', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)' }}>
                  <div
                    style={{ width: `${meeting.sentiment.positiveRatio}%`, backgroundColor: 'var(--success)', height: '100%' }}
                    title={`긍정적: ${meeting.sentiment.positiveRatio}%`}
                  />
                  <div
                    style={{ width: `${meeting.sentiment.neutralRatio}%`, backgroundColor: 'var(--warning)', height: '100%' }}
                    title={`중립적: ${meeting.sentiment.neutralRatio}%`}
                  />
                  <div
                    style={{ width: `${meeting.sentiment.negativeRatio}%`, backgroundColor: 'var(--danger)', height: '100%' }}
                    title={`부정적: ${meeting.sentiment.negativeRatio}%`}
                  />
                </div>

                {/* Score breakdown metrics */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--success)' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
                    긍정적 ({meeting.sentiment.positiveRatio}%)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--warning)' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--warning)' }} />
                    중립적 ({meeting.sentiment.neutralRatio}%)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--danger)' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--danger)' }} />
                    부정적 ({meeting.sentiment.negativeRatio}%)
                  </div>
                </div>
                
                {/* Descriptive Insight */}
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: '1.5', borderLeft: '3px solid var(--accent-primary)', paddingLeft: '0.75rem', marginTop: '0.25rem' }}>
                  {meeting.sentiment.label === 'Positive' 
                    ? '협조적이고 상호 조율이 원활하게 진행된 회의였습니다. 긍정 반응과 의사결정이 다수 포착되었습니다.' 
                    : meeting.sentiment.label === 'Negative' 
                    ? '회의 과정에서 오류, 병목 또는 지연 사항 등 우려되는 주제가 다소 비중있게 다루어졌습니다.' 
                    : '주요 팩트 및 업무 중심의 의견 교환이 활발히 일어난 중립적인 분위기의 회의였습니다.'}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Action Items Box */}
          <Card>
            <CardHeader>
              <CardTitle style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.25rem', height: '1.25rem', color: 'var(--accent-primary)' }}>
                  <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                액션 아이템 (할 일 목록)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {meeting.actionItems.length === 0 ? (
                <p style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>
                  이 회의에서 도출된 명시적인 할 일이 없습니다.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {meeting.actionItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleToggleAction(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.75rem',
                        padding: '0.75rem 1rem',
                        borderRadius: '12px',
                        border: '1px solid var(--border-primary)',
                        backgroundColor: item.completed ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (!item.completed) e.currentTarget.style.borderColor = 'var(--accent-primary)';
                      }}
                      onMouseLeave={(e) => {
                        if (!item.completed) e.currentTarget.style.borderColor = 'var(--border-primary)';
                      }}
                    >
                      <div
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '6px',
                          border: item.completed ? 'none' : '2px solid var(--text-tertiary)',
                          backgroundColor: item.completed ? 'var(--accent-primary)' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: '0.1rem',
                          color: '#ffffff',
                          fontSize: '0.75rem',
                        }}
                      >
                        {item.completed && '✓'}
                      </div>
                      <span
                        style={{
                          fontSize: '0.95rem',
                          color: item.completed ? 'var(--text-tertiary)' : 'var(--text-primary)',
                          textDecoration: item.completed ? 'line-through' : 'none',
                          lineHeight: '1.4',
                        }}
                      >
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        // Full Transcript Tab Content
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          {/* Transcript Search Control */}
          <div style={{ position: 'relative', width: '100%' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.1rem', height: '1.1rem' }}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              className="input-text"
              placeholder="특정 단어 또는 발화자(화자) 검색..."
              value={transcriptSearch}
              onChange={(e) => setTranscriptSearch(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
          </div>

          {/* List of Transcript segments */}
          <Card>
            <CardContent style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '0.5rem 0' }}>
              {filteredTranscript.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '3rem 0' }}>
                  검색어와 매칭되는 대화 내용이 없습니다.
                </div>
              ) : (
                filteredTranscript.map((segment, index) => {
                  const originalIndex = meeting.transcript.findIndex(
                    (t) => t.timestamp === segment.timestamp && t.text === segment.text
                  );

                  return (
                    <div
                      key={index}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem',
                        borderBottom: '1px solid var(--border-primary)',
                        paddingBottom: '1rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                            {highlightSearchText(segment.speaker, transcriptSearch)}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                            {segment.timestamp}
                          </span>
                        </div>

                        {/* Inline Edit Button */}
                        {editingSegmentIndex !== originalIndex && (
                          <button
                            onClick={() => handleStartEditSegment(originalIndex, segment.text)}
                            style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, transition: 'all 0.2s ease' }}
                            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--accent-primary)'}
                            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-tertiary)'}
                          >
                            수정
                          </button>
                        )}
                      </div>

                      {editingSegmentIndex === originalIndex ? (
                        // Segment Editor Input Row
                        <div style={{ display: 'flex', gap: '0.5rem', width: '100%', marginTop: '0.25rem' }}>
                          <input
                            type="text"
                            className="input-text"
                            value={editingSegmentText}
                            onChange={(e) => setEditingSegmentText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveSegment(originalIndex)}
                            style={{ flex: 1, padding: '0.5rem 0.75rem', fontSize: '0.9rem' }}
                            autoFocus
                          />
                          <button onClick={() => handleSaveSegment(originalIndex)} className="btn btn-primary" style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}>완료</button>
                          <button onClick={() => setEditingSegmentIndex(null)} className="btn btn-secondary" style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}>취소</button>
                        </div>
                      ) : (
                        // Text display
                        <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--text-secondary)', paddingLeft: '0.15rem' }}>
                          {highlightSearchText(segment.text, transcriptSearch)}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
