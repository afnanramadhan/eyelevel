# EyeLevel

> Lihat dunia dari tinggi dan mata orang lain, di tempat yang kamu kenal.

EyeLevel is a browser-based 3D simulator that combines **eye height** and **eye conditions** in one first-person
scene of an Indonesian street. Pick a persona (a 6-year-old with -2.00 D, a grandmother with cataracts, a wheelchair
user with glaucoma) and see the sidewalk the way they do.

## Why it is different

1. **Height x vision in one 3D scene.** Existing simulators do one or the other.
2. **Depth-aware blur.** Myopic blur is computed from the real depth buffer: far point = 1 / D meters.
3. **Local context.** Ruko, painted curbs, power-line tangles, street signs, Bahasa Indonesia first.
4. **Task-based.** Small challenges (read the sign, reach the shelf) right in the browser, no headset.

> Visual approximation for education, not a diagnostic tool.

## Stack

- Vite + React 19 + TypeScript
- React Three Fiber + drei (scene), custom depth-aware post-processing pass (`src/vision/shader.ts`)
- Zustand (state), Tailwind CSS v4 (UI)
- Vitest (unit tests), ESLint + Prettier
- Hosting: Cloudflare Pages

## Getting started (macOS)

```bash
git clone git@github.com:afnanramadhan/eyelevel.git
cd eyelevel
npm install
npm run dev
```

Other scripts:

```bash
npm test          # unit tests (Vitest)
npm run lint      # ESLint
npm run format    # Prettier
npm run build     # type-check + production build
```

## Project structure

```text
src/
├── App.tsx              # Layout, look controls, compare modes
├── main.tsx
├── scene/
│   ├── Street.tsx       # Procedural Indonesian sidewalk
│   ├── textures.ts      # Canvas-drawn textures (no external assets)
│   └── VisionView.tsx   # Canvas + render-to-texture vision pass
├── store/
│   └── useEyeStore.ts   # Persona, eye height, vision, compare mode
├── styles/index.css     # Theme tokens
├── ui/                  # Control panel, wipe handle
└── vision/
    ├── model.ts         # Optics model, personas, formatters
    ├── model.test.ts
    └── shader.ts        # Myopia, astigmatism, cataract, glaucoma, color vision
```

## Roadmap

### MVP 1: core experience

- [x] Project setup
- [x] Indonesian sidewalk scene (procedural)
- [x] First-person look (drag / arrow keys)
- [x] Eye height 90-200 cm
- [x] 5 conditions: myopia, astigmatism, cataract, glaucoma, color vision deficiency
- [x] Depth-aware myopic blur
- [x] 3 personas + "Kamu"
- [x] 3 compare modes: Geser (wipe), Sendiri + "Mata normal" toggle, Berdampingan
- [ ] Stadiometer height ruler and prescription slip UI (from the prototype)
- [ ] "Read the street sign" challenge
- [ ] Non-medical disclaimer polish, Bahasa Indonesia copy pass
- [ ] Deploy to Cloudflare Pages

### Later

- **MVP 2:** prescription input (SPH/CYL/AXIS), shareable URL state, KRL/MRT scene, education panel, English
- **MVP 3:** Parent mode (classroom), Designer audit mode, walk mode, presbyopia and macular degeneration
- **MVP 4:** Indonesian SEO pages, optometrist review, real-time phone camera filter, WebXR

Full roadmap and competitor analysis live in the ClickUp doc "EyeLevel: Product Roadmap".
