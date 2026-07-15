// src/components/ui/Waveform.tsx
'use client';

import { useEffect, useRef } from 'react';

interface WaveformProps {
  isRecording: boolean;
  isPaused: boolean;
  volume: number; // 0 to 100
}

export default function Waveform({ isRecording, isPaused, volume }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    
    // Set high-DPI scaling
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const draw = () => {
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;

      // Clear with background color matching variables (using transparency for dark/light)
      ctx.clearRect(0, 0, width, height);

      const isThemeDark = document.documentElement.getAttribute('data-theme') === 'dark';
      
      // Select wave color
      const accentPrimary = isThemeDark ? '#818cf8' : '#6366f1';
      const accentSecondary = isThemeDark ? '#a78bfa' : '#8b5cf6';

      // Wave configurations (Multiple sine waves overlay)
      const waves = [
        { amplitude: 0.8, frequency: 0.015, speed: 0.08, color: accentPrimary, opacity: 0.8 },
        { amplitude: 0.5, frequency: 0.025, speed: -0.05, color: accentSecondary, opacity: 0.5 },
        { amplitude: 0.3, frequency: 0.01, speed: 0.03, color: isThemeDark ? '#34d399' : '#10b981', opacity: 0.3 }
      ];

      // Base amplitude scaling factor
      // When recording is active, we scale by volume level. Otherwise, flat/resting ripple.
      let amplitudeMultiplier = 2; // Flat baseline
      if (isRecording && !isPaused) {
        amplitudeMultiplier = 2 + (volume / 100) * (height / 2.5);
      } else if (isRecording && isPaused) {
        amplitudeMultiplier = 4; // Tiny ripple when paused
      }

      phaseRef.current += 0.05;

      // Draw waves
      waves.forEach((wave) => {
        ctx.beginPath();
        ctx.strokeStyle = wave.color;
        ctx.globalAlpha = wave.opacity;
        ctx.lineWidth = wave.amplitude === 0.8 ? 2.5 : 1.5;

        for (let x = 0; x < width; x++) {
          // Calculate y offset with sine formula
          const y = height / 2 + 
            Math.sin(x * wave.frequency + phaseRef.current * wave.speed) * 
            (wave.amplitude * amplitudeMultiplier);
          
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      });

      ctx.globalAlpha = 1.0;
      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isRecording, isPaused, volume]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '140px', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      {!isRecording && (
        <span style={{ position: 'absolute', color: 'var(--text-tertiary)', fontSize: '0.875rem', fontWeight: 500, pointerEvents: 'none' }}>
          대기 중... 녹음 버튼을 눌러 시작하세요.
        </span>
      )}
      {isRecording && isPaused && (
        <span style={{ position: 'absolute', color: 'var(--warning)', fontSize: '0.875rem', fontWeight: 600, pointerEvents: 'none', backgroundColor: 'var(--warning-light)', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>
          일시 중지됨
        </span>
      )}
      {isRecording && !isPaused && (
        <div style={{ position: 'absolute', bottom: '10px', right: '12px', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span style={{ display: 'inline-block', width: '6px', height: '6px', backgroundColor: 'var(--danger)', borderRadius: '50%', animation: 'skeletonPulse 1s infinite ease-in-out' }}></span>
          <span style={{ color: 'var(--danger)', fontSize: '0.75rem', fontWeight: 700 }}>REC</span>
        </div>
      )}
    </div>
  );
}
