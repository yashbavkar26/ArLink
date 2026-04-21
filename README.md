# Unruggable Photo Editor

> A fully client-side, privacy-first image editor designed for permanent deployment on Arweave via Arlink. **No backend. No tracking. No lock-in.**

[![Deploy on Arlink](https://img.shields.io/badge/Deploy-Arlink-blueviolet)](https://arlink.arweave.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Built with Vite](https://img.shields.io/badge/Built%20with-Vite-646cff)](https://vitejs.dev)

---

## Why "Unruggable"?

Most SaaS tools can be discontinued, paywalled, or shut down by their developer at any time. This app is **unruggable** because:

- **No backend** — Every computation runs inside your browser
- **No developer-controlled APIs** — AI features use *your own* OpenRouter key, sent directly from your browser to OpenRouter
- **Permanently deployable on Arweave** — Once deployed, it can never be taken down
- **Open source** — Fork it, self-host it, or audit it anytime

---

## Features

### 🖼️ Image Tools (100% Local via Canvas & WASM)
| Tool | Description |
|------|-------------|
| **Adjust** | Brightness, contrast, saturation, blur, sharpen |
| **Filters** | 9 presets: grayscale, sepia, vintage, vivid, noir, and more |
| **Resize** | Free resize with aspect-lock, common presets (HD, FHD, 4K, Instagram…) |
| **Compress** | Quality slider + format conversion (JPEG / PNG / WebP) |
| **Crop** | Pixel or percentage-based crop, common aspect ratios |
| **Rotate** | CCW / CW rotation in the toolbar |
| **Flip** | Horizontal / vertical flip |
| **Undo / Redo** | Full history stack |

### ✨ AI Features (Client-Side Only)
| Feature | How it works |
|---------|--------------|
| **Background Removal** | `@imgly/background-removal` — downloads a WASM model (~40 MB) once, then runs entirely locally. Zero upload. |
| **AI Vision Prompt** | Sends your image to OpenRouter using *your* API key directly from the browser |

### 🤖 ONNX Model Runner
- Upload any `.onnx` model file
- Configure input tensor size (H×W)
- Runs inference via `onnxruntime-web` (WASM backend)
- Visualises spatial outputs as a greyscale mask overlay

### 📋 Metadata Viewer
- File name, size, dimensions, MIME type, last modified
- Copy as JSON

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React + Vite |
| Styling | TailwindCSS v4 |
| State | Zustand |
| Image Processing | Browser Canvas API, `browser-image-compression` |
| AI Background Removal | `@imgly/background-removal` (WASM/ONNX) |
| ONNX Inference | `onnxruntime-web` |
| AI Vision | OpenRouter API (user's own key) |
| Drag & Drop | `react-dropzone` |

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm 9+

### Development
```bash
git clone https://github.com/your-org/unruggable-photo-editor
cd unruggable-photo-editor
npm install --legacy-peer-deps
npm run dev
```

The app will be available at `http://localhost:5173`.

### Production Build
```bash
npm run build
# Static files are output to ./dist/
```

---

## Deploying on Arlink (Arweave)

Arlink allows you to deploy static web apps permanently to Arweave — the permaweb.

### Step 1: Build
```bash
npm run build
```

### Step 2: Deploy via Arlink
1. Go to [arlink.arweave.dev](https://arlink.arweave.dev)
2. Connect your Arweave wallet (ArConnect recommended)
3. Click **"Deploy New App"**
4. Upload the contents of the `./dist/` folder
5. Confirm the transaction in your wallet
6. Your app is now **permanently** live on Arweave

### Important: No Environment Variables Needed
This app requires **zero** server-side environment variables. Everything is configured client-side:
- OpenRouter API key → stored in `localStorage` in the user's browser
- No `.env` files needed for deployment

---

## Privacy & Security

```
┌─────────────────────────────────────────────────────┐
│  Your images NEVER leave your device                 │
│                                                       │
│  • All processing uses the browser Canvas API         │
│  • Background removal uses local WASM model           │
│  • ONNX inference runs inside your browser            │
│  • OpenRouter requests go directly from YOUR browser  │
│    to OpenRouter — not through any proxy/backend      │
│  • No analytics, no telemetry, no cookies             │
│  • API keys stored only in YOUR localStorage          │
└─────────────────────────────────────────────────────┘
```

---

## Project Structure

```
src/
├── App.jsx                    # Root layout (Sidebar + Canvas + ToolPanel)
├── index.css                  # Global styles + TailwindCSS
├── main.jsx                   # Entry point
├── store/
│   └── useAppStore.js         # Zustand global state
├── utils/
│   ├── imageUtils.js          # Canvas helpers (resize, rotate, flip, crop)
│   └── filters.js             # CSS filter presets + convolution kernels
└── components/
    ├── Sidebar.jsx             # Left nav + quick transforms
    ├── Canvas.jsx              # Drag-drop image preview area
    ├── ToolPanel.jsx           # Right panel router
    ├── Notification.jsx        # Toast notifications
    └── tools/
        ├── BasicTool.jsx       # Brightness/contrast/saturation/blur/sharpen
        ├── FiltersTool.jsx     # Visual filter picker with live thumbnails
        ├── ResizeTool.jsx      # Resize + compress + format convert
        ├── CropTool.jsx        # Crop with px/% modes and aspect presets
        ├── AiTool.jsx          # Background removal + OpenRouter vision
        ├── OnnxTool.jsx        # Local ONNX model inference
        ├── ExifTool.jsx        # Image metadata viewer
        └── SettingsTool.jsx    # API key + model selection
```

---

## Contributing

PRs are welcome! This project is intentionally simple and modular. To add a new tool:

1. Create `src/components/tools/YourTool.jsx`
2. Add it to the `PANEL_MAP` in `ToolPanel.jsx`
3. Add a nav entry in `Sidebar.jsx`

---

## License

MIT — use it, fork it, ship it.
