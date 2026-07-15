// src/hooks/useSpeechToText.ts
import { useState, useEffect, useRef } from 'react';
import { TranscriptSegment } from '../lib/db';

export interface UseSpeechToTextReturn {
  isRecording: boolean;
  isPaused: boolean;
  transcript: TranscriptSegment[];
  interimText: string;
  supported: boolean;
  isSimulated: boolean;
  volume: number;
  startRecording: () => void;
  pauseRecording: () => void;
  stopRecording: () => void;
  clearTranscript: () => void;
}

// Sample dialogues for simulated meetings
const SIMULATED_DIALOGUES = [
  { speaker: '소라 (PM)', text: '안녕하세요 여러분, 오늘 모바일 앱 신규 UI 디자인 검토와 백엔드 API 명세 설계를 위해 모였습니다.' },
  { speaker: '민수 (디자이너)', text: '네, 안녕하세요. 기존 앱의 피드백을 반영하여 메인 화면과 상세 화면의 레이아웃 시안을 수정해 보았는데요.' },
  { speaker: '민수 (디자이너)', text: '글꼴 가독성을 개선하고 버튼 크기를 늘려 클릭 정확도를 높였습니다. 색상은 인디고와 바이올렛 톤의 다크 모드로 조율해봤습니다.' },
  { speaker: '지호 (개발자)', text: '오, 수정된 다크 모드 시안 정말 이쁘네요! 혹시 메인 대시보드 리스트의 스크롤 인터랙션도 기획하신 게 있으신가요?' },
  { speaker: '민수 (디자이너)', text: '네, 스크롤할 때 상단 헤더가 흐릿한 유리 효과(Glassmorphism)로 고정되도록 디자인 가이드에 정의했습니다.' },
  { speaker: '지호 (개발자)', text: '좋습니다! CSS Backdrop-filter를 활용해 흐림 효과를 완벽하게 구현할 수 있겠네요.' },
  { speaker: '지호 (개발자)', text: '그리고 백엔드 API 연결 부분 말인데, 데이터가 로컬 스토리지에 저장되어 가져오는지 아니면 서버 API를 개발해야 하는지 확정해야 합니다.' },
  { speaker: '소라 (PM)', text: '이번 스프린트에서는 웹 브라우저의 로컬 스토리지를 데이터베이스로 활용하여 우선 완성하는 방향으로 하겠습니다.' },
  { speaker: '지호 (개발자)', text: '네, 알겠습니다. 그럼 데이터 모델링은 LocalStorage 인터페이스로 정의하여 연동 작업을 진행하겠습니다. 다음 주 화요일까지 구현하겠습니다.' },
  { speaker: '소라 (PM)', text: '완벽합니다. 민수님은 회의 내용을 반영해서 이번 주 금요일까지 최종 피그마 디자인 시안을 업데이트해 주실 수 있을까요?' },
  { speaker: '민수 (디자이너)', text: '네, 가능합니다. 지호님 개발 진행하실 수 있도록 피드백 반영한 최종 와이어프레임을 디자인 가이드에 빠르게 전달할게요.' },
  { speaker: '소라 (PM)', text: '좋습니다. 오늘 회의는 이것으로 마치고, 결정된 디자인과 API 일정 기반으로 차주 화요일에 다시 현황 공유하도록 하겠습니다. 수고하셨습니다!' }
];

export function useSpeechToText(): UseSpeechToTextReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptSegment[]>([]);
  const [interimText, setInterimText] = useState('');
  const [supported, setSupported] = useState(true);
  const [isSimulated, setIsSimulated] = useState(false);
  const [volume, setVolume] = useState(0);

  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const microphoneRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const simulationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const simulationIndexRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);

  // Initialize Web Speech Recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (!SpeechRecognition) {
        setSupported(false);
        setIsSimulated(true); // Automatically fallback to simulator
      } else {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'ko-KR'; // Korean default

        rec.onresult = (event: any) => {
          let interim = '';
          let finalSegments: TranscriptSegment[] = [];

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const result = event.results[i];
            const text = result[0].transcript;
            
            if (result.isFinal) {
              const now = new Date();
              const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              
              // We'll alternate speakers for a realistic transcription list
              const speakers = ['참가자 A', '참가자 B'];
              const speaker = speakers[Math.floor(Math.random() * speakers.length)];
              
              finalSegments.push({
                speaker,
                text: text.trim(),
                timestamp
              });
            } else {
              interim += text;
            }
          }

          if (finalSegments.length > 0) {
            setTranscript((prev) => [...prev, ...finalSegments]);
            setInterimText('');
          } else {
            setInterimText(interim);
          }
        };

        rec.onend = () => {
          // Restart recognition automatically if we're still recording
          if (isRecording && !isPaused && !isSimulated) {
            try {
              recognitionRef.current.start();
            } catch (err) {
              console.error('Failed to restart speech recognition:', err);
            }
          }
        };

        rec.onerror = (event: any) => {
          console.warn('Speech recognition error:', event.error);
          if (event.error === 'not-allowed') {
            setIsSimulated(true); // Switch to simulator on mic block
          }
        };

        recognitionRef.current = rec;
      }
    }

    return () => {
      stopAudioAnalysis();
      stopSimulation();
    };
  }, [isRecording, isPaused, isSimulated]);

  // Audio analyzer setup
  const startAudioAnalysis = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      microphoneRef.current = source;
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        
        // Calculate average volume
        let values = 0;
        for (let i = 0; i < bufferLength; i++) {
          values += dataArray[i];
        }
        const average = values / bufferLength;
        // Normalize volume to 0 - 100
        setVolume(Math.min(100, Math.round((average / 128) * 100)));
        animationFrameRef.current = requestAnimationFrame(checkVolume);
      };

      checkVolume();
    } catch (err) {
      console.warn('Mic access denied or error. Simulating audio levels.', err);
      setIsSimulated(true);
      simulateVolumeLevels();
    }
  };

  const stopAudioAnalysis = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (microphoneRef.current) {
      microphoneRef.current.disconnect();
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    setVolume(0);
  };

  // Simulate volume pulses for visualizer when microphone is unavailable/blocked
  const simulateVolumeLevels = () => {
    const updateSimulatedVolume = () => {
      if (!isRecording || isPaused) {
        setVolume(0);
        return;
      }
      // Generate some nice looking random audio waves
      const randVolume = Math.floor(Math.random() * 50) + 10; // 10% to 60%
      setVolume(randVolume);
      
      // Call recursively via requestAnimationFrame for smooth animations
      animationFrameRef.current = requestAnimationFrame(() => {
        setTimeout(updateSimulatedVolume, 80); // slow down updates slightly
      });
    };
    updateSimulatedVolume();
  };

  // Simulation timeline logic
  const startSimulation = () => {
    stopSimulation();
    simulationIndexRef.current = 0;
    
    // Set first dialogue immediately
    addSimulatedDialogue();

    simulationIntervalRef.current = setInterval(() => {
      addSimulatedDialogue();
    }, 6000); // add a sentence every 6 seconds
  };

  const addSimulatedDialogue = () => {
    if (simulationIndexRef.current >= SIMULATED_DIALOGUES.length) {
      // Loop simulator or stop
      simulationIndexRef.current = 0;
    }
    
    const dialogue = SIMULATED_DIALOGUES[simulationIndexRef.current];
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    setTranscript((prev) => [
      ...prev,
      {
        speaker: dialogue.speaker,
        text: dialogue.text,
        timestamp
      }
    ]);

    simulationIndexRef.current += 1;
  };

  const stopSimulation = () => {
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
  };

  // Control Actions
  const startRecording = () => {
    setIsRecording(true);
    setIsPaused(false);

    if (isSimulated) {
      startSimulation();
      simulateVolumeLevels();
    } else {
      try {
        recognitionRef.current.start();
        startAudioAnalysis();
      } catch (err) {
        console.warn('Fallback to simulator due to speech recognition startup error:', err);
        setIsSimulated(true);
        startSimulation();
        simulateVolumeLevels();
      }
    }
  };

  const pauseRecording = () => {
    setIsPaused(true);
    stopAudioAnalysis();
    
    if (isSimulated) {
      stopSimulation();
    } else {
      recognitionRef.current.stop();
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    setIsPaused(false);
    stopAudioAnalysis();

    if (isSimulated) {
      stopSimulation();
    } else {
      recognitionRef.current.stop();
    }
    setInterimText('');
  };

  const clearTranscript = () => {
    setTranscript([]);
    setInterimText('');
    simulationIndexRef.current = 0;
  };

  return {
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
    clearTranscript
  };
}
