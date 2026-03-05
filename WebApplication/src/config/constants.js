// OpenCV Color Detection Ranges (HSV) - [Hue, Saturation, Value]
export const COLOR_RANGES = {
  player:      { name: 'Player',      lower: [35, 30, 20],  upper: [85, 255, 255],   color: '#10B981' },
  enemy:       { name: 'Enemy',       lower: [0, 30, 20],   upper: [10, 255, 255],   color: '#EF4444', lowerAlt: [170, 30, 20], upperAlt: [180, 255, 255] },
  platform1:   { name: 'Platform 1',  lower: [100, 30, 20], upper: [130, 255, 255],  color: '#3B82F6' },
  platform2:   { name: 'Platform 2',  lower: [80, 30, 20],  upper: [100, 255, 255],  color: '#00FFF2' },
  collectable: { name: 'Collectable', lower: [20, 30, 20],  upper: [35, 255, 255],   color: '#F59E0B' },
  background:  { name: 'Background',  lower: [140, 30, 20], upper: [170, 255, 255],  color: '#EC4899' }
};

// Aspect ratio constraints (min/max)
// Helps filter false positives based on the expected shape
export const ASPECT_RATIO_CONSTRAINTS = {
  player:      { min: 0.4, max: 2.5 },
  enemy:       { min: 0.4, max: 2.5 },
  platform1:   { min: 1.5, max: 8.0 },
  platform2:   { min: 1.5, max: 8.0 },
  collectable: { min: 0.4, max: 2.5 },
  background:  null
};

// Search region constraints (normalized 0-1)
// Defines where in the image to search for each object (as a fraction of image dimensions)
// Format: { x: [min, max], y: [min, max] } where 0 = left/top, 1 = right/bottom
// Based on vertical template layout (707x1000):
//   [Player]     [Background]
//   [Enemy ]     [          ]
//   [Platform1 ] [Collectable]
//   [Platform2                ]
export const SPATIAL_CONSTRAINTS = {
  player:      { x: [0, 0.55],   y: [0, 0.40] },     // top-left
  enemy:       { x: [0, 0.55],   y: [0.30, 0.70] },  // below player, left side
  platform1:   { x: [0, 0.80],   y: [0.60, 0.85] },  // middle row, left
  platform2:   { x: [0, 1.0],    y: [0.75, 1.0] },   // bottom row, full width
  collectable: { x: [0.65, 1.0], y: [0.60, 0.85] },  // middle row, right
  background:  { x: [0.40, 1.0], y: [0, 0.70] }      // right side, top half
};

// Typical object sizes (normalized as percentage of template dimensions)
// Based on vertical template: 707x1000 pixels
// Used to generate synthetic bounding boxes when objects aren't detected
export const TYPICAL_OBJECT_SIZES = {
  player:      { width: 0.392, height: 0.277 }, // 277x277 in 707x1000
  enemy:       { width: 0.392, height: 0.278 }, // 277x278
  platform1:   { width: 0.648, height: 0.132 }, // 458x132
  platform2:   { width: 0.866, height: 0.133 }, // 612x133
  collectable: { width: 0.188, height: 0.132 }, // 133x132
  background:  { width: 0.443, height: 0.584 }  // 313x584
};

// Spatial relationships for inference (vertical 707x1000 template)
// Used to generate synthetic bounding boxes for missing objects from successfully detected neighbors
// Offsets are normalized center-to-center distances
export const SPATIAL_RELATIONSHIPS = {
  player: [
    { relativeTo: 'enemy',      offsetX: { value: 0.000,  tolerance: 0.05 }, offsetY: { value: -0.307, tolerance: 0.1 },  searchArea: { width: 0.35, height: 0.35 } },
    { relativeTo: 'background', offsetX: { value: -0.448, tolerance: 0.15 }, offsetY: { value: -0.154, tolerance: 0.1 },  searchArea: { width: 0.35, height: 0.35 } }
  ],
  enemy: [
    { relativeTo: 'player',    offsetX: { value: 0.000,  tolerance: 0.05 }, offsetY: { value: 0.307,  tolerance: 0.1 },  searchArea: { width: 0.35, height: 0.35 } },
    { relativeTo: 'platform1', offsetX: { value: -0.128, tolerance: 0.1 },  offsetY: { value: -0.238, tolerance: 0.1 },  searchArea: { width: 0.35, height: 0.35 } }
  ],
  platform1: [
    { relativeTo: 'player',      offsetX: { value: 0.128,  tolerance: 0.1 },  offsetY: { value: 0.545,  tolerance: 0.15 }, searchArea: { width: 0.5, height: 0.25 } },
    { relativeTo: 'platform2',   offsetX: { value: -0.109, tolerance: 0.1 },  offsetY: { value: -0.164, tolerance: 0.1 },  searchArea: { width: 0.5, height: 0.25 } },
    { relativeTo: 'collectable', offsetX: { value: -0.447, tolerance: 0.1 },  offsetY: { value: 0.000,  tolerance: 0.05 }, searchArea: { width: 0.5, height: 0.25 } }
  ],
  platform2: [
    { relativeTo: 'platform1',   offsetX: { value: 0.109,  tolerance: 0.1 },  offsetY: { value: 0.164,  tolerance: 0.1 },  searchArea: { width: 0.7, height: 0.25 } },
    { relativeTo: 'collectable', offsetX: { value: -0.338, tolerance: 0.15 }, offsetY: { value: 0.164,  tolerance: 0.1 },  searchArea: { width: 0.7, height: 0.25 } }
  ],
  collectable: [
    { relativeTo: 'platform1', offsetX: { value: 0.447, tolerance: 0.1 },  offsetY: { value: 0.000,  tolerance: 0.05 }, searchArea: { width: 0.25, height: 0.25 } },
    { relativeTo: 'enemy',     offsetX: { value: 0.575, tolerance: 0.15 }, offsetY: { value: 0.238,  tolerance: 0.1 },  searchArea: { width: 0.25, height: 0.25 } },
    { relativeTo: 'platform2', offsetX: { value: 0.338, tolerance: 0.15 }, offsetY: { value: -0.164, tolerance: 0.1 },  searchArea: { width: 0.25, height: 0.25 } }
  ],
  background: [
    { relativeTo: 'player', offsetX: { value: 0.448, tolerance: 0.15 }, offsetY: { value: 0.154,  tolerance: 0.15 }, searchArea: { width: 0.5, height: 0.7 } },
    { relativeTo: 'enemy',  offsetX: { value: 0.448, tolerance: 0.15 }, offsetY: { value: -0.153, tolerance: 0.15 }, searchArea: { width: 0.5, height: 0.7 } }
  ]
};

// Camera Settings
export const CAMERA_SETTINGS = {
  A4_ASPECT_RATIO: 210 / 297,
  DEFAULT_QUALITY: 0.95,
  MAX_FILE_SIZE: 50 * 1024 * 1024
};