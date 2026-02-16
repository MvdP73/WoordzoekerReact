import React, { useState, useEffect, useRef, useCallback } from 'react';
import puzzelData from './assets/json/puzzles.json';

const audioGevonden = new Audio('snd/woord_gevonden.mp3');
const audioMusic = new Audio('snd/game_music.mp3');

const createRandomPuzzle = (cells) => {
    if (!puzzelData || !puzzelData.puzzles) return null;

    const alle = puzzelData.puzzles;
    const puz = alle[Math.floor(Math.random() * alle.length)];
    const raw = puz["7,7"];
    const [letters, ...woorden] = raw.split(",");
    const puzzleId = woorden.join('-').replace(/\s+/g, '').substring(0, 20);

    let matrix = [];
    for (let r = 0; r < cells; r++) {
        matrix.push(letters.substr(r * cells, cells).split(''));
    }

    return { matrix, woorden, puzzleId };
};

const WordSearch = () => {
    const [startTime, setStartTime] = useState(null);
    const [isFinished, setIsFinished] = useState(false);
    const cells = 7;
    const canvasSize = 500;
    const cellSize = canvasSize / cells;

    const [puzzel, setPuzzel] = useState(() => createRandomPuzzle(cells));
    const [gevondenWoorden, setGevondenWoorden] = useState([]);
    const [isDrawing, setIsDrawing] = useState(false);
    const [selection, setSelection] = useState({ start: null, end: null });

    const canvasRef = useRef(null);

    const laadNieuwePuzzel = useCallback(() => {
        setPuzzel(createRandomPuzzle(cells));
        setGevondenWoorden([]);
        setSelection({ start: null, end: null });
        setIsDrawing(false);
        setStartTime(null);
        setIsFinished(false);
    }, [cells]);

    const submitResult = async (start, end) => {
        const payload = {
            puzzleId: puzzel.puzzleId,
            startTime: start,
            endTime: end
        };

        try {
            const response = await fetch('https://localhost:55215/api/puzzle/finish', { // Check poort!
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (response.ok) console.log("Statistieken opgeslagen!");
            if (!response.ok) throw new Error('Server response was not ok');

            const data = await response.json();
            console.log("Opgeslagen:", data);
        } catch (err) {
            console.error("API Error:", err);
        }
    };

    useEffect(() => {
        audioMusic.loop = true;
        audioMusic.volume = 0.2;
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !puzzel) return;
        const ctx = canvas.getContext('2d');

        ctx.clearRect(0, 0, canvasSize, canvasSize);

        gevondenWoorden.forEach(g => {
            ctx.beginPath();
            ctx.strokeStyle = "rgba(40, 167, 69, 0.4)";
            ctx.lineWidth = cellSize * 0.7;
            ctx.lineCap = "round";
            ctx.moveTo(g.start.c * cellSize + cellSize / 2, g.start.r * cellSize + cellSize / 2);
            ctx.lineTo(g.end.c * cellSize + cellSize / 2, g.end.r * cellSize + cellSize / 2);
            ctx.stroke();
        });

        if (isDrawing && selection.start && selection.end) {
            ctx.beginPath();
            ctx.strokeStyle = "rgba(255, 193, 7, 0.5)";
            ctx.lineWidth = cellSize * 0.7;
            ctx.lineCap = "round";
            ctx.moveTo(selection.start.c * cellSize + cellSize / 2, selection.start.r * cellSize + cellSize / 2);
            ctx.lineTo(selection.end.c * cellSize + cellSize / 2, selection.end.r * cellSize + cellSize / 2);
            ctx.stroke();
        }

        ctx.fillStyle = "#222";
        ctx.font = "bold 26px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        puzzel.matrix.forEach((row, r) => {
            row.forEach((char, c) => {
                ctx.fillText(char, c * cellSize + cellSize / 2, r * cellSize + cellSize / 2);
            });
        });
    }, [puzzel, gevondenWoorden, isDrawing, selection, cellSize, canvasSize]);

    useEffect(() => {
        if (gevondenWoorden.length === puzzel.woorden.length && gevondenWoorden.length > 0 && !isFinished) {
            const end = new Date().toISOString();
            setIsFinished(true);
            submitResult(startTime, end);
        }
    }, [gevondenWoorden, puzzel.woorden.length, startTime, isFinished]);

    const getSnappedPos = (start, end) => {
        if (!start || !end) return end;
        const dc = end.c - start.c;
        const dr = end.r - start.r;
        const absDc = Math.abs(dc);
        const absDr = Math.abs(dr);

        if (absDr < absDc * 0.4) return { r: start.r, c: end.c };
        if (absDc < absDr * 0.4) return { r: end.r, c: start.c };

        const size = Math.max(absDc, absDr);
        return {
            r: start.r + (dr > 0 ? size : -size),
            c: start.c + (dc > 0 ? size : -size)
        };
    };

    const getPos = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            c: Math.floor((clientX - rect.left) / cellSize),
            r: Math.floor((clientY - rect.top) / cellSize)
        };
    };
    
    const handleStart = (e) => {
        if (audioMusic.paused) audioMusic.play().catch(() => { });

        if (!startTime) {
            setStartTime(new Date().toISOString());
            setIsFinished(false);
        }

        const pos = getPos(e);
        setSelection({ start: pos, end: pos });
        setIsDrawing(true);
    };

    const handleMove = (e) => {
        if (!isDrawing) return;
        const rawPos = getPos(e);
        const snappedPos = getSnappedPos(selection.start, rawPos);
        if (snappedPos.c !== selection.end?.c || snappedPos.r !== selection.end?.r) {
            setSelection(prev => ({ ...prev, end: snappedPos }));
        }
    };

    const handleEnd = () => {
        if (!isDrawing || !selection.start || !selection.end) {
            setIsDrawing(false);
            return;
        }

        const dc = selection.end.c - selection.start.c;
        const dr = selection.end.r - selection.start.r;
        const stappen = Math.max(Math.abs(dc), Math.abs(dr));
        let woord = "";

        for (let i = 0; i <= stappen; i++) {
            const r = Math.round(selection.start.r + (i * (stappen === 0 ? 0 : dr / stappen)));
            const c = Math.round(selection.start.c + (i * (stappen === 0 ? 0 : dc / stappen)));
            if (puzzel.matrix[r] && puzzel.matrix[r][c]) woord += puzzel.matrix[r][c];
        }

        const rev = woord.split("").reverse().join("");
        puzzel.woorden.forEach(w => {
            if ((w === woord || w === rev) && !gevondenWoorden.some(g => g.woord === w)) {
                setGevondenWoorden(prev => [...prev, { woord: w, start: { ...selection.start }, end: { ...selection.end } }]);
                audioGevonden.currentTime = 0;
                audioGevonden.play().catch(() => { });
            }
        });

        setIsDrawing(false);
        setSelection({ start: null, end: null });
    };

    return (
        <div style={{ textAlign: 'center', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <h2 style={{ color: '#333' }}>
                {gevondenWoorden.length === puzzel.woorden.length ? "🎉 Goed gedaan!" : "Woordzoeker"}
            </h2>

            <canvas
                ref={canvasRef}
                width={canvasSize}
                height={canvasSize}
                onMouseDown={handleStart}
                onMouseMove={handleMove}
                onMouseUp={handleEnd}
                onTouchStart={handleStart}
                onTouchMove={handleMove}
                onTouchEnd={handleEnd}
                style={{
                    border: '3px solid #333',
                    borderRadius: '8px',
                    cursor: 'crosshair',
                    touchAction: 'none',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                }}
            />

            <div style={{ marginTop: '20px', maxWidth: '500px', marginLeft: 'auto', marginRight: 'auto' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px' }}>
                    {puzzel.woorden.map((w, i) => (
                        <span key={i} style={{
                            padding: '5px 15px',
                            backgroundColor: gevondenWoorden.some(g => g.woord === w) ? '#d4edda' : '#eee',
                            color: gevondenWoorden.some(g => g.woord === w) ? '#777' : '#333',
                            textDecoration: gevondenWoorden.some(g => g.woord === w) ? 'line-through' : 'none',
                            borderRadius: '20px',
                            fontSize: '16px',
                            fontWeight: 'bold'
                        }}>
                            {w}
                        </span>
                    ))}
                </div>
            </div>

            <button
                onClick={laadNieuwePuzzel}
                style={{
                    marginTop: '30px',
                    padding: '12px 24px',
                    fontSize: '16px',
                    cursor: 'pointer',
                    backgroundColor: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    fontWeight: 'bold'
                }}
            >
                Volgende Puzzel
            </button>
        </div>
    );
};

export default WordSearch;