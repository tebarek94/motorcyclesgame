
import React from 'react';
import GameSimulator from './components/GameSimulator';

const App: React.FC = () => {
  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl shrink-0">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl flex items-center justify-center shadow-lg border border-blue-400/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>
                <path d="M12 18V9c0-1.1.9-2 2-2h3l4 4v7h-4M9 13l2 2 4-4"/>
              </svg>
            </div>
            <div>
              <h1 className="font-black text-xl leading-none tracking-tighter text-white italic uppercase">StreetGL</h1>
              <span className="text-[9px] text-blue-500 font-black uppercase tracking-[0.3em]">Pro Racing Sim</span>
            </div>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <div className="text-right">
              <span className="block text-[9px] text-emerald-500 font-black tracking-widest uppercase">Engine Active</span>
              <span className="block text-[10px] text-slate-400 font-mono">LATENCY: 0.2ms</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex items-center justify-center overflow-hidden p-4 relative">
        {/* Background Atmosphere */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.05)_0%,transparent_70%)] pointer-events-none"></div>
        
        <div className="max-w-4xl w-full flex flex-col items-center justify-center h-full gap-4">
          <div className="text-center shrink-0">
            <h2 className="text-4xl font-black text-white tracking-tighter italic uppercase drop-shadow-lg mb-1">Superbike Pro</h2>
            <p className="text-slate-400 text-sm font-medium">
              Realistic top-down racing sim. High speed, near misses, total precision.
            </p>
          </div>
          
          <div className="w-fit bg-slate-900/40 p-6 md:p-10 rounded-[3rem] border border-slate-800/50 shadow-2xl backdrop-blur-sm transform scale-90 md:scale-100">
            <GameSimulator />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
