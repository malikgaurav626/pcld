# How I’m Going About This

1. Build a fresh Vite React + TypeScript app.
2. Put all rendering work in React Three Fiber with a single reusable `ParticleLogoBackground` component.
3. Sample image pixels once into particle positions. Use alpha mode for transparent logos or edge mode for opaque references.
4. Use custom vertex and fragment shaders for point softness, glow, and per-particle variation.
5. Keep interaction state on the GPU where possible with a displacement / trail FBO so the cursor affects recent motion, not just the current frame.
6. Keep React out of the animation loop; only update uniforms, refs, and render targets in `useFrame`.
7. Document what still needs tuning so handoff is possible even if this chat ends early.
