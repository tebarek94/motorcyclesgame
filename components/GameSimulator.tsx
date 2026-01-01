
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameState, Obstacle } from '../types';

const CANVAS_WIDTH = 360;
const CANVAS_HEIGHT = 600;
const LANE_COUNT = 3;
const LANE_WIDTH = CANVAS_WIDTH / LANE_COUNT;

// Detailed SVG Data for High-Fidelity Assets
const ASSETS = {
  // Ultra-detailed top-down Sports Bike
  bike: `data:image/svg+xml;base64,${btoa(`
    <svg width="60" height="120" viewBox="0 0 60 120" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="fairingGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#1e40af;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#3b82f6;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#1e40af;stop-opacity:1" />
        </linearGradient>
      </defs>
      <!-- Shadow -->
      <ellipse cx="30" cy="65" rx="18" ry="50" fill="rgba(0,0,0,0.3)" />
      <!-- Main Chassis -->
      <rect x="24" y="10" width="12" height="100" rx="6" fill="#111"/>
      <!-- Rear Swingarm -->
      <rect x="22" y="80" width="16" height="30" rx="2" fill="#222"/>
      <!-- Engine Block -->
      <rect x="20" y="45" width="20" height="25" rx="4" fill="#334155"/>
      <!-- Fairing / Bodywork -->
      <path d="M18 35 Q30 20 42 35 L45 80 Q30 95 15 80 Z" fill="url(#fairingGrad)"/>
      <path d="M22 30 L38 30 L35 45 L25 45 Z" fill="#0f172a"/> <!-- Tank detail -->
      <!-- Handlebars & Triple Tree -->
      <rect x="12" y="32" width="36" height="6" rx="3" fill="#111"/>
      <rect x="10" y="30" width="8" height="10" rx="2" fill="#444"/> <!-- Grip L -->
      <rect x="42" y="30" width="8" height="10" rx="2" fill="#444"/> <!-- Grip R -->
      <!-- Front Cowl & Windshield -->
      <path d="M22 15 Q30 5 38 15 L35 30 L25 30 Z" fill="#1e293b"/>
      <path d="M25 15 Q30 10 35 15 L33 25 L27 25 Z" fill="rgba(255,255,255,0.2)"/> <!-- Windshield -->
      <!-- Tires -->
      <rect x="25" y="100" width="10" height="15" rx="4" fill="#000"/> <!-- Rear -->
      <rect x="26" y="5" width="8" height="12" rx="4" fill="#000"/> <!-- Front -->
      <!-- Lights -->
      <rect x="27" y="5" width="6" height="4" fill="#fbbf24" opacity="0.8"/> <!-- Headlight -->
      <rect x="28" y="112" width="4" height="3" fill="#ef4444"/> <!-- Tail light -->
    </svg>
  `)}`,
  // Detailed Vehicles
  car1: `data:image/svg+xml;base64,${btoa(`
    <svg width="80" height="150" viewBox="0 0 80 150" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="5" width="60" height="140" rx="12" fill="#991b1b"/>
      <rect x="15" y="40" width="50" height="60" rx="8" fill="#1e293b"/>
      <rect x="18" y="25" width="44" height="15" rx="4" fill="rgba(255,255,255,0.2)"/>
      <rect x="18" y="105" width="44" height="10" rx="2" fill="rgba(255,255,255,0.1)"/>
    </svg>
  `)}`,
  car2: `data:image/svg+xml;base64,${btoa(`
    <svg width="85" height="160" viewBox="0 0 85 160" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="5" width="75" height="150" rx="10" fill="#d97706"/>
      <rect x="12" y="35" width="61" height="95" rx="6" fill="#334155"/>
      <rect x="15" y="18" width="55" height="15" rx="3" fill="rgba(255,255,255,0.2)"/>
    </svg>
  `)}`,
  truck: `data:image/svg+xml;base64,${btoa(`
    <svg width="90" height="220" viewBox="0 0 90 220" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="60" width="80" height="155" rx="4" fill="#475569"/>
      <rect x="10" y="5" width="70" height="55" rx="6" fill="#1e293b"/>
      <rect x="5" y="55" width="80" height="10" fill="#334155"/>
    </svg>
  `)}`
};

interface Particle {
  x: number; y: number; life: number; vx: number; vy: number; color: string; size: number;
}

interface ScorePopup {
  id: number; x: number; y: number; text: string; life: number;
}

const GameSimulator: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(5);
  const [nitro, setNitro] = useState(100);
  const [isBoosting, setIsBoosting] = useState(false);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  
  const bikeX = useRef(LANE_WIDTH * 1.5);
  const targetLane = useRef(1);
  const bikeRotation = useRef(0);
  const roadOffset = useRef(0);
  const shake = useRef(0);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const obstacleIdRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);
  const tireMarksRef = useRef<{x: number, y: number, life: number}[]>([]);
  const popupsRef = useRef<ScorePopup[]>([]);
  const frameCountRef = useRef(0);
  const images = useRef<Record<string, HTMLImageElement>>({});

  const audioCtx = useRef<AudioContext | null>(null);
  const engineOsc = useRef<OscillatorNode | null>(null);
  const engineGain = useRef<GainNode | null>(null);

  useEffect(() => {
    Object.entries(ASSETS).forEach(([key, src]) => {
      const img = new Image();
      img.src = src;
      images.current[key] = img;
    });
  }, []);

  const initAudio = () => {
    if (audioCtx.current) return;
    audioCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    engineOsc.current = audioCtx.current.createOscillator();
    engineGain.current = audioCtx.current.createGain();
    engineOsc.current.type = 'sawtooth';
    engineOsc.current.frequency.setValueAtTime(60, audioCtx.current.currentTime);
    engineGain.current.gain.setValueAtTime(0, audioCtx.current.currentTime);
    engineOsc.current.connect(engineGain.current);
    engineGain.current.connect(audioCtx.current.destination);
    engineOsc.current.start();
  };

  const playSound = (type: 'crash' | 'miss' | 'boost') => {
    if (!audioCtx.current) return;
    const ctx = audioCtx.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (type === 'crash') {
      osc.type = 'square'; osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(10, ctx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.3, ctx.currentTime); gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
    } else if (type === 'miss') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime); gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
    } else if (type === 'boost') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.1, ctx.currentTime); gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    }
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.5);
  };

  const reset = () => {
    initAudio();
    setGameState(GameState.PLAYING);
    targetLane.current = 1;
    bikeX.current = LANE_WIDTH * 1.5;
    setScore(0); setSpeed(5); setNitro(100); setObstacles([]);
    roadOffset.current = 0; particlesRef.current = []; tireMarksRef.current = []; popupsRef.current = []; shake.current = 0;
    if (engineGain.current && audioCtx.current) engineGain.current.gain.setTargetAtTime(0.15, audioCtx.current.currentTime, 0.1);
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (gameState === GameState.START || gameState === GameState.GAME_OVER) { if (e.key === 'Enter') reset(); return; }
    if (e.key === 'Escape') {
      const isPaused = gameState === GameState.PAUSED;
      setGameState(isPaused ? GameState.PLAYING : GameState.PAUSED);
      if (engineGain.current && audioCtx.current) engineGain.current.gain.setTargetAtTime(isPaused ? 0.15 : 0, audioCtx.current.currentTime, 0.1);
      return;
    }
    if (gameState === GameState.PLAYING) {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') targetLane.current = Math.max(0, targetLane.current - 1);
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') targetLane.current = Math.min(2, targetLane.current + 1);
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') setIsBoosting(true);
    }
  }, [gameState]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => { if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') setIsBoosting(false); }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, [handleKeyDown, handleKeyUp]);

  const update = useCallback((time: number) => {
    if (gameState !== GameState.PLAYING) { requestRef.current = requestAnimationFrame(update); return; }
    frameCountRef.current++;
    lastTimeRef.current = time;

    let currentSpeed = speed;
    if (isBoosting && nitro > 0) {
      currentSpeed *= 1.8;
      setNitro(prev => Math.max(0, prev - 0.4));
      if (frameCountRef.current % 5 === 0) playSound('boost');
      shake.current = Math.max(shake.current, 1.5);
    } else {
      setNitro(prev => Math.min(100, prev + 0.12));
    }

    roadOffset.current = (roadOffset.current + currentSpeed) % 100;
    setScore(prev => prev + Math.floor(currentSpeed / 4));
    setSpeed(prev => Math.min(prev + 0.0005, 16));

    if (engineOsc.current && audioCtx.current) {
      const freq = 45 + (currentSpeed * 12.5);
      engineOsc.current.frequency.setTargetAtTime(freq, audioCtx.current.currentTime, 0.1);
    }

    shake.current *= 0.92;
    const targetX = targetLane.current * LANE_WIDTH + LANE_WIDTH / 2;
    const diff = targetX - bikeX.current;
    bikeX.current += diff * 0.16;
    bikeRotation.current = diff * 0.01;

    if (Math.abs(diff) > 2.5 || isBoosting) tireMarksRef.current.push({ x: bikeX.current, y: CANVAS_HEIGHT - 100, life: 1.0 });
    tireMarksRef.current = tireMarksRef.current.map(m => ({...m, y: m.y + currentSpeed, life: m.life - 0.025})).filter(m => m.life > 0);
    particlesRef.current = particlesRef.current.map(p => ({...p, x: p.x + p.vx, y: p.y + p.vy, life: p.life - 0.03})).filter(p => p.life > 0);
    popupsRef.current = popupsRef.current.map(p => ({ ...p, y: p.y - 2.5, life: p.life - 0.02 })).filter(p => p.life > 0);

    if (frameCountRef.current % 2 === 0) {
      particlesRef.current.push({
        x: bikeX.current + (Math.random() - 0.5) * 6, y: CANVAS_HEIGHT - 45,
        vx: (Math.random() - 0.5) * 1.5, vy: 3 + Math.random() * 2.5,
        life: 0.8, size: isBoosting ? 7 : 3, color: isBoosting ? '#3b82f6' : '#64748b'
      });
    }

    setObstacles(prev => {
      const next: Obstacle[] = prev.map(o => ({ ...o, y: o.y + currentSpeed })).filter(o => o.y < CANVAS_HEIGHT + 250);
      if (Math.random() < 0.012 + (speed * 0.0011)) {
        const l = Math.floor(Math.random() * LANE_COUNT);
        if (!next.some(o => o.lane === l && o.y < 300)) {
          next.push({ id: obstacleIdRef.current++, lane: l, y: -250, type: Math.floor(Math.random() * 3) });
        }
      }
      const bikeY = CANVAS_HEIGHT - 100;
      next.forEach(o => {
        const obsX = o.lane * LANE_WIDTH + LANE_WIDTH / 2;
        const dx = Math.abs(bikeX.current - obsX);
        const dy = Math.abs(bikeY - o.y);
        if (dx < 60 && dy < 55 && !o.passed) {
          o.passed = true; setScore(s => s + 800); playSound('miss');
          popupsRef.current.push({ id: Date.now(), x: bikeX.current, y: bikeY - 60, text: "NEAR MISS! +800", life: 1.2 });
        }
        if (dx < 30 && dy < 80) {
          setGameState(GameState.GAME_OVER); playSound('crash'); shake.current = 18;
          if (engineGain.current && audioCtx.current) engineGain.current.gain.setTargetAtTime(0, audioCtx.current.currentTime, 0.1);
          for(let i=0; i<60; i++) particlesRef.current.push({
            x: bikeX.current, y: bikeY, vx: (Math.random() - 0.5) * 22, vy: (Math.random() - 0.5) * 22,
            life: 1.5, size: 4 + Math.random() * 8, color: i % 2 === 0 ? '#f43f5e' : '#fbbf24'
          });
        }
      });
      return next;
    });
    requestRef.current = requestAnimationFrame(update);
  }, [gameState, speed, isBoosting, nitro]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current);
  }, [update]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.save();
    if (shake.current > 0) ctx.translate((Math.random() - 0.5) * shake.current, (Math.random() - 0.5) * shake.current);

    // Scenery: Grass and Guardrails
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); // Left grass
    ctx.fillStyle = '#1e293b'; ctx.fillRect(25, 0, CANVAS_WIDTH - 50, CANVAS_HEIGHT); // Asphalt
    
    // Guardrail detail
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(20, 0, 5, CANVAS_HEIGHT); ctx.fillRect(CANVAS_WIDTH - 25, 0, 5, CANVAS_HEIGHT);

    // Road Texture
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'; ctx.lineWidth = 1;
    for(let i=0; i<10; i++) { ctx.beginPath(); ctx.moveTo(25 + i*30, 0); ctx.lineTo(25 + i*30, CANVAS_HEIGHT); ctx.stroke(); }

    // Tire Marks
    tireMarksRef.current.forEach(m => {
      ctx.globalAlpha = m.life * 0.4; ctx.fillStyle = '#000'; ctx.fillRect(m.x - 3, m.y, 6, 12);
    });
    ctx.globalAlpha = 1.0;

    // Road Lines
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 4; ctx.setLineDash([40, 60]); ctx.lineDashOffset = -roadOffset.current * 4.5;
    for (let i = 1; i < LANE_COUNT; i++) {
      ctx.beginPath(); ctx.moveTo(LANE_WIDTH * i, 0); ctx.lineTo(LANE_WIDTH * i, CANVAS_HEIGHT); ctx.stroke();
    }

    // Particles
    particlesRef.current.forEach(p => {
      ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Obstacles
    obstacles.forEach(obs => {
      const imgKey = obs.type === 0 ? 'car1' : obs.type === 1 ? 'car2' : 'truck';
      const img = images.current[imgKey];
      if (img) {
        const w = obs.type === 2 ? 80 : 65; const h = obs.type === 2 ? 210 : 130;
        ctx.drawImage(img, obs.lane * LANE_WIDTH + (LANE_WIDTH - w)/2, obs.y - h/2, w, h);
      }
    });

    // Bike (Player)
    const bikeY = CANVAS_HEIGHT - 100;
    const bikeImg = images.current['bike'];
    if (bikeImg) {
      ctx.save();
      ctx.translate(bikeX.current, bikeY);
      ctx.rotate(bikeRotation.current);
      ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 8;
      const scale = isBoosting ? 1.1 : 1.0;
      ctx.scale(scale, scale);
      ctx.drawImage(bikeImg, -30, -60, 60, 120);
      ctx.restore();
    }

    // HUD Text
    popupsRef.current.forEach(p => {
      ctx.globalAlpha = p.life; ctx.fillStyle = '#fbbf24'; ctx.font = '900 20px Inter';
      ctx.textAlign = 'center'; ctx.fillText(p.text, p.x, p.y);
    });
    ctx.globalAlpha = 1.0;

    if (gameState !== GameState.PLAYING) {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)'; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.textAlign = 'center';
      if (gameState === GameState.START) {
        ctx.fillStyle = '#3b82f6'; ctx.font = '900 44px Inter italic'; ctx.fillText('STREETBIKE', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 50);
        ctx.fillStyle = 'white'; ctx.font = '900 36px Inter'; ctx.fillText('SIMULATOR', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10);
        ctx.font = 'bold 16px Inter'; ctx.fillText('PRESS ENTER TO RIDE', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
      } else if (gameState === GameState.GAME_OVER) {
        ctx.font = '900 52px Inter'; ctx.fillStyle = '#f43f5e'; ctx.fillText('CRASHED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
        ctx.font = 'bold 24px Inter'; ctx.fillStyle = 'white'; ctx.fillText(`SCORE: ${score.toLocaleString()}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
        ctx.font = '14px Inter'; ctx.fillText('ENTER TO RESTART', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 65);
      } else if (gameState === GameState.PAUSED) {
        ctx.font = '900 48px Inter'; ctx.fillStyle = 'white'; ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
      }
    }
    ctx.restore();
  }, [gameState, score, obstacles, isBoosting]);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-6 flex gap-12 items-end w-full max-w-[360px] px-4">
        <div className="flex-1">
          <div className="text-5xl font-black text-white font-mono tracking-tighter tabular-nums drop-shadow-xl">
            {score.toLocaleString()}
          </div>
          <div className="text-[10px] uppercase font-black text-blue-400 tracking-[0.3em] opacity-80">Distance</div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-black text-amber-500 font-mono italic flex items-center justify-end gap-1">
            <span className="text-xs non-italic text-slate-500">SPD</span>
            {(speed * (isBoosting ? 18.5 : 12)).toFixed(0)}
          </div>
          <div className="text-[10px] uppercase font-black text-amber-600 tracking-widest opacity-80">KM/H</div>
        </div>
      </div>

      <div className="relative border-[10px] border-slate-800 rounded-[3rem] overflow-hidden shadow-[0_0_120px_rgba(30,41,59,0.8)] bg-slate-950">
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="block cursor-none" onClick={() => gameState === GameState.START && reset()}/>
        
        {/* Speedometer Overlay */}
        <div className="absolute bottom-6 left-6 flex items-end gap-2">
            <div className="w-16 h-16 rounded-full border-4 border-slate-800 bg-slate-900/80 flex items-center justify-center overflow-hidden">
                <div 
                    className="w-1 h-10 bg-red-500 origin-bottom rounded-full transition-transform duration-100" 
                    style={{ transform: `rotate(${(speed * (isBoosting ? 12 : 8)) - 120}deg)`, marginBottom: '32px' }}
                ></div>
            </div>
            <div className="mb-2">
                <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Tachometer</div>
                <div className="h-1 w-12 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500" style={{ width: `${(speed / 16) * 100}%` }}></div>
                </div>
            </div>
        </div>

        {/* Nitro Meter */}
        <div className="absolute top-6 left-10 right-10 h-2 bg-slate-900/90 rounded-full border border-white/5 overflow-hidden backdrop-blur-sm">
          <div className={`h-full transition-all duration-300 ${nitro < 30 ? 'bg-red-500' : 'bg-blue-600'}`} style={{ width: `${nitro}%`, boxShadow: '0 0 15px rgba(37,99,235,0.5)' }}></div>
        </div>
        <div className="absolute top-9 left-11 text-[9px] font-black text-blue-400 uppercase tracking-[0.25em] italic drop-shadow-sm">Nitro Injector</div>

        {/* Cinematic Vignette */}
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(circle_at_center,transparent_0%,black_100%)]"></div>
      </div>

      <div className="mt-10 grid grid-cols-4 gap-6 w-full max-w-[360px]">
        {[
          { key: 'A', label: 'Left' },
          { key: 'W', label: 'Nitro', pulse: true },
          { key: 'D', label: 'Right' },
          { key: 'Esc', label: 'Pause' }
        ].map(btn => (
          <div key={btn.key} className="flex flex-col items-center group">
            <kbd className="w-12 h-12 flex items-center justify-center bg-slate-800 rounded-2xl border-b-[6px] border-slate-950 text-white font-black text-xl transition-all group-active:translate-y-1 group-active:border-b-0 shadow-xl group-hover:bg-slate-700">{btn.key}</kbd>
            <span className={`text-[10px] mt-2 uppercase font-black tracking-widest ${btn.pulse ? 'text-blue-500 animate-pulse' : 'text-slate-600'}`}>{btn.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GameSimulator;
