export const COLORS = {
  primary: '#3b82f6',
  accent: '#f59e0b',
  danger: '#ef4444',
  success: '#10b981',
  background: '#0f172a'
};

// Added missing TERMINAL_STEPS to resolve the import error in TerminalDisplay.tsx
export const TERMINAL_STEPS = [
  {
    title: "1. Setup Environment",
    description: "Initialize the project environment and install core dependencies for the simulation engine.",
    command: "npm install @motogl/core @motogl/physics"
  },
  {
    title: "2. Configure Engine",
    description: "Set up the rendering context and hardware acceleration parameters.",
    command: "motogl-cli config --render-mode canvas2d --vsync true"
  },
  {
    title: "3. Optimize Assets",
    description: "Compress textures and pre-calculate physics look-up tables for maximum performance.",
    command: "motogl-cli optimize --assets ./public/assets"
  },
  {
    title: "4. Run Simulation",
    description: "Start the arcade simulator in development mode with hot-reloading enabled.",
    command: "npm run dev:simulator"
  }
];
