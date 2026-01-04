export interface GameState {
  ballX: number;
  ballY: number;
  leftY: number;
  rightY: number;
}

export interface GameScore {
  player: "left" | "right";
  newScore: number;
}

export type GameMode =
  | "menu"
  | "local"
  | "ai"
  | "remote"
  | "tournament"
  | "challenge";
