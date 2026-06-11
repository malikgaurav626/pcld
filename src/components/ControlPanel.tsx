import { useState, useCallback, useRef, type ChangeEvent, type DragEvent } from 'react';
import { motion } from 'framer-motion';
import type { ParticleSampleMode } from '../utils/sampleLogoToParticles';

export type AppSettings = {
  theme: 'cyber' | 'xol' | 'synth';
  renderMode: 'particles' | 'lines';
  particleSize: number;
  particleCount: number;
  opacityVariation: number;
  particleColor: string;
  colorMode: 'base' | 'random' | 'original';
  glowIntensity: number;
  interactionRadius: number;
  displacementStrength: number;
  sampleMode: ParticleSampleMode;
  edgeThreshold: number;
  lineCount: number;
  lineWidth: number;
  lineAmplitude: number;
};

type ControlPanelProps = {
  settings: AppSettings;
  imageUrl: string | null;
  onSettingChange: (key: string, value: number | string | boolean) => void;
  onImageUpload: (file: File) => void;
  onExportPNG: () => void;
};

export function ControlPanel({
  settings,
  imageUrl,
  onSettingChange,
  onImageUpload,
  onExportPNG,
}: ControlPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        onImageUpload(file);
      }
    },
    [onImageUpload],
  );

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onImageUpload(file);
        // Reset input so uploading the same file again works
        e.target.value = '';
      }
    },
    [onImageUpload],
  );

  return (
    <div className="control-panel" id="control-panel">
      <button
        className="panel-toggle"
        id="panel-toggle"
        onClick={() => setCollapsed(!collapsed)}
      >
        <span>◆ SYSTEM CONTROLS</span>
        <span className="toggle-icon">{collapsed ? '▼' : '▲'}</span>
      </button>

      {!collapsed && (
        <div className="panel-body">
          {/* ── THEMES ── */}
          <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section theme-section">
            <div className="section-header">THEME_OVERRIDE</div>
            <div className="theme-selector">
              <button 
                className={`theme-btn ${settings.theme === 'cyber' ? 'active' : ''}`}
                onClick={() => onSettingChange('theme', 'cyber')}
              >CYBER</button>
              <button 
                className={`theme-btn ${settings.theme === 'xol' ? 'active' : ''}`}
                onClick={() => onSettingChange('theme', 'xol')}
              >XOL</button>
              <button 
                className={`theme-btn ${settings.theme === 'synth' ? 'active' : ''}`}
                onClick={() => onSettingChange('theme', 'synth')}
              >SYNTH</button>
            </div>
          </motion.div>

          {/* ── RENDER MODE ── */}
          <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section render-mode-section">
            <div className="section-header">RENDER_MODE</div>
            <div className="theme-selector">
              <button
                className={`theme-btn ${settings.renderMode === 'particles' ? 'active' : ''}`}
                onClick={() => onSettingChange('renderMode', 'particles')}
              >PARTICLES</button>
              <button
                className={`theme-btn ${settings.renderMode === 'lines' ? 'active' : ''}`}
                onClick={() => onSettingChange('renderMode', 'lines')}
              >LINES</button>
            </div>
          </motion.div>

          {/* ── FILE ── */}
          <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section file-section">
            <div className="section-header">FILE_INPUT</div>
            <div
              className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
              id="upload-zone"
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <div className="upload-zone-text">
                <span className="highlight">DROP IMAGE</span> OR CLICK
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
              id="file-input"
            />
            {imageUrl && (
              <div className="current-file">
                STATUS: {imageUrl.startsWith('data:') ? 'USER_UPLOAD // LOADED' : imageUrl}
              </div>
            )}
          </motion.div>

          {/* ── PARTICLES ── */}
          {settings.renderMode === 'particles' && (
            <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section particles-section">
              <div className="section-header">PARTICLES</div>
            <SliderControl
              id="particle-size"
              label="SIZE"
              value={settings.particleSize}
              min={0.5}
              max={10}
              step={0.1}
              onChange={(v) => onSettingChange('particleSize', v)}
            />
            <SliderControl
              id="particle-count"
              label="COUNT"
              value={settings.particleCount}
              min={5000}
              max={200000}
              step={1000}
              onChange={(v) => onSettingChange('particleCount', v)}
              format={(v) => `${(v / 1000).toFixed(0)}K`}
            />
            <SliderControl
              id="opacity-variation"
              label="OPACITY VAR"
              value={settings.opacityVariation}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => onSettingChange('opacityVariation', v)}
            />
          </motion.div>
          )}

          {/* ── COLOR ── */}
          <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section color-section">
            <div className="section-header">COLOR</div>
            <div className="control-row">
              <span className="control-label">BASE</span>
              <div className="color-picker-wrapper">
                <input
                  type="color"
                  id="color-picker"
                  value={settings.particleColor}
                  onChange={(e) => onSettingChange('particleColor', e.target.value)}
                />
                <span className="control-value">{settings.particleColor.toUpperCase()}</span>
              </div>
            </div>
            <div className="control-row">
              <span className="control-label">MODE</span>
              <select
                className="retro-select"
                id="color-mode"
                value={settings.colorMode}
                onChange={(e) => onSettingChange('colorMode', e.target.value)}
              >
                <option value="base">BASE</option>
                <option value="random">RANDOM</option>
                <option value="original">ORIGINAL</option>
              </select>
            </div>
            <SliderControl
              id="glow-intensity"
              label="GLOW"
              value={settings.glowIntensity}
              min={0}
              max={2}
              step={0.05}
              onChange={(v) => onSettingChange('glowIntensity', v)}
            />
          </motion.div>

          {/* ── INTERACTION ── */}
          <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section interaction-section">
            <div className="section-header">INTERACTION</div>
            <SliderControl
              id="interaction-radius"
              label="RADIUS"
              value={settings.interactionRadius}
              min={0.05}
              max={1}
              step={0.01}
              onChange={(v) => onSettingChange('interactionRadius', v)}
            />
            <SliderControl
              id="displacement-strength"
              label="STRENGTH"
              value={settings.displacementStrength}
              min={0}
              max={0.5}
              step={0.01}
              onChange={(v) => onSettingChange('displacementStrength', v)}
            />
          </motion.div>

          {/* ── SAMPLING ── */}
          <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section sampling-section">
            <div className="section-header">SAMPLING</div>
            <div className="control-row">
              <span className="control-label">MODE</span>
              <select
                className="retro-select"
                id="sample-mode"
                value={settings.sampleMode}
                onChange={(e) => onSettingChange('sampleMode', e.target.value)}
              >
                <option value="alpha">ALPHA</option>
                <option value="luma">LUMA</option>
                <option value="edge">EDGE</option>
                <option value="hybrid">HYBRID</option>
              </select>
            </div>
            <SliderControl
              id="edge-threshold"
              label="THRESHOLD"
              value={settings.edgeThreshold}
              min={0.01}
              max={0.3}
              step={0.005}
              onChange={(v) => onSettingChange('edgeThreshold', v)}
            />
          </motion.div>

          {/* ── LINES ── */}
          {settings.renderMode === 'lines' && (
            <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section lines-section">
              <div className="section-header">LINES</div>
              <SliderControl
                id="line-count"
                label="LINE COUNT"
                value={settings.lineCount}
                min={20}
                max={300}
                step={1}
                onChange={(v) => onSettingChange('lineCount', v)}
              />
              <SliderControl
                id="line-width"
                label="LINE WIDTH"
                value={settings.lineWidth}
                min={0.5}
                max={5}
                step={0.1}
                onChange={(v) => onSettingChange('lineWidth', v)}
              />
              <SliderControl
                id="line-amplitude"
                label="AMPLITUDE"
                value={settings.lineAmplitude}
                min={0.01}
                max={0.5}
                step={0.005}
                onChange={(v) => onSettingChange('lineAmplitude', v)}
              />
            </motion.div>
          )}

          {/* ── EXPORT ── */}
          <motion.div layout transition={{ type: 'spring', damping: 20, stiffness: 100 }} className="panel-section export-section">
            <div className="section-header">EXPORT</div>
            <button
              className="retro-btn retro-btn--amber"
              id="export-png"
              onClick={onExportPNG}
              disabled={!imageUrl}
            >
              <span className="icon">⬇</span> DOWNLOAD AS PNG
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}

/* ── Reusable slider control ── */

type SliderControlProps = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
};

function SliderControl({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: SliderControlProps) {
  const displayValue = format
    ? format(value)
    : step < 1
      ? value.toFixed(2)
      : value.toFixed(0);

  return (
    <div className="control-row">
      <span className="control-label">{label}</span>
      <input
        className="control-slider"
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <span className="control-value">{displayValue}</span>
    </div>
  );
}
