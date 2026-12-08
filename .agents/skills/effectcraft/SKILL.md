---
name: effectcraft
description: >-
  Create, edit, animate, and render motion graphics videos in EffectCraft Desktop
  (After Effects alternative) via its MCP server (`effectcraft-cli.exe mcp`) or
  CLI (`run_script`, `command_batch`, `render_preview`, `render`). Use whenever the
  user asks to build, port, animate, preview, or export a video/composition in
  EffectCraft, or combine `style-video` rules with EffectCraft.
---

# EffectCraft Motion Graphics & Compositor

Use this skill when building or animating motion graphics in **EffectCraft** (`C:\Program Files\ArtCraft\EffectCraft\effectcraft-cli.exe`), either in **headless auto-save mode** (`mcp --autosave`) or **live window bridge mode** (`--bridge <port>` when `effectcraft.exe --control <port>` is running).

---

## 1. Pre-Flight & Connection Check

1. **Check MCP tools (`effectcraft` server):**
   - Call `doc_inspect` (or `get_project`) first to verify the `effectcraft` MCP server is connected and inspect any active composition.
2. **Headless vs Live Window Mode:**
   - **Default (`--autosave`):** Configured in `mcp_config.json` as `effectcraft-cli.exe mcp --autosave`. Works immediately headless and preserves unsaved sessions in `%APPDATA%\EffectCraft\EffectCraft Auto-Save\MCP\`. Save explicitly with `save_project` to a `.ecproj` file when ready.
   - **Live Window (`--bridge <port>`):** If the user wants real-time visual feedback in the open EffectCraft Desktop window, ask them to launch:
     ```powershell
     & "C:\Program Files\ArtCraft\EffectCraft\effectcraft.exe" --control 7980
     ```
     and point MCP args to `["mcp", "--bridge", "7980"]` (or run CLI commands with `--bridge 7980`).

---

## 2. Core MCP Toolset (27 Verified Tools)

- **Discovery & State:** `doc_inspect`, `get_project`, `get_comp`, `get_layer`, `get_property`, `get_state`, `list_commands`, `describe_command`, `list_effects`, `list_fonts`
- **Creation & Editing:**
  - `command_run` / `execute_command` — run one engine command (`comp.new`, `layer.newText`, `layer.newSolid`, `layer.newShape`, `effect.apply`, `time.set`, `layer.select`).
  - `command_batch` / `batch` — run multiple commands atomically in one undo group (always prefer batching over turn-by-turn single commands).
  - `set_property` & `add_keyframe` — animate property paths (e.g. `transform/position`, `transform/scale`, `transform/opacity`, `effects/#1/blurriness`) using **seconds** for time.
  - `add_effect` — apply visual effects by name after checking `list_effects`.
  - `run_script` — execute After Effects-style JavaScript (`app.project`, comps, layers, properties, expressions) for complex multi-layer scenes or loops.
- **Visual Verification & Project Persistence:**
  - `render_preview` — render a single frame (`time`) or a **contact sheet (`times: [...]`, up to 64 timestamps)** in one PNG call to verify layout and motion progression.
  - `render_frame`, `open_project`, `save_project`, `undo`, `redo`, `history`.

---

## 3. Standard Workflow for Motion Graphics (Combined with `style-video`)

1. **Discover available commands & fonts first:** Call `command_list` (`compact: true`) and `list_fonts` if unsure of exact command IDs or font names.
2. **Create Composition:**
   `command_run` → `comp.new` with `{ name, width: 1920, height: 1080, frameRate: 30, duration }`.
3. **Build Scene Layers in Batches (`command_batch` or `run_script`):**
   - Use `layer.newSolid` for clean gradient/dark-navy/bright-horizon backdrops, `layer.newShape` for glass cards, pills, and vector connectors, and `layer.newText` for crisp headlines (`2–6 words` per beat).
   - Reference layers by returned `layer` ID, `"#n"`, or layer name.
4. **Animate with Speed-Ramp & Easing (`add_keyframe` + `set_property`):**
   - Remember **times are in seconds** (not frames!). Convert frame `f` at 30 fps via `f / 30`.
   - Apply smooth ease-out / speed-ramp curves and subtle 2D drift rather than stiff linear stops.
5. **Verify Motion with Contact Sheet (`render_preview`):**
   - Call `render_preview` with `times: [0.5, 1.5, 3.0, 5.0, ...]` to inspect multiple timestamps in a single PNG before exporting.
6. **Save & Export Final Video:**
   - Save `.ecproj` via `save_project`, and render final `.mp4` (H.264/HEVC) via CLI:
     ```powershell
     & "C:\Program Files\ArtCraft\EffectCraft\effectcraft-cli.exe" --project "<path\to\project.ecproj>" render --comp "<CompName>" --format h264 --out "<output.mp4>"
     ```
