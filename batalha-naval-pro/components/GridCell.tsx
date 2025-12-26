
import React from 'react';
import { Cell } from '../types';

interface GridCellProps {
  cell: Cell;
  showShips: boolean;
  onClick?: () => void;
  disabled?: boolean;
  isPlacing?: boolean;
  isValidPlacement?: boolean;
}

export const GridCell: React.FC<GridCellProps> = ({ 
  cell, 
  showShips, 
  onClick, 
  disabled, 
  isPlacing, 
  isValidPlacement 
}) => {
  let bgClass = 'bg-zinc-900/50 hover:bg-zinc-800 transition-colors cursor-pointer';
  let content = null;

  if (isPlacing) {
    bgClass = isValidPlacement ? 'bg-emerald-500/40' : 'bg-red-500/40';
  } else if (cell.isHit) {
    bgClass = 'bg-orange-600/30';
    content = <div className="w-2/3 h-2/3 rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.8)] animate-pulse" />;
  } else if (cell.isMiss) {
    bgClass = 'bg-zinc-800/50';
    content = <div className="w-2 h-2 rounded-full bg-zinc-600" />;
  } else if (showShips && cell.hasShip) {
    bgClass = 'bg-emerald-600/40 border border-emerald-500/50';
    content = <div className="w-full h-full bg-emerald-500/20" />;
  }

  return (
    <div 
      onClick={!disabled ? onClick : undefined}
      className={`grid-cell w-full border border-zinc-800 flex items-center justify-center relative ${bgClass} ${disabled ? 'cursor-not-allowed opacity-80' : ''}`}
    >
      {content}
    </div>
  );
};
