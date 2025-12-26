
import React, { useState, useCallback, useEffect } from 'react';
import { 
  GamePhase, 
  PlayerState, 
  ShipType, 
  Orientation, 
  Cell, 
  ShipInstance 
} from './types';
import { GRID_SIZE, SHIPS_CONFIG } from './constants';
import { GridCell } from './components/GridCell';
import { getBattleCommentary } from './services/geminiService';
import { Trophy, Anchor, Target, Ship, RefreshCcw, EyeOff, MessageSquare } from 'lucide-react';

const createEmptyGrid = (): Cell[][] => {
  const grid: Cell[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push({ r, c, hasShip: false, isHit: false, isMiss: false });
    }
    grid.push(row);
  }
  return grid;
};

const App: React.FC = () => {
  // Game State
  const [phase, setPhase] = useState<GamePhase>(GamePhase.PLACEMENT_P1);
  const [p1, setP1] = useState<PlayerState>({ name: 'Jogador 1', grid: createEmptyGrid(), ships: [] });
  const [p2, setP2] = useState<PlayerState>({ name: 'Jogador 2', grid: createEmptyGrid(), ships: [] });
  const [activePlayerIdx, setActivePlayerIdx] = useState(0);
  const [placedShipsCount, setPlacedShipsCount] = useState(0);
  const [currentOrientation, setCurrentOrientation] = useState<Orientation>('H');
  const [hideScreen, setHideScreen] = useState(false);
  const [commentary, setCommentary] = useState<string | null>("Prontos para o combate?");
  const [lastAction, setLastAction] = useState("");

  const activePlayer = activePlayerIdx === 0 ? p1 : p2;
  const opponent = activePlayerIdx === 0 ? p2 : p1;
  const currentShipToPlace = SHIPS_CONFIG[placedShipsCount];

  // AI Commentary Effect
  useEffect(() => {
    if (lastAction) {
      const fetchCommentary = async () => {
        const text = await getBattleCommentary(lastAction, activePlayer.name);
        if (text) setCommentary(text);
      };
      fetchCommentary();
    }
  }, [lastAction]);

  const isValidPlacement = (r: number, c: number, size: number, orientation: Orientation, grid: Cell[][]) => {
    if (orientation === 'H') {
      if (c + size > GRID_SIZE) return false;
      for (let i = 0; i < size; i++) {
        if (grid[r][c + i].hasShip) return false;
      }
    } else {
      if (r + size > GRID_SIZE) return false;
      for (let i = 0; i < size; i++) {
        if (grid[r + i][c].hasShip) return false;
      }
    }
    return true;
  };

  const handlePlacement = (r: number, c: number) => {
    if (placedShipsCount >= SHIPS_CONFIG.length) return;

    const shipInfo = SHIPS_CONFIG[placedShipsCount];
    const gridCopy = activePlayer.grid.map(row => row.map(cell => ({ ...cell })));
    
    if (isValidPlacement(r, c, shipInfo.size, currentOrientation, gridCopy)) {
      const positions: { r: number, c: number }[] = [];
      for (let i = 0; i < shipInfo.size; i++) {
        const row = currentOrientation === 'H' ? r : r + i;
        const col = currentOrientation === 'H' ? c + i : c;
        gridCopy[row][col].hasShip = true;
        positions.push({ r: row, c: col });
      }

      const newShip: ShipInstance = {
        id: crypto.randomUUID(),
        type: shipInfo.type,
        size: shipInfo.size,
        positions,
        hits: 0,
        isSunk: false
      };

      const updatedPlayer = { 
        ...activePlayer, 
        grid: gridCopy, 
        ships: [...activePlayer.ships, newShip] 
      };

      if (activePlayerIdx === 0) setP1(updatedPlayer);
      else setP2(updatedPlayer);

      if (placedShipsCount + 1 < SHIPS_CONFIG.length) {
        setPlacedShipsCount(prev => prev + 1);
      } else {
        // Finished placement for this player
        if (activePlayerIdx === 0) {
          setHideScreen(true);
        } else {
          setPhase(GamePhase.BATTLE);
          setActivePlayerIdx(0);
          setHideScreen(true);
        }
      }
    }
  };

  const handleAttack = (r: number, c: number) => {
    if (opponent.grid[r][c].isHit || opponent.grid[r][c].isMiss) return;

    const gridCopy = opponent.grid.map(row => row.map(cell => ({ ...cell })));
    const shipsCopy = [...opponent.ships];
    let action = "Missed the target";

    if (gridCopy[r][c].hasShip) {
      gridCopy[r][c].isHit = true;
      action = "Direct Hit!";
      // Update ship health
      const hitShipIndex = shipsCopy.findIndex(s => 
        s.positions.some(pos => pos.r === r && pos.c === c)
      );
      if (hitShipIndex !== -1) {
        shipsCopy[hitShipIndex].hits += 1;
        if (shipsCopy[hitShipIndex].hits === shipsCopy[hitShipIndex].size) {
          shipsCopy[hitShipIndex].isSunk = true;
          action = `Sunk the ${shipsCopy[hitShipIndex].type}!`;
        }
      }
    } else {
      gridCopy[r][c].isMiss = true;
    }

    const updatedOpponent = { ...opponent, grid: gridCopy, ships: shipsCopy };
    if (activePlayerIdx === 0) setP2(updatedOpponent);
    else setP1(updatedOpponent);

    setLastAction(action);

    // Check for win
    if (shipsCopy.every(s => s.isSunk)) {
      setPhase(GamePhase.GAME_OVER);
    } else {
      // Small delay before switching to hide peek
      setTimeout(() => {
        setHideScreen(true);
      }, 1000);
    }
  };

  const nextTurn = () => {
    if (phase === GamePhase.PLACEMENT_P1) {
      setActivePlayerIdx(1);
      setPlacedShipsCount(0);
      setPhase(GamePhase.PLACEMENT_P2);
    } else {
      setActivePlayerIdx(prev => (prev === 0 ? 1 : 0));
    }
    setHideScreen(false);
  };

  const resetGame = () => {
    setP1({ name: 'Jogador 1', grid: createEmptyGrid(), ships: [] });
    setP2({ name: 'Jogador 2', grid: createEmptyGrid(), ships: [] });
    setPhase(GamePhase.PLACEMENT_P1);
    setActivePlayerIdx(0);
    setPlacedShipsCount(0);
    setHideScreen(false);
    setLastAction("");
    setCommentary("Batalha iniciada!");
  };

  if (hideScreen) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-emerald-500 p-8">
        <div className="max-w-md w-full text-center space-y-6">
          <EyeOff size={64} className="mx-auto text-orange-500 animate-pulse" />
          <h2 className="text-3xl font-bold uppercase tracking-widest">Passar o Comando</h2>
          <p className="text-zinc-400">Entrega o dispositivo ao <span className="text-emerald-400 font-bold">{activePlayerIdx === 0 && phase === GamePhase.PLACEMENT_P1 ? 'Jogador 2' : (activePlayerIdx === 0 ? 'Jogador 2' : 'Jogador 1')}</span>. Não espreites!</p>
          <button 
            onClick={nextTurn}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-black font-bold rounded-lg transition-all transform active:scale-95"
          >
            ESTOU PRONTO
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-zinc-300 p-4 md:p-8 flex flex-col items-center overflow-x-hidden">
      
      {/* Header */}
      <div className="w-full max-w-6xl flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div className="flex items-center gap-3">
          <Anchor className="text-emerald-500" size={32} />
          <h1 className="text-2xl md:text-4xl font-black italic tracking-tighter text-white">
            BATALHA <span className="text-orange-500">NAVAL</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-4 bg-zinc-900/80 px-6 py-2 rounded-full border border-emerald-500/30">
          <div className={`w-3 h-3 rounded-full ${activePlayerIdx === 0 ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-zinc-700'}`} />
          <span className={`font-bold uppercase tracking-widest ${activePlayerIdx === 0 ? 'text-emerald-400' : 'text-zinc-500'}`}>{p1.name}</span>
          <span className="text-zinc-600 font-bold">VS</span>
          <span className={`font-bold uppercase tracking-widest ${activePlayerIdx === 1 ? 'text-emerald-400' : 'text-zinc-500'}`}>{p2.name}</span>
          <div className={`w-3 h-3 rounded-full ${activePlayerIdx === 1 ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-zinc-700'}`} />
        </div>

        <button 
          onClick={resetGame}
          className="p-2 hover:bg-zinc-800 rounded-full transition-colors text-zinc-500 hover:text-orange-500"
          title="Reiniciar Jogo"
        >
          <RefreshCcw size={24} />
        </button>
      </div>

      {/* Main Game Area */}
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Stats/Commentary */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 h-full flex flex-col">
            <div className="flex items-center gap-2 text-orange-500 mb-4">
              <MessageSquare size={20} />
              <h3 className="font-bold uppercase tracking-wider text-sm">Almirante de Ferro</h3>
            </div>
            <div className="flex-grow flex items-center justify-center italic text-zinc-400 text-center leading-relaxed">
              "{commentary}"
            </div>
            <div className="mt-6 pt-6 border-t border-zinc-800">
              <h4 className="text-xs uppercase font-bold text-zinc-500 mb-4">Frotas Disponíveis</h4>
              <div className="space-y-3">
                {activePlayer.ships.map((s, idx) => (
                  <div key={idx} className="flex justify-between items-center text-sm">
                    <span className={s.isSunk ? 'line-through text-zinc-600' : 'text-zinc-300'}>{s.type}</span>
                    <div className="flex gap-1">
                      {Array.from({ length: s.size }).map((_, i) => (
                        <div 
                          key={i} 
                          className={`w-2 h-4 rounded-sm ${i < s.hits ? 'bg-orange-500' : (s.isSunk ? 'bg-zinc-800' : 'bg-emerald-500/50')}`} 
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Grid Area */}
        <div className="lg:col-span-6 flex flex-col items-center">
          {phase === GamePhase.PLACEMENT_P1 || phase === GamePhase.PLACEMENT_P2 ? (
            <div className="w-full space-y-4">
              <div className="text-center mb-2">
                <p className="text-orange-400 font-bold text-lg uppercase mb-1">Fase de Posicionamento</p>
                <p className="text-zinc-500 text-sm">Posiciona o teu <span className="text-emerald-400 font-bold underline">{currentShipToPlace?.type}</span> ({currentShipToPlace?.size} blocos)</p>
              </div>
              <div className="flex gap-4 justify-center mb-6">
                <button 
                  onClick={() => setCurrentOrientation('H')}
                  className={`px-6 py-2 rounded-lg font-bold border-2 transition-all ${currentOrientation === 'H' ? 'border-orange-500 bg-orange-500/10 text-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'border-zinc-800 text-zinc-600'}`}
                >
                  HORIZONTAL
                </button>
                <button 
                  onClick={() => setCurrentOrientation('V')}
                  className={`px-6 py-2 rounded-lg font-bold border-2 transition-all ${currentOrientation === 'V' ? 'border-orange-500 bg-orange-500/10 text-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'border-zinc-800 text-zinc-600'}`}
                >
                  VERTICAL
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-white uppercase tracking-widest mb-2 flex items-center justify-center gap-4">
                <Target className="text-orange-500 animate-pulse" />
                Vez do {activePlayer.name}
              </h2>
              <p className="text-zinc-500">Escolhe uma coordenada no radar inimigo para atacar.</p>
            </div>
          )}

          <div className="w-full aspect-square max-w-md grid grid-cols-10 border-4 border-zinc-800 bg-zinc-950 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            {(phase === GamePhase.BATTLE ? opponent.grid : activePlayer.grid).map((row, r) => 
              row.map((cell, c) => (
                <GridCell 
                  key={`${r}-${c}`}
                  cell={cell}
                  showShips={phase !== GamePhase.BATTLE}
                  onClick={() => phase === GamePhase.BATTLE ? handleAttack(r, c) : handlePlacement(r, c)}
                />
              ))
            )}
          </div>
        </div>

        {/* Right Side: Radar / Tactical Info */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 h-full">
             <div className="flex items-center gap-2 text-emerald-500 mb-4">
              <Target size={20} />
              <h3 className="font-bold uppercase tracking-wider text-sm">Estado do Radar</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                  <p className="text-xs text-zinc-500 font-bold mb-1">ALVOS ATINGIDOS</p>
                  <p className="text-2xl font-black text-orange-500">{opponent.ships.reduce((acc, s) => acc + s.hits, 0)}</p>
               </div>
               <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                  <p className="text-xs text-zinc-500 font-bold mb-1">NAVIOS AFUNDADOS</p>
                  <p className="text-2xl font-black text-emerald-500">{opponent.ships.filter(s => s.isSunk).length}</p>
               </div>
            </div>

            <div className="mt-8 space-y-4">
               <div className="flex items-center gap-4 text-xs font-bold text-zinc-500 px-2 uppercase">
                  <div className="w-3 h-3 bg-emerald-500/50 rounded-sm" />
                  <span>Teus Navios</span>
               </div>
               <div className="flex items-center gap-4 text-xs font-bold text-zinc-500 px-2 uppercase">
                  <div className="w-3 h-3 bg-orange-500 rounded-full shadow-[0_0_8px_#f97316]" />
                  <span>Alvo Atingido</span>
               </div>
               <div className="flex items-center gap-4 text-xs font-bold text-zinc-500 px-2 uppercase">
                  <div className="w-3 h-3 bg-zinc-600 rounded-full" />
                  <span>Tiro na Água</span>
               </div>
            </div>
          </div>
        </div>

      </div>

      {/* Win Modal */}
      {phase === GamePhase.GAME_OVER && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/95 backdrop-blur-sm">
          <div className="max-w-md w-full bg-zinc-900 border-2 border-emerald-500 rounded-3xl p-10 text-center shadow-[0_0_100px_rgba(16,185,129,0.2)]">
            <Trophy size={100} className="mx-auto text-orange-500 mb-6 drop-shadow-[0_0_20px_#f97316]" />
            <h2 className="text-5xl font-black text-white italic mb-2 tracking-tighter uppercase">VITÓRIA!</h2>
            <p className="text-2xl text-emerald-400 font-bold mb-8 uppercase tracking-widest">{activePlayer.name}, és o maior!</p>
            <button 
              onClick={resetGame}
              className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xl rounded-2xl transition-all shadow-[0_10px_0_#065f46] hover:translate-y-[-2px] active:translate-y-[4px] active:shadow-none"
            >
              NOVA BATALHA
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
