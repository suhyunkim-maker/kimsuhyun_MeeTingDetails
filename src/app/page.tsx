// src/app/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getMeetings, deleteMeeting, Meeting } from '../lib/db';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';

export default function Dashboard() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<string>('All');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Fetch meetings on mount
    setMeetings(getMeetings());
    setIsLoading(false);
  }, []);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating to history page when clicking delete inside the card Link
    if (confirm('이 회의 기록을 영구적으로 삭제하시겠습니까?')) {
      deleteMeeting(id);
      setMeetings(getMeetings());
    }
  };

  // Helper to format duration: seconds -> MM:SS or HH:MM:SS
  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}시간 ${mins}분 ${secs}초`;
    }
    return `${mins}분 ${secs}초`;
  };

  // Helper to format date
  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Filtered meetings
  const filteredMeetings = meetings.filter((meeting) => {
    const matchesSearch =
      meeting.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      meeting.transcript.some((t) => t.text.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesSentiment =
      sentimentFilter === 'All' || meeting.sentiment.label === sentimentFilter;

    return matchesSearch && matchesSentiment;
  });

  // Calculate statistics
  const totalMeetings = meetings.length;
  const totalSeconds = meetings.reduce((acc, curr) => acc + curr.duration, 0);
  const totalDurationStr = () => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    if (hrs > 0) return `${hrs}시간 ${mins}분`;
    return `${mins}분`;
  };

  const totalActionItems = meetings.reduce((acc, curr) => acc + curr.actionItems.length, 0);
  const pendingActionItems = meetings.reduce(
    (acc, curr) => acc + curr.actionItems.filter((i) => !i.completed).length,
    0
  );

  const getSentimentBadgeClass = (label: string) => {
    switch (label) {
      case 'Positive':
        return 'status-indicator status-active';
      case 'Negative':
        return 'status-indicator status-danger';
      default:
        return 'status-indicator status-warning';
    }
  };

  const getSentimentLabelText = (label: string) => {
    switch (label) {
      case 'Positive':
        return '긍정적';
      case 'Negative':
        return '부정적';
      default:
        return '중립적';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '0.25rem', background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            회의 대시보드
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>실시간 기록되고 요약된 회의 목록을 관리하세요.</p>
        </div>
        <Link href="/record" className="btn btn-primary">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ width: '1.1rem', height: '1.1rem' }}
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          새 회의 시작
        </Link>
      </div>

      {/* Stats Widgets */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
        <Card>
          <CardContent style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent-primary)', width: '3rem', height: '3rem', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.5rem', height: '1.5rem' }}>
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>전체 회의</p>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{totalMeetings}개</h2>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ backgroundColor: 'var(--success-light)', color: 'var(--success)', width: '3rem', height: '3rem', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.5rem', height: '1.5rem' }}>
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>누적 녹음 시간</p>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{totalDurationStr()}</h2>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ backgroundColor: 'var(--warning-light)', color: 'var(--warning)', width: '3rem', height: '3rem', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.5rem', height: '1.5rem' }}>
                <path d="m9 11-4 4 4 4" />
                <path d="M5 15h11a4 4 0 0 0 4-4V5" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>남은 액션 아이템</p>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{pendingActionItems} / {totalActionItems}개</h2>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search & Filter Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-primary)', padding: '1rem', borderRadius: '16px', boxShadow: 'var(--shadow-sm)' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.1rem', height: '1.1rem' }}>
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            type="text"
            className="input-text"
            placeholder="회의 제목 또는 스크립트 내용 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <label htmlFor="sentiment-filter" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>감정 분석 필터:</label>
          <select
            id="sentiment-filter"
            className="input-text"
            value={sentimentFilter}
            onChange={(e) => setSentimentFilter(e.target.value)}
            style={{ width: '120px', padding: '0.5rem 0.75rem' }}
          >
            <option value="All">전체 보기</option>
            <option value="Positive">긍정적</option>
            <option value="Neutral">중립적</option>
            <option value="Negative">부정적</option>
          </select>
        </div>
      </div>

      {/* Meetings List */}
      {isLoading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: '220px', borderRadius: '16px' }} />
          ))}
        </div>
      ) : filteredMeetings.length === 0 ? (
        // Empty State
        <div style={{ textAlign: 'center', padding: '4rem 2rem', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-primary)', borderRadius: '24px', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent-primary)', width: '4.5rem', height: '4.5rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '2rem', height: '2rem' }}>
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>회의 기록이 없습니다</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '420px', margin: '0 auto', fontSize: '0.95rem', lineHeight: '1.6' }}>
            {searchQuery || sentimentFilter !== 'All'
              ? '검색어 또는 감정 분석 필터와 매칭되는 회의가 없습니다. 필터를 초기화해 보세요.'
              : '첫 번째 실시간 회의를 시작하여 음성을 인식하고 AI 자동 요약 리포트를 받아보세요!'}
          </p>
          {!(searchQuery || sentimentFilter !== 'All') && (
            <Link href="/record" className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
              첫 회의 시작하기
            </Link>
          )}
        </div>
      ) : (
        // Cards Grid
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {filteredMeetings.map((meeting) => (
            <Link
              href={`/history/${meeting.id}`}
              key={meeting.id}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <Card style={{ display: 'flex', flexDirection: 'column', height: '100%', cursor: 'pointer', position: 'relative' }}>
                <CardHeader>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <span className={getSentimentBadgeClass(meeting.sentiment.label)}>
                      {getSentimentLabelText(meeting.sentiment.label)}
                    </span>
                    <button
                      onClick={(e) => handleDelete(meeting.id, e)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '0.25rem', borderRadius: '6px', transition: 'all 0.2s ease', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--danger)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-tertiary)')}
                      title="회의 삭제"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.1rem', height: '1.1rem' }}>
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  </div>
                  <CardTitle style={{ marginTop: '0.5rem', lineClamp: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {meeting.title}
                  </CardTitle>
                  <CardDescription>{formatDate(meeting.date)}</CardDescription>
                </CardHeader>

                <CardContent style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  {/* Summary preview */}
                  <div
                    style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6', margin: '0.5rem 0 1.5rem 0', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                    dangerouslySetInnerHTML={{ __html: meeting.summary }}
                  />

                  {/* Metadata info */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-primary)', paddingTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-tertiary)', fontWeight: 500 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '0.9rem', height: '0.9rem' }}>
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                      {formatDuration(meeting.duration)}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '0.9rem', height: '0.9rem' }}>
                        <polyline points="9 11 12 14 22 4" />
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                      </svg>
                      할 일 {meeting.actionItems.length}개
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
