const IMAGE_KEY = 'pcld_image';
const SETTINGS_KEY = 'pcld_settings';

export function saveImage(dataUrl: string): void {
  try {
    localStorage.setItem(IMAGE_KEY, dataUrl);
  } catch {
    console.warn('PCLD: Failed to save image to localStorage (likely exceeded size limit).');
  }
}

export function loadImage(): string | null {
  try {
    return localStorage.getItem(IMAGE_KEY);
  } catch {
    return null;
  }
}

export function clearImage(): void {
  try {
    localStorage.removeItem(IMAGE_KEY);
  } catch {
    // silently ignore
  }
}

export function saveSettings(settings: Record<string, unknown>): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    console.warn('PCLD: Failed to save settings to localStorage.');
  }
}

export function loadSettings(): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStorage(): void {
  try {
    localStorage.removeItem(IMAGE_KEY);
    localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // silently ignore
  }
}
