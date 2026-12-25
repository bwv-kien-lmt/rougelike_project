import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial } from 'three';

const samples = 8;
const edges = [-1, 0, 1];
const hot = new Color(0xfff3cd);

export function createHammerArc() {
  const positions = new BufferAttribute(new Float32Array(samples * edges.length * 3), 3);
  const colors = new BufferAttribute(new Float32Array(samples * edges.length * 4), 4);
  const indices = [];
  for (let row = 0; row < samples - 1; row += 1) {
    for (let column = 0; column < edges.length - 1; column += 1) {
      const start = row * edges.length + column;
      const next = start + edges.length;
      indices.push(start, next, start + 1, start + 1, next, next + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', colors);
  geometry.setIndex(indices);
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, depthWrite: false });
  const mesh = new Mesh(geometry, material);
  mesh.visible = false;
  mesh.frustumCulled = false;
  const glow = new Color();

  return {
    mesh,
    draw(color: number, vertical: boolean, time: number, trailLength: number, sample: (tick: number) => readonly number[]) {
      mesh.visible = true;
      glow.setHex(color);
      for (let row = 0; row < samples; row += 1) {
        const progress = row / (samples - 1);
        const [x, y, z] = sample(time - (1 - progress) * trailLength);
        const width = (vertical ? 0.44 : 0.35) * (0.35 + progress * 0.65);
        for (const [column, edge] of edges.entries()) {
          const index = row * edges.length + column;
          const offset = width * edge;
          positions.setXYZ(index, x + (vertical ? offset : 0), y + (vertical ? 0 : offset), z);
          const color = edge === 0 ? hot : glow;
          colors.setXYZW(index, color.r, color.g, color.b, progress * (edge === 0 ? 0.78 : 0.08));
        }
      }
      positions.needsUpdate = true;
      colors.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
