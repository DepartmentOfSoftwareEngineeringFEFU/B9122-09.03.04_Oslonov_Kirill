export const RUBIK_PALETTE = [
  { name: 'Blue', rgb: [0, 0, 255], hex: '#0000ff' },
  { name: 'Red', rgb: [255, 0, 0], hex: '#ff0000' },
  { name: 'Orange', rgb: [255, 88, 0], hex: '#ff5800' },
  { name: 'Yellow', rgb: [255, 213, 0], hex: 'rgb(255, 213, 0)' },
  { name: 'White', rgb: [255, 255, 255], hex: '#FFFFFF' },
].sort((a, b) => (a.rgb[0] + a.rgb[1] + a.rgb[2]) - (b.rgb[0] + b.rgb[1] + b.rgb[2]));

const step = 255 / RUBIK_PALETTE.length;
export const DEFAULT_THRESHOLDS = Array.from({ length: RUBIK_PALETTE.length - 1 }, (_, i) => Math.round((i + 1) * step));

export const DEFAULT_CONFIG = {
  cubesW: 30,
  cubesH: 30,
  lockAspect: true,
  
  resizeMethod: 'bilinear', 
  
  brightMethod: 'linear',
  brightness: 0,
  gamma: 1.0,
  
  contrast: 0,
  
  sharpenMethod: 'unsharp',
  sharpen: 0,
  
  ditherMethod: 'gradient',
  ditherAmount: 1.0,
  gradientBias: 0,
  
  showGrid: false, 
  showPixelGrid: true
};