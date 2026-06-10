export type ParticleSample = {
  position: Float32Array;
  uv: Float32Array;
  color: Float32Array;
  seed: Float32Array;
  opacity: Float32Array;
  count: number;
  width: number;
  height: number;
};

export type ParticleSampleMode = 'alpha' | 'luma' | 'edge' | 'hybrid';

export type ParticleSamplingOptions = {
  maxTextureSize?: number;
  mode?: ParticleSampleMode;
  alphaThreshold?: number;
  lumaThreshold?: number;
  edgeThreshold?: number;
};

type ReservoirPoint = {
  x: number;
  y: number;
  uvX: number;
  uvY: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  seed: number;
};

const createSeed = (x: number, y: number) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

export async function sampleLogoToParticles(
  imageUrl: string,
  targetCount: number,
  options: ParticleSamplingOptions = {},
): Promise<ParticleSample> {
  const {
    maxTextureSize = 1024,
    mode = 'alpha',
    alphaThreshold = 0.04,
    lumaThreshold = 0.64,
    edgeThreshold = 0.08,
  } = options;

  const image = await loadImage(imageUrl);
  const scale = Math.min(1, maxTextureSize / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    throw new Error('Unable to create a 2D canvas context.');
  }

  context.clearRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const imageData = context.getImageData(0, 0, width, height).data;
  const luminance = new Float32Array(width * height);

  for (let i = 0; i < width * height; i += 1) {
    const offset = i * 4;
    const r = imageData[offset] / 255;
    const g = imageData[offset + 1] / 255;
    const b = imageData[offset + 2] / 255;
    luminance[i] = r * 0.2126 + g * 0.7152 + b * 0.0722;
  }

  const reservoir: ReservoirPoint[] = [];
  let visibleCount = 0;

  const pixelScore = (x: number, y: number) => {
    const idx = y * width + x;
    const offset = idx * 4;
    const alpha = imageData[offset + 3] / 255;
    const luma = luminance[idx];

    if (mode === 'alpha') {
      return alpha > alphaThreshold ? alpha : 0;
    }

    if (mode === 'luma') {
      return luma > lumaThreshold ? luma : 0;
    }

    if (mode === 'hybrid') {
      const alphaMask = alpha > alphaThreshold ? alpha : 0;
      const lumaMask = luma > lumaThreshold ? luma : 0;
      return Math.max(alphaMask, lumaMask);
    }

    const left = luminance[y * width + Math.max(0, x - 1)];
    const right = luminance[y * width + Math.min(width - 1, x + 1)];
    const up = luminance[Math.max(0, y - 1) * width + x];
    const down = luminance[Math.min(height - 1, y + 1) * width + x];
    const gradient = Math.abs(right - left) + Math.abs(down - up);
    return gradient > edgeThreshold ? gradient : 0;
  };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const alpha = imageData[index + 3] / 255;
      const score = pixelScore(x, y);
      if (score <= 0) {
        continue;
      }

      visibleCount += 1;
      const brightness = (imageData[index] + imageData[index + 1] + imageData[index + 2]) / (255 * 3);
      const point: ReservoirPoint = {
        x,
        y,
        uvX: (x + 0.5) / width,
        uvY: 1.0 - (y + 0.5) / height,
        r: imageData[index] / 255,
        g: imageData[index + 1] / 255,
        b: imageData[index + 2] / 255,
        alpha: Math.max(0.2, Math.min(1, score * 1.4 + alpha * 0.4 + brightness * 0.2)),
        seed: createSeed(x, y),
      };

      if (reservoir.length < targetCount) {
        reservoir.push(point);
      } else {
        const randomIndex = Math.floor(Math.random() * visibleCount);
        if (randomIndex < targetCount) {
          reservoir[randomIndex] = point;
        }
      }
    }
  }

  if (reservoir.length === 0) {
    throw new Error('The provided image did not contain any visible pixels to sample.');
  }

  const count = reservoir.length;
  const position = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const color = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const opacity = new Float32Array(count);

  const fitScale = 0.96;
  const imageAspect = width / height;

  for (let i = 0; i < count; i += 1) {
    const point = reservoir[i];
    const normalizedX = ((point.x + 0.5) / width - 0.5) * 2;
    const normalizedY = ((point.y + 0.5) / height - 0.5) * -2;

    position[i * 3] = normalizedX * fitScale * imageAspect;
    position[i * 3 + 1] = normalizedY * fitScale;
    position[i * 3 + 2] = (point.seed - 0.5) * 0.02;

    uv[i * 2] = point.uvX;
    uv[i * 2 + 1] = point.uvY;
    color[i * 3] = point.r;
    color[i * 3 + 1] = point.g;
    color[i * 3 + 2] = point.b;
    seed[i] = point.seed;
    opacity[i] = point.alpha;
  }

  return {
    position,
    uv,
    color,
    seed,
    opacity,
    count,
    width,
    height,
  };
}

async function loadImage(imageUrl: string) {
  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load image at ${imageUrl}`));
    image.src = imageUrl;
  });
}