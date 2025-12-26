
import { ShipType, ShipInfo } from './types';

export const GRID_SIZE = 10;

export const SHIPS_CONFIG: ShipInfo[] = [
  { type: ShipType.CARRIER, size: 5 },
  { type: ShipType.BATTLESHIP, size: 4 },
  { type: ShipType.DESTROYER, size: 3 },
  { type: ShipType.SUBMARINE, size: 3 },
  { type: ShipType.PATROL, size: 2 },
];

export const COLORS = {
  primary: 'emerald', // Green
  secondary: 'orange', // Orange
  bg: 'zinc-950',
  grid: 'zinc-800'
};
