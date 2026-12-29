// Loaded only after the customer enables chairs; neither the GLB nor this module is preloaded.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { loadData } from './dataLoader.js';

const CHAIR_ASSET = 'assets/models/chair-walnut-ladderback.glb';
const INCH = 0.0254;
const SEAT_PITCH = 24;
const EDGE_OFFSET = 8;

export function getChairPlacements({ length, width, isRound }, presetTitle = '') {
  if (!(length > 0 && width > 0)) return [];
  if (isRound) {
    const count = Math.max(1, Math.floor(Math.PI * length / SEAT_PITCH));
    const radius = (length / 2 + EDGE_OFFSET) * INCH;
    return Array.from({ length: count }, (_, i) => {
      const theta = i * 2 * Math.PI / count;
      const x = Math.sin(theta) * radius;
      const z = Math.cos(theta) * radius;
      return { x, z, yaw: Math.atan2(-x, -z) };
    });
  }

  const maxSide = Math.floor(length / SEAT_PITCH);
  const maxEnd = Math.floor(width / SEAT_PITCH);
  const capacity = 2 * (maxSide + maxEnd);
  // Presets advertise ranges, not guaranteed seats. Start with their lower estimate.
  const estimate = /^(\d+)\s*[-–]\s*\d+\s+seater/i.exec(presetTitle);
  const target = estimate ? Math.min(capacity, Number(estimate[1])) : capacity;
  const endCount = Math.min(maxEnd, Math.floor(target / 2));
  const sideCount = Math.min(maxSide, Math.floor((target - 2 * endCount) / 2));
  const placements = [];
  for (const direction of [-1, 1]) {
    for (let i = 0; i < sideCount; i += 1) {
      placements.push({
        x: direction * (width / 2 + EDGE_OFFSET) * INCH,
        z: ((i + 0.5) * length / sideCount - length / 2) * INCH,
        yaw: -direction * Math.PI / 2
      });
    }
    for (let i = 0; i < endCount; i += 1) {
      placements.push({
        x: ((i + 0.5) * width / endCount - width / 2) * INCH,
        z: direction * (length / 2 + EDGE_OFFSET) * INCH,
        yaw: direction > 0 ? Math.PI : 0
      });
    }
  }
  return placements;
}

export async function createChairPreview(scene) {
  const [gltf, dimensions] = await Promise.all([
    new GLTFLoader().loadAsync(CHAIR_ASSET),
    loadData('data/dimensions.json')
  ]);
  const source = gltf.scene;
  source.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(source);
  const center = bounds.getCenter(new THREE.Vector3());
  source.position.x -= center.x;
  source.position.y -= bounds.min.y;
  source.position.z -= center.z;
  source.updateMatrixWorld(true);
  const meshes = [];
  source.traverse((child) => {
    if (child.isMesh) meshes.push(child);
  });
  const group = new THREE.Group();
  group.name = 'viewer-chair-array';
  group.visible = false;
  scene.add(group);
  let signature = '';
  let count = 0;

  return {
    hide() { group.visible = false; },
    update(selected, tableBounds) {
      const customSize = ['custom', 'dimensions-custom'].includes(selected.presetId);
      const preset = !customSize && dimensions.presets?.find((entry) =>
        entry.length === selected.length && entry.width === selected.width
        && (!entry.modelScope || entry.modelScope.includes(selected.modelId)));
      const placements = getChairPlacements(selected, preset?.title);
      const nextSignature = JSON.stringify([placements, tableBounds.min.x, tableBounds.max.x, tableBounds.min.z, tableBounds.max.z]);
      if (nextSignature !== signature) {
        // Only per-instance buffers are retired; source geometry and materials stay cached.
        group.children.slice().forEach((child) => { group.remove(child); child.dispose(); });
        const tableCenter = tableBounds.getCenter(new THREE.Vector3());
        const position = new THREE.Vector3();
        const rotation = new THREE.Quaternion();
        const axis = new THREE.Vector3(0, 1, 0);
        const unitScale = new THREE.Vector3(1, 1, 1);
        const transform = new THREE.Matrix4();
        meshes.forEach((mesh) => {
          const array = new THREE.InstancedMesh(mesh.geometry, mesh.material, placements.length);
          array.name = mesh.name;
          array.castShadow = true;
          array.receiveShadow = true;
          placements.forEach((placement, index) => {
            position.set(tableCenter.x + placement.x, 0, tableCenter.z + placement.z);
            rotation.setFromAxisAngle(axis, placement.yaw);
            transform.compose(position, rotation, unitScale).multiply(mesh.matrixWorld);
            array.setMatrixAt(index, transform);
          });
          array.instanceMatrix.needsUpdate = true;
          array.computeBoundingSphere();
          group.add(array);
        });
        signature = nextSignature;
        count = placements.length;
      }
      group.visible = true;
      return count;
    }
  };
}
