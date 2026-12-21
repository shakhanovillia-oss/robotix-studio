const STARTER_CODE = `#include<robotix>\n\nvoid main()\n{\n    \n}`;

const ALL_TOOLS = [
    'go',
    'turnLeft',
    'turnRight',
    'isWallAhead',
    'isWallLeft',
    'isWallRight',
    'isDirtAhead',
    'isDirtLeft',
    'isDirtRight',
    'isExitAhead',
    'goTo'
];

const I18N = {
    de: {
        levelsHubTitle: 'Aufgabenübersicht',
        newTaskBtn: 'Neue Aufgabe',
        gridSize: 'Größe',
        createBtn: 'Erstellen',
        builtinSection: 'Standard-Aufgaben',
        customSection: 'Meine Aufgaben (Eigene & Importierte)',
        noCustomTasks: 'Noch keine eigenen Aufgaben. Klicke oben auf "+ Neue Aufgabe" oder importiere eine .robotix Datei.',
        customTaskDesc: 'Eigene Karte — klicke auf die Felder, um Wände, Staub, Start oder EXIT zu setzen.',
        speed: 'Tempo',
        exportBtn: 'Export',
        importBtn: 'Import',
        resetCode: 'Code leeren',
        formatBtn: 'Formatieren',
        copy: 'Kopieren',
        copied: 'Kopiert!',
        toolsLabel: 'Verfügbare Werkzeuge:',
        brushWall: '🧱 Wand',
        brushDirt: '✨ Staub',
        brushFloor: '⬜ Boden',
        brushRobot: '🤖 Start',
        rotateRobot: 'Roboter drehen',
        emptyGridBtn: 'Leeres Feld',
        statActions: 'Aktionen gesamt:',
        statMoves: 'Schritte / goTo():',
        statDirt: 'Schmutz übrig:',
        statLoc: 'Codezeilen:',
        statusSolved: 'Gelöst ✓',
        statusDraft: 'Entwurf',
        statusNew: 'Offen',
        ready: 'Bereit. Klicke auf Run oder Step.',
        errWall: (step, line) => `KOLLISION (Zeile ${line}, Aktion ${step}): Wand getroffen oder außerhalb des Raums gelandet!`,
        errLoop: 'ABBRUCH: Limit von 2500 Operationen überschritten (Endlosschleife).',
        errTool: (line, fn) => `WERKZEUG GESPERRT (Zeile ${line}): '${fn}()' ist in dieser Aufgabe nicht verfügbar!`,
        errSyntax: (msg) => `SYNTAXFEHLER: ${msg}`,
        winAll: (actions, moves) => `ERFOLG! EXIT erreicht und gesamter Boden gereinigt! Aktionen: ${actions}, Bewegungen: ${moves}.`,
        winDirty: (dirt) => `HINWEIS: EXIT erreicht, aber noch ${dirt} schmutzige Felder übrig.`,
        stoppedNoExit: 'Programmende erreicht, aber EXIT wurde nicht gefunden.',
        fileSaved: 'Aufgabe als .robotix Datei exportiert.',
        fileLoaded: 'Aufgabe importiert und unter "Meine Aufgaben" gespeichert!'
    },
    ru: {
        levelsHubTitle: 'Меню заданий',
        newTaskBtn: 'Новая задача',
        gridSize: 'Размер',
        createBtn: 'Создать',
        builtinSection: 'Базовые задачи',
        customSection: 'Мои задачи (Созданные и импортированные)',
        noCustomTasks: 'Своих задач пока нет. Нажмите «+ Новая задача» сверху или импортируйте файл .robotix.',
        customTaskDesc: 'Своя карта — кликайте и проводите мышкой по клеткам для расстановки стен, пыли и EXIT.',
        speed: 'Скорость',
        exportBtn: 'Экспорт',
        importBtn: 'Импорт',
        resetCode: 'Очистить код',
        formatBtn: 'Формат',
        copy: 'Копировать',
        copied: 'Скопировано!',
        toolsLabel: 'Доступные инструменты:',
        brushWall: '🧱 Стена',
        brushDirt: '✨ Пыль',
        brushFloor: '⬜ Пол',
        brushRobot: '🤖 Старт',
        rotateRobot: 'Повернуть робота',
        emptyGridBtn: 'Пустое поле',
        statActions: 'Всего действий:',
        statMoves: 'Шагов / goTo():',
        statDirt: 'Осталось пыли:',
        statLoc: 'Строк кода:',
        statusSolved: 'Решено ✓',
        statusDraft: 'Черновик',
        statusNew: 'Не начато',
        ready: 'Готово к запуску. Нажмите Run или Step.',
        errWall: (step, line) => `ОШИБКА (строка ${line}, действие ${step}): Столкновение со стеной или выход за пределы поля!`,
        errLoop: 'ОСТАНОВКА: Превышен лимит 2500 операций (бесконечный цикл).',
        errTool: (line, fn) => `ИНСТРУМЕНТ НЕДОСТУПЕН (строка ${line}): '${fn}()' не входит в набор этой задачи!`,
        errSyntax: (msg) => `ОШИБКА СИНТАКСИСА: ${msg}`,
        winAll: (actions, moves) => `УСПЕХ! EXIT достигнут, весь пол очищен! Действий: ${actions}, перемещений: ${moves}.`,
        winDirty: (dirt) => `ВНИМАНИЕ: EXIT достигнут, но остались неубранные клетки (${dirt} шт.).`,
        stoppedNoExit: 'Программа завершилась, но робот не дошёл до EXIT.',
        fileSaved: 'Задача экспортирована в файл .robotix',
        fileLoaded: 'Задача импортирована и сохранена в раздел «Мои задачи»!'
    },
    en: {
        levelsHubTitle: 'Task Overview',
        newTaskBtn: 'New Task',
        gridSize: 'Size',
        createBtn: 'Create',
        builtinSection: 'Built-in Tasks',
        customSection: 'My Tasks (Custom & Imported)',
        noCustomTasks: 'No custom tasks yet. Click "+ New Task" above or import a .robotix file.',
        customTaskDesc: 'Custom map — click or drag across tiles to place walls, dirt, start, or EXIT.',
        speed: 'Speed',
        exportBtn: 'Export',
        importBtn: 'Import',
        resetCode: 'Clear Code',
        formatBtn: 'Format',
        copy: 'Copy',
        copied: 'Copied!',
        toolsLabel: 'Available Tools:',
        brushWall: '🧱 Wall',
        brushDirt: '✨ Dirt',
        brushFloor: '⬜ Floor',
        brushRobot: '🤖 Start',
        rotateRobot: 'Rotate robot',
        emptyGridBtn: 'Empty Grid',
        statActions: 'Total actions:',
        statMoves: 'Steps / goTo():',
        statDirt: 'Remaining dirt:',
        statLoc: 'Lines of code:',
        statusSolved: 'Solved ✓',
        statusDraft: 'Draft',
        statusNew: 'Open',
        ready: 'Ready. Press Run or Step.',
        errWall: (step, line) => `COLLISION (line ${line}, action ${step}): Hit a wall or landed out of bounds!`,
        errLoop: 'HALTED: Exceeded 2500 operations limit (infinite loop).',
        errTool: (line, fn) => `TOOL LOCKED (line ${line}): '${fn}()' is not available in this task!`,
        errSyntax: (msg) => `SYNTAX ERROR: ${msg}`,
        winAll: (actions, moves) => `SUCCESS! EXIT reached and all dirt cleaned! Actions: ${actions}, moves: ${moves}.`,
        winDirty: (dirt) => `WARNING: EXIT reached, but ${dirt} dirty tiles remain.`,
        stoppedNoExit: 'Program finished without reaching EXIT.',
        fileSaved: 'Task exported to .robotix file.',
        fileLoaded: 'Task imported and saved to "My Tasks"!'
    }
};

const BUILTIN_LEVELS = [
    {
        id: 'lvl_01',
        difficulty: 'Leicht',
        title: { de: '01: Geradeaus', ru: '01: Прямой путь', en: '01: Straight Ahead' },
        desc: {
            de: 'Fahre geradeaus bis zum EXIT und reinige den gesamten Boden.',
            ru: 'Пройдите прямо до EXIT и очистите весь пол.',
            en: 'Move straight to EXIT and clean the entire floor.'
        },
        tools: ['go', 'isWallAhead'],
        grid: [
            '##########',
            '#S......E#',
            '##########'
        ],
        dir: 0
    },
    {
        id: 'lvl_02',
        difficulty: 'Leicht',
        title: { de: '02: Die Kurve', ru: '02: Поворот', en: '02: The Turn' },
        desc: {
            de: 'Reinige den abgewinkelten Korridor bis zum EXIT.',
            ru: 'Очистите коридор с поворотом до EXIT.',
            en: 'Clean the L-shaped corridor to reach EXIT.'
        },
        tools: ['go', 'turnRight', 'isWallAhead'],
        grid: [
            '#########',
            '#S......#',
            '#######.#',
            '#######.#',
            '#######E#',
            '#########'
        ],
        dir: 0
    },
    {
        id: 'lvl_03',
        difficulty: 'Mittel',
        title: { de: '03: Zickzack-Korridor', ru: '03: Зигзаг', en: '03: Zigzag Corridor' },
        desc: {
            de: 'Navigiere durch den verwinkelten Korridor mit Links- und Rechtskurven.',
            ru: 'Пройдите извилистый коридор с поворотами налево и направо.',
            en: 'Navigate through the winding corridor using left and right turns.'
        },
        tools: ['go', 'turnLeft', 'turnRight', 'isWallAhead'],
        grid: [
            '##########',
            '#S...#...#',
            '####.#.#.#',
            '#....#.#.#',
            '#.####.#.#',
            '#......#E#',
            '##########'
        ],
        dir: 0
    },
    {
        id: 'lvl_04',
        difficulty: 'Mittel',
        title: { de: '04: Die Spirale', ru: '04: Спираль', en: '04: The Spiral' },
        desc: {
            de: 'Reinige den spiralförmigen Korridor bis zum EXIT in der Mitte. Nutze isDirtAhead() und isExitAhead().',
            ru: 'Очистите спиральный коридор до выхода EXIT в центре. Используйте isDirtAhead() и isExitAhead().',
            en: 'Clean the spiral corridor to reach EXIT in the center. Use isDirtAhead() and isExitAhead().'
        },
        tools: ['go', 'turnRight', 'isWallAhead', 'isDirtAhead', 'isExitAhead'],
        grid: [
            '##########',
            '#S.......#',
            '########.#',
            '#......#.#',
            '#.####.#.#',
            '#.#E...#.#',
            '#........#',
            '##########'
        ],
        dir: 0
    },
    {
        id: 'lvl_05',
        difficulty: 'Schwer',
        title: { de: '05: Seitennischen', ru: '05: Боковые ниши', en: '05: Side Niches' },
        desc: {
            de: 'Reinige den Korridor und alle Seitennischen entlang der Wand.',
            ru: 'Очистите коридор и все боковые ниши вдоль стены.',
            en: 'Clean the corridor and all side niches along the wall.'
        },
        tools: ['go', 'turnLeft', 'turnRight', 'isWallAhead'],
        grid: [
            '###############',
            '#S...........E#',
            '##.#.##..##.###',
            '###############'
        ],
        dir: 0
    },
    {
        id: 'lvl_06',
        difficulty: 'Schwer',
        title: { de: '06: Staub-Scanner', ru: '06: Сканер пыли', en: '06: Dirt Scanner' },
        desc: {
            de: 'Prüfe mit isDirtLeft() und isDirtRight(), in welchen Nischen wirklich Staub liegt.',
            ru: 'Проверяйте через isDirtLeft() и isDirtRight(), в каких нишах реально есть пыль.',
            en: 'Use isDirtLeft() and isDirtRight() to check which pockets actually contain dirt.'
        },
        tools: ['go', 'turnLeft', 'turnRight', 'isWallAhead', 'isDirtLeft', 'isDirtRight'],
        grid: [
            '#############',
            '### ###.#####',
            '### ###.#####',
            '#S.........E#',
            '#####.### ###',
            '#####.### ###',
            '#############'
        ],
        dir: 0
    },
    {
        id: 'lvl_07',
        difficulty: 'Profi',
        title: { de: '07: Das Labyrinth', ru: '07: Лабиринт', en: '07: The Labyrinth' },
        desc: {
            de: 'Echtes Labyrinth mit Sackgassen und Abzweigungen. Tipp: Folge der rechten Wand (Rechte-Hand-Regel)!',
            ru: 'Настоящий лабиринт с развилками и тупиками. Подсказка: правило правой руки очистит все тупики до EXIT!',
            en: 'A real maze with forks and dead ends. Hint: Use the right-hand rule to clean every dead end before EXIT!'
        },
        tools: ['go', 'turnLeft', 'turnRight', 'isWallAhead', 'isWallLeft', 'isWallRight', 'isDirtAhead', 'isDirtLeft', 'isDirtRight', 'isExitAhead'],
        grid: [
            '#############',
            '#S....#E#.#.#',
            '###.#.#.#.#.#',
            '#...#.......#',
            '#.#####.##.##',
            '#...#...#...#',
            '#############'
        ],
        dir: 0
    },
    {
        id: 'lvl_08',
        mode: 'freiflug',
        difficulty: 'Leicht',
        title: { de: '08: Freiflug-Start (Koordinaten)', ru: '08: Свободный полёт (Координаты)', en: '08: Free Flight Start (Coordinates)' },
        desc: {
            de: 'Roboter F.A.R.T.: Springe mit goTo(x, y) direkt auf alle Staubfelder und lande auf EXIT.',
            ru: 'Робот F.A.R.T.: телепортируйтесь через goTo(x, y) прямо на клетки с пылью и завершите на EXIT.',
            en: 'F.A.R.T. Robot: Jump directly to all dirt tiles using goTo(x, y) and land on EXIT.'
        },
        tools: ['goTo'],
        grid: [
            'S  .      ',
            '       .  ',
            '  .       ',
            '      .   ',
            ' .       E'
        ],
        dir: 0
    },
    {
        id: 'lvl_09',
        mode: 'freiflug',
        difficulty: 'Mittel',
        title: { de: '09: Parameter-Boxen (3×2)', ru: '09: Блоки 3×2 (Параметры)', en: '09: Parameter Boxes (3×2)' },
        desc: {
            de: 'Schreibe eine Methode void clearBox(int x, int y), die ein 3×2-Feld reinigt, und lande auf EXIT (19, 9).',
            ru: 'Напишите метод void clearBox(int x, int y) для очистки блока 3×2 и завершите на EXIT (19, 9).',
            en: 'Write a method void clearBox(int x, int y) to clean each 3×2 dirt patch and finish at EXIT (19, 9).'
        },
        tools: ['goTo'],
        grid: [
            'S...            ... ',
            ' ...      ...   ... ',
            '          ...       ',
            '                    ',
            '   ...  ...   ...   ',
            '   ...  ...   ...   ',
            '                    ',
            '  ...               ',
            '  ...     ...    ...',
            '          ...    ..E'
        ],
        dir: 0
    },
    {
        id: 'lvl_10',
        mode: 'freiflug',
        difficulty: 'Leicht',
        title: { de: '10: Teppich (for-Schleifen)', ru: '10: Ковёр (циклы for)', en: '10: Carpet (for Loops)' },
        desc: {
            de: 'Reinige das Rechteck (x = 1..12, y = 1..4) mit verschachtelten Schleifen und lande auf EXIT (14, 3).',
            ru: 'Очистите прямоугольник (x = 1..12, y = 1..4) вложенными циклами и завершите на EXIT (14, 3).',
            en: 'Clean the rectangle (x = 1..12, y = 1..4) using nested loops and finish at EXIT (14, 3).'
        },
        tools: ['goTo'],
        grid: [
            '                    ',
            ' ............       ',
            ' ............       ',
            ' ............ E     ',
            ' ............       ',
            '                    ',
            '      S             ',
            '                    ',
            '                    ',
            '                    '
        ],
        dir: 0
    },
    {
        id: 'lvl_11',
        mode: 'freiflug',
        difficulty: 'Mittel',
        title: { de: '11: Schachmud (Schrittweite)', ru: '11: Сетка с шагом (+= / -=)', en: '11: Step Grid (+= / -=)' },
        desc: {
            de: 'Reinige alle Staubfelder mit angepasster Schrittweite (+= 3 in x, += 2 in y) und lande auf EXIT (19, 9).',
            ru: 'Очистите пыль с нестандартным шагом цикла (+= 3 по x, += 2 по y) и завершите на EXIT (19, 9).',
            en: 'Clean all dirt tiles using custom loop increments (+= 3 for x, += 2 for y) and finish at EXIT (19, 9).'
        },
        tools: ['goTo'],
        grid: [
            'S                   ',
            ' .  .  .  .  .  .   ',
            '                    ',
            ' .  .  .  .  .  .   ',
            '                    ',
            ' .  .  .  .  .  .   ',
            '                    ',
            ' .  .  .  .  .  .   ',
            '                    ',
            ' .  .  .  .  .  .  E'
        ],
        dir: 0
    },
    {
        id: 'lvl_12',
        mode: 'freiflug',
        difficulty: 'Mittel',
        title: { de: '12: Triangel', ru: '12: Треугольник', en: '12: Triangle' },
        desc: {
            de: 'Die Breite jeder Zeile hängt von y ab (y = 0..8). Reinige das Dreieck mit for-Schleifen bis EXIT (9, 8).',
            ru: 'Ширина каждой строки зависит от y (y = 0..8). Очистите треугольник циклами for до EXIT (9, 8).',
            en: 'Each row width depends on y (y = 0..8). Clean the triangle with for loops and land on EXIT (9, 8).'
        },
        tools: ['goTo'],
        grid: [
            '.                   ',
            '..                  ',
            '...                 ',
            '....           S    ',
            '.....               ',
            '......              ',
            '.......             ',
            '........            ',
            '.........E          ',
            '                    '
        ],
        dir: 0
    },
    {
        id: 'lvl_13',
        mode: 'freiflug',
        difficulty: 'Mittel',
        title: { de: '13: Triangel B', ru: '13: Перевёрнутый треугольник', en: '13: Inverted Triangle' },
        desc: {
            de: 'Umgekehrtes Dreieck (y = 0..8): Die Anzahl der Felder sinkt pro Zeile. Lande zuletzt auf EXIT (0, 8).',
            ru: 'Перевёрнутый треугольник (y = 0..8): ширина уменьшается с каждой строкой. Завершите на EXIT (0, 8).',
            en: 'Inverted triangle (y = 0..8): width decreases each row. Finish on EXIT (0, 8).'
        },
        tools: ['goTo'],
        grid: [
            '.........           ',
            '........            ',
            '.......             ',
            '......         S    ',
            '.....               ',
            '....                ',
            '...                 ',
            '..                  ',
            'E                   ',
            '                    '
        ],
        dir: 0
    },
    {
        id: 'lvl_14',
        mode: 'freiflug',
        difficulty: 'Mittel',
        title: { de: '14: Rahmen (Ränder)', ru: '14: Рамка (границы)', en: '14: Border Frame' },
        desc: {
            de: 'Reinige nur den äußeren Rand (x == 0 || x == 15 || y == 0 || y == 7) und fahre danach zum EXIT (8, 4).',
            ru: 'Очистите только внешний край поля (x == 0 || x == 15 || y == 0 || y == 7) и перейдите на EXIT (8, 4).',
            en: 'Clean only the outer border (x == 0 || x == 15 || y == 0 || y == 7), then jump to EXIT (8, 4).'
        },
        tools: ['goTo'],
        grid: [
            '................',
            '.              .',
            '.              .',
            '.      S       .',
            '.       E      .',
            '.              .',
            '.              .',
            '................'
        ],
        dir: 0
    },
    {
        id: 'lvl_15',
        mode: 'freiflug',
        difficulty: 'Schwer',
        title: { de: '15: Schachbrett (Modulo %)', ru: '15: Шахматная доска (%)', en: '15: Checkerboard (%)' },
        desc: {
            de: 'Nutze den Modulo-Operator % und if ((x + y) % 2 == 0), um das Muster bis EXIT (7, 5) zu reinigen.',
            ru: 'Используйте остаток от деления % и условие if ((x + y) % 2 == 0), чтобы дойти до EXIT (7, 5).',
            en: 'Use the modulo operator % and if ((x + y) % 2 == 0) to clean the board ending at EXIT (7, 5).'
        },
        tools: ['goTo'],
        grid: [
            'S . . . ',
            ' . . . .',
            '. . . . ',
            ' . . . .',
            '. . . . ',
            ' . . . E'
        ],
        dir: 0
    },
    {
        id: 'lvl_16',
        mode: 'freiflug',
        difficulty: 'Schwer',
        title: { de: '16: Gitter (% und ||)', ru: '16: Решётка (% и ||)', en: '16: Grid Lines (% and ||)' },
        desc: {
            de: 'Kombiniere % mit logischem ODER (||): Jede 3. Spalte und jede 3. Zeile bis EXIT (9, 6).',
            ru: 'Объедините % и логическое ИЛИ (||): каждый 3-й столбец и каждая 3-я строка до EXIT (9, 6).',
            en: 'Combine % with logical OR (||): clean every 3rd column and every 3rd row to EXIT (9, 6).'
        },
        tools: ['goTo'],
        grid: [
            'S.........',
            '.  .  .  .',
            '.  .  .  .',
            '..........',
            '.  .  .  .',
            '.  .  .  .',
            '.........E'
        ],
        dir: 0
    },
    {
        id: 'lvl_17',
        mode: 'freiflug',
        difficulty: 'Schwer',
        title: { de: '17: X-Kreuz (Spiegelformel)', ru: '17: Диагонали X (формула)', en: '17: X-Cross (Formula)' },
        desc: {
            de: 'Reinige beide Diagonalen mit x == y oder 6 - i (keine doppelten Sprünge ins Zentrum!) bis EXIT (6, 6).',
            ru: 'Очистите обе диагонали через x == y или формулу 6 - i (завершите на EXIT 6, 6).',
            en: 'Clean both diagonals using x == y or 6 - i and finish at EXIT (6, 6).'
        },
        tools: ['goTo'],
        grid: [
            'S     .',
            ' .   . ',
            '  . .  ',
            '   .   ',
            '  . .  ',
            ' .   . ',
            '.     E'
        ],
        dir: 0
    },
    {
        id: 'lvl_18',
        mode: 'freiflug',
        difficulty: 'Profi',
        title: { de: '18: Symmetrie-Ecken (Mathe)', ru: '18: Симметричные углы (математика)', en: '18: Symmetric Corners (Math)' },
        desc: {
            de: 'Berechne alle vier Ecken per Spiegelformel: (x, y), (19-x, y), (x, 9-y), (19-x, 9-y). Dann EXIT (10, 5).',
            ru: 'Вычислите все 4 угла формулами отражения: (x, y), (19-x, y), (x, 9-y), (19-x, 9-y), затем EXIT (10, 5).',
            en: 'Mirror one corner into all four using (x, y), (19-x, y), (x, 9-y), (19-x, 9-y), then EXIT (10, 5).'
        },
        tools: ['goTo'],
        grid: [
            '....            ....',
            '...              ...',
            '..                ..',
            '.                  .',
            '         S          ',
            '          E         ',
            '.                  .',
            '..                ..',
            '...              ...',
            '....            ....'
        ],
        dir: 0
    }
];