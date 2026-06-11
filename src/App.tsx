import { useState, useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { HomePage } from './components/HomePage';
import { ControlPanel, type AppSettings } from './components/ControlPanel';
import { ParticleLogoBackground } from './components/ParticleLogoBackground';
import { LineRenderer } from './components/LineRenderer';
import { loadImage, saveImage, loadSettings, saveSettings, clearImage } from './utils/storage';
import { motion } from 'framer-motion';
import { detectPerformanceTier, getPresetSettings } from './utils/performance';
import type { ParticleSampleMode } from './utils/sampleLogoToParticles';

const tier = detectPerformanceTier();

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'xol',
  renderMode: 'particles',
  particleSize: 2.0,
  particleCount: 50000,
  opacityVariation: 0.5,
  particleColor: '#ff007f',
  colorMode: 'original',
  glowIntensity: 0.65,
  interactionRadius: 0.74,
  displacementStrength: 0.16,
  sampleMode: 'luma' as ParticleSampleMode,
  edgeThreshold: 0.12,
  lineCount: 222,
  lineWidth: 3.0,
  lineAmplitude: 0.01,
  ...getPresetSettings(tier),
};

export default function App() {
  const [screen, setScreen] = useState<'home' | 'leaving' | 'workspace'>('home');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = loadSettings() as Partial<AppSettings> | null;
    return { ...DEFAULT_SETTINGS, ...(saved || {}) } as AppSettings;
  });
  const [isDestructing, setIsDestructing] = useState(false);
  const [isGlitching, setIsGlitching] = useState(false);
  const pointsRef = useRef<THREE.Points | null>(null);

  // Restore persisted data on mount (image only)
  useEffect(() => {
    const savedImage = loadImage();
    if (savedImage) setImageUrl(savedImage);
  }, []);

  // Persist settings whenever they change
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImageUrl(dataUrl);
      saveImage(dataUrl);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleSettingChange = useCallback(
    (key: string, value: number | string | boolean) => {
      setSettings((prev) => {
        if (key === 'theme' && prev.theme !== value) {
          setIsGlitching(true);
          setTimeout(() => setIsGlitching(false), 800);
          
          if (value === 'xol') {
            return { ...prev, theme: 'xol', particleColor: '#00bfff' };
          } else if (value === 'synth') {
            return { ...prev, theme: 'synth', particleColor: '#ff007f' };
          } else {
            return { ...prev, theme: 'cyber', particleColor: '#f5f7fb' };
          }
        }
        return { ...prev, [key]: value };
      });
    },
    [],
  );

  const handleExportPNG = useCallback(() => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'pcld-export.png';
      a.click();
    }
  }, []);

  const handleEnter = useCallback(() => {
    setScreen('leaving');
    setTimeout(() => setScreen('workspace'), 480);
  }, []);

  const handleDestructComplete = useCallback(() => {
    clearImage();
    setImageUrl(null);
    setIsDestructing(false);
  }, []);

  const handleLoadExample = useCallback(() => {
    setImageUrl('/template.png');
    saveImage('/template.png');
    setSettings((prev) => ({
      ...prev,
      sampleMode: 'luma'
    }));
  }, []);

  /* ── Homepage ── */
  if (screen === 'home' || screen === 'leaving') {
    return (
      <div className={`screen-wrapper ${screen === 'leaving' ? 'screen-exit' : ''}`}>
        <HomePage onEnter={handleEnter} theme={settings.theme} />
      </div>
    );
  }

  /* ── Workspace ── */
  return (
    <main className={`workspace scanlines crt-vignette theme-${settings.theme} ${isGlitching ? 'glitch-active' : ''}`}>
      {isGlitching && <div className="glitch-overlay" />}
      {imageUrl ? (
        settings.renderMode === 'lines' ? (
          <LineRenderer
            image={imageUrl}
            lineCount={settings.lineCount}
            lineWidth={settings.lineWidth}
            lineAmplitude={settings.lineAmplitude}
            interactionRadius={settings.interactionRadius}
            displacementStrength={settings.displacementStrength}
            sampleMode={settings.sampleMode}
            edgeThreshold={settings.edgeThreshold}
            particleColor={settings.particleColor}
            colorMode={settings.colorMode}
            glowIntensity={settings.glowIntensity}
            opacityVariation={settings.opacityVariation}
            isDestructing={isDestructing}
            onDestructComplete={handleDestructComplete}
          />
        ) : (
          <ParticleLogoBackground
            image={imageUrl}
            particleCount={settings.particleCount}
            interactionRadius={settings.interactionRadius}
            displacementStrength={settings.displacementStrength}
            particleSize={settings.particleSize}
            sampleMode={settings.sampleMode}
            edgeThreshold={settings.edgeThreshold}
            particleColor={settings.particleColor}
            colorMode={settings.colorMode}
            glowIntensity={settings.glowIntensity}
            opacityVariation={settings.opacityVariation}
            isDestructing={isDestructing}
            onDestructComplete={handleDestructComplete}
            onPointsRef={(ref) => {
              pointsRef.current = ref;
            }}
          />
        )
      ) : (
        <div className="no-image-prompt">
          <div className="no-image-text">NO IMAGE LOADED</div>
          <div className="no-image-sub">Upload an image using the control panel →</div>
          <button className="use-example-btn" onClick={handleLoadExample}>
            USE EXAMPLE
          </button>
        </div>
      )}

      <ControlPanel
        settings={settings}
        imageUrl={imageUrl}
        onSettingChange={handleSettingChange}
        onImageUpload={handleImageUpload}
        onExportPNG={handleExportPNG}
      />

      {imageUrl && (
        <motion.button
          layout
          transition={{ type: 'spring', damping: 20, stiffness: 100 }}
          className={`retro-btn retro-btn--red self-destruct-btn ${isDestructing ? 'active' : ''}`}
          onClick={() => setIsDestructing(true)}
          disabled={isDestructing}
        >
          {isDestructing ? 'DESTRUCTING...' : 'SELF DESTRUCT'}
        </motion.button>
      )}
    </main>
  );
}