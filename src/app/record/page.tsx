// src/app/record/page.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import { saveMeeting, Meeting } from '../../lib/db';
import { generateAISummary } from '../../lib/ai';
import { saveToNotion } from '../actions';
import Waveform from '../../components/ui/Waveform';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

export default function RecordPage() {
  const router = useRouter();
  
  // Custom hook for speech-to-text
  const {
    isRecording,
    isPaused,
    transcript,
    interimText,
    supported,
    isSimulated,
    volume,
    startRecording,
    pauseRecording,
    stopRecording,
    clearTranscript,
  } = useSpeechToText();

  // State for meeting title & timer
  const [meetingTitle, setMeetingTitle] = useState('');
  const [seconds, setSeconds] = useState(0);

  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Set default title on mount
  useEffect(() => {
    const now = new Date();
    const formattedDate = now.toISOString().split('T')[0];
    const formattedTime = now.toTimeString().split(' ')[0].substring(0, 5);
    setMeetingTitle(`회의_${formattedDate}_${formattedTime.replace(':', '')}`);
  }, []);

  // Timer logic
  useEffect(() => {
    if (isRecording && !isPaused) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRecording, isPaused]);

  // Scroll to bottom of transcript box
  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [transcript, interimText]);

  // Format seconds -> HH:MM:SS
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    const pad = (num: number) => String(num).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  };

  // Handle Stop & Save
  const handleSave = async () => {
    if (transcript.length === 0) {
      alert('녹음된 내용이 없습니다. 먼저 녹음을 진행해주세요.');
      return;
    }

    // Stop recording processes
    stopRecording();

    const title = meetingTitle.trim() || '제목 없는 회의';
    const id = Math.random().toString(36).substring(2, 11);

    // Save to Notion using Server Action
    try {
      const notionResult = await saveToNotion(title);
      if (notionResult.success) {
        console.log('Notion에 성공적으로 저장되었습니다. Page ID:', notionResult.pageId);
      } else {
        console.error('Notion 저장 실패:', notionResult.error);
        alert(`노션 저장 실패: ${notionResult.error}\n(로컬 회의록은 계속해서 저장됩니다.)`);
      }
    } catch (err) {
      console.error('Notion 호출 중 에러 발생:', err);
    }

    // Call Mock AI Summarizer
    const aiResult = generateAISummary(transcript);

    const newMeeting: Meeting = {
      id,
      title,
      date: new Date().toISOString(),
      duration: seconds,
      transcript,
      summary: aiResult.summary,
      actionItems: aiResult.actionItems,
      sentiment: aiResult.sentiment,
    };

    // Save to database
    saveMeeting(newMeeting);

    // Redirect to history page
    router.push(`/history/${id}`);
  };

  // Handle Reset/Clear
  const handleReset = () => {
    if (confirm('현재 진행한 녹음 기록이 모두 지워집니다. 계속하시겠습니까?')) {
      stopRecording();
      clearTranscript();
      setSeconds(0);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
      {/* Page Header */}
      <div>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '0.25rem', background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          실시간 회의 녹음
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>음성 인식을 통한 실시간 속기 및 회의 분석을 실행합니다.</p>
      </div>

      {/* Configuration & Meta */}
      <Card>
        <CardContent style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="meeting-title" style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
              회의 제목
            </label>
            <input
              id="meeting-title"
              type="text"
              className="input-text"
              placeholder="회의 제목을 입력하세요"
              value={meetingTitle}
              onChange={(e) => setMeetingTitle(e.target.value)}
              disabled={isRecording}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-tertiary)', padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid var(--border-primary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isRecording && !isPaused ? 'var(--danger)' : 'var(--text-tertiary)', animation: isRecording && !isPaused ? 'skeletonPulse 1.2s infinite ease-in-out' : 'none' }}></span>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>진행 상태:</span>
              <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>
                {isRecording ? (isPaused ? '일시 중지됨' : '녹음 중') : '대기 중'}
              </span>
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'monospace', color: isRecording && !isPaused ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
              {formatTime(seconds)}
            </div>
          </div>

          {/* Simulator Info Banner */}
          {isSimulated && isRecording && (
            <div style={{ display: 'flex', gap: '0.75rem', backgroundColor: 'var(--accent-light)', border: '1px solid var(--border-hover)', borderRadius: '12px', padding: '1rem', color: 'var(--accent-primary)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.25rem', height: '1.25rem', flexShrink: 0 }}>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <div style={{ fontSize: '0.85rem', lineHeight: '1.5' }}>
                <strong style={{ display: 'block', marginBottom: '0.15rem' }}>가상 시뮬레이션 동작 중</strong>
                브라우저 Speech API 미지원 혹은 마이크 권한 차단으로 가상 회의 대화 데이터가 자동 입력되고 있습니다. (화면을 보며 요약 및 결과 기능을 온전히 테스트할 수 있습니다.)
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Waveform Visualizer */}
      <Waveform isRecording={isRecording} isPaused={isPaused} volume={volume} />

      {/* Realtime Transcript Panel */}
      <Card style={{ display: 'flex', flexDirection: 'column', height: '360px' }}>
        <CardHeader style={{ borderBottom: '1px solid var(--border-primary)', paddingBottom: '0.75rem' }}>
          <CardTitle style={{ fontSize: '1.1rem' }}>실시간 스크립트 작성</CardTitle>
        </CardHeader>
        <CardContent style={{ flex: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--bg-tertiary)', borderRadius: '12px', marginTop: '0.75rem' }}>
          {transcript.length === 0 && !interimText && (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>
              <p>기록된 회의 음성이 여기에 표시됩니다.</p>
              <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>하단의 녹음 시작 버튼을 누르고 말씀하세요.</p>
            </div>
          )}

          {transcript.map((item, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
                alignSelf: 'flex-start',
                width: '100%',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                  {item.speaker}
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                  {item.timestamp}
                </span>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-primary)',
                  padding: '0.75rem 1rem',
                  borderRadius: '0 14px 14px 14px',
                  fontSize: '0.95rem',
                  lineHeight: '1.6',
                  color: 'var(--text-primary)',
                  maxWidth: '85%',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {item.text}
              </div>
            </div>
          ))}

          {/* Interim (Currently Speaking) Text */}
          {interimText && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
                width: '100%',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-tertiary)' }}>
                  음성 분석 중...
                </span>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--accent-light)',
                  border: '1px dashed var(--border-hover)',
                  padding: '0.75rem 1rem',
                  borderRadius: '0 14px 14px 14px',
                  fontSize: '0.95rem',
                  lineHeight: '1.6',
                  color: 'var(--text-secondary)',
                  maxWidth: '85%',
                  fontStyle: 'italic',
                }}
              >
                {interimText}
                <span style={{ display: 'inline-flex', gap: '2px', marginLeft: '0.25rem' }}>
                  <span className="pulse-bar" style={{ width: '2px', height: '10px', animation: 'pulseWave 0.8s infinite 0.1s' }}></span>
                  <span className="pulse-bar" style={{ width: '2px', height: '10px', animation: 'pulseWave 0.8s infinite 0.3s' }}></span>
                  <span className="pulse-bar" style={{ width: '2px', height: '10px', animation: 'pulseWave 0.8s infinite 0.5s' }}></span>
                </span>
              </div>
            </div>
          )}
          <div ref={transcriptEndRef} />
        </CardContent>
      </Card>

      {/* Control Actions Bar */}
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        {!isRecording ? (
          <button onClick={startRecording} className="btn btn-primary" style={{ padding: '0.75rem 2rem' }}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" style={{ width: '1.2rem', height: '1.2rem' }}>
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2a1 1 0 0 0-2 0v2a9 9 0 0 0 8 8.94V21a1 1 0 0 0 2 0v-2.06A9 9 0 0 0 21 12v-2a1 1 0 0 0-2 0Z" />
            </svg>
            녹음 시작
          </button>
        ) : (
          <>
            {isPaused ? (
              <button onClick={startRecording} className="btn btn-secondary" style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.2rem', height: '1.2rem' }}>
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                재개하기
              </button>
            ) : (
              <button onClick={pauseRecording} className="btn btn-secondary" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.2rem', height: '1.2rem' }}>
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
                일시 중지
              </button>
            )}

            <button onClick={handleSave} className="btn btn-danger" disabled={transcript.length === 0} style={{ padding: '0.75rem 2rem' }}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.2rem', height: '1.2rem' }}>
                <rect x="4" y="4" width="16" height="16" rx="2" ry="2" />
              </svg>
              녹음 종료 및 저장
            </button>

            <button onClick={handleReset} className="btn btn-secondary">
              초기화
            </button>
          </>
        )}
      </div>
    </div>
  );
}
