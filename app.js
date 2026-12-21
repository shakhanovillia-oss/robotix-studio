let currentLang = localStorage.getItem('robotix_lang') || 'de';
let userName = localStorage.getItem('robotix_username') || '';
let solvedLevels = JSON.parse(localStorage.getItem('robotix_solved') || '{}');
let codeDrafts = JSON.parse(localStorage.getItem('robotix_drafts') || '{}');
let customLevels = JSON.parse(localStorage.getItem('robotix_custom_levels') || '[]');
let currentLevelId = localStorage.getItem('robotix_last_level') || 'lvl_01';

let activeLevel = null;
let baseGrid = [];
let simGrid = [];
let startState = { r: 1, c: 1, dir: 0 };
let robot = { r: 1, c: 1, dir: 0 };
let trail = [];
let activeBrush = 'wall';
let isPainting = false;
let canvasMetrics = { offsetX: 0, offsetY: 0, cellSize: 32 };

let execQueue = [];
let isRunning = false;
let timerId = null;
let actionCount = 0;
let moveCount = 0;
let activeLine = -1;

let consoleEntries = [];
const historyMap = {};
let lastHistoryPushTime = 0;

let acSuggestions = [];
let acSelectedIndex = 0;
let acWordStart = 0;

const canvasArea = document.getElementById('canvasArea');
const canvas = document.getElementById('gridCanvas');
const ctx = canvas.getContext('2d');
const codeEditor = document.getElementById('codeEditor');
const lineNumbers = document.getElementById('lineNumbers');
const consoleOut = document.getElementById('consoleOut');
const acPopup = document.getElementById('autocompletePopup');

const FREIFLUG_TOOLS = ['goTo'];

function isFreiflugMode(lvl = activeLevel) {
    if (!lvl) return false;
    if (lvl.mode === 'freiflug') return true;
    return (lvl.tools || []).some(t => FREIFLUG_TOOLS.includes(t));
}

function getAllLevels() {
    return [...BUILTIN_LEVELS, ...customLevels];
}

function saveCustomLevels() {
    localStorage.setItem('robotix_custom_levels', JSON.stringify(customLevels));
}

function buildEmptyRoom(w, h) {
    const rows = [];
    for (let r = 0; r < h; r++) {
        let row = '';
        for (let c = 0; c < w; c++) {
            if (r === 0 || r === h - 1 || c === 0 || c === w - 1) row += '#';
            else if (r === 1 && c === 1) row += 'S';
            else if (r === h - 2 && c === w - 2) row += 'E';
            else row += ' ';
        }
        rows.push(row);
    }
    return rows;
}

function initLevelHistory(levelId, initialCode) {
    if (!historyMap[levelId]) {
        historyMap[levelId] = { undo: [initialCode], redo: [] };
    }
}

function recordHistory(newCode, immediate = false) {
    if (!activeLevel) return;
    const id = activeLevel.id;
    initLevelHistory(id, newCode);
    const hist = historyMap[id];
    if (hist.undo[hist.undo.length - 1] === newCode) return;

    const now = Date.now();
    if (!immediate && now - lastHistoryPushTime < 650 && hist.undo.length > 1) {
        hist.undo[hist.undo.length - 1] = newCode;
    } else {
        hist.undo.push(newCode);
        if (hist.undo.length > 100) hist.undo.shift();
    }
    hist.redo = [];
    lastHistoryPushTime = now;
}

function performUndo() {
    if (!activeLevel) return;
    const hist = historyMap[activeLevel.id];
    if (!hist || hist.undo.length <= 1) return;
    const current = hist.undo.pop();
    hist.redo.push(current);
    codeEditor.value = hist.undo[hist.undo.length - 1];
    onEditorContentChanged(false);
}

function performRedo() {
    if (!activeLevel) return;
    const hist = historyMap[activeLevel.id];
    if (!hist || hist.redo.length === 0) return;
    const next = hist.redo.pop();
    hist.undo.push(next);
    codeEditor.value = next;
    onEditorContentChanged(false);
}

function toggleLineComment() {
    const val = codeEditor.value;
    const s = codeEditor.selectionStart;
    const end = codeEditor.selectionEnd;

    const blockStart = val.lastIndexOf('\n', s - 1) + 1;
    const effEnd = (end > s && val[end - 1] === '\n') ? end - 1 : end;
    const nextNl = val.indexOf('\n', effEnd);
    const blockEnd = nextNl === -1 ? val.length : nextNl;

    const lines = val.slice(blockStart, blockEnd).split('\n');
    const nonEmpty = lines.filter(l => l.trim().length > 0);
    const allCommented = nonEmpty.length > 0 && nonEmpty.every(l => /^\s*\/\//.test(l));

    const updated = lines.map(line => {
        if (allCommented) {
            return line.replace(/^(\s*)\/\/ ?/, '$1');
        }
        return line.trim().length > 0 ? line.replace(/^(\s*)/, '$1// ') : line;
    }).join('\n');

    codeEditor.value = val.slice(0, blockStart) + updated + val.slice(blockEnd);
    codeEditor.selectionStart = blockStart;
    codeEditor.selectionEnd = blockStart + updated.length;
    onEditorContentChanged(true, true);
}

function onEditorContentChanged(shouldRecord = true, immediate = false) {
    if (!isRunning) execQueue = [];
    if (shouldRecord) recordHistory(codeEditor.value, immediate);
    saveCurrentDraft();
    updateLineNumbers();
    updateStats();
}

function renderConsole() {
    const dict = I18N[currentLang] || I18N.de;
    consoleOut.innerHTML = '';
    consoleEntries.forEach(entry => {
        const div = document.createElement('div');
        div.className = `log-${entry.type}`;
        let text = '';
        if (entry.key && dict[entry.key] !== undefined) {
            const tpl = dict[entry.key];
            text = typeof tpl === 'function' ? tpl(...entry.args) : tpl;
        } else {
            text = entry.raw || '';
        }
        div.textContent = `> ${text}`;
        consoleOut.appendChild(div);
    });
    consoleOut.scrollTop = consoleOut.scrollHeight;
}

function logKey(key, type = 'info', ...args) {
    consoleEntries.push({ key, args, type });
    renderConsole();
}

function logRaw(text, type = 'info') {
    consoleEntries.push({ raw: text, type });
    renderConsole();
}

function clearConsole() {
    consoleEntries = [];
    consoleOut.innerHTML = '';
}

function parseLevelGrid(rawRows, dir) {
    baseGrid = rawRows.map((row, r) =>
        row.split('').map((ch, c) => {
            if (ch === 'S') {
                startState = { r, c, dir };
                return ' ';
            }
            return ch;
        })
    );
    resetSimulation();
}

function resetSimulation() {
    stopExecution();
    simGrid = baseGrid.map(row => [...row]);
    robot = { ...startState };
    if (simGrid[robot.r] && simGrid[robot.r][robot.c] === '.') {
        simGrid[robot.r][robot.c] = ' ';
    }
    trail = [{ r: robot.r, c: robot.c, teleport: false }];
    actionCount = 0;
    moveCount = 0;
    activeLine = -1;
    execQueue = [];
    updateLineNumbers();
    updateStats();
    drawGrid();
    clearConsole();
    logKey('ready', 'info');
}

function drawGrid() {
    if (!simGrid.length) return;
    const rows = simGrid.length;
    const cols = simGrid[0].length;
    const freiflug = isFreiflugMode();
    const rulerPad = freiflug ? 24 : 0;

    const availW = Math.max(220, canvasArea.clientWidth - 28 - rulerPad);
    const availH = Math.max(150, canvasArea.clientHeight - 28 - rulerPad);
    const cellSize = Math.max(18, Math.min(54, Math.floor(availW / cols), Math.floor(availH / rows)));

    canvasMetrics = { offsetX: rulerPad, offsetY: rulerPad, cellSize };
    canvas.width = cols * cellSize + rulerPad;
    canvas.height = rows * cellSize + rulerPad;

    if (freiflug) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#94a3b8';
        ctx.font = `bold ${Math.max(10, Math.min(13, Math.floor(cellSize * 0.34)))}px 'Cascadia Code', Consolas, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let c = 0; c < cols; c++) {
            ctx.fillText(String(c), rulerPad + c * cellSize + cellSize / 2, rulerPad / 2);
        }
        for (let r = 0; r < rows; r++) {
            ctx.fillText(String(r), rulerPad / 2, rulerPad + r * cellSize + cellSize / 2);
        }
    }

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const x = rulerPad + c * cellSize;
            const y = rulerPad + r * cellSize;
            const cell = simGrid[r][c];

            if (cell === '#') {
                ctx.fillStyle = '#b91c1c';
                ctx.fillRect(x, y, cellSize, cellSize);
                ctx.strokeStyle = '#7f1d1d';
                ctx.lineWidth = 2;
                ctx.strokeRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
                ctx.beginPath();
                ctx.moveTo(x, y + cellSize / 2);
                ctx.lineTo(x + cellSize, y + cellSize / 2);
                ctx.moveTo(x + cellSize / 2, y);
                ctx.lineTo(x + cellSize / 2, y + cellSize / 2);
                ctx.stroke();
            } else {
                ctx.fillStyle = '#94a3b8';
                ctx.fillRect(x, y, cellSize, cellSize);
                ctx.strokeStyle = '#64748b';
                ctx.lineWidth = 1;
                ctx.strokeRect(x, y, cellSize, cellSize);

                if (cell === '.') {
                    ctx.fillStyle = '#1e293b';
                    const s = Math.max(3, cellSize * 0.1);
                    ctx.fillRect(x + cellSize * 0.25, y + cellSize * 0.3, s, s);
                    ctx.fillRect(x + cellSize * 0.65, y + cellSize * 0.25, s, s);
                    ctx.fillRect(x + cellSize * 0.45, y + cellSize * 0.65, s, s);
                    ctx.fillRect(x + cellSize * 0.7, y + cellSize * 0.7, s * 0.8, s * 0.8);
                }

                if (cell === 'E') {
                    ctx.fillStyle = '#22c55e';
                    ctx.fillRect(x + 3, y + 3, cellSize - 6, cellSize - 6);
                    ctx.fillStyle = '#052e16';
                    ctx.font = `bold ${Math.max(9, Math.floor(cellSize * 0.26))}px sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('EXIT', x + cellSize / 2, y + cellSize / 2);
                }
            }
        }
    }

    if (freiflug) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(rulerPad, rulerPad, cols * cellSize, rows * cellSize);
    }

    if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
            const prev = trail[i - 1];
            const curr = trail[i];
            const x1 = rulerPad + prev.c * cellSize + cellSize / 2;
            const y1 = rulerPad + prev.r * cellSize + cellSize / 2;
            const x2 = rulerPad + curr.c * cellSize + cellSize / 2;
            const y2 = rulerPad + curr.r * cellSize + cellSize / 2;

            ctx.save();
            if (curr.teleport) {
                ctx.strokeStyle = 'rgba(14, 165, 233, 0.75)';
                ctx.lineWidth = Math.max(2, cellSize * 0.08);
                ctx.setLineDash([5, 4]);
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();

                ctx.setLineDash([]);
                ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
                ctx.beginPath();
                ctx.arc(x2, y2, cellSize * 0.16, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.strokeStyle = 'rgba(59, 130, 246, 0.55)';
                ctx.lineWidth = Math.max(3, cellSize * 0.12);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    const rx = rulerPad + robot.c * cellSize + cellSize / 2;
    const ry = rulerPad + robot.r * cellSize + cellSize / 2;
    const radius = cellSize * 0.36;

    ctx.save();
    ctx.translate(rx, ry);

    if (freiflug) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#0284c7';
        for (let a = 0; a < 4; a++) {
            ctx.save();
            ctx.rotate((Math.PI / 4) + (a * Math.PI) / 2);
            ctx.fillRect(radius * 0.62, -radius * 0.18, radius * 0.45, radius * 0.36);
            ctx.restore();
        }

        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#0369a1';
        ctx.stroke();

        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.48, 0);
        ctx.lineTo(radius * 0.48, 0);
        ctx.moveTo(0, -radius * 0.48);
        ctx.lineTo(0, radius * 0.48);
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.rotate((robot.dir * Math.PI) / 2);
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#92400e';
        ctx.stroke();

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(radius * 0.55, 0);
        ctx.lineTo(-radius * 0.35, -radius * 0.45);
        ctx.lineTo(-radius * 0.15, 0);
        ctx.lineTo(-radius * 0.35, radius * 0.45);
        ctx.closePath();
        ctx.fill();
    }

    ctx.restore();
}

new ResizeObserver(() => {
    if (simGrid.length) drawGrid();
}).observe(canvasArea);

function applyBrushAtEvent(e) {
    if (!activeLevel?.isCustom || isRunning) return;
    const rect = canvas.getBoundingClientRect();
    const cols = baseGrid[0].length;
    const { offsetX, offsetY, cellSize } = canvasMetrics;
    const c = Math.floor((e.clientX - rect.left - offsetX) / cellSize);
    const r = Math.floor((e.clientY - rect.top - offsetY) / cellSize);

    if (r <= 0 || r >= baseGrid.length - 1 || c <= 0 || c >= cols - 1) return;

    if (activeBrush === 'robot') {
        baseGrid[r][c] = ' ';
        startState = { r, c, dir: startState.dir };
    } else if (activeBrush === 'exit') {
        if (r === startState.r && c === startState.c) return;
        baseGrid[r][c] = 'E';
    } else if (activeBrush === 'wall') {
        if (r === startState.r && c === startState.c) return;
        baseGrid[r][c] = '#';
    } else if (activeBrush === 'dirt') {
        if (r === startState.r && c === startState.c) return;
        baseGrid[r][c] = '.';
    } else if (activeBrush === 'floor') {
        if (r === startState.r && c === startState.c) return;
        baseGrid[r][c] = ' ';
    }

    persistActiveCustomLevel();
    resetSimulation();
}

function persistActiveCustomLevel() {
    if (!activeLevel?.isCustom) return;
    activeLevel.grid = baseGrid.map((row, r) =>
        row.map((cell, c) => (r === startState.r && c === startState.c ? 'S' : cell)).join('')
    );
    activeLevel.dir = startState.dir;
    const idx = customLevels.findIndex(l => l.id === activeLevel.id);
    if (idx !== -1) {
        customLevels[idx] = activeLevel;
        saveCustomLevels();
    }
}

canvas.addEventListener('mousedown', (e) => {
    if (!activeLevel?.isCustom) return;
    isPainting = true;
    applyBrushAtEvent(e);
});
canvas.addEventListener('mousemove', (e) => {
    if (isPainting && ['wall', 'dirt', 'floor'].includes(activeBrush)) {
        applyBrushAtEvent(e);
    }
});
window.addEventListener('mouseup', () => { isPainting = false; });

document.getElementById('btnRotateStart').addEventListener('click', () => {
    if (!activeLevel?.isCustom || isRunning) return;
    startState.dir = (startState.dir + 1) % 4;
    persistActiveCustomLevel();
    resetSimulation();
});

document.getElementById('btnResizeGrid').addEventListener('click', () => {
    if (!activeLevel?.isCustom || isRunning) return;
    const w = Math.max(5, Math.min(24, Number(document.getElementById('gridWInput').value) || 10));
    const h = Math.max(5, Math.min(16, Number(document.getElementById('gridHInput').value) || 10));
    document.getElementById('gridWInput').value = w;
    document.getElementById('gridHInput').value = h;
    const emptyRows = buildEmptyRoom(w, h);
    parseLevelGrid(emptyRows, 0);
    persistActiveCustomLevel();
});

function executeNextStep() {
    if (execQueue.length === 0) {
        try {
            execQueue = compileAndRecordSteps(codeEditor.value, baseGrid, startState, activeLevel.tools, currentLang);
        } catch (err) {
            logKey('errSyntax', 'err', err.message);
            stopExecution();
            return false;
        }
    }

    const ev = execQueue.shift();
    if (!ev) return false;

    activeLine = ev.line;
    updateLineNumbers();

    if (ev.type === 'go' || ev.type === 'teleport') {
        actionCount++;
        moveCount++;
        robot.r = ev.r;
        robot.c = ev.c;
        if (simGrid[robot.r][robot.c] === '.') simGrid[robot.r][robot.c] = ' ';
        trail.push({ r: robot.r, c: robot.c, teleport: ev.type === 'teleport' });
        drawGrid();
        updateStats();
        return true;
    }

    if (ev.type === 'turn') {
        actionCount++;
        robot.dir = ev.dir;
        drawGrid();
        updateStats();
        return true;
    }

    if (ev.type === 'crash') {
        actionCount++;
        updateStats();
        logKey('errWall', 'err', actionCount, ev.line);
        stopExecution();
        return false;
    }

    if (ev.type === 'error_loop') {
        logKey('errLoop', 'err');
        stopExecution();
        return false;
    }

    if (ev.type === 'exit') {
        let remDirt = 0;
        for (const row of simGrid) for (const cell of row) if (cell === '.') remDirt++;

        if (remDirt === 0) {
            logKey('winAll', 'ok', actionCount, moveCount);
            solvedLevels[activeLevel.id] = { actions: actionCount, moves: moveCount };
            localStorage.setItem('robotix_solved', JSON.stringify(solvedLevels));
        } else {
            logKey('winDirty', 'warn', remDirt);
        }
        stopExecution();
        return false;
    }

    if (ev.type === 'end_no_exit') {
        logKey('stoppedNoExit', 'warn');
        stopExecution();
        return false;
    }
    return false;
}

function startExecution() {
    if (isRunning) return;
    if (execQueue.length === 0 && actionCount > 0) resetSimulation();
    isRunning = true;
    document.getElementById('btnRun').disabled = true;
    document.getElementById('btnPause').disabled = false;

    const tick = () => {
        if (!isRunning) return;
        if (executeNextStep() && isRunning) {
            const delay = 630 - Number(document.getElementById('speedSlider').value);
            timerId = setTimeout(tick, delay);
        }
    };
    tick();
}

function stopExecution() {
    isRunning = false;
    clearTimeout(timerId);
    document.getElementById('btnRun').disabled = false;
    document.getElementById('btnPause').disabled = true;
}

function getAutocompleteCandidates() {
    const tools = activeLevel?.tools || [];
    const toolItems = [];

    tools.forEach(t => {
        if (t === 'goTo') {
            toolItems.push({ label: 'goTo(x, y)', insert: 'goTo($CURSOR, );', tag: 'jump' });
            return;
        }
        const isSensor = t.startsWith('is');
        if (isSensor) {
            toolItems.push({ label: `${t}()`, insert: `${t}()$CURSOR`, tag: 'sensor' });
            toolItems.push({ label: `!${t}()`, insert: `!${t}()$CURSOR`, tag: 'sensor' });
        } else {
            toolItems.push({ label: `${t}()`, insert: `${t}();$CURSOR`, tag: 'cmd' });
        }
    });

    if (tools.includes('isWallAhead')) {
        toolItems.push(
            { label: 'while (!isWallAhead())', insert: 'while(!isWallAhead())\n{\n    $CURSOR\n}', tag: 'loop' },
            { label: 'while (isWallAhead())', insert: 'while(isWallAhead())\n{\n    $CURSOR\n}', tag: 'loop' },
            { label: 'if (isWallAhead())', insert: 'if(isWallAhead())\n{\n    $CURSOR\n}', tag: 'cond' },
            { label: 'if (!isWallAhead())', insert: 'if(!isWallAhead())\n{\n    $CURSOR\n}', tag: 'cond' }
        );
    }
    if (tools.includes('isExitAhead')) {
        toolItems.push(
            { label: 'while (!isExitAhead())', insert: 'while(!isExitAhead())\n{\n    $CURSOR\n}', tag: 'loop' },
            { label: 'if (isExitAhead())', insert: 'if(isExitAhead())\n{\n    $CURSOR\n}', tag: 'cond' }
        );
    }
    if (tools.includes('isDirtAhead')) {
        toolItems.push(
            { label: 'while (isDirtAhead())', insert: 'while(isDirtAhead())\n{\n    $CURSOR\n}', tag: 'loop' },
            { label: 'if (isDirtAhead())', insert: 'if(isDirtAhead())\n{\n    $CURSOR\n}', tag: 'cond' },
            { label: 'if (!isDirtAhead())', insert: 'if(!isDirtAhead())\n{\n    $CURSOR\n}', tag: 'cond' }
        );
    }
    if (tools.includes('isWallLeft')) {
        toolItems.push(
            { label: 'while (isWallLeft())', insert: 'while(isWallLeft())\n{\n    $CURSOR\n}', tag: 'loop' },
            { label: 'if (!isWallLeft())', insert: 'if(!isWallLeft())\n{\n    $CURSOR\n}', tag: 'cond' }
        );
    }
    if (tools.includes('isWallRight')) {
        toolItems.push(
            { label: 'while (isWallRight())', insert: 'while(isWallRight())\n{\n    $CURSOR\n}', tag: 'loop' },
            { label: 'if (!isWallRight())', insert: 'if(!isWallRight())\n{\n    $CURSOR\n}', tag: 'cond' }
        );
    }
    if (tools.includes('isDirtLeft')) {
        toolItems.push(
            { label: 'if (isDirtLeft())', insert: 'if(isDirtLeft())\n{\n    $CURSOR\n}', tag: 'cond' }
        );
    }
    if (tools.includes('isDirtRight')) {
        toolItems.push(
            { label: 'if (isDirtRight())', insert: 'if(isDirtRight())\n{\n    $CURSOR\n}', tag: 'cond' }
        );
    }

    const keywordItems = [
        { label: 'if ()', insert: 'if($CURSOR)\n{\n    \n}', tag: 'cond' },
        { label: 'if () ... else', insert: 'if($CURSOR)\n{\n    \n}\nelse\n{\n    \n}', tag: 'cond' },
        { label: 'if () ... else if () ... else', insert: 'if($CURSOR)\n{\n    \n}\nelse if()\n{\n    \n}\nelse\n{\n    \n}', tag: 'cond' },
        { label: 'else if ()', insert: 'else if($CURSOR)\n{\n    \n}', tag: 'cond' },
        { label: 'else', insert: 'else\n{\n    $CURSOR\n}', tag: 'cond' },
        { label: 'while ()', insert: 'while($CURSOR)\n{\n    \n}', tag: 'loop' },
        { label: 'while (true)', insert: 'while(true)\n{\n    $CURSOR\n}', tag: 'loop' },
        { label: 'for (int x = 0; ...)', insert: 'for(int x = 0; x <= $CURSOR; x++)\n{\n    \n}', tag: 'loop' },
        { label: 'int var = 0;', insert: 'int $CURSOR = 0;', tag: 'var' },
        { label: 'true', insert: 'true$CURSOR', tag: 'val' },
        { label: 'false', insert: 'false$CURSOR', tag: 'val' },
        { label: 'void function()', insert: 'void $CURSOR()\n{\n    \n}', tag: 'fn' },
        { label: 'void method(int x, int y)', insert: 'void $CURSOR(int x, int y)\n{\n    \n}', tag: 'fn' }
    ];

    if (tools.includes('turnLeft')) {
        keywordItems.push({ label: 'void turnAround()', insert: 'void turnAround()\n{\n    turnLeft();\n    turnLeft();\n}$CURSOR', tag: 'fn' });
    }

    return [...toolItems, ...keywordItems];
}

function hideAutocomplete() {
    acPopup.classList.add('hidden');
    acSuggestions = [];
}

function updateAutocomplete() {
    const pos = codeEditor.selectionStart;
    if (pos !== codeEditor.selectionEnd) {
        hideAutocomplete();
        return;
    }
    const textBefore = codeEditor.value.slice(0, pos);
    const match = textBefore.match(/(!?[a-zA-Z_]\w*)$/);
    if (!match || match[1] === '!') {
        hideAutocomplete();
        return;
    }

    const rawQuery = match[1].toLowerCase();
    acWordStart = pos - match[1].length;

    const candidates = getAutocompleteCandidates();
    acSuggestions = candidates
        .filter(c => {
            const lbl = c.label.toLowerCase();
            if (rawQuery.startsWith('!')) {
                return lbl.startsWith(rawQuery) && lbl !== rawQuery;
            }
            const cleanLbl = lbl.replace(/^!/, '');
            return cleanLbl.startsWith(rawQuery) && cleanLbl !== rawQuery;
        })
        .sort((a, b) => {
            const cleanA = a.label.replace(/^!/, '').toLowerCase();
            const cleanB = b.label.replace(/^!/, '').toLowerCase();
            if (cleanA !== cleanB) return cleanA.localeCompare(cleanB);
            return a.label.length - b.label.length;
        });

    if (acSuggestions.length === 0) {
        hideAutocomplete();
        return;
    }

    acSelectedIndex = 0;
    renderAutocompletePopup(textBefore);
}

function renderAutocompletePopup(textBefore) {
    const lines = textBefore.split('\n');
    const lineIdx = lines.length - 1;
    const colIdx = lines[lineIdx].length;

    const top = Math.max(8, (lineIdx + 1) * 22 + 12 - codeEditor.scrollTop);
    const left = Math.max(50, Math.min(codeEditor.clientWidth - 210, 42 + 12 + colIdx * 8.4 - codeEditor.scrollLeft));

    acPopup.style.top = `${top}px`;
    acPopup.style.left = `${left}px`;

    acPopup.innerHTML = acSuggestions.map((item, idx) => `
    <div class="ac-item ${idx === acSelectedIndex ? 'active' : ''}" data-idx="${idx}">
      <span>${item.label}</span>
      <span class="ac-tag">${item.tag}</span>
    </div>
  `).join('');

    acPopup.classList.remove('hidden');

    const activeEl = acPopup.querySelector('.ac-item.active');
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });

    acPopup.querySelectorAll('.ac-item').forEach(el => {
        el.addEventListener('mousedown', (e) => {
            e.preventDefault();
            applyAutocomplete(Number(el.dataset.idx));
        });
    });
}

function applyAutocomplete(idx) {
    const item = acSuggestions[idx];
    if (!item) return;
    const pos = codeEditor.selectionStart;
    const before = codeEditor.value.slice(0, acWordStart);
    const after = codeEditor.value.slice(pos);

    const currentLine = before.split('\n').pop();
    const indent = (currentLine.match(/^\s*/) || [''])[0];
    let indentedInsert = item.insert.replace(/\n/g, `\n${indent}`);

    const markerIdx = indentedInsert.indexOf('$CURSOR');
    let cursorOffsetInInsert = indentedInsert.length;
    if (markerIdx !== -1) {
        indentedInsert = indentedInsert.replace('$CURSOR', '');
        cursorOffsetInInsert = markerIdx;
    }

    codeEditor.value = before + indentedInsert + after;
    const newCursor = before.length + cursorOffsetInInsert;
    codeEditor.focus();
    codeEditor.selectionStart = codeEditor.selectionEnd = newCursor;

    hideAutocomplete();
    onEditorContentChanged(true, true);
}

function formatRobotixCode() {
    const raw = codeEditor.value;
    const lines = [];
    let buf = '';
    let inLineComment = false;
    let inBlockComment = false;
    let inString = false;
    let suppressNextNewline = false;

    for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        const next = raw[i + 1] || '';

        if (inLineComment) {
            if (ch === '\n') {
                lines.push(buf.trim());
                buf = '';
                inLineComment = false;
                suppressNextNewline = false;
            } else {
                buf += ch;
            }
            continue;
        }

        if (inBlockComment) {
            buf += ch;
            if (ch === '*' && next === '/') {
                buf += '/';
                i++;
                inBlockComment = false;
            } else if (ch === '\n') {
                lines.push(buf.trim());
                buf = '';
                suppressNextNewline = false;
            }
            continue;
        }

        if (inString) {
            buf += ch;
            if (ch === '\\' && next) {
                buf += next;
                i++;
            } else if (ch === '"') {
                inString = false;
            }
            continue;
        }

        if (ch === '/' && next === '/') {
            buf += '//';
            i++;
            inLineComment = true;
            suppressNextNewline = false;
            continue;
        }
        if (ch === '/' && next === '*') {
            buf += '/*';
            i++;
            inBlockComment = true;
            suppressNextNewline = false;
            continue;
        }
        if (ch === '"') {
            buf += ch;
            inString = true;
            suppressNextNewline = false;
            continue;
        }

        if (ch === '{' || ch === '}') {
            if (buf.trim()) lines.push(buf.trim());
            lines.push(ch);
            buf = '';
            suppressNextNewline = true;
            continue;
        }

        if (ch === '\n') {
            if (suppressNextNewline && buf.trim() === '') {
                buf = '';
                suppressNextNewline = false;
                continue;
            }
            lines.push(buf.trim());
            buf = '';
            suppressNextNewline = false;
            continue;
        }

        if (ch !== ' ' && ch !== '\t' && ch !== '\r') {
            suppressNextNewline = false;
        }
        buf += ch;
    }
    if (buf.trim()) lines.push(buf.trim());

    let indentLevel = 0;
    const formatted = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (!line) {
            const prevLine = formatted[formatted.length - 1] || '';
            const nextNonEmpty = lines.slice(i + 1).find(l => l !== '') || '';
            if (!prevLine || prevLine.trim() === '{' || nextNonEmpty === '}' || prevLine === '') {
                continue;
            }
            formatted.push('');
            continue;
        }

        const prevLine = formatted[formatted.length - 1] || '';
        if (
            indentLevel === 0 &&
            prevLine !== '' &&
            (prevLine.startsWith('#include') || prevLine.trim() === '}') &&
            line !== '{' &&
            line !== '}'
        ) {
            formatted.push('');
        }

        if (line === '}') {
            indentLevel = Math.max(0, indentLevel - 1);
        }

        formatted.push('    '.repeat(indentLevel) + line);

        if (line === '{') {
            indentLevel++;
        }
    }

    codeEditor.value = formatted.join('\n').trim() + '\n';
    onEditorContentChanged(true, true);
}

function updateStats() {
    let dirt = 0;
    for (const row of simGrid) for (const cell of row) if (cell === '.') dirt++;
    document.getElementById('statActions').textContent = actionCount;
    document.getElementById('statMoves').textContent = moveCount;
    document.getElementById('statDirt').textContent = dirt;
    document.getElementById('statLoc').textContent = codeEditor.value.split('\n').filter(l => l.trim()).length;
}

function updateLineNumbers() {
    const count = codeEditor.value.split('\n').length;
    lineNumbers.innerHTML = Array.from({ length: count }, (_, i) => {
        const n = i + 1;
        return `<div class="${n === activeLine ? 'active-line' : ''}">${n}</div>`;
    }).join('');
}

function getLevelTitle(lvl) {
    return typeof lvl.title === 'object' ? (lvl.title[currentLang] || lvl.title.de) : lvl.title;
}

function renderAllowedTools() {
    const container = document.getElementById('toolsContainer');
    container.innerHTML = activeLevel.tools.map(tool => {
        if (tool === 'goTo') {
            return `<span class="chip" data-insert="goTo(, );" data-back="4">goTo(x, y)</span>`;
        }
        const isSensor = tool.startsWith('is');
        const insertTxt = isSensor ? `${tool}()` : `${tool}();`;
        return `<span class="chip" data-insert="${insertTxt}" data-back="0">${tool}()</span>`;
    }).join('');

    container.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const text = chip.dataset.insert;
            const back = Number(chip.dataset.back) || 0;
            const s = codeEditor.selectionStart;
            codeEditor.value = codeEditor.value.substring(0, s) + text + codeEditor.value.substring(codeEditor.selectionEnd);
            codeEditor.focus();
            codeEditor.selectionStart = codeEditor.selectionEnd = s + text.length - back;
            onEditorContentChanged(true, true);
        });
    });
}

function renderCustomControls() {
    const toolsBar = document.getElementById('mapEditorTools');
    const sensorsPanel = document.getElementById('sandboxSensorsPanel');
    const renameBtn = document.getElementById('btnRenameTask');

    if (!activeLevel.isCustom) {
        toolsBar.classList.add('hidden');
        sensorsPanel.classList.add('hidden');
        renameBtn.classList.add('hidden');
        canvas.classList.remove('editable');
        return;
    }

    toolsBar.classList.remove('hidden');
    sensorsPanel.classList.remove('hidden');
    renameBtn.classList.remove('hidden');
    canvas.classList.add('editable');

    document.getElementById('gridHInput').value = activeLevel.grid.length;
    document.getElementById('gridWInput').value = activeLevel.grid[0].length;

    const box = document.getElementById('sandboxCheckboxes');
    box.innerHTML = ALL_TOOLS.map(tool => {
        const checked = activeLevel.tools.includes(tool) ? 'checked' : '';
        return `<label><input type="checkbox" value="${tool}" ${checked} /> ${tool}()</label>`;
    }).join('');

    box.querySelectorAll('input').forEach(cb => {
        cb.addEventListener('change', () => {
            activeLevel.tools = Array.from(box.querySelectorAll('input:checked')).map(i => i.value);
            execQueue = [];
            persistActiveCustomLevel();
            renderAllowedTools();
            drawGrid();
        });
    });
}

function saveCurrentDraft() {
    if (!activeLevel) return;
    codeDrafts[activeLevel.id] = codeEditor.value;
    localStorage.setItem('robotix_drafts', JSON.stringify(codeDrafts));
}

function loadLevel(levelObj) {
    hideAutocomplete();
    activeLevel = levelObj;
    currentLevelId = activeLevel.id;
    localStorage.setItem('robotix_last_level', currentLevelId);

    const titleText = getLevelTitle(activeLevel);
    const descText = activeLevel.isCustom
        ? I18N[currentLang].customTaskDesc
        : (activeLevel.desc[currentLang] || activeLevel.desc.de);

    document.getElementById('taskTitle').textContent = titleText;
    document.getElementById('taskDesc').textContent = descText;
    document.getElementById('headerLevelName').textContent = titleText;

    const loadedCode = codeDrafts[activeLevel.id] !== undefined ? codeDrafts[activeLevel.id] : STARTER_CODE;
    codeEditor.value = loadedCode;
    initLevelHistory(activeLevel.id, loadedCode);

    renderAllowedTools();
    renderCustomControls();
    parseLevelGrid(activeLevel.grid, activeLevel.dir || 0);
}

function buildLevelCardHTML(lvl) {
    const dict = I18N[currentLang];
    const solved = solvedLevels[lvl.id];
    const hasDraft = codeDrafts[lvl.id] && codeDrafts[lvl.id].trim() !== STARTER_CODE.trim();
    const statusText = solved
        ? `${dict.statusSolved} (${solved.actions})`
        : hasDraft ? dict.statusDraft : dict.statusNew;

    const title = getLevelTitle(lvl);
    const desc = lvl.isCustom ? `${lvl.grid[0].length}×${lvl.grid.length}` : lvl.desc[currentLang];
    const delBtn = lvl.isCustom ? `<button class="btn-del-card" data-del-id="${lvl.id}" title="Delete">🗑️</button>` : '';
    const modeTag = isFreiflugMode(lvl) ? ' 🚀' : '';

    return `
    <div class="lvl-card ${solved ? 'solved' : ''}" data-id="${lvl.id}">
      <div class="lvl-top">
        <span class="badge-diff">${lvl.isCustom ? 'Custom' : lvl.difficulty}${modeTag}</span>
        <span class="badge-status">${statusText}</span>
        ${delBtn}
      </div>
      <h4>${title}</h4>
      <p>${desc}</p>
      <div class="lvl-tools">
        ${lvl.tools.map(t => `<span>${t}()</span>`).join('')}
      </div>
    </div>
  `;
}

function openLevelsHub() {
    const builtinGrid = document.getElementById('builtinLevelsGrid');
    const customGrid = document.getElementById('customLevelsGrid');

    builtinGrid.innerHTML = BUILTIN_LEVELS.map(buildLevelCardHTML).join('');

    if (customLevels.length === 0) {
        customGrid.innerHTML = `<div class="empty-hint">${I18N[currentLang].noCustomTasks}</div>`;
    } else {
        customGrid.innerHTML = customLevels.map(buildLevelCardHTML).join('');
    }

    document.querySelectorAll('.lvl-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('.btn-del-card')) return;
            const target = getAllLevels().find(l => l.id === card.dataset.id);
            if (target) loadLevel(target);
            document.getElementById('levelsModal').classList.add('hidden');
        });
    });

    document.querySelectorAll('.btn-del-card').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const delId = btn.dataset.delId;
            customLevels = customLevels.filter(l => l.id !== delId);
            delete codeDrafts[delId];
            delete solvedLevels[delId];
            delete historyMap[delId];
            saveCustomLevels();
            localStorage.setItem('robotix_drafts', JSON.stringify(codeDrafts));
            localStorage.setItem('robotix_solved', JSON.stringify(solvedLevels));

            if (activeLevel?.id === delId) {
                loadLevel(BUILTIN_LEVELS[0]);
            }
            openLevelsHub();
        });
    });

    document.getElementById('levelsModal').classList.remove('hidden');
}

function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('robotix_lang', lang);

    document.querySelectorAll('.lang-switch button').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.dataset.i18n;
        if (I18N[lang][key]) el.textContent = I18N[lang][key];
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.dataset.i18nTitle;
        if (I18N[lang][key]) el.title = I18N[lang][key];
    });

    if (activeLevel) {
        const titleText = getLevelTitle(activeLevel);
        document.getElementById('taskTitle').textContent = titleText;
        document.getElementById('headerLevelName').textContent = titleText;
        document.getElementById('taskDesc').textContent = activeLevel.isCustom
            ? I18N[lang].customTaskDesc
            : activeLevel.desc[lang];
    }

    renderConsole();
}

function updateUserBadge() {
    const badge = document.getElementById('userBadge');
    if (userName.trim()) {
        badge.textContent = `👤 ${userName.trim()}`;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

function setupResizers() {
    const resizerV = document.getElementById('resizerV');
    const editorPane = document.getElementById('editorPane');
    const workspace = document.getElementById('workspace');

    resizerV.addEventListener('mousedown', () => {
        resizerV.classList.add('dragging');
        const onMove = (e) => {
            const rect = workspace.getBoundingClientRect();
            const newW = Math.max(270, Math.min(rect.width * 0.72, e.clientX - rect.left));
            editorPane.style.width = `${newW}px`;
        };
        const onUp = () => {
            resizerV.classList.remove('dragging');
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    });

    const resizerH = document.getElementById('resizerH');
    const bottomBar = document.getElementById('bottomBar');
    const simPane = document.getElementById('simPane');

    resizerH.addEventListener('mousedown', () => {
        resizerH.classList.add('dragging');
        const onMove = (e) => {
            const rect = simPane.getBoundingClientRect();
            const newH = Math.max(85, Math.min(360, rect.bottom - e.clientY));
            bottomBar.style.height = `${newH}px`;
        };
        const onUp = () => {
            resizerH.classList.remove('dragging');
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    });
}

document.getElementById('btnRun').addEventListener('click', startExecution);
document.getElementById('btnPause').addEventListener('click', stopExecution);
document.getElementById('btnStep').addEventListener('click', () => { stopExecution(); executeNextStep(); });
document.getElementById('btnReset').addEventListener('click', resetSimulation);

document.getElementById('btnOpenLevels').addEventListener('click', openLevelsHub);
document.getElementById('btnCloseLevels').addEventListener('click', () => {
    document.getElementById('newTaskForm').classList.add('hidden');
    document.getElementById('levelsModal').classList.add('hidden');
});

document.getElementById('btnNewTaskOpen').addEventListener('click', () => {
    document.getElementById('newTaskForm').classList.remove('hidden');
    document.getElementById('newTaskName').value = `Aufgabe #${customLevels.length + 1}`;
    document.getElementById('newTaskName').focus();
});
document.getElementById('btnCreateTaskCancel').addEventListener('click', () => {
    document.getElementById('newTaskForm').classList.add('hidden');
});
document.getElementById('btnCreateTaskConfirm').addEventListener('click', () => {
    const name = document.getElementById('newTaskName').value.trim() || `Aufgabe #${customLevels.length + 1}`;
    const w = Math.max(5, Math.min(24, Number(document.getElementById('newTaskW').value) || 10));
    const h = Math.max(5, Math.min(16, Number(document.getElementById('newTaskH').value) || 10));

    const newTask = {
        id: `custom_${Date.now()}`,
        title: name,
        isCustom: true,
        tools: ['go', 'turnLeft', 'turnRight', 'isWallAhead', 'isWallLeft', 'isWallRight', 'isDirtAhead', 'isDirtLeft', 'isDirtRight', 'isExitAhead'],
        grid: buildEmptyRoom(w, h),
        dir: 0
    };
    customLevels.push(newTask);
    saveCustomLevels();
    document.getElementById('newTaskForm').classList.add('hidden');
    document.getElementById('levelsModal').classList.add('hidden');
    loadLevel(newTask);
});

document.getElementById('btnRenameTask').addEventListener('click', () => {
    if (!activeLevel?.isCustom) return;
    const titleEl = document.getElementById('taskTitle');
    const currentTitle = activeLevel.title;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentTitle;
    input.className = 'modal-input';
    input.style.cssText = 'margin:0; padding:3px 8px; width:240px; font-weight:700;';

    const finishRename = () => {
        const val = input.value.trim() || currentTitle;
        activeLevel.title = val;
        persistActiveCustomLevel();
        titleEl.textContent = val;
        document.getElementById('headerLevelName').textContent = val;
        titleEl.classList.remove('hidden');
        input.remove();
    };

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') finishRename();
        if (e.key === 'Escape') { titleEl.classList.remove('hidden'); input.remove(); }
    });
    input.addEventListener('blur', finishRename);

    titleEl.classList.add('hidden');
    titleEl.parentNode.insertBefore(input, titleEl);
    input.focus();
    input.select();
});

codeEditor.addEventListener('input', () => {
    onEditorContentChanged(true, false);
    updateAutocomplete();
});
codeEditor.addEventListener('scroll', () => {
    lineNumbers.scrollTop = codeEditor.scrollTop;
    hideAutocomplete();
});
codeEditor.addEventListener('blur', () => {
    setTimeout(hideAutocomplete, 120);
});

codeEditor.addEventListener('keydown', (e) => {
    if (!acPopup.classList.contains('hidden')) {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            acSelectedIndex = (acSelectedIndex + 1) % acSuggestions.length;
            renderAutocompletePopup(codeEditor.value.slice(0, codeEditor.selectionStart));
            return;
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            acSelectedIndex = (acSelectedIndex - 1 + acSuggestions.length) % acSuggestions.length;
            renderAutocompletePopup(codeEditor.value.slice(0, codeEditor.selectionStart));
            return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
            e.preventDefault();
            applyAutocomplete(acSelectedIndex);
            return;
        }
        if (e.key === 'Escape') {
            e.preventDefault();
            hideAutocomplete();
            return;
        }
    }

    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'z' && !e.shiftKey) {
            e.preventDefault();
            performUndo();
            return;
        }
        if (k === 'y' || (k === 'z' && e.shiftKey)) {
            e.preventDefault();
            performRedo();
            return;
        }
        if (e.key === '/' || e.code === 'NumpadDivide') {
            e.preventDefault();
            toggleLineComment();
            return;
        }
    }
    if (e.shiftKey && e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        formatRobotixCode();
        return;
    }

    const s = codeEditor.selectionStart;
    const end = codeEditor.selectionEnd;
    const val = codeEditor.value;

    if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) {
            const lineStart = val.lastIndexOf('\n', s - 1) + 1;
            const lineSlice = val.slice(lineStart, end);
            const outdented = lineSlice.replace(/^ {1,4}/gm, '');
            const diff = lineSlice.length - outdented.length;
            codeEditor.value = val.slice(0, lineStart) + outdented + val.slice(end);
            codeEditor.selectionStart = Math.max(lineStart, s - Math.min(4, s - lineStart));
            codeEditor.selectionEnd = Math.max(lineStart, end - diff);
        } else {
            codeEditor.value = val.slice(0, s) + '    ' + val.slice(end);
            codeEditor.selectionStart = codeEditor.selectionEnd = s + 4;
        }
        onEditorContentChanged(true, true);
        return;
    }

    if (e.key === 'Backspace' && s === end && s >= 4) {
        const lineStart = val.lastIndexOf('\n', s - 1) + 1;
        const beforeOnLine = val.slice(lineStart, s);
        if (/^ +$/.test(beforeOnLine) && beforeOnLine.length % 4 === 0) {
            e.preventDefault();
            codeEditor.value = val.slice(0, s - 4) + val.slice(s);
            codeEditor.selectionStart = codeEditor.selectionEnd = s - 4;
            onEditorContentChanged(true, true);
            return;
        }
    }

    if ((e.key === '{' || e.key === '(') && s === end) {
        const nextChar = val[s] || '';
        if (!nextChar || /[\s;)\]}]/.test(nextChar)) {
            e.preventDefault();
            const closeChar = e.key === '{' ? '}' : ')';
            codeEditor.value = val.slice(0, s) + e.key + closeChar + val.slice(s);
            codeEditor.selectionStart = codeEditor.selectionEnd = s + 1;
            onEditorContentChanged(true, true);
            return;
        }
    }

    if ((e.key === '}' || e.key === ')') && s === end && val[s] === e.key) {
        e.preventDefault();
        codeEditor.selectionStart = codeEditor.selectionEnd = s + 1;
        return;
    }

    if (e.key === ';' && s === end && val[s] === ')') {
        const lineStart = val.lastIndexOf('\n', s - 1) + 1;
        const beforeOnLine = val.slice(lineStart, s);
        if (/^[a-zA-Z_]\w*\($/.test(beforeOnLine.trim())) {
            e.preventDefault();
            codeEditor.value = val.slice(0, s + 1) + ';' + val.slice(s + 1);
            codeEditor.selectionStart = codeEditor.selectionEnd = s + 2;
            onEditorContentChanged(true, true);
            return;
        }
    }

    if (e.key === 'Enter' && s === end) {
        const lineStart = val.lastIndexOf('\n', s - 1) + 1;
        const nextNewline = val.indexOf('\n', s);
        const lineEnd = nextNewline === -1 ? val.length : nextNewline;
        const fullLine = val.slice(lineStart, lineEnd);
        const beforeOnLine = val.slice(lineStart, s);
        const indent = (beforeOnLine.match(/^\s*/) || [''])[0];
        const trimmedFull = fullLine.trim();

        if (/^(if|while|for)\s*\(.*\)$/.test(trimmedFull) && s >= lineEnd - 1) {
            const afterLine = val.slice(lineEnd + 1);
            const nextLines = afterLine.split('\n');
            if (nextLines[0]?.trim() === '{') {
                e.preventDefault();
                if (nextLines[1] !== undefined && nextLines[1].trim() === '') {
                    const targetPos = lineEnd + 1 + nextLines[0].length + 1 + nextLines[1].length;
                    codeEditor.selectionStart = codeEditor.selectionEnd = targetPos;
                } else {
                    const braceLineEnd = lineEnd + 1 + nextLines[0].length;
                    const insert = `\n${indent}    `;
                    codeEditor.value = val.slice(0, braceLineEnd) + insert + val.slice(braceLineEnd);
                    codeEditor.selectionStart = codeEditor.selectionEnd = braceLineEnd + insert.length;
                    onEditorContentChanged(true, true);
                }
                return;
            } else {
                e.preventDefault();
                const insert = `\n${indent}{\n${indent}    \n${indent}}`;
                codeEditor.value = val.slice(0, lineEnd) + insert + val.slice(lineEnd);
                codeEditor.selectionStart = codeEditor.selectionEnd = lineEnd + 1 + indent.length + 2 + indent.length + 4;
                onEditorContentChanged(true, true);
                return;
            }
        }

        const prevChar = beforeOnLine.trim().slice(-1);
        const nextChar = val[s] || '';

        if (prevChar === '{' && nextChar === '}') {
            e.preventDefault();
            const insert = `\n${indent}    \n${indent}`;
            codeEditor.value = val.slice(0, s) + insert + val.slice(s);
            codeEditor.selectionStart = codeEditor.selectionEnd = s + 1 + indent.length + 4;
            onEditorContentChanged(true, true);
            return;
        }

        if (prevChar === '{') {
            e.preventDefault();
            const insert = `\n${indent}    `;
            codeEditor.value = val.slice(0, s) + insert + val.slice(s);
            codeEditor.selectionStart = codeEditor.selectionEnd = s + insert.length;
            onEditorContentChanged(true, true);
            return;
        }

        if (indent.length > 0) {
            e.preventDefault();
            const insert = `\n${indent}`;
            codeEditor.value = val.slice(0, s) + insert + val.slice(s);
            codeEditor.selectionStart = codeEditor.selectionEnd = s + insert.length;
            onEditorContentChanged(true, true);
        }
    }
});

document.getElementById('btnFormatCode').addEventListener('click', formatRobotixCode);

document.getElementById('btnResetCode').addEventListener('click', () => {
    codeEditor.value = STARTER_CODE;
    onEditorContentChanged(true, true);
    resetSimulation();
});

document.getElementById('btnCopy').addEventListener('click', () => {
    navigator.clipboard.writeText(codeEditor.value);
    const span = document.querySelector('#btnCopy span');
    span.textContent = I18N[currentLang].copied;
    setTimeout(() => { span.textContent = I18N[currentLang].copy; }, 1500);
});

document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeBrush = btn.dataset.brush;
    });
});

document.querySelectorAll('.lang-switch button').forEach(btn => {
    btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
});

document.getElementById('btnExport').addEventListener('click', () => {
    const exportedGrid = baseGrid.map((row, r) =>
        row.map((cell, c) => (r === startState.r && c === startState.c ? 'S' : cell)).join('')
    );
    const titleStr = getLevelTitle(activeLevel);
    const payload = {
        app: 'Robotix Studio',
        version: '1.4',
        mode: isFreiflugMode() ? 'freiflug' : 'classic',
        isCustomTitle: Boolean(activeLevel.isCustom),
        title: titleStr,
        dir: startState.dir,
        tools: activeLevel.tools,
        grid: exportedGrid,
        code: codeEditor.value
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const safeName = titleStr.replace(/[^a-zA-Z0-9äöüÄÖÜа-яА-Я_-]/g, '_');
    a.download = `${safeName}.robotix`;
    a.click();
    logKey('fileSaved', 'ok');
});

document.getElementById('btnImport').addEventListener('click', () => document.getElementById('fileInput').click());
document.getElementById('fileInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        try {
            const data = JSON.parse(ev.target.result);
            if (!Array.isArray(data.grid)) throw new Error();

            const fileBaseName = file.name.replace(/\.(robotix|json)$/i, '');
            const taskTitle = data.isCustomTitle && data.title ? data.title : fileBaseName;
            const newId = `custom_${Date.now()}`;

            const importedTask = {
                id: newId,
                mode: data.mode || 'classic',
                title: taskTitle,
                isCustom: true,
                tools: Array.isArray(data.tools) ? data.tools : [...ALL_TOOLS],
                grid: data.grid,
                dir: data.dir || 0
            };

            customLevels.push(importedTask);
            saveCustomLevels();

            if (typeof data.code === 'string') {
                codeDrafts[newId] = data.code;
                localStorage.setItem('robotix_drafts', JSON.stringify(codeDrafts));
            }

            loadLevel(importedTask);
            logKey('fileLoaded', 'ok');
        } catch {
            logRaw('Invalid .robotix file', 'err');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
});

document.querySelectorAll('.welcome-lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.welcome-lang-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyLanguage(btn.dataset.lang);
    });
});

document.getElementById('btnWelcomeStart').addEventListener('click', () => {
    userName = document.getElementById('welcomeNameInput').value;
    localStorage.setItem('robotix_username', userName);
    localStorage.setItem('robotix_onboarded', 'true');
    updateUserBadge();
    document.getElementById('welcomeModal').classList.add('hidden');
    openLevelsHub();
});

setupResizers();
applyLanguage(currentLang);
updateUserBadge();
const initialLvl = getAllLevels().find(l => l.id === currentLevelId) || BUILTIN_LEVELS[0];
loadLevel(initialLvl);

if (!localStorage.getItem('robotix_onboarded')) {
    document.getElementById('welcomeModal').classList.remove('hidden');
}