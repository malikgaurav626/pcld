export const lineVertexShader = `
precision highp float;

uniform float uTime;
uniform float uAmplitude;
uniform float uLineWidth;
uniform float uPixelRatio;
uniform float uInteractionRadius;
uniform float uDisplacementStrength;
uniform float uDestructTime;
uniform vec2 uPointer;

attribute float aBrightness;
attribute vec2 aUv;
attribute float aSeed;
attribute vec3 aOriginalColor;

varying float vBrightness;
varying float vSeed;
varying vec3 vOriginalColor;
varying vec2 vUv;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

void main() {
  vec3 transformed = position;

  // Pointer repulsion (same as particle system)
  vec2 delta = aUv - uPointer;
  float distanceToPointer = length(delta);
  float influence = 1.0 - smoothstep(0.0, uInteractionRadius, distanceToPointer);
  influence = pow(influence, 1.75);
  vec2 safeDelta = delta / max(distanceToPointer, 0.0001);
  vec2 repel = safeDelta * influence * uDisplacementStrength;
  transformed.xy += repel;

  // Subtle ambient motion
  float noise = hash11(aSeed + uTime * 0.15);
  vec2 ambient = vec2(
    sin(uTime * 0.3 + aSeed * 8.0),
    cos(uTime * 0.25 + aSeed * 5.0)
  ) * 0.001;
  transformed.xy += ambient * (0.5 + noise);

  // Self-destruct
  if (uDestructTime > 0.0) {
    vec3 outward = normalize(transformed + vec3(
      hash11(aSeed) - 0.5,
      hash11(aSeed * 2.0) - 0.5,
      hash11(aSeed * 3.0) - 0.5
    ) * 0.5);
    float speed = (2.0 + hash11(aSeed * 5.0) * 8.0) * uDestructTime + uDestructTime * uDestructTime * 15.0;
    transformed += outward * speed;
  }

  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  float perspectiveScale = 1.0 / max(0.6, -mvPosition.z);
  gl_PointSize = uLineWidth * uPixelRatio * perspectiveScale;
  gl_Position = projectionMatrix * mvPosition;

  vBrightness = aBrightness;
  vSeed = aSeed;
  vOriginalColor = aOriginalColor;
  vUv = aUv;
}
`;

export const lineFragmentShader = `
precision highp float;

uniform float uTime;
uniform vec3 uColor;
uniform float uGlowIntensity;
uniform int uColorMode;
uniform float uOpacityVariation;
uniform float uDestructTime;

varying float vBrightness;
varying float vSeed;
varying vec3 vOriginalColor;
varying vec2 vUv;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

vec3 seedToColor(float s) {
  return vec3(
    0.5 + 0.5 * sin(s * 6.2831 * 1.0 + 0.0),
    0.5 + 0.5 * sin(s * 6.2831 * 1.5 + 2.094),
    0.5 + 0.5 * sin(s * 6.2831 * 2.0 + 4.188)
  );
}

void main() {
  // Soft circular point for smooth line appearance
  vec2 centered = gl_PointCoord - 0.5;
  float dist = length(centered);
  float soft = 1.0 - smoothstep(0.3, 0.5, dist);

  float alpha = vBrightness * mix(1.0, 0.55 + vBrightness * 0.45, uOpacityVariation);
  alpha *= soft;
  float sparkle = mix(0.88, 1.08, hash11(vSeed * 37.0 + floor(uTime * 4.0)));

  vec3 baseColor = uColor;
  if (uColorMode == 1) {
    baseColor = seedToColor(vSeed);
  } else if (uColorMode == 2) {
    baseColor = vOriginalColor;
  }

  float glow = uGlowIntensity * 0.4;
  vec3 color = baseColor * (0.72 + vBrightness * 0.32 + glow) * sparkle;

  if (uDestructTime > 0.0) {
    alpha *= max(0.0, 1.0 - uDestructTime * 0.4);
  }

  gl_FragColor = vec4(color, alpha);
}
`;
