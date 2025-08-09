import React, { useState, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import { Chess } from "chess.js";

// === CONFIG: map chess pieces to Pokémon (change as you like) ===
const POKEMON_MAP = {
  p: "Eevee", // pawn
  r: "Onix", // rook
  n: "Pikachu", // knight
  b: "Alakazam", // bishop
  q: "Mewtwo", // queen
  k: "Charizard", // king
};

// Convert chess.js board coords to 3D positions (x, z)
function squareToPos(fileIdx, rankIdx) {
  const x = fileIdx - 3.5;
  const z = rankIdx - 3.5;
  return [x, 0, z];
}

function BoardSquare({ pos, dark, onClick, highlight }) {
  return (
    <mesh position={pos} onClick={onClick}>
      <boxGeometry args={[1, 0.05, 1]} />
      <meshStandardMaterial color={highlight ? "#ffd166" : dark ? "#6b705c" : "#f4f1de"} />
    </mesh>
  );
}

function PieceModel({ type, color, position }) {
  const pokemonName = POKEMON_MAP[type.toLowerCase()] || "Mon";
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.35, 0.45, 0.2, 20]} />
        <meshStandardMaterial metalness={0.2} roughness={0.5} color={color === "w" ? "#ffffff" : "#111827"} />
      </mesh>

      {type.toLowerCase() === "p" && (
        <mesh position={[0, 0.5, 0]}>
          <sphereGeometry args={[0.22, 20, 20]} />
          <meshStandardMaterial color={color === "w" ? "#ffd8b1" : "#fca5a5"} />
        </mesh>
      )}

      {type.toLowerCase() === "r" && (
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[0.5, 0.6, 0.5]} />
          <meshStandardMaterial color={color === "w" ? "#dbeafe" : "#c4b5fd"} />
        </mesh>
      )}

      {type.toLowerCase() === "n" && (
        <mesh position={[0, 0.65, 0]} rotation={[0, Math.PI / 8, 0]}>
          <coneGeometry args={[0.28, 0.6, 20]} />
          <meshStandardMaterial color={color === "w" ? "#fde68a" : "#fef3c7"} />
        </mesh>
      )}

      {type.toLowerCase() === "b" && (
        <mesh position={[0, 0.75, 0]}>
          <torusGeometry args={[0.22, 0.08, 16, 60]} />
          <meshStandardMaterial color={color === "w" ? "#bfdbfe" : "#93c5fd"} />
        </mesh>
      )}

      {type.toLowerCase() === "q" && (
        <mesh position={[0, 0.8, 0]}>
          <icosahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial emissive={color === "w" ? "#fff7ed" : "#eef2ff"} />
        </mesh>
      )}

      {type.toLowerCase() === "k" && (
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.9, 8]} />
          <meshStandardMaterial color={color === "w" ? "#fecaca" : "#fda4af"} />
        </mesh>
      )}

      <Text position={[0, 1.25, 0]} fontSize={0.12} anchorX="center" anchorY="middle">
        {pokemonName}
      </Text>
    </group>
  );
}

export default function PokemonChessApp() {
  const [chess] = useState(() => new Chess());
  const [fen, setFen] = useState(chess.fen());
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalSquares, setLegalSquares] = useState([]);
  const [turn, setTurn] = useState("w");

  function boardFromFen(currentFen) {
    chess.load(currentFen);
    return chess.board();
  }

  const board = useMemo(() => boardFromFen(fen), [fen]);

  function coordToSquare(fileIdx, rankIdx) {
    const file = "abcdefgh"[fileIdx];
    const rank = String(rankIdx + 1);
    return file + rank;
  }

  function onSquareClick(fileIdx, rankIdx) {
    const square = coordToSquare(fileIdx, rankIdx);
    const piece = chess.get(square);

    if (selectedSquare && legalSquares.includes(square)) {
      const move = chess.move({ from: selectedSquare, to: square, promotion: "q" });
      if (move) {
        setFen(chess.fen());
        setSelectedSquare(null);
        setLegalSquares([]);
        setTurn(chess.turn());
      }
      return;
    }

    if (piece && piece.color === chess.turn()) {
      setSelectedSquare(square);
      const moves = chess.moves({ square, verbose: true });
      setLegalSquares(moves.map((m) => m.to));
      return;
    }

    setSelectedSquare(null);
    setLegalSquares([]);
  }

  return (
    <div style={{height:'100vh', display:'flex', flexDirection:'column'}}>
      <div style={{padding:12, display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <h1 style={{fontSize:20, margin:0}}>3D Pokémon Chess</h1>
        <div>
          <button onClick={() => { chess.reset(); setFen(chess.fen()); setTurn(chess.turn()); setSelectedSquare(null); setLegalSquares([]); }} style={{marginRight:8}}>Reset</button>
          <button onClick={() => { chess.undo(); setFen(chess.fen()); setTurn(chess.turn()); setSelectedSquare(null); setLegalSquares([]); }} style={{marginRight:8}}>Undo</button>
          <span>Turn: {turn === "w" ? "White" : "Black"}</span>
        </div>
      </div>

      <div style={{flex:1, display:'flex', alignItems:'center', justifyContent:'center'}}>
        <div style={{width:900, height:700, background:'#fff', borderRadius:12, overflow:'hidden', boxShadow:'0 10px 30px rgba(2,6,23,0.1)'}}>
          <Canvas camera={{ position: [6, 8, 8], fov: 50 }}>
            <ambientLight intensity={0.6} />
            <directionalLight position={[5, 10, 5]} intensity={0.8} />
            <OrbitControls target={[0, 0, 0]} enablePan={true} />

            {Array.from({ length: 8 }).map((_, rankIdx) =>
              Array.from({ length: 8 }).map((_, fileIdx) => {
                const dark = (rankIdx + fileIdx) % 2 === 1;
                const [x, y, z] = squareToPos(fileIdx, rankIdx);
                const square = coordToSquare(fileIdx, rankIdx);
                const highlight = legalSquares.includes(square) || selectedSquare === square;
                return (
                  <BoardSquare
                    key={`sq-${fileIdx}-${rankIdx}`}
                    pos={[x, 0, z]}
                    dark={dark}
                    highlight={highlight}
                    onClick={() => onSquareClick(fileIdx, rankIdx)}
                  />
                );
              })
            )}

            {board.map((row, rowIdx) =>
              row.map((cell, colIdx) => {
                if (!cell) return null;
                const fileIdx = colIdx;
                const rankIdx = 7 - rowIdx;
                const [x, , z] = squareToPos(fileIdx, rankIdx);
                const pos = [x, 0.05, z];
                return (
                  <group key={`p-${fileIdx}-${rankIdx}`} position={pos}>
                    <PieceModel type={cell.type} color={cell.color} position={[0, 0, 0]} />
                  </group>
                );
              })
            )}

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
              <planeGeometry args={[25, 25]} />
              <meshStandardMaterial opacity={0.03} transparent />
            </mesh>
          </Canvas>
        </div>
      </div>

      <div style={{padding:12, fontSize:13}}>
        Click a piece to show legal moves. Click a highlighted square to move.
      </div>
    </div>
  );
}
