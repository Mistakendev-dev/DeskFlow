# DeskFlow

A Windows desktop workspace manager. Save a "workspace" — the apps, websites, window
positions, and monitor assignments that make up a desktop setup (Gaming, Coding, Streaming,
Work…) — and launch the whole thing with one click.

## License

DeskFlow requires a one-time license key activation before first use (`DESKFLOW-XXXXXXXXXXXX`,
12 digits). This is a **local, offline check** against a fixed set of SHA-256 key hashes
compiled into the app (`src/main/license/keyHashes.ts`) — there is no license server. 100 keys
were generated for initial distribution; see `LICENSE_KEYS.md` (not committed to version
control by default — keep it private) or regenerate a fresh batch with:

```bash
npm run generate:keys
```

On activation, the key is bound to this machine's hardware fingerprint (CPU processor ID +
motherboard serial, read via WMI — see `src/main/native/hwid.ts`) and stored encrypted at rest
via Electron's `safeStorage` (Windows DPAPI). If DeskFlow is copied to different hardware, or
the fingerprint otherwise changes, the app locks again and asks for a key. Deactivate anytime
from **Settings → License → Danger zone**.

**Limitation:** because there's no backend, DeskFlow can't detect or prevent the same key being
activated independently on more than one machine — each install only checks itself. A real
multi-seat license server is out of scope here; this matches how the key system is meant to be
used (one key per machine, distributed by you).

## Features

- **Workspaces** — create, rename, duplicate, delete, edit, launch. Each stores applications,
  websites, per-item monitor/position/size/window-state, and launch delays.
- **Launch engine** — launches every app/website in order, waits for each window to appear,
  moves it to its saved monitor and position, applies its window state (normal/maximized/
  minimized), and reports live per-item progress (`Launching Gaming… ✓ Discord ⏳ Chrome…`).
  Configurable per-item delay, window-detection timeout, and one retry on a slow window.
- **Save Current Desktop** — snapshots every visible top-level window right now (app, monitor,
  position, size, state) into a new workspace in one click.
- **Capture Current Position** — while editing a single app entry, grab its live window
  position/monitor/state from whatever's currently running.
- **Multi-monitor aware** — detects all connected monitors (Electron's `screen` API) and shows
  a visual layout in the workspace editor. If a workspace expects a monitor that's no longer
  connected, it's flagged with a one-click "Move to primary monitor" fix.
- **Application detection** — installed apps via a Start Menu shortcut scan (resolves `.lnk`
  targets), running apps via live window enumeration; browse for any `.exe` directly.
- **Websites** — open in the default browser or a specific one (Chrome/Edge/Firefox, if
  installed), with the same monitor/position/delay controls as apps.
- **System tray** — dynamic "Launch <workspace>" entries, Open DeskFlow, Settings, Exit.
  Minimize/close-to-tray are both configurable.
- **Global hotkeys** — bind `Ctrl+Alt+<key>`-style shortcuts (at least two modifiers required)
  to launch specific workspaces from anywhere.
- **Windows notifications** — workspace launched, application(s) failed, monitor unavailable.
- **Settings** — general, appearance, launching (delays/timeouts/retries), notifications,
  hotkeys, and data (export/import/reset configuration as JSON).
- **First-run wizard** — welcome, monitor detection, app detection, first workspace, finish.
  Skippable at any point.

## Windows-specific functionality

Electron doesn't expose APIs for controlling *other* processes' windows, or for reading
hardware identifiers. Rather than requiring a compiled native Node addon (which would need a
build toolchain on every install), DeskFlow drives Win32/WMI through PowerShell, isolated
entirely in `src/main/native/`:

- `powershellRunner.ts` — the only place that spawns PowerShell. Scripts are written to a temp
  `.ps1` file and run with `-File` (piping multi-line scripts via `-Command -` was tried first
  and silently swallows any statement spanning more than one line on this PowerShell version —
  worth knowing if you're tempted to "simplify" this back to stdin).
- `windowManager.ts` + `win32Toolkit.ts` — enumerates top-level windows and moves/resizes/
  maximizes/minimizes them via inline C# (`Add-Type`) calling `user32.dll` (`EnumWindows`,
  `GetWindowRect`, `SetWindowPos`, `ShowWindow`, …).
- `monitorService.ts` — monitor enumeration uses Electron's built-in `screen` module directly;
  no native code needed here.
- `hwid.ts` — CPU + motherboard serials via `Get-CimInstance Win32_Processor` /
  `Win32_BaseBoard`, hashed into a machine ID for license locking. Falls back to a hash of
  OS-level identifiers if WMI is unavailable (weaker — won't survive a full OS reinstall).
- `startMenuScanner.ts` — resolves `.lnk` shortcuts via `WScript.Shell` COM.

No Windows API calls happen outside this folder — the rest of the app only ever talks to it
through plain async functions.

## Known limitations

- **Website window positioning is best-effort.** Most browsers reuse an existing window/tab
  for a new URL rather than opening a fresh top-level window, so the "position a website"
  feature can end up moving a shared browser window instead of a dedicated one. The launch
  still succeeds (the page opens); only positioning is skipped with a note.
- **Apps that relaunch under a different process** (a stub launcher that starts a separate
  real process, common for Steam/Discord-style apps) are matched by executable name as a
  fallback if the original PID's window never appears. This covers the common case but not
  every launcher.
- **License activation is local-only** — see the License section above.
- **Light/System theme** are selectable in Settings but not yet implemented; the app is dark
  themed throughout for now.

## Tech stack

Electron + React + TypeScript (strict) + Tailwind CSS + Zustand, built with `electron-vite`.

- **UI**: React 18, TypeScript, Tailwind CSS, custom component set (no UI kit dependency)
- **State**: Zustand stores per domain (`workspaces`, `settings`, `license`, `launch`, `nav`, `toast`)
- **IPC**: a typed channel map (`src/shared/types/ipc.ts`) shared by main/preload/renderer; the
  preload bridge allowlists every channel before forwarding to `ipcRenderer`
- **Storage**: plain JSON files under `%APPDATA%/DeskFlow/DeskFlowData/` for workspaces and
  settings; the license activation record is encrypted via `safeStorage`
- **Tests**: Vitest, covering the pure logic (deep-merge, arg splitting, hotkey validation,
  license key format, monitor-fallback target resolution)
- **Packaging**: `electron-builder` → Windows NSIS installer

## Project structure

```
src/
  main/              # Electron main process
    native/          # PowerShell/Win32 layer — windows, monitors, HWID, start-menu scan
    apps/            # Application detection, desktop snapshot, window-capture services
    launch/          # Launch engine, orchestrator, browser-path resolution
    license/         # License validation + activation storage
    storage/         # JSON/encrypted persistence for workspaces, settings, activation
    tray/            # System tray + dynamic menu
    hotkeys/         # Global shortcut registration
    windows/          # Main BrowserWindow lifecycle
    ipc/             # All ipcMain.handle registrations, with input validation
  preload/           # contextBridge — the only surface exposed to the renderer
  renderer/src/
    pages/           # One component per page (Dashboard, Workspaces, Editor, Apps, Settings…)
    components/      # Sidebar, cards, modals, toasts, monitor layout, launch progress panel
    stores/          # Zustand stores
    lib/             # Typed IPC client wrapper, formatting helpers
  shared/            # Types, IPC contract, and pure utilities used by main + renderer + tests
tests/                # Vitest unit tests
scripts/              # generateLicenseKeys.ts
```

## Getting started

```bash
npm install
npm run generate:keys   # produces LICENSE_KEYS.md + compiles hashes in
npm run dev
```

### Scripts

```bash
npm run dev           # start in development with hot reload
npm run build          # typecheck + production build (out/)
npm run package        # build + Windows NSIS installer (release/)
npm run package:dir     # build + unpacked app directory, for quick local testing
npm run test            # run the Vitest suite once
npm run test:watch     # run tests in watch mode
npm run typecheck       # tsc --noEmit
npm run generate:keys   # regenerate the 100 license keys (overwrites the current batch)
npm run generate:icons  # re-rasterize build/logo.svg into build/icon.ico + icon.png
```

## Branding

`build/logo.svg` is the source of DeskFlow's mark (a 2×2 tile grid on an indigo gradient
square, standing in for arranged app windows). `npm run generate:icons` rasterizes it into
`build/icon.ico` (multi-resolution — 16 through 256px) and `build/icon.png`, using `sharp` +
`png-to-ico`. electron-builder embeds `build/icon.ico` into the installer, the packaged `.exe`,
its taskbar/Start Menu/Add-or-Remove-Programs icon, and the tray icon
(`src/main/tray/trayService.ts`) and main window icon (`src/main/windows/mainWindow.ts`) both
load it directly. The renderer uses its own inline SVG copy of the same mark
(`src/renderer/src/components/LogoMark.tsx`) rather than the rasterized file, so it stays crisp
at any size. Edit `logo.svg`, then re-run `npm run generate:icons` and update `LogoMark.tsx` to
match if you change the design.

## Security notes

- The renderer has no direct Node/filesystem access — only a narrow, typed
  `window.deskflow.invoke/on` bridge (`src/preload/index.ts`), which allowlists every channel
  name before forwarding to `ipcRenderer`.
- `contextIsolation` is on, `nodeIntegration` is off, `sandbox` is on for the main window.
- All `ipcMain.handle` inputs are validated before use (`src/main/ipc/handlers.ts`).
- The license activation record is encrypted at rest via `safeStorage` (Windows DPAPI) and
  never exposed to the renderer beyond the masked status the UI needs.
