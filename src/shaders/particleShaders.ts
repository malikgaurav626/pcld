export const particleVertexShader = `
precision highp float;

uniform float uTime;
uniform float uPixelRatio;
uniform float uParticleSize;
uniform float uInteractionRadius;
uniform float uDisplacementStrength;
uniform float uTrailStrength;
uniform float uDestructTime;
uniform vec2 uPointer;
uniform sampler2D uTrailTexture;

attribute vec2 aUv;
attribute float aSeed;
attribute float aOpacity;
attribute vec3 aOriginalColor;

varying float vOpacity;
varying float vSeed;
varying float vTrail;
varying vec3 vOriginalColor;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

void main() {
  vec3 transformed = position;
  vec2 delta = aUv - uPointer;
  float distanceToPointer = length(delta);
  float influence = 1.0 - smoothstep(0.0, uInteractionRadius, distanceToPointer);
  influence = pow(influence, 1.75);

  vec2 safeDelta = delta / max(distanceToPointer, 0.0001);
  vec2 repel = safeDelta * influence * uDisplacementStrength;

  vec4 trailSample = texture2D(uTrailTexture, aUv);
  vec2 trail = trailSample.rg * 2.0 - 1.0;
  float trailEnergy = trailSample.a;

  float noise = hash11(aSeed + uTime * 0.2);
  vec2 ambient = vec2(sin(uTime * 0.5 + aSeed * 12.1), cos(uTime * 0.37 + aSeed * 4.9)) * 0.0015;

  transformed.xy += repel;
  transformed.xy += trail * (uTrailStrength * (0.2 + trailEnergy));
  transformed.xy += ambient * (0.5 + noise);
  transformed.z += trailEnergy * 0.04;

  if (uDestructTime > 0.0) {
    vec3 outward = normalize(transformed + vec3(hash11(aSeed) - 0.5, hash11(aSeed * 2.0) - 0.5, hash11(aSeed * 3.0) - 0.5) * 0.5);
    float speed = (2.0 + hash11(aSeed * 5.0) * 8.0) * uDestructTime + uDestructTime * uDestructTime * 15.0;
    transformed += outward * speed;
    transformed.x += sin(uDestructTime * 10.0 + aSeed * 20.0) * uDestructTime * 0.5;
    transformed.y += cos(uDestructTime * 12.0 + aSeed * 25.0) * uDestructTime * 0.5;
  }

  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  float perspectiveScale = 1.0 / max(0.6, -mvPosition.z);
  gl_PointSize = uParticleSize * uPixelRatio * perspectiveScale * (0.72 + aOpacity * 0.55);
  gl_Position = projectionMatrix * mvPosition;

  vOpacity = aOpacity;
  vSeed = aSeed;
  vTrail = trailEnergy;
  vOriginalColor = aOriginalColor;
}
`;

export const particleFragmentShader = `
precision highp float;

uniform float uTime;
uniform vec3 uColor;
uniform float uGlowIntensity;
uniform int uColorMode;
uniform float uOpacityVariation;
uniform float uDestructTime;

varying float vOpacity;
varying float vSeed;
varying float vTrail;
varying vec3 vOriginalColor;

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
  vec2 centered = gl_PointCoord - 0.5;
  float dist = length(centered);
  float soft = 1.0 - smoothstep(0.22, 0.5, dist);
  float halo = 1.0 - smoothstep(0.0, 0.5, dist);
  float sparkle = mix(0.88, 1.08, hash11(vSeed * 37.0 + floor(uTime * 4.0)));

  float alpha = soft * soft * mix(1.0, 0.55 + vOpacity * 0.45, uOpacityVariation);
  alpha *= mix(0.9, 1.12, vTrail);

  vec3 baseColor = uColor;
  if (uColorMode == 1) {
    baseColor = seedToColor(vSeed);
  } else if (uColorMode == 2) {
    baseColor = vOriginalColor;
  }

  float glow = pow(halo, max(0.1, 2.0 - uGlowIntensity)) * uGlowIntensity * 0.6;
  vec3 color = baseColor * (0.72 + halo * 0.32 + glow) * sparkle;

  if (uDestructTime > 0.0) {
    alpha *= max(0.0, 1.0 - uDestructTime * 0.4);
  }

  gl_FragColor = vec4(color, alpha);
}
`;

export const trailVertexShader = `
precision highp float;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const trailFragmentShader = `
precision highp float;

uniform sampler2D uPreviousTrail;
uniform vec2 uPointer;
uniform vec2 uPreviousPointer;
uniform float uDecay;
uniform float uBrushSize;
uniform float uBrushStrength;
uniform float uTime;

varying vec2 vUv;

float lineMask(vec2 p, vec2 a, vec2 b, float radius) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return 1.0 - smoothstep(radius * 0.72, radius, length(pa - ba * h));
}

void main() {
  vec4 texColor = texture2D(uPreviousTrail, vUv);
  
  // Decode flow from 0..1 to -1..1
  vec2 prevFlow = texColor.rg * 2.0 - 1.0;
  
  // Apply decay
  prevFlow *= uDecay;
  float prevEnergy = texColor.a * uDecay;

  float pointerGlow = 1.0 - smoothstep(uBrushSize, uBrushSize * 1.7, length(vUv - uPointer));
  float trailGlow = lineMask(vUv, uPreviousPointer, uPointer, uBrushSize * 0.75);
  float pulse = 0.9 + 0.1 * sin(uTime * 2.0);

  vec2 motion = uPointer - uPreviousPointer;
  // Scale motion by a constant so faster movements create larger flow, 
  // without jumping to 100% force on tiny directional changes.
  vec2 flow = motion * 50.0 * (pointerGlow + trailGlow);
  
  vec2 newFlow = clamp(prevFlow + flow * uBrushStrength, -1.0, 1.0);
  float newEnergy = max(prevEnergy, max(pointerGlow, trailGlow) * pulse * uBrushStrength);

  // Encode flow back to 0..1
  gl_FragColor = vec4(newFlow * 0.5 + 0.5, newEnergy, newEnergy);
}
`;