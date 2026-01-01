
import React, { useState } from 'react';
import { TERMINAL_STEPS } from '../constants';

const TerminalDisplay: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Command copied to clipboard!');
  };

  return (
    <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-700 shadow-2xl">
      <div className="flex items-center gap-2 px-4 py-2 bg-slate-800 border-b border-slate-700">
        <div className="w-3 h-3 rounded-full bg-red-500"></div>
        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
        <div className="w-3 h-3 rounded-full bg-green-500"></div>
        <span className="text-xs text-slate-400 font-mono ml-2">ubuntu@wsl:~/project</span>
      </div>
      
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {TERMINAL_STEPS.map((step, idx) => (
            <button
              key={idx}
              onClick={() => setActiveStep(idx)}
              className={`p-3 text-left rounded-lg transition-all ${
                activeStep === idx 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              <div className="text-[10px] uppercase font-bold tracking-wider mb-1 opacity-60">Step {idx + 1}</div>
              <div className="text-sm font-semibold truncate">{step.title.split('. ')[1]}</div>
            </button>
          ))}
        </div>

        <div className="bg-black/50 p-6 rounded-lg border border-slate-800 relative group">
          <div className="mb-4">
            <h3 className="text-blue-400 font-bold mb-1">{TERMINAL_STEPS[activeStep].title}</h3>
            <p className="text-sm text-slate-400">{TERMINAL_STEPS[activeStep].description}</p>
          </div>
          
          <div className="flex items-center justify-between bg-black p-4 rounded border border-slate-800 font-mono text-sm overflow-x-auto">
            <code className="text-green-400 whitespace-pre-wrap break-all">
              <span className="text-slate-500 mr-2">$</span>
              {TERMINAL_STEPS[activeStep].command}
            </code>
            <button 
              onClick={() => copyToClipboard(TERMINAL_STEPS[activeStep].command)}
              className="ml-4 p-2 text-slate-400 hover:text-white transition-colors"
              title="Copy to clipboard"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TerminalDisplay;
