export const simulationConfig = {
  stepSeconds: 1 / 60,
  maxFrameSeconds: 0.1,
};

// Metres on XZ. Ground and the entity origin are at Y = 0.
export const arenaConfig = {
  halfWidth: 13,
  halfDepth: 10,
  spawn: { x: 0, z: 0 },
};

export const cameraControls = {
  azimuth: { label: 'Xoay', min: -180, max: 180, initial: 26, unit: '°' },
  elevation: { label: 'Độ nghiêng', min: 30, max: 78, initial: 51, unit: '°' },
  zoom: { label: 'Thu phóng', min: 75, max: 150, initial: 100, unit: '%' },
} as const;

export type CameraSettings = Record<keyof typeof cameraControls, number>;

export const defaultCamera: CameraSettings = {
  azimuth: cameraControls.azimuth.initial,
  elevation: cameraControls.elevation.initial,
  zoom: cameraControls.zoom.initial,
};
