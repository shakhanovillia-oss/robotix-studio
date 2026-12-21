function compileAndRecordSteps(sourceCode, baseGrid, startState, allowedTools, lang) {
    const dict = I18N[lang] || I18N.de;

    const cleaned = sourceCode.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, m => m.replace(/[^\n]/g, ''));
    const rawLines = cleaned.split('\n');

    const tokens = [];
    rawLines.forEach((line, idx) => {
        const lineNum = idx + 1;
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#include')) return;
        const regex = /([a-zA-Z_]\w*|\d+|\+\+|--|\+=|-=|&&|\|\||==|!=|<=|>=|[{}();,!<>+\-*/%=])/g;
        let m;
        while ((m = regex.exec(line)) !== null) {
            tokens.push({ val: m[1], line: lineNum });
        }
    });

    let pos = 0;
    const peek = (offset = 0) => tokens[pos + offset];
    const consume = (expected) => {
        const t = tokens[pos];
        if (!t) throw new Error(`Expected '${expected}', got EOF.`);
        if (expected && t.val !== expected) {
            throw new Error(`Line ${t.line}: expected '${expected}', got '${t.val}'.`);
        }
        pos++;
        return t;
    };

    const functions = {};

    function parseParamList() {
        consume('(');
        const params = [];
        while (peek() && peek().val !== ')') {
            if (peek().val === 'int') consume('int');
            const paramTok = consume();
            if (!/^[a-zA-Z_]\w*$/.test(paramTok.val)) {
                throw new Error(`Line ${paramTok.line}: invalid parameter name '${paramTok.val}'.`);
            }
            params.push(paramTok.val);
            if (peek() && peek().val === ',') consume(',');
        }
        consume(')');
        return params;
    }

    function parseExprUntil(stopVals) {
        const exprTokens = [];
        let depth = 0;
        while (peek()) {
            const t = peek();
            if (depth === 0 && stopVals.includes(t.val)) break;
            consume();
            if (t.val === '(') depth++;
            else if (t.val === ')') depth--;
            exprTokens.push(t.val);
        }
        return exprTokens;
    }

    function parseArgList() {
        consume('(');
        const args = [];
        while (peek() && peek().val !== ')') {
            const expr = parseExprUntil([',', ')']);
            args.push(expr);
            if (peek() && peek().val === ',') consume(',');
        }
        consume(')');
        return args;
    }

    function parseBlock() {
        consume('{');
        const stmts = [];
        while (peek() && peek().val !== '}') {
            stmts.push(parseStatement());
        }
        consume('}');
        return stmts;
    }

    function parseIf() {
        const line = consume('if').line;
        consume('(');
        const cond = parseExprUntil([')']);
        consume(')');
        const thenBody = parseBlock();
        let elseBody = null;
        if (peek() && peek().val === 'else') {
            consume('else');
            if (peek() && peek().val === 'if') {
                elseBody = [parseIf()];
            } else {
                elseBody = parseBlock();
            }
        }
        return { type: 'if', cond, condLine: line, thenBody, elseBody, line };
    }

    function parseForStep() {
        const t = peek();
        if (!t || t.val === ')') return null;
        const name = consume().val;
        const op = peek()?.val;
        if (op === '++' || op === '--') {
            consume();
            return { type: 'inc', name, delta: op === '++' ? 1 : -1, line: t.line };
        }
        if (op === '+=' || op === '-=' || op === '=') {
            consume();
            const expr = parseExprUntil([')']);
            return { type: 'assign', name, op, expr, line: t.line };
        }
        throw new Error(`Line ${t.line}: invalid for-loop update near '${name}'.`);
    }

    function parseStatement() {
        const t = peek();
        if (!t) return null;

        if (t.val === 'while') {
            const line = consume('while').line;
            consume('(');
            const cond = parseExprUntil([')']);
            consume(')');
            const body = parseBlock();
            return { type: 'while', cond, condLine: line, body, line };
        }

        if (t.val === 'if') {
            return parseIf();
        }

        if (t.val === 'for') {
            const line = consume('for').line;
            consume('(');
            let init = null;
            if (peek() && peek().val !== ';') {
                if (peek().val === 'int') {
                    consume('int');
                    const varName = consume().val;
                    let expr = ['0'];
                    if (peek() && peek().val === '=') {
                        consume('=');
                        expr = parseExprUntil([';']);
                    }
                    init = { type: 'decl', name: varName, expr, line };
                } else {
                    const varName = consume().val;
                    const op = consume().val;
                    const expr = parseExprUntil([';']);
                    init = { type: 'assign', name: varName, op, expr, line };
                }
            }
            consume(';');
            const cond = peek() && peek().val !== ';' ? parseExprUntil([';']) : ['true'];
            consume(';');
            const step = parseForStep();
            consume(')');
            const body = parseBlock();
            return { type: 'for', init, cond, step, body, line };
        }

        if (t.val === 'int') {
            const line = consume('int').line;
            const name = consume().val;
            let expr = ['0'];
            if (peek() && peek().val === '=') {
                consume('=');
                expr = parseExprUntil([';']);
            }
            consume(';');
            return { type: 'decl', name, expr, line };
        }

        if (peek(1) && ['=', '+=', '-=', '++', '--'].includes(peek(1).val)) {
            const nameTok = consume();
            const opTok = consume();
            if (opTok.val === '++' || opTok.val === '--') {
                consume(';');
                return { type: 'inc', name: nameTok.val, delta: opTok.val === '++' ? 1 : -1, line: nameTok.line };
            }
            const expr = parseExprUntil([';']);
            consume(';');
            return { type: 'assign', name: nameTok.val, op: opTok.val, expr, line: nameTok.line };
        }

        const nameTok = consume();
        const args = parseArgList();
        consume(';');
        return { type: 'call', name: nameTok.val, args, line: nameTok.line };
    }

    while (peek()) {
        if (peek().val === 'void') {
            consume('void');
            const fnName = consume().val;
            const params = parseParamList();
            const body = parseBlock();
            functions[fnName] = { params, body };
        } else {
            throw new Error(`Line ${peek().line}: unexpected '${peek().val}'.`);
        }
    }

    if (!functions['main']) {
        throw new Error('Missing void main().');
    }

    function createScope(parent = null) {
        return { vars: Object.create(null), parent };
    }

    function declareVar(scope, name, value) {
        scope.vars[name] = value;
    }

    function getVar(scope, name, line) {
        let cur = scope;
        while (cur) {
            if (Object.prototype.hasOwnProperty.call(cur.vars, name)) return cur.vars[name];
            cur = cur.parent;
        }
        throw new Error(`Line ${line}: unknown variable '${name}'.`);
    }

    function setVar(scope, name, value, line) {
        let cur = scope;
        while (cur) {
            if (Object.prototype.hasOwnProperty.call(cur.vars, name)) {
                cur.vars[name] = value;
                return;
            }
            cur = cur.parent;
        }
        throw new Error(`Line ${line}: unknown variable '${name}'.`);
    }

    const rows = baseGrid.length;
    const cols = baseGrid[0].length;
    const vGrid = baseGrid.map(r => [...r]);
    let vRobot = { ...startState };
    if (vGrid[vRobot.r][vRobot.c] === '.') vGrid[vRobot.r][vRobot.c] = ' ';
    const dr = [0, 1, 0, -1];
    const dc = [1, 0, -1, 0];
    const trace = [];
    let guard = 0;
    const MAX_OPS = 2500;

    const checkToolAllowed = (fnName, line) => {
        if (!allowedTools.includes(fnName)) {
            throw new Error(dict.errTool(line, fnName));
        }
    };

    const isCell = (r, c, ch) => {
        if (r < 0 || r >= rows || c < 0 || c >= cols) return ch === '#';
        return vGrid[r][c] === ch;
    };

    function evalExpr(exprTokens, scope, line) {
        if (!exprTokens || exprTokens.length === 0) return 0;

        function callSensor(fn, line) {
            const sensorMap = {
                isWallAhead: () => isCell(vRobot.r + dr[vRobot.dir], vRobot.c + dc[vRobot.dir], '#'),
                isWallLeft: () => {
                    const d = (vRobot.dir + 3) % 4;
                    return isCell(vRobot.r + dr[d], vRobot.c + dc[d], '#');
                },
                isWallRight: () => {
                    const d = (vRobot.dir + 1) % 4;
                    return isCell(vRobot.r + dr[d], vRobot.c + dc[d], '#');
                },
                isDirtAhead: () => isCell(vRobot.r + dr[vRobot.dir], vRobot.c + dc[vRobot.dir], '.'),
                isDirtLeft: () => {
                    const d = (vRobot.dir + 3) % 4;
                    return isCell(vRobot.r + dr[d], vRobot.c + dc[d], '.');
                },
                isDirtRight: () => {
                    const d = (vRobot.dir + 1) % 4;
                    return isCell(vRobot.r + dr[d], vRobot.c + dc[d], '.');
                },
                isExitAhead: () => isCell(vRobot.r + dr[vRobot.dir], vRobot.c + dc[vRobot.dir], 'E')
            };

            if (!(fn in sensorMap)) throw new Error(`Line ${line}: unknown sensor '${fn}()'.`);
            checkToolAllowed(fn, line);
            return sensorMap[fn]();
        }

        function resolveTokens(toks) {
            const out = [];
            for (let i = 0; i < toks.length; i++) {
                const tok = toks[i];
                if (/^[a-zA-Z_]\w*$/.test(tok) && toks[i + 1] === '(') {
                    let depth = 1;
                    let j = i + 2;
                    while (j < toks.length && depth > 0) {
                        if (toks[j] === '(') depth++;
                        else if (toks[j] === ')') depth--;
                        j++;
                    }
                    const val = callSensor(tok, line);
                    out.push(val ? 'true' : 'false');
                    i = j - 1;
                } else if (/^[a-zA-Z_]\w*$/.test(tok) && tok !== 'true' && tok !== 'false') {
                    out.push(String(getVar(scope, tok, line)));
                } else {
                    out.push(tok);
                }
            }
            return out.join(' ');
        }

        const jsExpr = resolveTokens(exprTokens);
        try {
            return Function(`"use strict"; return (${jsExpr});`)();
        } catch {
            throw new Error(`Line ${line}: invalid expression (${exprTokens.join(' ')}).`);
        }
    }

    let finished = false;

    function performTeleport(nr, nc, line) {
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || vGrid[nr][nc] === '#') {
            trace.push({ type: 'crash', line });
            finished = true;
            return;
        }
        const fromR = vRobot.r;
        const fromC = vRobot.c;
        vRobot.r = nr;
        vRobot.c = nc;
        if (vGrid[nr][nc] === '.') vGrid[nr][nc] = ' ';
        trace.push({ type: 'teleport', r: nr, c: nc, fromR, fromC, line });
        if (vGrid[nr][nc] === 'E') {
            trace.push({ type: 'exit', line });
            finished = true;
        }
    }

    function execSingleSimple(st, scope) {
        if (!st) return;
        if (st.type === 'decl') {
            declareVar(scope, st.name, Math.trunc(Number(evalExpr(st.expr, scope, st.line))) || 0);
        } else if (st.type === 'inc') {
            setVar(scope, st.name, getVar(scope, st.name, st.line) + st.delta, st.line);
        } else if (st.type === 'assign') {
            const val = Math.trunc(Number(evalExpr(st.expr, scope, st.line))) || 0;
            const cur = getVar(scope, st.name, st.line);
            if (st.op === '=') setVar(scope, st.name, val, st.line);
            else if (st.op === '+=') setVar(scope, st.name, cur + val, st.line);
            else if (st.op === '-=') setVar(scope, st.name, cur - val, st.line);
        }
    }

    function execStmts(stmts, scope) {
        for (const st of stmts) {
            if (finished) return;
            if (++guard > MAX_OPS) {
                trace.push({ type: 'error_loop', line: st.line });
                finished = true;
                return;
            }

            if (st.type === 'decl' || st.type === 'inc' || st.type === 'assign') {
                execSingleSimple(st, scope);
            } else if (st.type === 'while') {
                while (!finished && Boolean(evalExpr(st.cond, scope, st.condLine))) {
                    if (++guard > MAX_OPS) {
                        trace.push({ type: 'error_loop', line: st.line });
                        finished = true;
                        return;
                    }
                    execStmts(st.body, createScope(scope));
                }
            } else if (st.type === 'for') {
                const loopScope = createScope(scope);
                execSingleSimple(st.init, loopScope);
                while (!finished && Boolean(evalExpr(st.cond, loopScope, st.line))) {
                    if (++guard > MAX_OPS) {
                        trace.push({ type: 'error_loop', line: st.line });
                        finished = true;
                        return;
                    }
                    execStmts(st.body, createScope(loopScope));
                    execSingleSimple(st.step, loopScope);
                }
            } else if (st.type === 'if') {
                if (Boolean(evalExpr(st.cond, scope, st.condLine))) {
                    execStmts(st.thenBody, createScope(scope));
                } else if (st.elseBody) {
                    execStmts(st.elseBody, createScope(scope));
                }
            } else if (st.type === 'call') {
                const argVals = st.args.map(argExpr => Math.trunc(Number(evalExpr(argExpr, scope, st.line))));

                if (functions[st.name]) {
                    const fnDef = functions[st.name];
                    if (argVals.length !== fnDef.params.length) {
                        throw new Error(`Line ${st.line}: '${st.name}' expects ${fnDef.params.length} parameter(s), got ${argVals.length}.`);
                    }
                    const fnScope = createScope(null);
                    fnDef.params.forEach((pName, idx) => {
                        declareVar(fnScope, pName, argVals[idx]);
                    });
                    execStmts(fnDef.body, fnScope);
                } else if (st.name === 'go') {
                    checkToolAllowed('go', st.line);
                    const nr = vRobot.r + dr[vRobot.dir];
                    const nc = vRobot.c + dc[vRobot.dir];
                    if (isCell(nr, nc, '#')) {
                        trace.push({ type: 'crash', line: st.line });
                        finished = true;
                        return;
                    }
                    vRobot.r = nr;
                    vRobot.c = nc;
                    if (vGrid[nr][nc] === '.') vGrid[nr][nc] = ' ';
                    trace.push({ type: 'go', r: nr, c: nc, line: st.line });
                    if (vGrid[nr][nc] === 'E') {
                        trace.push({ type: 'exit', line: st.line });
                        finished = true;
                        return;
                    }
                } else if (st.name === 'turnRight') {
                    checkToolAllowed('turnRight', st.line);
                    vRobot.dir = (vRobot.dir + 1) % 4;
                    trace.push({ type: 'turn', dir: vRobot.dir, line: st.line });
                } else if (st.name === 'turnLeft') {
                    checkToolAllowed('turnLeft', st.line);
                    vRobot.dir = (vRobot.dir + 3) % 4;
                    trace.push({ type: 'turn', dir: vRobot.dir, line: st.line });
                } else if (st.name === 'goTo') {
                    checkToolAllowed('goTo', st.line);
                    if (argVals.length !== 2) throw new Error(`Line ${st.line}: goTo(x, y) requires 2 arguments.`);
                    performTeleport(argVals[1], argVals[0], st.line);
                } else {
                    throw new Error(`Line ${st.line}: unknown command '${st.name}()'.`);
                }
            }
        }
    }

    execStmts(functions['main'].body, createScope(null));
    if (!finished) trace.push({ type: 'end_no_exit', line: -1 });
    return trace;
}