import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { lineVertexShader, lineFragmentShader } from '../shaders/lineShaders';

export type LineRendererProps = {
  image: string;
  lineCount?: number;
  lineWidth?: number;
  lineAmplitude?: number;
  interactionRadius?: number;
  displacementStrength?: number;
  className?: string;
  style?: CSSProperties;
  backgroundColor?: string;
  particleColor?: string;
  colorMode?: 'base' | 'random' | 'original';
  glowIntensity?: number;
  opacityVariation?: number;
  isDestructing?: boolean;
  onDestructComplete?: () => void;
};

type LineSampleData = {
  lines: Array<{
    positions: Float32Array;
    brightness: Float32Array;
    uvs: Float32Array;
    seeds: Float32Array;
    colors: Float32Array;
    vertexCount: number;
  }>;
  width: number;
  height: number;
};

async function sampleImageToLines(
  imageUrl: string,
  lineCount: number,
  amplitude: number,
): Promise<LineSampleData> {
  const image = await loadImg(imageUrl);
  const maxTextureSize = 1024;
  const scale = Math.min(1, maxTextureSize / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Unable to create 2D context');

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height).data;

  const imageAspect = width / height;
  const fitScale = 0.96;
  const lines: LineSampleData['lines'] = [];

  const actualLineCount = Math.min(lineCount, width);
  const step = width / actualLineCount;

  for (let i = 0; i < actualLineCount; i++) {
    const x = Math.floor(i * step);
    const positions: number[] = [];
    const brightness: number[] = [];
    const uvs: number[] = [];
    const seeds: number[] = [];
    const colors: number[] = [];

    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      const r = imageData[idx] / 255;
      const g = imageData[idx + 1] / 255;
      const b = imageData[idx + 2] / 255;
      const a = imageData[idx + 3] / 255;
      const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;
      const bright = luma * a;

      const baseX = ((x + 0.5) / width - 0.5) * 2 * fitScale * imageAspect;
      const displaceX = baseX + bright * amplitude;
      const posY = ((y + 0.5) / height - 0.5) * -2 * fitScale;

      const seedVal = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      positions.push(displaceX, posY, seedVal * 0.005);
      brightness.push(bright);
      uvs.push((x + 0.5) / width, 1.0 - (y + 0.5) / height);
      seeds.push(seedVal);
      colors.push(r, g, b);
    }

    if (positions.length > 0) {
      lines.push({
        positions: new Float32Array(positions),
        brightness: new Float32Array(brightness),
        uvs: new Float32Array(uvs),
        seeds: new Float32Array(seeds),
        colors: new Float32Array(colors),
        vertexCount: positions.length / 3,
      });
    }
  }

  return { lines, width, height };
}

function loadImg(imageUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load image at ${imageUrl}`));
    image.src = imageUrl;
  });
}

export function LineRenderer({
  image,
  lineCount = 100,
  lineWidth: _lineWidth = 1.5,
  lineAmplitude = 0.15,
  interactionRadius = 0.25,
  displacementStrength = 0.15,
  className,
  style,
  backgroundColor = '#0a0a0f',
  particleColor = '#f5f7fb',
  colorMode = 'base',
  glowIntensity = 0.4,
  opacityVariation = 0.5,
  isDestructing = false,
  onDestructComplete,
}: LineRendererProps) {
  const [lineData, setLineData] = useState<LineSampleData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Suppress unused warning — lineWidth is passed but WebGL1 only supports 1px lines
  void _lineWidth;

  useEffect(() => {
    let mounted = true;
    setLineData(null);
    setError(null);

    sampleImageToLines(image, lineCount, lineAmplitude)
      .then((data) => {
        if (mounted) setLineData(data);
      })
      .catch((err: unknown) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Failed to sample image for lines.');
      });

    return () => { mounted = false; };
  }, [image, lineCount, lineAmplitude]);

  return (
    <div className={className} style={{ ...style, background: backgroundColor, width: '100vw', height: '100vh' }}>
      <Canvas
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: false, powerPreference: 'high-performance', depth: false, stencil: false }}
        camera={{ position: [0, 0, 2.5], near: 0.1, far: 20 }}
        resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
      >
        <color attach="background" args={[backgroundColor]} />
        {lineData && !error && (
          <LineScene
            lineData={lineData}
            interactionRadius={interactionRadius}
            displacementStrength={displacementStrength}
            particleColor={particleColor}
            colorMode={colorMode}
            glowIntensity={glowIntensity}
            opacityVariation={opacityVariation}
            isDestructing={isDestructing}
            onDestructComplete={onDestructComplete}
          />
        )}
        <OrbitControls
          enableRotate={false}
          enableZoom={true}
          enablePan={true}
          minDistance={0.5}
          maxDistance={10}
        />
      </Canvas>
      <OverlayState isLoading={!lineData && !error} error={error} />
    </div>
  );
}

/* ── Scene internals ── */

type LineSceneProps = {
  lineData: LineSampleData;
  interactionRadius: number;
  displacementStrength: number;
  particleColor: string;
  colorMode: 'base' | 'random' | 'original';
  glowIntensity: number;
  opacityVariation: number;
  isDestructing?: boolean;
  onDestructComplete?: () => void;
};

function LineScene({
  lineData,
  interactionRadius,
  displacementStrength,
  particleColor,
  colorMode,
  glowIntensity,
  opacityVariation,
  isDestructing,
  onDestructComplete,
}: LineSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pointerTarget = useRef(new THREE.Vector2(-10, -10));
  const pointerCurrent = useRef(new THREE.Vector2(-10, -10));
  const isPointerActive = useRef(false);
  const destructStartTime = useRef<number | null>(null);
  const linesRef = useRef<THREE.Line[]>([]);
  const { scene } = useThree();

  // Single shared material
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: 0.15 },
        uInteractionRadius: { value: 0.25 },
        uDisplacementStrength: { value: 0.15 },
        uDestructTime: { value: 0.0 },
        uPointer: { value: new THREE.Vector2(-10, -10) },
        uColor: { value: new THREE.Color('#f5f7fb') },
        uGlowIntensity: { value: 0.4 },
        uColorMode: { value: 0 },
        uOpacityVariation: { value: 0.5 },
      },
      vertexShader: lineVertexShader,
      fragmentShader: lineFragmentShader,
      blending: THREE.AdditiveBlending,
    });
  }, []);

  // Build THREE.Line objects imperatively
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    // Cleanup old lines
    linesRef.current.forEach((line) => {
      group.remove(line);
      line.geometry.dispose();
    });
    linesRef.current = [];

    lineData.lines.forEach((lineInfo) => {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(lineInfo.positions, 3));
      geom.setAttribute('aBrightness', new THREE.BufferAttribute(lineInfo.brightness, 1));
      geom.setAttribute('aUv', new THREE.BufferAttribute(lineInfo.uvs, 2));
      geom.setAttribute('aSeed', new THREE.BufferAttribute(lineInfo.seeds, 1));
      geom.setAttribute('aOriginalColor', new THREE.BufferAttribute(lineInfo.colors, 3));

      const lineObj = new THREE.Line(geom, material);
      lineObj.frustumCulled = false;
      group.add(lineObj);
      linesRef.current.push(lineObj);
    });

    return () => {
      linesRef.current.forEach((line) => {
        group.remove(line);
        line.geometry.dispose();
      });
      linesRef.current = [];
    };
  }, [lineData, material, scene]);

  useFrame(({ clock }, delta) => {
    if (isPointerActive.current) {
      if (pointerCurrent.current.x < -5) {
        pointerCurrent.current.copy(pointerTarget.current);
      } else {
        const smoothing = 1.0 - Math.exp(-delta * 12.0);
        pointerCurrent.current.lerp(pointerTarget.current, smoothing);
      }
    } else {
      pointerTarget.current.set(-10, -10);
      pointerCurrent.current.set(-10, -10);
    }

    const colorModeValue = colorMode === 'original' ? 2 : colorMode === 'random' ? 1 : 0;

    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uPointer.value.copy(pointerCurrent.current);
    material.uniforms.uInteractionRadius.value = interactionRadius;
    material.uniforms.uDisplacementStrength.value = displacementStrength;
    material.uniforms.uColor.value.set(particleColor);
    material.uniforms.uGlowIntensity.value = glowIntensity;
    material.uniforms.uColorMode.value = colorModeValue;
    material.uniforms.uOpacityVariation.value = opacityVariation;

    if (isDestructing) {
      if (destructStartTime.current === null) {
        destructStartTime.current = clock.elapsedTime;
      }
      const destructTime = clock.elapsedTime - destructStartTime.current;
      material.uniforms.uDestructTime.value = destructTime;

      if (destructTime > 2.5 && onDestructComplete) {
        onDestructComplete();
      }
    } else {
      destructStartTime.current = null;
      material.uniforms.uDestructTime.value = 0.0;
    }

    // Subtle idle rotation
    if (groupRef.current) {
      groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.06) * 0.008;
    }
  });

  return (
    <>
      <group ref={groupRef} scale={[1.6, 1.6, 1]} />
      <mesh
        visible={false}
        onPointerOver={() => { isPointerActive.current = true; }}
        onPointerOut={() => { isPointerActive.current = false; }}
        onPointerMove={(e) => {
          isPointerActive.current = true;
          const imageAspect = lineData.width / lineData.height;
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

/* ── Overlay ── */

function OverlayState({ isLoading, error }: { isLoading: boolean; error: string | null }) {
  if (!isLoading && !error) return null;
  return (
    <div className="overlay-state" aria-live="polite">
      <div className="overlay-card">
        <div className="overlay-label">{error ? 'LOAD ERROR' : 'PROCESSING...'}</div>
        <div className="overlay-subtitle">
          {error || 'Sampling pixels and generating line field.'}
        </div>
      </div>
    </div>
  );
}
