
export enum ShipType {
  CARRIER = 'Porta-Aviões',
  BATTLESHIP = 'Couraçado',
  DESTROYER = 'Contratorpedeiro',
  SUBMARINE = 'Submarino',
  PATROL = 'Patrulha'
}

export interface ShipInfo {
  type: ShipType;
  size: number;
}

export interface ShipInstance {
  id: string;
  type: ShipType;
  size: number;
  positions: { r: number; c: number }[];
  hits: number;
  isSunk: boolean;
}

export interface Cell {
  r: number;
  c: number;
  hasShip: boolean;
  isHit: boolean;
  isMiss: boolean;
}

export enum GamePhase {
  PLACEMENT_P1 = 'PLACEMENT_P1',
  PLACEMENT_P2 = 'PLACEMENT_P2',
  BATTLE = 'BATTLE',
  GAME_OVER = 'GAME_OVER'
}

export interface PlayerState {
  name: string;
  grid: Cell[][];
  ships: ShipInstance[];
}

export type Orientation = 'H' | 'V';
