
export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER'
}

export interface Obstacle {
  id: number;
  lane: number;
  y: number;
  type: number;
  // Track whether a near-miss has already been counted for this obstacle
  passed?: boolean;
}