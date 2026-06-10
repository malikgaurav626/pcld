import * as THREE from 'three';

export async function exportPointCloudAsGLB(points: THREE.Points): Promise<void> {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const exporter = new GLTFExporter();

  // Build a standalone export scene with standard material (ShaderMaterial can't serialize)
  const exportScene = new THREE.Scene();
  const clonedGeometry = points.geometry.clone();

  const exportMaterial = new THREE.PointsMaterial({
    size: 0.02,
    color: 0xffffff,
    sizeAttenuation: true,
  });

  const exportPoints = new THREE.Points(clonedGeometry, exportMaterial);
  exportPoints.scale.copy(points.scale);
  exportScene.add(exportPoints);

  try {
    const result = await exporter.parseAsync(exportScene, { binary: true });
    const blob = new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'particle-cloud.glb';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('PCLD: GLB export failed:', error);
  }
}
