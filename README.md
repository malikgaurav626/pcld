# Particle Logo Background

Premium particle-logo background built with React, TypeScript, React Three Fiber, Three.js, and GLSL.

## What It Does

- Loads an image and samples it into a dense particle field.
- Supports transparent logos and opaque rendered images.
- Renders the formation with `THREE.Points` and custom shaders.
- Uses a GPU trail buffer so cursor movement leaves fluid-like waves.
- Keeps React out of per-frame particle updates.

## How To Run

1. Install dependencies with `npm install`.
2. Save your attached image as `public/igloo-reference.png`.
3. Start with `npm run dev`.

## Component API

```tsx
<ParticleLogoBackground
  image="/igloo-reference.png"
  particleCount={50000}
  interactionRadius={0.25}
  displacementStrength={0.15}
  particleSize={2.0}
  sampleMode="edge"
  edgeThreshold={0.075}
/>
```

### Sampling Modes

- `alpha`: uses alpha channel, best for transparent PNG logos.
- `luma`: uses brightness mask.
- `edge`: uses luminance gradients, best for opaque renders/photos.
- `hybrid`: combines alpha and luminance masks.

## Performance Notes

- Particle sampling runs once after image load.
- Rendering is a single points draw call with `BufferGeometry`.
- Interactivity and trail memory run in shaders with a small ping-pong render target.
- `useFrame` only updates uniforms and swaps render targets.

## Build Status

- `npm run build` passes.
- Bundle size warning remains expected because Three.js + R3F are included in one chunk.
