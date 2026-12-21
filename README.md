# Robotix Studio

An interactive coding trainer for learning loops, conditions, sensors, and coordinate logic. Built with Electron and standard browser technologies (HTML5 Canvas, Vanilla JS).

The user interface and tasks inside the app are available in **English (`EN`)**, **German (`DE`)**, and **Russian (`RU`)**.

## Screenshots

<img width="1905" height="1020" alt="image" src="https://github.com/user-attachments/assets/54440682-c260-447b-88f0-b800687d00bc" />

<img width="1907" height="1016" alt="image" src="https://github.com/user-attachments/assets/324e7b66-7a33-4e46-ac62-cef03f7c5e18" />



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

### 2. Run on Windows (`.zip` archive)
Go to **[Releases](https://github.com/shakhanovillia-oss/robotix-studio/releases/latest)**, download `Robotix-Studio-1.0.0-win-x64.zip`, **extract all files** into a folder, and launch `Robotix Studio.exe` (no installer required).

*Note: Windows SmartScreen may show a warning on first launch ("More info" → "Run anyway").*

### 3. Run Locally from Source
```bash
npm install
npm start
```

## Build Windows Executable

```bash
npm run dist
```

The built Windows files will be generated in the `dist/` folder.
