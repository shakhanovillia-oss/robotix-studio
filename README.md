# Robotix Studio

An interactive coding trainer for learning loops, conditions, sensors, and coordinate logic. Built with Electron and standard browser technologies (HTML5 Canvas, Vanilla JS).

The user interface and tasks inside the app are available in **English (`EN`)**, **German (`DE`)**, and **Russian (`RU`)**.

## Features

- **18 built-in tasks:**
  - **01–07 (Classic Mode):** Sensor-driven robot navigation (`go()`, turns, wall/dirt/exit sensors, spiral, niches, and a labyrinth).
  - **08–18 (Free Flight Mode):** Coordinate-based movement with `goTo(x, y)` covering loops, custom step increments, triangles, borders, modulo (`%`), logical operators (`||`), and symmetry formulas.
- **Custom level editor:** Create your own maps (walls, dirt, start, exit), resize grids, and toggle allowed tools.
- **Import & Export:** Save and share tasks with code as `.robotix` files.
- **Built-in code editor:** Autocomplete, auto-formatting, undo/redo, and comments (`//`, `/* ... */`, toggle with `Ctrl + /`).
- **Execution controls:** Run, Pause, Step-by-step debugging, Reset, speed slider, live line highlighting, and action counters.

## How to Run

### 1. Run in Browser (no installation required)
Open the live web version via GitHub Pages:
**https://shakhanovillia-oss.github.io/robotix-studio/**

### 2. Run on Windows (`.exe`)
Download the portable executable from the **[Releases](https://github.com/shakhanovillia-oss/robotix-studio/releases/latest)** page and launch it directly (no installer required).

### 3. Run Locally from Source
```bash
npm install
npm start
```

## Build Windows Executable

```bash
npm run dist
```

The standalone `.exe` file will be generated in the `dist/` folder.