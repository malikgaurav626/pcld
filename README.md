# PCLD // Particle Cloud Processor

Premium interactive WebGL application built with React, TypeScript, React Three Fiber, Three.js, and custom GLSL shaders.

**Live Demo**: [https://pcld.netlify.app/](https://pcld.netlify.app/)

## Features

- **Dynamic Image Processing**: Upload any image and instantly convert it into a dense 3D particle field or topographic line formation.
- **Multiple Render Modes**: Toggle seamlessly between `PARTICLES` and `LINES` rendering.
- **Retro-Futuristic Themes**: Choose between 3 bespoke UI themes: `CYBER`, `XOL`, and `SYNTH`.
- **GPU-Accelerated Interaction**: Hover over the canvas to interact with the particles. Uses a GPU trail buffer so cursor movements leave fluid-like waves and displacements.
- **Advanced Sampling Controls**: Fine-tune the rendering with Alpha, Luma, Edge, and Hybrid sampling modes. Adjust particle sizes, counts, line width, and amplitude in real-time.
- **High-Resolution Export**: Download your creations directly as transparent PNGs.
- **Mobile Responsive**: Fully responsive UI and canvas, adapting the complex control panel seamlessly for mobile devices.

## How To Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

## Performance Notes

- Particle sampling runs strictly once after an image loads to maximize performance.
- Rendering utilizes a single points draw call with `THREE.Points` or `THREE.LineSegments` and `BufferGeometry`.
- Interactivity and trail memory run entirely in fragment/vertex shaders using a ping-pong render target.
- React is deliberately kept out of the per-frame animation loop; `useFrame` only pushes uniform updates and handles render target swaps.

## Architecture

- **React Three Fiber**: Core WebGL wrapper.
- **Zustand**: Local state management (if used) or prop drilling depending on scale.
- **GLSL Shaders**: Custom vertex and fragment shaders for soft glows, edge thresholds, and displacement logic.
- **Framer Motion**: Smooth UI transitions.

## License
MIT
