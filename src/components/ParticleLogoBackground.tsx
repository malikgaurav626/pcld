import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  sampleLogoToParticles,
  type ParticleSample,
  type ParticleSampleMode,
} from '../utils/sampleLogoToParticles';
import {
  particleFragmentShader,
  particleVertexShader,
  trailFragmentShader,
  trailVertexShader,
} from '../shaders/particleShaders';

export type ParticleLogoBackgroundProps = {
  image: string;
  particleCount?: number;
  interactionRadius?: number;
  displacementStrength?: number;
  particleSize?: number;
  className?: string;
  style?: CSSProperties;
  backgroundColor?: string;
  trailStrength?: number;
  sampleMode?: ParticleSampleMode;
  alphaThreshold?: number;
  lumaThreshold?: number;
  edgeThreshold?: number;
  particleColor?: string;
  colorMode?: 'base' | 'random' | 'original';
  glowIntensity?: number;
  opacityVariation?: number;
  isDestructing?: boolean;
  onDestructComplete?: () => void;
  onPointsRef?: (ref: THREE.Points | null) => void;
};

export function ParticleLogoBackground({
  image,
  particleCount = 50000,
  interactionRadius = 0.25,
  displacementStrength = 0.15,
  particleSize = 2,
  className,
  style,
  backgroundColor = '#0a0a0f',
  trailStrength = 0.18,
  sampleMode = 'edge',
  alphaThreshold = 0.04,
  lumaThreshold = 0.64,
  edgeThreshold = 0.08,
  particleColor = '#f5f7fb',
  colorMode = 'base',
  glowIntensity = 0.4,
  opacityVariation = 0.5,
  isDestructing = false,
  onDestructComplete,
  onPointsRef,
}: ParticleLogoBackgroundProps) {
  const [particleData, setParticleData] = useState<ParticleSample | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setParticleData(null);
    setError(null);

    sampleLogoToParticles(image, particleCount, {
      mode: sampleMode,
      alphaThreshold,
      lumaThreshold,
      edgeThreshold,
    })
      .then((data) => {
        if (mounted) {
          setParticleData(data);
        }
      })
      .catch((loadError: unknown) => {
        if (mounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load logo particles.');
        }
      });

    return () => {
      mounted = false;
    };
  }, [alphaThreshold, edgeThreshold, image, lumaThreshold, particleCount, sampleMode]);

  return (
    <div className={className} style={{ ...style, background: backgroundColor, width: '100vw', height: '100vh' }}>
      <Canvas
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: false, powerPreference: 'high-performance', depth: false, stencil: false }}
        camera={{ position: [0, 0, 2.5], near: 0.1, far: 20 }}
        resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
      >
        <color attach="background" args={[backgroundColor]} />
        <SceneContent
          particleData={particleData}
          error={error}
          interactionRadius={interactionRadius}
          displacementStrength={displacementStrength}
          particleSize={particleSize}
          trailStrength={trailStrength}
          particleColor={particleColor}
          colorMode={colorMode}
          glowIntensity={glowIntensity}
          opacityVariation={opacityVariation}
          isDestructing={isDestructing}
          onDestructComplete={onDestructComplete}
          onPointsRef={onPointsRef}
        />
        <OrbitControls
          enableRotate={false}
          enableZoom={true}
          enablePan={true}
          minDistance={0.5}
          maxDistance={10}
        />
      </Canvas>
      <OverlayState isLoading={!particleData && !error} error={error} />
    </div>
  );
}

/* ── Scene internals ── */

type SceneContentProps = {
  particleData: ParticleSample | null;
  error: string | null;
  interactionRadius: number;
  displacementStrength: number;
  particleSize: number;
  trailStrength: number;
  particleColor: string;
  colorMode: 'base' | 'random' | 'original';
  glowIntensity: number;
  opacityVariation: number;
  isDestructing?: boolean;
  onDestructComplete?: () => void;
  onPointsRef?: (ref: THREE.Points | null) => void;
};

function SceneContent({
  particleData,
  error,
  interactionRadius,
  displacementStrength,
  particleSize,
  trailStrength,
  particleColor,
  colorMode,
  glowIntensity,
  opacityVariation,
  isDestructing,
  onDestructComplete,
  onPointsRef,
}: SceneContentProps) {
  const pointerTarget = useRef(new THREE.Vector2(-10, -10));
  const pointerCurrent = useRef(new THREE.Vector2(-10, -10));
  const pointerPrevious = useRef(new THREE.Vector2(-10, -10));
  const ndcPointer = useRef(new THREE.Vector2(-10, -10));
  const isPointerActive = useRef(false);
  const particleGeometry = useMemo(() => new THREE.BufferGeometry(), []);
  const particleMaterial = useMemo(() => createParticleMaterial(), []);
  const trail = useMemo(() => createTrailState(), []);
  const particleMesh = useRef<THREE.Points>(null);
  const { gl, size } = useThree();

  // Resize trail FBO when viewport changes
  useEffect(() => {
    trail.resize(size.width, size.height);
  }, [gl, size.height, size.width, trail]);

  // Set geometry attributes when particle data arrives
  useEffect(() => {
    if (!particleData || error) {
      return;
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particleData.position, 3));
    particleGeometry.setAttribute('aUv', new THREE.BufferAttribute(particleData.uv, 2));
    particleGeometry.setAttribute('aOriginalColor', new THREE.BufferAttribute(particleData.color, 3));
    particleGeometry.setAttribute('aSeed', new THREE.BufferAttribute(particleData.seed, 1));
    particleGeometry.setAttribute('aOpacity', new THREE.BufferAttribute(particleData.opacity, 1));
    particleGeometry.computeBoundingSphere();
  }, [error, particleData, particleGeometry]);

  // Expose points ref to parent for GLB export
  useEffect(() => {
    if (particleData && particleMesh.current) {
      onPointsRef?.(particleMesh.current);
    }
    return () => onPointsRef?.(null);
  }, [particleData, onPointsRef]);

  // Pointer is tracked via raycasting on the invisible plane
  const destructStartTime = useRef<number | null>(null);

  // Per-frame updates — all uniform changes happen here (no React re-renders)
  useFrame(({ clock, gl }, delta) => {
    if (isPointerActive.current && particleData) {
      if (pointerCurrent.current.x < -5) {
        pointerCurrent.current.copy(pointerTarget.current);
        pointerPrevious.current.copy(pointerTarget.current);
      } else {
        const smoothing = 1.0 - Math.exp(-delta * 12.0);
        pointerCurrent.current.lerp(pointerTarget.current, smoothing);
      }
    } else {
      pointerTarget.current.set(-10, -10);
      pointerCurrent.current.set(-10, -10);
      pointerPrevious.current.set(-10, -10);
    }

    // Particle uniforms
    particleMaterial.uniforms.uTime.value = clock.elapsedTime;
    particleMaterial.uniforms.uPointer.value.copy(pointerCurrent.current);
    particleMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
    particleMaterial.uniforms.uInteractionRadius.value = interactionRadius;
    particleMaterial.uniforms.uDisplacementStrength.value = displacementStrength;
    particleMaterial.uniforms.uParticleSize.value = particleSize;
    particleMaterial.uniforms.uTrailStrength.value = trailStrength;
    particleMaterial.uniforms.uGlowIntensity.value = glowIntensity;
    particleMaterial.uniforms.uColorMode.value = colorMode === 'original' ? 2 : colorMode === 'random' ? 1 : 0;
    particleMaterial.uniforms.uColor.value.set(particleColor);
    particleMaterial.uniforms.uOpacityVariation.value = opacityVariation;

    // Trail FBO uniforms
    trail.uniforms.uPointer.value.copy(pointerCurrent.current);
    trail.uniforms.uPreviousPointer.value.copy(pointerPrevious.current);
    trail.uniforms.uTime.value = clock.elapsedTime;
    trail.uniforms.uDecay.value = Math.pow(0.85, delta * 60.0);
    trail.uniforms.uPreviousTrail.value = trail.read.texture;

    // Render trail FBO
    gl.setRenderTarget(trail.write);
    gl.render(trail.scene, trail.camera);
    gl.setRenderTarget(null);

    // Swap and feed trail into particles
    trail.swap();
    particleMaterial.uniforms.uTrailTexture.value = trail.read.texture;
    pointerPrevious.current.copy(pointerCurrent.current);

    // Subtle idle rotation
    if (particleMesh.current) {
      particleMesh.current.rotation.z = Math.sin(clock.elapsedTime * 0.06) * 0.008;
    }

    if (isDestructing) {
      if (destructStartTime.current === null) {
        destructStartTime.current = clock.elapsedTime;
      }
      const destructTime = clock.elapsedTime - destructStartTime.current;
      particleMaterial.uniforms.uDestructTime.value = destructTime;

      if (destructTime > 2.5 && onDestructComplete) {
        onDestructComplete();
      }
    } else {
      destructStartTime.current = null;
      particleMaterial.uniforms.uDestructTime.value = 0.0;
    }
  });

  if (!particleData || error) {
    return null;
  }

  return (
    <>
      <points
        ref={particleMesh}
        geometry={particleGeometry}
        material={particleMaterial}
        frustumCulled={false}
        scale={[1.6, 1.6, 1]}
      />
      <mesh
        visible={false}
        onPointerOver={() => { isPointerActive.current = true; }}
        onPointerOut={() => { isPointerActive.current = false; }}
        onPointerMove={(e) => {
          if (!particleData) return;
          isPointerActive.current = true;
          const imageAspect = particleData.width / particleData.height;
          const meshScale = 1.6;
          const fitScale = 0.96;

          const localX = e.point.x / meshScale;
          const localY = e.point.y / meshScale;

          const uvX = (localX / (fitScale * imageAspect) + 1) * 0.5;
          const uvY = (localY / fitScale + 1) * 0.5;

          pointerTarget.current.set(uvX, uvY);
        }}
      >
        <planeGeometry args={[100, 100]} />
      </mesh>
    </>
  );
}

/* ── Overlay (loading / error) ── */

function OverlayState({ isLoading, error }: { isLoading: boolean; error: string | null }) {
  if (!isLoading && !error) {
    return null;
  }

  return (
    <div className="overlay-state" aria-live="polite">
      <div className="overlay-card">
        <div className="overlay-label">{error ? 'LOAD ERROR' : 'PROCESSING...'}</div>
        <div className="overlay-subtitle">
          {error ? error : 'Sampling pixels and generating particle field.'}
        </div>
      </div>
    </div>
  );
}

/* ── Material & trail factories ── */

function createParticleMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uParticleSize: { value: 2 },
      uInteractionRadius: { value: 0.25 },
      uDisplacementStrength: { value: 0.15 },
      uTrailStrength: { value: 0.18 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uTrailTexture: { value: null },
      uColor: { value: new THREE.Color('#f5f7fb') },
      uGlowIntensity: { value: 0.4 },
      uColorMode: { value: 0 },
      uOpacityVariation: { value: 0.5 },
      uDestructTime: { value: 0.0 },
    },
    vertexShader: particleVertexShader,
    fragmentShader: particleFragmentShader,
    blending: THREE.AdditiveBlending,
  });
}

function createTrailState() {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    uPreviousTrail: { value: null as THREE.Texture | null },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uPreviousPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uDecay: { value: 0.985 },
    uBrushSize: { value: 0.08 },
    uBrushStrength: { value: 0.55 },
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    transparent: false,
    depthWrite: false,
    depthTest: false,
    uniforms,
    vertexShader: trailVertexShader,
    fragmentShader: trailFragmentShader,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  let write = new THREE.WebGLRenderTarget(512, 512, {
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
  });
  let read = write.clone();

  const resize = (width: number, height: number) => {
    const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const resolution = Math.max(384, Math.min(1024, Math.round(Math.max(width, height) * devicePixelRatio)));
    write.setSize(resolution, resolution);
    read.setSize(resolution, resolution);
    uniforms.uPreviousTrail.value = read.texture;
  };

  const swap = () => {
    const temp = write;
    write = read;
    read = temp;
    uniforms.uPreviousTrail.value = read.texture;
  };

  uniforms.uPreviousTrail.value = read.texture;

  return {
    scene,
    camera,
    uniforms,
    get write() { return write; },
    get read() { return read; },
    resize,
    swap,
  };
}