// src/lib/db.ts

export interface TranscriptSegment {
  speaker: string;
  text: string;
  timestamp: string;
}

export interface ActionItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface SentimentAnalysis {
  label: 'Positive' | 'Neutral' | 'Negative';
  positiveRatio: number;
  neutralRatio: number;
  negativeRatio: number;
}

export interface Meeting {
  id: string;
  title: string;
  date: string;
  duration: number; // in seconds
  transcript: TranscriptSegment[];
  summary: string;
  actionItems: ActionItem[];
  sentiment: SentimentAnalysis;
}

const STORAGE_KEY = 'meeting_ai_history';

// Helper to check if client-side
const isClient = () => typeof window !== 'undefined';

export function getMeetings(): Meeting[] {
  if (!isClient()) return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error reading meetings from localStorage:', error);
    return [];
  }
}

export function getMeetingById(id: string): Meeting | null {
  const meetings = getMeetings();
  return meetings.find((m) => m.id === id) || null;
}

export function saveMeeting(meeting: Meeting): void {
  if (!isClient()) return;
  try {
    const meetings = getMeetings();
    const index = meetings.findIndex((m) => m.id === meeting.id);
    if (index >= 0) {
      meetings[index] = meeting;
    } else {
      meetings.unshift(meeting); // Prepend new meetings
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meetings));
  } catch (error) {
    console.error('Error saving meeting to localStorage:', error);
  }
}

export function deleteMeeting(id: string): void {
  if (!isClient()) return;
  try {
    const meetings = getMeetings();
    const filtered = meetings.filter((m) => m.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Error deleting meeting from localStorage:', error);
  }
}

export function toggleActionItem(meetingId: string, actionItemId: string): Meeting | null {
  const meeting = getMeetingById(meetingId);
  if (!meeting) return null;
  
  meeting.actionItems = meeting.actionItems.map((item) =>
    item.id === actionItemId ? { ...item, completed: !item.completed } : item
  );
  
  saveMeeting(meeting);
  return meeting;
}
