// WoodLab Configurator - viewer.js
// Persistent Three.js viewer with empty, loading, ready, and error states.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { loadData } from './dataLoader.js';
import { getVisibleLegCount, getWaterfallEdgeCount } from './pricing.js';
import { state } from './state.js';
import { createLogger } from './logger.js';
import { isDebugModeEnabled, setDebugModeEnabled } from './debugMode.js';
import {
  getLegEndSetbackLabel,
  getLegEndSetbackValue,
  getLegSideSetbackLabel,
  getLegWidthForTable,
  getLowerShelfDimensions,
  getPlateEndSetbackLabel,
  parseSetbackValue,
  isLowerShelfCompatibleContext
} from './legGeometry.js';

const VIEWER_DEBUG_ENABLED = false;
const log = VIEWER_DEBUG_ENABLED
  ? createLogger('Viewer')
  : { debug() {}, info() {}, warn() {}, error() {} };

const VIEWER_MANIFEST_PATH = 'data/viewer-models.json';
const LEG_FINISH_DATA_PATH = 'data/leg-finish.json';
const COLOR_DATA_PATH = 'data/colors.json';
const FINISH_DATA_PATH = 'data/finish.json';
const MATERIAL_BLACK_WALNUT_ID = 'mat-01';
const LOWER_SHELF_LINEAR_WALNUT_TEXTURE_PATH = 'assets/models/textures/Generated%20Linear%20Walnut.png';
const FALLBACK_CAMERA_OFFSET = Object.freeze([1.65, 0.94, 1.95]);
const ERROR_COPY = 'The selected 3D preview could not be loaded. Try again.';
const MISSING_CONFIGURATION_MODEL_COPY = "We don't have a 3D model for your configuration yet.";
const VIEWER_LOADING_STATUS = Object.freeze({
  title: 'Loading preview',
  copy: 'Preparing your 3D preview.'
});
const VIEWER_SUPPORT_NOTICE = Object.freeze({
  title: 'Preview limited',
  copy: `${MISSING_CONFIGURATION_MODEL_COPY} Some selected details may not appear in the preview.`
});
const DEBUG_AXIS_SIZE = 96;
const DEBUG_AXIS_LENGTH = 1.15;
const DEBUG_AXIS_HEAD_LENGTH = 0.22;
const DEBUG_AXIS_HEAD_WIDTH = 0.14;
const DEBUG_AXIS_LABEL_OFFSET = 0.32;
const DEBUG_AXIS_LABEL_SIZE = 0.32;
const DEBUG_AXIS_COLORS = Object.freeze({
  x: 0xef4444,
  y: 0x22c55e,
  z: 0x3b82f6
});
const TABLETOP_MATERIAL_TEXTURES = Object.freeze({
  'mat-02': 'assets/models/textures/Gemini_Generated_Image_otflgaotflgaotfl.jpg',
  'mat-03': 'assets/models/textures/Generated%20American%20Elm.jpg',
  'mat-04': 'assets/models/textures/Generated%20Siberian%20Elm%20Texture.jpg',
  'mat-05': 'assets/models/textures/Edited%20Sycamore%20Texture.jpg'
});
const EPOXY_PREVIEW_PART_NAME = 'tabletop-epoxy';
const LIVE_EDGE_ADDON_ID = 'addon-live-edge';
const AXIS_COMPONENTS = ['x', 'y', 'z'];
const LEG_NONE_ID = 'leg-none';
const LEG_CUSTOM_ID = 'leg-sample-07';
const LEG_SIGNATURE_ID = 'leg-signature';
const LEG_SIT_STAND_ID = 'leg-sit-stand';
const DESIGN_CUSTOM_ID = 'des-custom';
const MATERIAL_CUSTOM_ID = 'mat-08';
const MATERIAL_COOKIE_EXCLUSIVE_ID = 'mat-09';
const COLOR_CUSTOM_ID = 'color-01';
const COLOR_GRADIENT_DARK_TO_LIGHT_ID = 'color-gradient-01';
const COLOR_GRADIENT_CUSTOM_ID = 'color-gradient-03';
const COLOR_GRADIENT_LIGHT_CENTER_ID = 'color-gradient-02';
const COLOR_GRADIENT_SINGLE_COLOR_ID = 'color-gradient-04';
const VIEWER_SINGLE_COLOR_RENDERED_COLOR_IDS = new Set(['color-06', 'color-07', 'color-08']);
const LEG_FINISH_CUSTOM_ID = 'leg-finish-08';
const MONITOR_ARM_ADDON_IDS = new Set([
  'addon-monitor-arms-single',
  'addon-monitor-arms-two-single',
  'addon-monitor-arms-dual'
]);
const LEG_CUBE_ID = 'leg-sample-02';
const LEG_TRIPOD_ID = 'leg-sample-08';
const LEG_PAIR_COUNT_THRESHOLD = 130;
const TRIPOD_EDGE_SETBACK_IN = 13;
const CUBE_EDGE_SETBACK_IN = 0.25;
const DEFAULT_SURFACE_INSET_OFFSET = Object.freeze([0, 0, 0]);
const DEFAULT_RESIN_VIEWER_TINT = '#d2d7df';
const EPOXY_VERTICAL_INSET = 0.003;
const GLASS_TOP_ADDON_ID = 'addon-glass-top';
const GLASS_TOP_PART_NAME = 'tabletop-glass';
const WATERFALL_PART_NAME = 'tabletop-waterfall';
const WATERFALL_ART_ADDON_ID = 'addon-waterfall-art';
// Fallback only; live waterfall depth follows the transformed tabletop thickness.
const WATERFALL_DEPTH_IN = 2;
const WATERFALL_MIN_SOURCE_SPAN = 0.0001;
const WATERFALL_MITER_EPSILON = 0.00001;
const LOWER_SHELF_ADDON_ID = 'addon-lower-shelf';
const LOWER_SHELF_PART_NAME = 'lower-shelf';
const U_CHANNEL_ROLE = 'u-channel';
const U_CHANNEL_ASSET_PATH = 'assets/models/3x1%20U-Channel.glb';
const U_CHANNEL_MIN_TABLE_LENGTH_IN = 72;
const U_CHANNEL_WIDTH_IN = 3;
const U_CHANNEL_PLATE_CLEARANCE_IN = 6;
const U_CHANNEL_UNDERSIDE_RENDER_OFFSET = 0.00045;
const GLASS_TOP_THICKNESS_IN = 0.25;
const GLASS_TOP_AXIS_REDUCTION_IN = 0.125;
const GLASS_TOP_SURFACE_GAP = 0.0007;
const GLASS_TOP_MATERIAL_THICKNESS = GLASS_TOP_THICKNESS_IN * 0.0254;
const ROOM_ENVIRONMENT_BLUR = 0.04;
const GLASS_TOP_LIVE_EDGE_SAMPLE_SPACING_IN = 2;
const GLASS_TOP_LIVE_EDGE_MIN_SAMPLE_COUNT = 24;
const GLASS_TOP_LIVE_EDGE_MAX_SAMPLE_COUNT = 72;
const GLASS_TOP_LIVE_EDGE_POINT_TOLERANCE = 0.0005;
const RESIN_VIEWER_TINTS = Object.freeze({
  'color-01': '#1a1a1c',
  'color-02': '#5f87c4',
  'color-03': '#8c939e',
  'color-04': '#9b6945',
  'color-05': '#67836a',
  'color-06': '#4a4c53',
  'color-07': '#161618',
  'color-08': '#101011'
});
const TABLETOP_FINISH_TINTS = Object.freeze({
  'fin-tint-02': {
    label: 'Natural',
    brightness: 1.035,
    saturation: 0.88,
    tintColor: '#f3eadc',
    tintMix: 0.045
  },
  'fin-tint-03': {
    label: 'Darken',
    brightness: 0.68,
    saturation: 1.12,
    tintColor: '#4a2718',
    tintMix: 0.1
  }
});
const LIVE_EDGE_RESIN_SAMPLE_COUNT = 15;
const LIVE_EDGE_RESIN_MIN_GAP = 0.01;
const LIVE_EDGE_RESIN_NORMAL_Y_MIN = 0.7;
const LIVE_EDGE_RESIN_INNER_OVERDRAW = 0.0015;
const LIVE_EDGE_RESIN_OUTER_CLEARANCE = 0.0015;
const WATERFALL_RESIN_BOX_INSET = 0.0015;
const WATERFALL_RESIN_BOX_DEPTH_SCALE = 0.62;
const WATERFALL_RESIN_MITER_RELIEF = 0.0002;
const RESIN_PREVIEW_TOP_VIEW_TRANSMISSION = 0.39;
const RESIN_PREVIEW_END_VIEW_TRANSMISSION = 0.54;
const RESIN_PREVIEW_TOP_VIEW_ATTENUATION_DISTANCE = 0.82;
const RESIN_PREVIEW_END_VIEW_ATTENUATION_DISTANCE = 0.5;
const RESIN_PREVIEW_VIEW_BLEND_MIN = 0.18;
const RESIN_PREVIEW_VIEW_BLEND_MAX = 0.78;
const TABLETOP_GLARE_LIGHT_COLOR = 0xfff7eb;
const TABLETOP_GLARE_LIGHT_INTENSITY = Object.freeze({
  'fin-sheen-01': 0.7,
  'fin-sheen-02': 1.3,
  'fin-sheen-03': 1.85,
  default: 1.2
});
const TABLETOP_GLARE_LIGHT_MIN_HEIGHT_RATIO = 0.82;
const ROUNDED_CORNER_RADIUS_IN = 5;
const ANGLED_CORNER_CUT_IN = 8;
const CHAMFERED_EDGE_ADDON_ID = 'addon-chamfered-edges';
const EDGE_PROFILE_VIEWER_ADDON_IDS = new Set([
  CHAMFERED_EDGE_ADDON_ID,
  'addon-rounded-corners',
  'addon-angled-corners',
  'addon-squoval'
]);
const CHAMFERED_EDGE_SIZE_IN = 0.5;
const EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE = 0.00001;
const EDGE_PROFILE_SIDE_VERTEX_THRESHOLD = 0.72;
const EDGE_PROFILE_RUNTIME_GEOMETRY_ENABLED = false;
const EDGE_PROFILE_PREVIEW_MESH_NAME = 'tabletop-edge-profile-preview';
const CHAMFER_PREVIEW_MESH_NAME = 'tabletop-chamfer-preview';
const CHAMFER_PREVIEW_MIN_THICKNESS = 0.0001;
const ROUNDED_CORNER_SEGMENTS = 12;
const TECH_VIEWER_ADDON_IDS = new Set([
  'addon-power-ac',
  'addon-power-ac-usb',
  'addon-power-ac-usb-usbc',
  'addon-wireless-charging',
  'addon-ethernet',
  'addon-hdmi',
  'addon-lighting-white',
  'addon-lighting-color-basic',
  'addon-lighting-color-fx',
  'addon-lighting-custom',
  'addon-custom-tech'
]);
const DESIGN_VIEWER_NOTICES = Object.freeze({
  'des-round': {
    title: 'Round design',
    reason: 'Round tabletop geometry does not have a dedicated local 3D model yet.'
  },
  'des-cookie': {
    title: 'Cookie design',
    reason: 'Cookie slab geometry does not have a dedicated local 3D model yet.'
  },
  'des-keystone': {
    title: 'Keystone design',
    reason: 'This design does not have a dedicated 3D preview yet.'
  },
  'des-encasement': {
    title: 'Encasement design',
    reason: 'This layout is finished to spec, so the viewer keeps the standard slab preview.'
  },
  'des-encased-slab': {
    title: 'Encased slab design',
    reason: 'This layout does not have a dedicated local 3D model yet.'
  },
  [DESIGN_CUSTOM_ID]: {
    title: 'Custom design',
    reason: 'Custom layouts are quoted separately and do not have a standard 3D preview.'
  }
});

let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let loader = null;
let floorMesh = null;
let roomGroup = null;
let roomVisible = false;
let legsVisible = false;
let fallbackLegPreview = false;
let legVisibilityModel = null;
let legVisibilitySelection;
const legMaterialVisibilityDefaults = new WeakMap();
const legMeshVisibilityDefaults = new WeakMap();
let chairsEnabled = false;
let chairPreview = null;
let chairPreviewPromise = null;
let chairConfig = null;
let chairRequestToken = 0;
let tabletopGlareLight = null;
let initialized = false;
let manifestPromise = null;
let resizeObserver = null;
let themeObserver = null;
let resizeTimeout = null;
let currentRenderRoot = null;
let requestedModelId = null;
let displayedModelId = null;
let displayedRenderSignature = null;
let pendingRequestToken = 0;
let isLoading = false;
let defaultCameraPosition = new THREE.Vector3(32, 22, 40);
let defaultCameraTarget = new THREE.Vector3(0, 10, 0);
let hasLoggedManifestSummary = false;
let tabletopTexturePromises = new Map();
let lowerShelfTexturePromises = new Map();
let materialSourcePromises = new Map();
let legFinishDataPromise = null;
let colorDataPromise = null;
let finishDataPromise = null;
let viewerDebugEnabled = false;
let edgeProfileDebugStats = [];
let debugAxisContainer = null;
let debugAxisRenderer = null;
let debugAxisScene = null;
let debugAxisCamera = null;
let debugAxisRoot = null;

const dom = {
  surface: null,
  canvas: null,
  empty: null,
  error: null,
  errorCopy: null,
  statusBox: null,
  statusTitle: null,
  statusCopy: null,
  statusSpinner: null,
  liveRegion: null,
  retryButton: null
};

let lastObservedModelId = null;

let lastObservedDesignId = null;
let lastObservedMaterialId = null;
let lastObservedFinishSheenId = null;
let lastObservedFinishTintId = null;
let lastObservedColorId = null;
let lastObservedColorGradientId = null;
let lastObservedLegFinishId = null;
let lastObservedDimensionsSignature = '';
let lastObservedLegId = null;
let lastObservedTubeId = null;
let lastObservedAddonsSignature = '';
let activeResinPreviewMaterials = [];
const cameraViewDirection = new THREE.Vector3();
const tabletopSurfaceNormal = new THREE.Vector3(0, 1, 0);

function getSelections() {
  return state && state.selections && typeof state.selections === 'object'
    ? state.selections
    : {};
}

function getSelectedOption(optionId) {
  const selections = getSelections();
  const options = selections && selections.options && typeof selections.options === 'object'
    ? selections.options
    : {};
  return options[optionId] || null;
}

function getSelectedAddons() {
  const addons = getSelectedOption('addon');
  return Array.isArray(addons) ? addons : [];
}

function hasSelectedAddon(addonId) {
  return typeof addonId === 'string' && getSelectedAddons().includes(addonId);
}

function getCurrentViewerSelectionContext(modelId, config = {}) {
  const selections = getSelections();
  const detail = selections && selections.dimensionsDetail && typeof selections.dimensionsDetail === 'object'
    ? selections.dimensionsDetail
    : {};
  const selectedDimensions = config && config.dimensionRules
    ? getSelectedDimensions(config)
    : null;
  const detailLength = Number(detail.length);
  const detailWidth = Number(detail.width);
  const fallbackLength = selectedDimensions && Number.isFinite(Number(selectedDimensions.length))
    ? Number(selectedDimensions.length)
    : null;
  const fallbackWidth = selectedDimensions && Number.isFinite(Number(selectedDimensions.width))
    ? Number(selectedDimensions.width)
    : null;

  return {
    modelId,
    designId: selections.design || null,
    legId: getSelectedOption('legs'),
    tubeId: getSelectedOption('tube-size'),
    waterfallCount: getWaterfallEdgeCount(state),
    visibleLegCount: getVisibleLegCount(state),
    length: Number.isFinite(detailLength) ? detailLength : fallbackLength,
    width: Number.isFinite(detailWidth) ? detailWidth : fallbackWidth
  };
}

function isLegPreviewSuppressed(selectionContext = {}) {
  const { legId, waterfallCount, visibleLegCount } = selectionContext;
  if (!legId) return true;
  if (legId === LEG_NONE_ID || legId === LEG_CUSTOM_ID || legId === LEG_SIGNATURE_ID) return true;
  return waterfallCount >= 2 && visibleLegCount <= 0;
}

function hasLegsForHardware(selectionContext = {}) {
  const { legId, visibleLegCount } = selectionContext;
  return !!legId && legId !== LEG_NONE_ID && visibleLegCount > 0;
}

function isUChannelEligible(selectionContext = {}) {
  const length = Number(selectionContext.length);
  return hasLegsForHardware(selectionContext)
    && Number.isFinite(length)
    && length > U_CHANNEL_MIN_TABLE_LENGTH_IN;
}

function getUChannelPlacementSpec(selectionContext = {}) {
  if (!isUChannelEligible(selectionContext)) return null;

  const length = Number(selectionContext.length);
  const width = Number(selectionContext.width);
  if (!Number.isFinite(length) || !Number.isFinite(width)) return null;

  const legEndSetbackLabel = getLegEndSetbackLabel({
    modelId: selectionContext.modelId,
    length,
    hasLegs: true
  });
  const plateEndSetback = parseSetbackValue(getPlateEndSetbackLabel(legEndSetbackLabel));
  const plateLength = Math.max(0, width - U_CHANNEL_PLATE_CLEARANCE_IN);
  const sideSetbacks = getLegSideSetbackLabel({
    width,
    legWidth: getLegWidthForTable(width, { modelId: selectionContext.modelId }),
    plateLength,
    legId: selectionContext.legId,
    designId: selectionContext.designId
  });
  const plateSideSetback = parseSetbackValue(sideSetbacks.plate);
  const channelLength = Number.isFinite(plateEndSetback)
    ? Math.max(0, length - (plateEndSetback * 2))
    : null;

  if (!Number.isFinite(channelLength) || channelLength <= 0 || !Number.isFinite(plateSideSetback)) return null;
  return {
    length: channelLength,
    sideSetback: plateSideSetback,
    width: U_CHANNEL_WIDTH_IN
  };
}

function buildUChannelRenderableParts(selectionContext = {}) {
  if (!getUChannelPlacementSpec(selectionContext)) return [];
  return ['left', 'right'].map((placement) => ({
    name: `u-channel-${placement}`,
    role: U_CHANNEL_ROLE,
    placement,
    assetPath: U_CHANNEL_ASSET_PATH,
    receiveModelShadows: true
  }));
}

function getLegCount(length) {
  if (!Number.isFinite(length)) return 2;
  return length > LEG_PAIR_COUNT_THRESHOLD ? 3 : 2;
}

function parseTubeProfile(tubeId) {
  if (!tubeId || typeof tubeId !== 'string') return [];
  const match = tubeId.match(/(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/);
  if (!match) return [];
  return [Number(match[1]), Number(match[2])].filter(Number.isFinite);
}

function getTubeFallbackScale(baseTubeId, selectedTubeId) {
  if (!baseTubeId || !selectedTubeId || baseTubeId === selectedTubeId) return 1;
  const baseProfile = parseTubeProfile(baseTubeId);
  const selectedProfile = parseTubeProfile(selectedTubeId);
  if (!baseProfile.length || !selectedProfile.length) return 1;
  const baseMax = Math.max(...baseProfile);
  const selectedMax = Math.max(...selectedProfile);
  if (!Number.isFinite(baseMax) || !Number.isFinite(selectedMax) || baseMax <= 0 || selectedMax <= 0) return 1;
  return THREE.MathUtils.clamp(selectedMax / baseMax, 0.78, 1.5);
}

function matchesVariantScope(scopeIds, selectedId) {
  if (!Array.isArray(scopeIds) || !scopeIds.length) return true;
  return !!selectedId && scopeIds.includes(selectedId);
}

function clonePlainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? { ...value }
    : {};
}

function normalizeStringArray(value) {
  return Array.isArray(value)
    ? value.filter((entry) => typeof entry === 'string' && entry.trim()).map((entry) => entry.trim())
    : [];
}

function mergeModelContract(defaultContract = {}, modelContract = {}, dimensionRules = {}) {
  const merged = {
    ...clonePlainObject(defaultContract),
    ...clonePlainObject(modelContract)
  };
  const defaultSourceBounds = clonePlainObject(defaultContract.sourceBounds);
  const modelSourceBounds = clonePlainObject(modelContract.sourceBounds);
  const sourceDimensions = clonePlainObject(dimensionRules.sourceDimensions);

  merged.sourceBounds = {
    length: Number.isFinite(Number(defaultSourceBounds.length)) ? Number(defaultSourceBounds.length) : Number(sourceDimensions.length),
    width: Number.isFinite(Number(defaultSourceBounds.width)) ? Number(defaultSourceBounds.width) : Number(sourceDimensions.width),
    height: Number.isFinite(Number(defaultSourceBounds.height)) ? Number(defaultSourceBounds.height) : Number(sourceDimensions.height),
    ...defaultSourceBounds,
    ...modelSourceBounds
  };
  merged.coordinateSystem = {
    ...clonePlainObject(defaultContract.coordinateSystem),
    ...clonePlainObject(modelContract.coordinateSystem)
  };
  merged.partRoles = {
    ...clonePlainObject(defaultContract.partRoles),
    ...clonePlainObject(modelContract.partRoles)
  };
  merged.edgeEditing = {
    ...clonePlainObject(defaultContract.edgeEditing),
    ...clonePlainObject(modelContract.edgeEditing)
  };

  return merged;
}

function getModelContractWarnings(config = {}) {
  const contract = config.modelContract && typeof config.modelContract === 'object'
    ? config.modelContract
    : null;
  if (!contract) return [];

  const warnings = [];
  const partNames = new Set(getRenderableParts(config).map((partConfig) => partConfig.name));
  const partRoles = contract.partRoles && typeof contract.partRoles === 'object'
    ? contract.partRoles
    : {};

  Object.entries(partRoles).forEach(([contractRole, roleConfig]) => {
    if (!roleConfig || typeof roleConfig !== 'object') return;
    normalizeStringArray(roleConfig.requiredPartNames).forEach((partName) => {
      if (!partNames.has(partName)) {
        warnings.push(`Model contract role "${contractRole}" requires missing part "${partName}".`);
      }
    });
  });

  const edgeEditing = contract.edgeEditing && typeof contract.edgeEditing === 'object'
    ? contract.edgeEditing
    : {};
  normalizeStringArray(edgeEditing.editablePartNames).forEach((partName) => {
    const isGeneratedOptional = partName === GLASS_TOP_PART_NAME || partName === WATERFALL_PART_NAME;
    if (!partNames.has(partName) && !isGeneratedOptional) {
      warnings.push(`Model contract marks "${partName}" as edge-editable, but no matching renderable part exists.`);
    }
  });

  return warnings;
}

function reportModelContractWarnings(config = {}) {
  if (!isDebugModeEnabled()) return [];
  const warnings = getModelContractWarnings(config);
  if (warnings.length) console.warn('[ViewerModelContract]', warnings);
  return warnings;
}

function resolveLegVariant(definition = {}, selectionContext = {}) {
  const variants = Array.isArray(definition.variants) ? definition.variants : [];
  let bestMatch = null;
  let bestScore = -Infinity;

  variants.forEach((variant) => {
    if (!variant || typeof variant.assetPath !== 'string' || !variant.assetPath.trim()) return;
    if (!matchesVariantScope(variant.modelIds, selectionContext.modelId)) return;
    if (!matchesVariantScope(variant.designIds, selectionContext.designId)) return;

    let score = 0;
    if (Array.isArray(variant.modelIds) && variant.modelIds.length) score += 4;
    if (Array.isArray(variant.designIds) && variant.designIds.length) score += 2;

    const tubeIds = Array.isArray(variant.tubeIds) ? variant.tubeIds : [];
    if (tubeIds.length) {
      if (selectionContext.tubeId && tubeIds.includes(selectionContext.tubeId)) {
        score += 8;
      } else if (selectionContext.tubeId && definition.tubeScaleFallback === false) {
        return;
      } else {
        score += 1;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = variant;
    }
  });

  return bestMatch;
}

function buildLegRenderableParts(legCatalog = {}, selectionContext = {}) {
  if (isLegPreviewSuppressed(selectionContext)) return [];

  const definition = legCatalog && selectionContext.legId ? legCatalog[selectionContext.legId] : null;
  if (!definition || typeof definition !== 'object') return [];

  const variant = resolveLegVariant(definition, selectionContext);
  if (!variant) return [];

  const tubeIds = Array.isArray(variant.tubeIds) ? variant.tubeIds : [];
  const baseTubeId = variant.baseTubeId || tubeIds[0] || null;
  const tubeFallbackScale = definition.tubeScaleFallback
    ? getTubeFallbackScale(baseTubeId, selectionContext.tubeId)
    : 1;

  if (definition.layout === 'single-center') {
    return [{
      name: 'leg-center',
      role: 'leg',
      placement: 'center',
      layout: 'single-center',
      legId: selectionContext.legId,
      preserveFrameScale: definition.preserveFrameScale === true,
      scaleLengthWithTabletop: definition.scaleLengthWithTabletop === true,
      endSetback: Number(definition.endSetback),
      maxLength: Number(definition.maxLength),
      preserveMaterial: definition.preserveMaterial === true,
      assetPath: variant.assetPath,
      tubeFallbackScale
    }];
  }

  const placements = ['front', 'back'];
  if (definition.allowThirdLeg !== false && getLegCount(selectionContext.length) > 2) {
    placements.push('middle');
  }

  if (selectionContext.waterfallCount === 1) {
    // Single waterfall replaces the reset-view-side end leg, never the center support.
    const defaultViewPlacement = selectionContext.defaultViewNearestPlacement === 'back' ? 'back' : 'front';
    return placements
      .filter((placement) => placement === 'middle' || placement !== defaultViewPlacement)
      .map((placement) => ({
        name: `leg-${placement}`,
        role: 'leg',
        placement,
        layout: 'paired-supports',
        legId: selectionContext.legId,
        assetPath: variant.assetPath,
        tubeFallbackScale
      }));
  }

  if (selectionContext.waterfallCount >= 2) {
    return placements
      .filter((placement) => placement === 'middle')
      .map((placement) => ({
        name: `leg-${placement}`,
        role: 'leg',
        placement,
        layout: 'paired-supports',
        legId: selectionContext.legId,
        assetPath: variant.assetPath,
        tubeFallbackScale
      }));
  }

  return placements.map((placement) => ({
    name: `leg-${placement}`,
    role: 'leg',
    placement,
    layout: 'paired-supports',
    legId: selectionContext.legId,
    assetPath: variant.assetPath,
    tubeFallbackScale
  }));
}

function getConfiguredLegParts(manifest = {}, modelId, selectionContextOverride = null) {
  const defaults = manifest && manifest.defaults && typeof manifest.defaults === 'object'
    ? manifest.defaults
    : {};
  const modelEntry = manifest && manifest.models && typeof manifest.models === 'object'
    ? manifest.models[modelId]
    : null;
  const cameraConfig = {
    ...(defaults.camera && typeof defaults.camera === 'object' ? defaults.camera : {}),
    ...(modelEntry && typeof modelEntry.camera === 'object' ? modelEntry.camera : {})
  };
  const selectionContext = selectionContextOverride || getCurrentViewerSelectionContext(modelId);
  const cameraSettings = getCameraSettings({ camera: cameraConfig });
  selectionContext.defaultViewNearestPlacement = Number(cameraSettings.offset[2]) < 0 ? 'back' : 'front';
  const legCatalog = defaults.legAssets && typeof defaults.legAssets === 'object'
    ? defaults.legAssets
    : {};
  return buildLegRenderableParts(legCatalog, selectionContext);
}

function getModelTitle(modelId, config = {}) {
  if (config && typeof config.title === 'string' && config.title.trim()) return config.title.trim();
  if (!modelId || typeof modelId !== 'string') return 'Selected Table';
  return modelId
    .replace(/^mdl-/, '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function getCameraSettings(config = {}) {
  const cameraConfig = config.camera && typeof config.camera === 'object' ? config.camera : {};
  return {
    offset: Array.isArray(cameraConfig.offset) && cameraConfig.offset.length === 3
      ? cameraConfig.offset
      : FALLBACK_CAMERA_OFFSET,
    targetHeightRatio: Number.isFinite(Number(cameraConfig.targetHeightRatio))
      ? Number(cameraConfig.targetHeightRatio)
      : 0.34,
    minDistanceMultiplier: Number.isFinite(Number(cameraConfig.minDistanceMultiplier))
      ? Number(cameraConfig.minDistanceMultiplier)
      : 0.9,
    maxDistanceMultiplier: Number.isFinite(Number(cameraConfig.maxDistanceMultiplier))
      ? Number(cameraConfig.maxDistanceMultiplier)
      : 5.8
  };
}

function getDimensionRules(config = {}) {
  const ruleConfig = config.dimensionRules && typeof config.dimensionRules === 'object'
    ? config.dimensionRules
    : {};
  const baseDimensions = ruleConfig.baseDimensions && typeof ruleConfig.baseDimensions === 'object'
    ? ruleConfig.baseDimensions
    : {};
  const sourceDimensions = ruleConfig.sourceDimensions && typeof ruleConfig.sourceDimensions === 'object'
    ? ruleConfig.sourceDimensions
    : baseDimensions;
  const heightOptions = ruleConfig.heightOptions && typeof ruleConfig.heightOptions === 'object'
    ? ruleConfig.heightOptions
    : {};

  return {
    unitsPerInch: Number.isFinite(Number(ruleConfig.unitsPerInch))
      ? Number(ruleConfig.unitsPerInch)
      : 0.0254,
    roundScaleMode: typeof ruleConfig.roundScaleMode === 'string' && ruleConfig.roundScaleMode.trim()
      ? ruleConfig.roundScaleMode.trim()
      : 'uniform-length',
    baseDimensions: {
      length: Number.isFinite(Number(baseDimensions.length)) ? Number(baseDimensions.length) : null,
      width: Number.isFinite(Number(baseDimensions.width)) ? Number(baseDimensions.width) : null,
      height: Number.isFinite(Number(baseDimensions.height)) ? Number(baseDimensions.height) : null
    },
    sourceDimensions: {
      length: Number.isFinite(Number(sourceDimensions.length))
        ? Number(sourceDimensions.length)
        : (Number.isFinite(Number(baseDimensions.length)) ? Number(baseDimensions.length) : null),
      width: Number.isFinite(Number(sourceDimensions.width))
        ? Number(sourceDimensions.width)
        : (Number.isFinite(Number(baseDimensions.width)) ? Number(baseDimensions.width) : null),
      height: Number.isFinite(Number(sourceDimensions.height))
        ? Number(sourceDimensions.height)
        : (Number.isFinite(Number(baseDimensions.height)) ? Number(baseDimensions.height) : null)
    },
    heightOptions: {
      standard: Number.isFinite(Number(heightOptions.standard)) ? Number(heightOptions.standard) : null,
      bar: Number.isFinite(Number(heightOptions.bar)) ? Number(heightOptions.bar) : null
    },
    partBehaviors: ruleConfig.partBehaviors && typeof ruleConfig.partBehaviors === 'object'
      ? ruleConfig.partBehaviors
      : {}
  };
}

function getSelectedDimensions(config = {}) {
  const rules = getDimensionRules(config);
  const detail = state && state.selections ? state.selections.dimensionsDetail : null;
  const baseDimensions = rules.baseDimensions || {};
  const heightOptions = rules.heightOptions || {};
  const rawLength = detail ? Number(detail.length) : NaN;
  const rawWidth = detail ? Number(detail.width) : NaN;
  const rawCustomHeight = detail ? Number(detail.heightCustom) : NaN;
  const heightSelection = detail && typeof detail.height === 'string'
    ? detail.height
    : 'standard';

  let heightInches = Number(baseDimensions.height) || Number(heightOptions.standard) || null;
  if (heightSelection === 'bar') {
    heightInches = Number(heightOptions.bar) || heightInches;
  } else if (heightSelection === 'custom' && Number.isFinite(rawCustomHeight)) {
    heightInches = rawCustomHeight;
  } else if (heightSelection === 'standard') {
    heightInches = Number(heightOptions.standard) || heightInches;
  }

  return {
    length: Number.isFinite(rawLength) ? rawLength : (Number(baseDimensions.length) || null),
    width: Number.isFinite(rawWidth) ? rawWidth : (Number(baseDimensions.width) || null),
    height: Number.isFinite(heightInches) ? heightInches : (Number(baseDimensions.height) || null),
    heightSelection,
    isRound: state && state.selections ? state.selections.design === 'des-round' : false
  };
}

function getRoundPlanarScale(lengthScale, widthScale, roundScaleMode = 'uniform-length') {
  if (roundScaleMode === 'uniform-width') return widthScale;
  if (roundScaleMode === 'uniform-average') return (lengthScale + widthScale) / 2;
  return lengthScale;
}

function getDimensionScaleMap(config = {}) {
  const rules = getDimensionRules(config);
  const selectedDimensions = getSelectedDimensions(config);
  const sourceDimensions = rules.sourceDimensions || {};
  const rawLengthScale = Number.isFinite(selectedDimensions.length) && Number.isFinite(Number(sourceDimensions.length)) && Number(sourceDimensions.length) > 0
    ? selectedDimensions.length / Number(sourceDimensions.length)
    : 1;
  const rawWidthScale = Number.isFinite(selectedDimensions.width) && Number.isFinite(Number(sourceDimensions.width)) && Number(sourceDimensions.width) > 0
    ? selectedDimensions.width / Number(sourceDimensions.width)
    : 1;
  const heightScale = Number.isFinite(selectedDimensions.height) && Number.isFinite(Number(sourceDimensions.height)) && Number(sourceDimensions.height) > 0
    ? selectedDimensions.height / Number(sourceDimensions.height)
    : 1;

  if (selectedDimensions.isRound) {
    const planarScale = getRoundPlanarScale(rawLengthScale, rawWidthScale, rules.roundScaleMode);
    return {
      length: planarScale,
      width: planarScale,
      height: heightScale,
      selectedDimensions
    };
  }

  return {
    length: rawLengthScale,
    width: rawWidthScale,
    height: heightScale,
    selectedDimensions
  };
}

function getScaleFactorForDimension(scaleMap, dimensionKey) {
  if (!scaleMap || !dimensionKey) return 1;
  if (dimensionKey === 'length') return scaleMap.length;
  if (dimensionKey === 'width') return scaleMap.width;
  if (dimensionKey === 'height') return scaleMap.height;
  if (dimensionKey === 'support-width') {
    const widthScale = Number.isFinite(scaleMap.width) ? scaleMap.width : 1;
    const selectedDimensions = scaleMap.selectedDimensions || {};
    const width = Number(selectedDimensions.width);
    const length = Number(selectedDimensions.length);
    const requiresHeavySupport = (Number.isFinite(width) && width > 48) || (Number.isFinite(length) && length > 120);
    let supportWidthScale = widthScale >= 1
      ? 1 + ((widthScale - 1) * 0.72)
      : 1 - ((1 - widthScale) * 0.25);
    if (requiresHeavySupport) supportWidthScale = Math.max(supportWidthScale, 1.16);
    return THREE.MathUtils.clamp(supportWidthScale, 0.85, 1.95);
  }
  return 1;
}

function isVisibilityRuleSatisfied(scaleMap, visibilityRule) {
  if (!visibilityRule || typeof visibilityRule !== 'object') return true;
  const dimensionKey = typeof visibilityRule.dimension === 'string' ? visibilityRule.dimension : '';
  const selectedDimensions = scaleMap && scaleMap.selectedDimensions ? scaleMap.selectedDimensions : {};
  const value = Number(selectedDimensions[dimensionKey]);
  const min = Number(visibilityRule.min);
  const max = Number(visibilityRule.max);

  if (Number.isFinite(min) && (!Number.isFinite(value) || value < min)) return false;
  if (Number.isFinite(max) && (!Number.isFinite(value) || value > max)) return false;
  return true;
}

function getObjectMetrics(root) {
  if (!root) return null;
  const profilePreviewMesh = root.getObjectByName && root.getObjectByName(EDGE_PROFILE_PREVIEW_MESH_NAME);
  let bounds = null;
  if (profilePreviewMesh) {
    root.updateWorldMatrix(true, true);
    root.traverse((child) => {
      if (!child || !child.isMesh || child.userData?.edgeProfilePreviewHidden) return;
      const childBounds = new THREE.Box3().setFromObject(child);
      if (childBounds.isEmpty()) return;
      if (!bounds) bounds = childBounds.clone();
      else bounds.union(childBounds);
    });
  } else {
    bounds = new THREE.Box3().setFromObject(root);
  }
  if (!bounds || bounds.isEmpty()) return null;
  return {
    bounds,
    min: bounds.min.clone(),
    max: bounds.max.clone(),
    center: bounds.getCenter(new THREE.Vector3())
  };
}

function getTabletopGlareLightIntensity() {
  const selectedSheenId = getSelectedOption('finish-sheen');
  return TABLETOP_GLARE_LIGHT_INTENSITY[selectedSheenId] || TABLETOP_GLARE_LIGHT_INTENSITY.default;
}

function syncTabletopGlareLight(renderRoot = currentRenderRoot) {
  if (!tabletopGlareLight || !camera) return;
  if (!renderRoot) {
    tabletopGlareLight.visible = false;
    return;
  }

  const tabletopRoot = renderRoot.getObjectByName('tabletop');
  const tabletopMetrics = getObjectMetrics(tabletopRoot);
  if (!tabletopMetrics) {
    tabletopGlareLight.visible = false;
    return;
  }

  const tabletopSize = tabletopMetrics.bounds.getSize(new THREE.Vector3());
  const tabletopSpan = Math.max(tabletopSize.x, tabletopSize.z, 1);
  const surfacePoint = new THREE.Vector3(
    tabletopMetrics.center.x,
    tabletopMetrics.max.y + Math.max(tabletopSpan * 0.002, 0.002),
    tabletopMetrics.center.z
  );
  const surfaceToDefaultView = defaultCameraPosition.clone().sub(surfacePoint);
  if (surfaceToDefaultView.lengthSq() < 0.0001) {
    tabletopGlareLight.visible = false;
    return;
  }

  // Anchor the glare to the saved default view so it reads like a fixed ceiling light while orbiting.
  const reflectedLightVector = surfaceToDefaultView.clone().negate().reflect(tabletopSurfaceNormal);
  const lightDistance = THREE.MathUtils.clamp(surfaceToDefaultView.length(), tabletopSpan * 0.65, tabletopSpan * 2.6);
  reflectedLightVector.setLength(lightDistance);
  reflectedLightVector.y = Math.max(reflectedLightVector.y, tabletopSpan * TABLETOP_GLARE_LIGHT_MIN_HEIGHT_RATIO);

  tabletopGlareLight.position.copy(surfacePoint).add(reflectedLightVector);
  tabletopGlareLight.target.position.copy(surfacePoint);
  tabletopGlareLight.target.updateMatrixWorld();
  tabletopGlareLight.intensity = getTabletopGlareLightIntensity();
  tabletopGlareLight.visible = true;
}

function getNamedMeshMetrics(root, namePattern) {
  if (!root || !(namePattern instanceof RegExp)) return null;

  let bounds = null;
  root.updateWorldMatrix(true, true);
  root.traverse((child) => {
    if (!child || !child.isMesh || !namePattern.test(child.name || '')) return;
    const childBounds = new THREE.Box3().setFromObject(child);
    if (childBounds.isEmpty()) return;
    if (!bounds) bounds = childBounds.clone();
    else bounds.union(childBounds);
  });

  if (!bounds || bounds.isEmpty()) return null;
  return {
    bounds,
    min: bounds.min.clone(),
    max: bounds.max.clone(),
    center: bounds.getCenter(new THREE.Vector3())
  };
}

function hasGlassTopAddon() {
  const addons = state && state.selections && state.selections.options
    ? state.selections.options.addon
    : null;
  return Array.isArray(addons) && addons.includes(GLASS_TOP_ADDON_ID);
}

function captureRenderRootBaseState(renderRoot) {
  if (!renderRoot) return;

  const partStates = {};
  renderRoot.children.forEach((child) => {
    const metrics = getObjectMetrics(child);
    partStates[child.name] = {
      position: child.position.clone(),
      scale: child.scale.clone(),
      metrics
    };
  });
  renderRoot.userData.basePartStates = partStates;
}

function getPartConfig(partRoot) {
  return partRoot && partRoot.userData && partRoot.userData.partConfig && typeof partRoot.userData.partConfig === 'object'
    ? partRoot.userData.partConfig
    : {};
}

function getPartSpan(metrics, axis) {
  if (!metrics || !metrics.min || !metrics.max || !AXIS_COMPONENTS.includes(axis)) return null;
  return metrics.max[axis] - metrics.min[axis];
}

function getLiveEdgeTopSurfaceTriangles(tabletopRoot, tabletopMetrics) {
  if (!tabletopRoot || !tabletopMetrics) return [];

  tabletopRoot.updateWorldMatrix(true, true);
  const normalMatrix = new THREE.Matrix3();
  const vertexA = new THREE.Vector3();
  const vertexB = new THREE.Vector3();
  const vertexC = new THREE.Vector3();
  const normalA = new THREE.Vector3();
  const normalB = new THREE.Vector3();
  const normalC = new THREE.Vector3();
  const faceNormal = new THREE.Vector3();
  const topSurfaceBand = Math.max(getPartSpan(tabletopMetrics, 'y') * 0.08, 0.0015);
  const topSurfaceMinY = tabletopMetrics.max.y - topSurfaceBand;
  const triangles = [];

  tabletopRoot.traverse((child) => {
    if (!child || !child.isMesh || !child.geometry) return;

    const positionAttribute = child.geometry.getAttribute('position');
    if (!positionAttribute) return;

    const indexAttribute = child.geometry.index;
    const normalAttribute = child.geometry.getAttribute('normal');
    normalMatrix.getNormalMatrix(child.matrixWorld);

    const triangleCount = indexAttribute ? indexAttribute.count : positionAttribute.count;
    for (let index = 0; index < triangleCount; index += 3) {
      const vertexIndexA = indexAttribute ? indexAttribute.getX(index) : index;
      const vertexIndexB = indexAttribute ? indexAttribute.getX(index + 1) : index + 1;
      const vertexIndexC = indexAttribute ? indexAttribute.getX(index + 2) : index + 2;

      vertexA.fromBufferAttribute(positionAttribute, vertexIndexA).applyMatrix4(child.matrixWorld);
      vertexB.fromBufferAttribute(positionAttribute, vertexIndexB).applyMatrix4(child.matrixWorld);
      vertexC.fromBufferAttribute(positionAttribute, vertexIndexC).applyMatrix4(child.matrixWorld);

      const maxY = Math.max(vertexA.y, vertexB.y, vertexC.y);
      if (maxY < topSurfaceMinY) continue;

      let averageNormalY = 0;
      if (normalAttribute) {
        normalA.fromBufferAttribute(normalAttribute, vertexIndexA).applyMatrix3(normalMatrix).normalize();
        normalB.fromBufferAttribute(normalAttribute, vertexIndexB).applyMatrix3(normalMatrix).normalize();
        normalC.fromBufferAttribute(normalAttribute, vertexIndexC).applyMatrix3(normalMatrix).normalize();
        averageNormalY = (normalA.y + normalB.y + normalC.y) / 3;
      } else {
        faceNormal.copy(vertexB).sub(vertexA).cross(new THREE.Vector3().copy(vertexC).sub(vertexA)).normalize();
        averageNormalY = faceNormal.y;
      }

      if (averageNormalY < LIVE_EDGE_RESIN_NORMAL_Y_MIN) continue;

      triangles.push({
        a: vertexA.clone(),
        b: vertexB.clone(),
        c: vertexC.clone(),
        minZ: Math.min(vertexA.z, vertexB.z, vertexC.z),
        maxZ: Math.max(vertexA.z, vertexB.z, vertexC.z),
        topSurfaceMinY
      });
    }
  });

  return triangles;
}

function getLiveEdgeIntervalsAtZ(triangles, sampleZ) {
  if (!Array.isArray(triangles) || !triangles.length) return [];

  const rawIntervals = [];
  const intersectionTolerance = 0.000001;

  const addEdgeIntersection = (points, pointA, pointB, topSurfaceMinY) => {
    const withinPlane = (
      (pointA.z <= sampleZ && pointB.z >= sampleZ)
      || (pointB.z <= sampleZ && pointA.z >= sampleZ)
    );
    if (!withinPlane) return;

    const deltaZ = pointB.z - pointA.z;
    if (Math.abs(deltaZ) <= intersectionTolerance) {
      if (pointA.y >= topSurfaceMinY) points.push(pointA.x);
      if (pointB.y >= topSurfaceMinY) points.push(pointB.x);
      return;
    }

    const interpolation = (sampleZ - pointA.z) / deltaZ;
    if (interpolation < -intersectionTolerance || interpolation > 1 + intersectionTolerance) return;

    const intersectionY = pointA.y + ((pointB.y - pointA.y) * interpolation);
    if (intersectionY < topSurfaceMinY) return;

    points.push(pointA.x + ((pointB.x - pointA.x) * interpolation));
  };

  triangles.forEach((triangle) => {
    if (!triangle || sampleZ < triangle.minZ || sampleZ > triangle.maxZ) return;

    const points = [];
    addEdgeIntersection(points, triangle.a, triangle.b, triangle.topSurfaceMinY);
    addEdgeIntersection(points, triangle.b, triangle.c, triangle.topSurfaceMinY);
    addEdgeIntersection(points, triangle.c, triangle.a, triangle.topSurfaceMinY);

    const uniqueXs = [];
    points.sort((left, right) => left - right).forEach((value) => {
      if (!uniqueXs.length || Math.abs(value - uniqueXs[uniqueXs.length - 1]) > intersectionTolerance) {
        uniqueXs.push(value);
      }
    });

    if (uniqueXs.length < 2) return;
    rawIntervals.push([uniqueXs[0], uniqueXs[uniqueXs.length - 1]]);
  });

  if (!rawIntervals.length) return [];

  const mergedIntervals = [];
  rawIntervals.sort((left, right) => left[0] - right[0]).forEach(([start, end]) => {
    if (!mergedIntervals.length || start > mergedIntervals[mergedIntervals.length - 1][1] + intersectionTolerance) {
      mergedIntervals.push([start, end]);
      return;
    }

    mergedIntervals[mergedIntervals.length - 1][1] = Math.max(mergedIntervals[mergedIntervals.length - 1][1], end);
  });

  return mergedIntervals;
}

function getLiveEdgeResinFit(tabletopRoot, tabletopMetrics) {
  if (!hasSelectedAddon(LIVE_EDGE_ADDON_ID) || !tabletopRoot || !tabletopMetrics) return null;

  const tabletopLength = getPartSpan(tabletopMetrics, 'z');
  if (!Number.isFinite(tabletopLength) || tabletopLength <= 0) return null;

  const triangles = getLiveEdgeTopSurfaceTriangles(tabletopRoot, tabletopMetrics);
  if (!triangles.length) return null;

  const riverSamples = [];
  const minZ = tabletopMetrics.min.z;
  const lengthStep = tabletopLength / (LIVE_EDGE_RESIN_SAMPLE_COUNT + 1);
  for (let sampleIndex = 1; sampleIndex <= LIVE_EDGE_RESIN_SAMPLE_COUNT; sampleIndex += 1) {
    const sampleZ = minZ + (lengthStep * sampleIndex);
    const intervals = getLiveEdgeIntervalsAtZ(triangles, sampleZ);
    if (intervals.length < 2) continue;

    const leftSpan = intervals[0];
    const rightSpan = intervals[intervals.length - 1];
    const gapWidth = rightSpan[0] - leftSpan[1];
    if (!Number.isFinite(gapWidth) || gapWidth <= LIVE_EDGE_RESIN_MIN_GAP) continue;

    riverSamples.push({
      leftOuter: leftSpan[0],
      leftInner: leftSpan[1],
      rightInner: rightSpan[0],
      rightOuter: rightSpan[1]
    });
  }

  if (!riverSamples.length) return null;

  const safeOuterLeft = Math.max(...riverSamples.map((sample) => sample.leftOuter));
  const safeInnerLeft = Math.min(...riverSamples.map((sample) => sample.leftInner));
  const safeInnerRight = Math.max(...riverSamples.map((sample) => sample.rightInner));
  const safeOuterRight = Math.min(...riverSamples.map((sample) => sample.rightOuter));

  const targetLeft = Math.max(safeOuterLeft + LIVE_EDGE_RESIN_OUTER_CLEARANCE, safeInnerLeft - LIVE_EDGE_RESIN_INNER_OVERDRAW);
  const targetRight = Math.min(safeOuterRight - LIVE_EDGE_RESIN_OUTER_CLEARANCE, safeInnerRight + LIVE_EDGE_RESIN_INNER_OVERDRAW);
  const targetWidth = targetRight - targetLeft;

  if (!Number.isFinite(targetWidth) || targetWidth <= LIVE_EDGE_RESIN_MIN_GAP) return null;

  return {
    centerX: (targetLeft + targetRight) / 2,
    width: targetWidth
  };
}

function addUniqueShapePoint(points, x, y, tolerance = GLASS_TOP_LIVE_EDGE_POINT_TOLERANCE) {
  if (!Array.isArray(points)) return;

  const nextPoint = new THREE.Vector2(x, y);
  const lastPoint = points[points.length - 1];
  if (lastPoint && lastPoint.distanceToSquared(nextPoint) <= tolerance * tolerance) return;
  points.push(nextPoint);
}

function getSelectedCornerProfileAddon() {
  const selectedAddons = getSelectedAddons();
  if (selectedAddons.includes('addon-rounded-corners')) return 'addon-rounded-corners';
  if (selectedAddons.includes('addon-angled-corners')) return 'addon-angled-corners';
  return null;
}

function hasSelectedChamferedEdgeProfile() {
  return hasSelectedAddon(CHAMFERED_EDGE_ADDON_ID);
}

function hasSelectedTabletopEdgeProfile() {
  return Boolean(getSelectedCornerProfileAddon() || hasSelectedChamferedEdgeProfile());
}

function isChamferEditablePart(partRoot) {
  return partRoot && partRoot.name === 'tabletop';
}

function getProfileMaxAbsX(profileAddonId, absZ, halfWidth, halfLength, unitsPerInch, scale) {
  if (!profileAddonId || !Number.isFinite(absZ) || !Number.isFinite(halfWidth) || !Number.isFinite(halfLength)) return halfWidth;
  if (halfWidth <= 0 || halfLength <= 0) return halfWidth;

  const scaleX = Math.max(Math.abs(Number(scale && scale.x) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const scaleZ = Math.max(Math.abs(Number(scale && scale.z) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const radiusUnits = (profileAddonId === 'addon-rounded-corners' ? ROUNDED_CORNER_RADIUS_IN : ANGLED_CORNER_CUT_IN)
    * unitsPerInch;
  const radiusX = THREE.MathUtils.clamp(radiusUnits / scaleX, 0, halfWidth);
  const radiusZ = THREE.MathUtils.clamp(radiusUnits / scaleZ, 0, halfLength);
  const cornerStartZ = halfLength - radiusZ;
  if (absZ <= cornerStartZ) return halfWidth;

  const cornerProgressZ = absZ - cornerStartZ;
  if (profileAddonId === 'addon-angled-corners') {
    const progress = radiusZ > 0 ? THREE.MathUtils.clamp(cornerProgressZ / radiusZ, 0, 1) : 1;
    return Math.max(halfWidth - (radiusX * progress), 0);
  }

  if (radiusX <= 0 || radiusZ <= 0) return halfWidth;
  const normalizedZ = THREE.MathUtils.clamp(cornerProgressZ / radiusZ, 0, 1);
  return Math.max(halfWidth - radiusX + (radiusX * Math.sqrt(Math.max(0, 1 - (normalizedZ * normalizedZ)))), 0);
}

function removeChamferPreviewMesh(partRoot) {
  if (!partRoot) return;
  const previewMesh = partRoot.getObjectByName(CHAMFER_PREVIEW_MESH_NAME);
  if (!previewMesh) return;
  partRoot.remove(previewMesh);
  if (previewMesh.geometry && typeof previewMesh.geometry.dispose === 'function') previewMesh.geometry.dispose();
  if (previewMesh.material && previewMesh.material.userData?.edgeProfileChamferPreview) disposeMaterial(previewMesh.material);
}

function restoreEdgeProfilePreviewHiddenMeshes(partRoot) {
  if (!partRoot) return;
  partRoot.traverse((child) => {
    if (!child || !child.isMesh || !child.userData || !child.userData.edgeProfilePreviewHidden) return;
    child.visible = child.userData.edgeProfilePreviewBaseVisible !== false;
    delete child.userData.edgeProfilePreviewHidden;
    delete child.userData.edgeProfilePreviewBaseVisible;
  });
}

function removeEdgeProfilePreviewMesh(partRoot) {
  if (!partRoot) return;
  const previewMesh = partRoot.getObjectByName(EDGE_PROFILE_PREVIEW_MESH_NAME);
  if (previewMesh) {
    partRoot.remove(previewMesh);
    if (previewMesh.geometry && typeof previewMesh.geometry.dispose === 'function') previewMesh.geometry.dispose();
    if (previewMesh.material && previewMesh.material.userData?.edgeProfilePreview) disposeMaterial(previewMesh.material);
  }
  restoreEdgeProfilePreviewHiddenMeshes(partRoot);
}

function getCornerProfileInset(profileAddonId, halfWidth, halfLength, unitsPerInch, scale) {
  if (!profileAddonId) return null;
  const scaleX = Math.max(Math.abs(Number(scale && scale.x) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const scaleZ = Math.max(Math.abs(Number(scale && scale.z) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const sizeInches = profileAddonId === 'addon-rounded-corners' ? ROUNDED_CORNER_RADIUS_IN : ANGLED_CORNER_CUT_IN;
  return {
    x: THREE.MathUtils.clamp((sizeInches * unitsPerInch) / scaleX, 0, halfWidth),
    z: THREE.MathUtils.clamp((sizeInches * unitsPerInch) / scaleZ, 0, halfLength)
  };
}

function getEdgeProfileFootprintPoints(profileAddonId, halfWidth, halfLength, unitsPerInch, scale) {
  const inset = getCornerProfileInset(profileAddonId, halfWidth, halfLength, unitsPerInch, scale);

  if (profileAddonId === 'addon-angled-corners' && inset) {
    const cutX = inset.x;
    const cutZ = inset.z;
    return [
      { x: halfWidth - cutX, z: -halfLength },
      { x: halfWidth, z: -halfLength + cutZ },
      { x: halfWidth, z: halfLength - cutZ },
      { x: halfWidth - cutX, z: halfLength },
      { x: -halfWidth + cutX, z: halfLength },
      { x: -halfWidth, z: halfLength - cutZ },
      { x: -halfWidth, z: -halfLength + cutZ },
      { x: -halfWidth + cutX, z: -halfLength }
    ];
  }

  if (profileAddonId === 'addon-rounded-corners' && inset && inset.x > 0 && inset.z > 0) {
    const points = [];
    const corners = [
      { centerX: halfWidth - inset.x, centerZ: -halfLength + inset.z, start: -Math.PI / 2, end: 0 },
      { centerX: halfWidth - inset.x, centerZ: halfLength - inset.z, start: 0, end: Math.PI / 2 },
      { centerX: -halfWidth + inset.x, centerZ: halfLength - inset.z, start: Math.PI / 2, end: Math.PI },
      { centerX: -halfWidth + inset.x, centerZ: -halfLength + inset.z, start: Math.PI, end: Math.PI * 1.5 }
    ];
    corners.forEach((corner) => {
      for (let index = 0; index <= ROUNDED_CORNER_SEGMENTS; index += 1) {
        const progress = index / ROUNDED_CORNER_SEGMENTS;
        const angle = corner.start + ((corner.end - corner.start) * progress);
        points.push({
          x: corner.centerX + (Math.cos(angle) * inset.x),
          z: corner.centerZ + (Math.sin(angle) * inset.z)
        });
      }
    });
    return points;
  }

  return [
    { x: halfWidth, z: -halfLength },
    { x: halfWidth, z: halfLength },
    { x: -halfWidth, z: halfLength },
    { x: -halfWidth, z: -halfLength }
  ];
}

function getChamferFootprintPoints(profileAddonId, halfWidth, halfLength, unitsPerInch, scale) {
  return getEdgeProfileFootprintPoints(profileAddonId, halfWidth, halfLength, unitsPerInch, scale);
}

function getInsetChamferEdgePoints(firstPoint, secondPoint, insetX, insetZ) {
  const deltaX = secondPoint.x - firstPoint.x;
  const deltaZ = secondPoint.z - firstPoint.z;
  const length = Math.hypot(deltaX, deltaZ);
  if (!Number.isFinite(length) || length <= EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE) {
    return {
      first: { ...firstPoint },
      second: { ...secondPoint }
    };
  }

  const inwardX = -deltaZ / length;
  const inwardZ = deltaX / length;
  return {
    first: {
      x: firstPoint.x + (inwardX * insetX),
      z: firstPoint.z + (inwardZ * insetZ)
    },
    second: {
      x: secondPoint.x + (inwardX * insetX),
      z: secondPoint.z + (inwardZ * insetZ)
    }
  };
}

function getEdgeProfileUv(point, localBounds) {
  const spanX = Math.max(localBounds.maxX - localBounds.minX, EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const spanY = Math.max(localBounds.maxY - localBounds.minY, EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const spanZ = Math.max(localBounds.maxZ - localBounds.minZ, EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  return {
    x: (point.x - localBounds.minX) / spanX,
    y: (point.y - localBounds.minY) / spanY,
    z: (point.z - localBounds.minZ) / spanZ
  };
}

function pushEdgeProfileVertex(vertices, uvs, point, uv) {
  vertices.push(point.x, point.y, point.z);
  uvs.push(uv.u, uv.v);
}

function pushChamferQuad(vertices, uvs, localBounds, firstTop, secondTop, secondLower, firstLower) {
  const firstTopUv = getEdgeProfileUv(firstTop, localBounds);
  const secondTopUv = getEdgeProfileUv(secondTop, localBounds);
  const secondLowerUv = getEdgeProfileUv(secondLower, localBounds);
  const firstLowerUv = getEdgeProfileUv(firstLower, localBounds);
  [
    { point: firstTop, uv: { u: firstTopUv.x, v: firstTopUv.z } },
    { point: secondTop, uv: { u: secondTopUv.x, v: secondTopUv.z } },
    { point: secondLower, uv: { u: secondLowerUv.x, v: secondLowerUv.z } },
    { point: firstTop, uv: { u: firstTopUv.x, v: firstTopUv.z } },
    { point: secondLower, uv: { u: secondLowerUv.x, v: secondLowerUv.z } },
    { point: firstLower, uv: { u: firstLowerUv.x, v: firstLowerUv.z } }
  ].forEach(({ point, uv }) => pushEdgeProfileVertex(vertices, uvs, point, uv));
}

function createChamferPreviewGeometry(profileAddonId, localBounds, unitsPerInch, scale) {
  const halfWidth = (localBounds.maxX - localBounds.minX) / 2;
  const halfLength = (localBounds.maxZ - localBounds.minZ) / 2;
  const centerX = (localBounds.minX + localBounds.maxX) / 2;
  const centerZ = (localBounds.minZ + localBounds.maxZ) / 2;
  const thickness = localBounds.maxY - localBounds.minY;
  if (!Number.isFinite(halfWidth) || !Number.isFinite(halfLength) || !Number.isFinite(thickness)) return null;
  if (halfWidth <= 0 || halfLength <= 0 || thickness <= CHAMFER_PREVIEW_MIN_THICKNESS) return null;

  const scaleX = Math.max(Math.abs(Number(scale && scale.x) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const scaleY = Math.max(Math.abs(Number(scale && scale.y) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const scaleZ = Math.max(Math.abs(Number(scale && scale.z) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const insetX = THREE.MathUtils.clamp((CHAMFERED_EDGE_SIZE_IN * unitsPerInch) / scaleX, 0, halfWidth * 0.18);
  const insetY = THREE.MathUtils.clamp((CHAMFERED_EDGE_SIZE_IN * unitsPerInch) / scaleY, CHAMFER_PREVIEW_MIN_THICKNESS, thickness * 0.45);
  const insetZ = THREE.MathUtils.clamp((CHAMFERED_EDGE_SIZE_IN * unitsPerInch) / scaleZ, 0, halfLength * 0.18);
  if (insetX <= 0 && insetZ <= 0) return null;

  const outerPoints = getChamferFootprintPoints(profileAddonId, halfWidth, halfLength, unitsPerInch, scale);
  const vertices = [];
  const uvs = [];
  const topY = localBounds.maxY;
  const lowerY = Math.max(localBounds.minY, localBounds.maxY - insetY);

  outerPoints.forEach((outerPoint, index) => {
    const nextIndex = (index + 1) % outerPoints.length;
    const nextOuterPoint = outerPoints[nextIndex];
    const { first: innerPoint, second: nextInnerPoint } = getInsetChamferEdgePoints(
      outerPoint,
      nextOuterPoint,
      insetX,
      insetZ
    );
    pushChamferQuad(
      vertices,
      uvs,
      localBounds,
      { x: centerX + innerPoint.x, y: topY, z: centerZ + innerPoint.z },
      { x: centerX + nextInnerPoint.x, y: topY, z: centerZ + nextInnerPoint.z },
      { x: centerX + nextOuterPoint.x, y: lowerY, z: centerZ + nextOuterPoint.z },
      { x: centerX + outerPoint.x, y: lowerY, z: centerZ + outerPoint.z }
    );
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createEdgeProfilePreviewGeometry(profileAddonId, localBounds, unitsPerInch, scale) {
  const halfWidth = (localBounds.maxX - localBounds.minX) / 2;
  const halfLength = (localBounds.maxZ - localBounds.minZ) / 2;
  const centerX = (localBounds.minX + localBounds.maxX) / 2;
  const centerZ = (localBounds.minZ + localBounds.maxZ) / 2;
  const thickness = localBounds.maxY - localBounds.minY;
  if (!profileAddonId || !Number.isFinite(halfWidth) || !Number.isFinite(halfLength) || !Number.isFinite(thickness)) return null;
  if (halfWidth <= 0 || halfLength <= 0 || thickness <= EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE) return null;

  const footprintPoints = getEdgeProfileFootprintPoints(profileAddonId, halfWidth, halfLength, unitsPerInch, scale);
  if (!Array.isArray(footprintPoints) || footprintPoints.length < 3) return null;

  const topY = localBounds.maxY;
  const bottomY = localBounds.minY;
  const vertices = [];
  const uvs = [];
  const topCenter = { x: centerX, y: topY, z: centerZ };
  const bottomCenter = { x: centerX, y: bottomY, z: centerZ };
  const points = footprintPoints.map((point) => ({
    x: centerX + point.x,
    z: centerZ + point.z
  }));

  points.forEach((point, index) => {
    const nextPoint = points[(index + 1) % points.length];
    const topPoint = { x: point.x, y: topY, z: point.z };
    const nextTopPoint = { x: nextPoint.x, y: topY, z: nextPoint.z };
    const bottomPoint = { x: point.x, y: bottomY, z: point.z };
    const nextBottomPoint = { x: nextPoint.x, y: bottomY, z: nextPoint.z };
    const topCenterUv = getEdgeProfileUv(topCenter, localBounds);
    const bottomCenterUv = getEdgeProfileUv(bottomCenter, localBounds);
    const topPointUv = getEdgeProfileUv(topPoint, localBounds);
    const nextTopPointUv = getEdgeProfileUv(nextTopPoint, localBounds);
    const bottomPointUv = getEdgeProfileUv(bottomPoint, localBounds);
    const nextBottomPointUv = getEdgeProfileUv(nextBottomPoint, localBounds);

    pushEdgeProfileVertex(vertices, uvs, topCenter, { u: topCenterUv.x, v: topCenterUv.z });
    pushEdgeProfileVertex(vertices, uvs, topPoint, { u: topPointUv.x, v: topPointUv.z });
    pushEdgeProfileVertex(vertices, uvs, nextTopPoint, { u: nextTopPointUv.x, v: nextTopPointUv.z });

    pushEdgeProfileVertex(vertices, uvs, bottomCenter, { u: bottomCenterUv.x, v: bottomCenterUv.z });
    pushEdgeProfileVertex(vertices, uvs, nextBottomPoint, { u: nextBottomPointUv.x, v: nextBottomPointUv.z });
    pushEdgeProfileVertex(vertices, uvs, bottomPoint, { u: bottomPointUv.x, v: bottomPointUv.z });

    const sideUv = Math.abs(nextPoint.x - point.x) >= Math.abs(nextPoint.z - point.z)
      ? (sidePoint) => {
        const pointUv = getEdgeProfileUv(sidePoint, localBounds);
        return { u: pointUv.x, v: pointUv.y };
      }
      : (sidePoint) => {
        const pointUv = getEdgeProfileUv(sidePoint, localBounds);
        return { u: pointUv.z, v: pointUv.y };
      };

    pushEdgeProfileVertex(vertices, uvs, topPoint, sideUv(topPoint));
    pushEdgeProfileVertex(vertices, uvs, bottomPoint, sideUv(bottomPoint));
    pushEdgeProfileVertex(vertices, uvs, nextBottomPoint, sideUv(nextBottomPoint));
    pushEdgeProfileVertex(vertices, uvs, topPoint, sideUv(topPoint));
    pushEdgeProfileVertex(vertices, uvs, nextBottomPoint, sideUv(nextBottomPoint));
    pushEdgeProfileVertex(vertices, uvs, nextTopPoint, sideUv(nextTopPoint));
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function addEdgeProfilePreviewMesh(partRoot, localBounds, profileAddonId, unitsPerInch) {
  if (!partRoot || !localBounds || !profileAddonId) return false;
  const geometry = createEdgeProfilePreviewGeometry(profileAddonId, localBounds, unitsPerInch, partRoot.scale);
  if (!geometry) return false;
  const sourceMaterial = getFirstMeshMaterial(partRoot);
  const material = sourceMaterial && typeof sourceMaterial.clone === 'function'
    ? cloneReusableMaterial(sourceMaterial)
    : new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.62 });
  material.userData = {
    ...(material.userData || {}),
    edgeProfilePreview: true
  };
  if ('side' in material) material.side = THREE.DoubleSide;
  material.needsUpdate = true;

  partRoot.traverse((child) => {
    if (!child || !child.isMesh || child.name === EDGE_PROFILE_PREVIEW_MESH_NAME || child.name === CHAMFER_PREVIEW_MESH_NAME) return;
    child.userData.edgeProfilePreviewHidden = true;
    child.userData.edgeProfilePreviewBaseVisible = child.visible !== false;
    child.visible = false;
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = EDGE_PROFILE_PREVIEW_MESH_NAME;
  mesh.userData.edgeProfilePreview = true;
  partRoot.add(mesh);
  return true;
}

function addChamferPreviewMesh(partRoot, localBounds, profileAddonId, unitsPerInch) {
  if (!partRoot || !localBounds) return false;
  const geometry = createChamferPreviewGeometry(profileAddonId, localBounds, unitsPerInch, partRoot.scale);
  if (!geometry) return false;
  const sourceMaterial = getFirstMeshMaterial(partRoot);
  const material = sourceMaterial && typeof sourceMaterial.clone === 'function'
    ? cloneReusableMaterial(sourceMaterial)
    : new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.62 });
  material.userData = {
    ...(material.userData || {}),
    edgeProfileChamferPreview: true
  };
  if ('side' in material) material.side = THREE.DoubleSide;
  material.needsUpdate = true;

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = CHAMFER_PREVIEW_MESH_NAME;
  mesh.userData.edgeProfileChamferPreview = true;
  partRoot.add(mesh);
  return true;
}

function captureEdgeProfileMeshState(mesh, partRoot) {
  const geometry = mesh && mesh.geometry;
  const positionAttribute = geometry && geometry.getAttribute('position');
  if (!mesh || !partRoot || !geometry || !positionAttribute) return null;

  const expectedPositionLength = positionAttribute.count * 3;
  const existingState = mesh.userData && mesh.userData.edgeProfileBaseState;
  if (existingState && existingState.positions && existingState.positions.length === expectedPositionLength) return existingState;

  partRoot.updateWorldMatrix(true, true);
  mesh.updateWorldMatrix(true, false);
  const meshToPartMatrix = partRoot.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const partToMeshMatrix = mesh.matrixWorld.clone().invert().multiply(partRoot.matrixWorld);
  const meshPosition = new THREE.Vector3();
  const partPosition = new THREE.Vector3();
  const positions = cloneVector3AttributeValues(positionAttribute);
  const partPositions = new Float32Array(expectedPositionLength);

  for (let index = 0; index < positionAttribute.count; index += 1) {
    meshPosition.fromBufferAttribute(positionAttribute, index);
    partPosition.copy(meshPosition).applyMatrix4(meshToPartMatrix);
    const offset = index * 3;
    partPositions[offset] = partPosition.x;
    partPositions[offset + 1] = partPosition.y;
    partPositions[offset + 2] = partPosition.z;
  }

  mesh.userData.edgeProfileBaseState = {
    positions,
    partPositions,
    partToMeshMatrix: partToMeshMatrix.clone()
  };
  return mesh.userData.edgeProfileBaseState;
}

function restoreEdgeProfileMeshState(mesh) {
  const stateData = mesh && mesh.userData && mesh.userData.edgeProfileBaseState;
  const positionAttribute = mesh && mesh.geometry && mesh.geometry.getAttribute('position');
  if (!stateData || !positionAttribute) return false;
  const restored = restoreVector3AttributeValues(positionAttribute, stateData.positions);
  if (restored) {
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
    if (typeof mesh.geometry.computeVertexNormals === 'function') mesh.geometry.computeVertexNormals();
  }
  return restored;
}

function restoreEdgeProfileMeshStates(partRoot) {
  if (!partRoot) return false;
  let restored = false;
  partRoot.traverse((child) => {
    if (!child || !child.isMesh) return;
    restored = restoreEdgeProfileMeshState(child) || restored;
  });
  return restored;
}

function applyTabletopEdgeProfile(partRoot, baseState, unitsPerInch) {
  if (!partRoot || !baseState || !baseState.metrics) return;
  removeChamferPreviewMesh(partRoot);
  removeEdgeProfilePreviewMesh(partRoot);

  const profileAddonId = getSelectedCornerProfileAddon();
  const hasChamferedEdgeProfile = hasSelectedChamferedEdgeProfile() && isChamferEditablePart(partRoot);
  const usesGeneratedCornerProfile = Boolean(profileAddonId);
  const debugStat = {
    partName: partRoot.name || '',
    profile: `${profileAddonId || 'standard'}+${hasChamferedEdgeProfile ? 'chamfered' : 'square'}`,
    meshCount: 0,
    changedVertices: 0
  };

  if (!EDGE_PROFILE_RUNTIME_GEOMETRY_ENABLED) {
    debugStat.skipped = hasSelectedTabletopEdgeProfile()
      ? 'authored-river-geometry-preserved'
      : 'no-edge-profile-selected';
    if (restoreEdgeProfileMeshStates(partRoot)) partRoot.updateWorldMatrix(true, true);
    edgeProfileDebugStats.push(debugStat);
    return;
  }

  const meshStates = [];
  const localBounds = {
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
    minZ: Infinity,
    maxZ: -Infinity
  };

  partRoot.traverse((child) => {
    if (!child || !child.isMesh || !child.geometry) return;
    const positionAttribute = child.geometry.getAttribute('position');
    if (!positionAttribute) return;

    const baseMeshState = captureEdgeProfileMeshState(child, partRoot);
    if (!baseMeshState) return;
    restoreEdgeProfileMeshState(child);
    meshStates.push({ mesh: child, baseMeshState, positionAttribute });
    debugStat.meshCount += 1;

    for (let index = 0; index < positionAttribute.count; index += 1) {
      const offset = index * 3;
      const baseX = baseMeshState.partPositions[offset];
      const baseY = baseMeshState.partPositions[offset + 1];
      const baseZ = baseMeshState.partPositions[offset + 2];
      localBounds.minX = Math.min(localBounds.minX, baseX);
      localBounds.maxX = Math.max(localBounds.maxX, baseX);
      localBounds.minY = Math.min(localBounds.minY, baseY);
      localBounds.maxY = Math.max(localBounds.maxY, baseY);
      localBounds.minZ = Math.min(localBounds.minZ, baseZ);
      localBounds.maxZ = Math.max(localBounds.maxZ, baseZ);
    }
  });

  if ((!profileAddonId && !hasChamferedEdgeProfile) || !meshStates.length) {
    edgeProfileDebugStats.push(debugStat);
    return;
  }

  const halfWidth = (localBounds.maxX - localBounds.minX) / 2;
  const halfLength = (localBounds.maxZ - localBounds.minZ) / 2;
  const centerX = (localBounds.minX + localBounds.maxX) / 2;
  const centerZ = (localBounds.minZ + localBounds.maxZ) / 2;
  if (!Number.isFinite(halfWidth) || !Number.isFinite(halfLength) || halfWidth <= 0 || halfLength <= 0) return;

  const meshPosition = new THREE.Vector3();
  const adjustedPartPosition = new THREE.Vector3();
  const scaleX = Math.max(Math.abs(Number(partRoot.scale && partRoot.scale.x) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const scaleY = Math.max(Math.abs(Number(partRoot.scale && partRoot.scale.y) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const scaleZ = Math.max(Math.abs(Number(partRoot.scale && partRoot.scale.z) || 1), EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE);
  const chamferInsetX = hasChamferedEdgeProfile ? (CHAMFERED_EDGE_SIZE_IN * unitsPerInch) / scaleX : 0;
  const chamferInsetY = hasChamferedEdgeProfile ? (CHAMFERED_EDGE_SIZE_IN * unitsPerInch) / scaleY : 0;
  const chamferInsetZ = hasChamferedEdgeProfile ? (CHAMFERED_EDGE_SIZE_IN * unitsPerInch) / scaleZ : 0;
  let changed = false;

  meshStates.forEach(({ mesh, baseMeshState, positionAttribute }) => {
    for (let index = 0; index < positionAttribute.count; index += 1) {
      const offset = index * 3;
      const baseX = baseMeshState.partPositions[offset];
      const baseY = baseMeshState.partPositions[offset + 1];
      const baseZ = baseMeshState.partPositions[offset + 2];
      let adjustedX = baseX;
      let adjustedY = baseY;
      let adjustedZ = baseZ;
      let relativeX = adjustedX - centerX;
      let relativeZ = adjustedZ - centerZ;

      if (profileAddonId && !usesGeneratedCornerProfile) {
        const sideProgress = halfWidth > 0 ? Math.abs(relativeX) / halfWidth : 0;
        if (sideProgress >= EDGE_PROFILE_SIDE_VERTEX_THRESHOLD) {
          const maxAbsX = getProfileMaxAbsX(profileAddonId, Math.abs(relativeZ), halfWidth, halfLength, unitsPerInch, partRoot.scale);
          if (Number.isFinite(maxAbsX) && Math.abs(relativeX) > maxAbsX) {
            adjustedX = centerX + (Math.sign(relativeX || 1) * maxAbsX);
            relativeX = adjustedX - centerX;
          }
        }
      }

      if (hasChamferedEdgeProfile && !usesGeneratedCornerProfile && chamferInsetY > 0) {
        const topDistance = localBounds.maxY - baseY;
        const topFactor = THREE.MathUtils.clamp(1 - (topDistance / chamferInsetY), 0, 1);
        if (topFactor > 0) {
          const maxAbsX = getProfileMaxAbsX(profileAddonId, Math.abs(relativeZ), halfWidth, halfLength, unitsPerInch, partRoot.scale);
          const sideDistance = Number.isFinite(maxAbsX) ? maxAbsX - Math.abs(relativeX) : Infinity;
          const endDistance = halfLength - Math.abs(relativeZ);
          const sideFactor = chamferInsetX > 0
            ? THREE.MathUtils.clamp(1 - (sideDistance / chamferInsetX), 0, 1)
            : 0;
          const endFactor = chamferInsetZ > 0
            ? THREE.MathUtils.clamp(1 - (endDistance / chamferInsetZ), 0, 1)
            : 0;

          if (sideFactor > 0 && Math.abs(relativeX) > EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE) {
            adjustedX -= Math.sign(relativeX) * chamferInsetX * sideFactor * topFactor;
          }
          if (endFactor > 0 && Math.abs(relativeZ) > EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE) {
            adjustedZ -= Math.sign(relativeZ) * chamferInsetZ * endFactor * topFactor;
          }
        }
      }

      if (
        Math.abs(adjustedX - baseX) <= EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE &&
        Math.abs(adjustedY - baseY) <= EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE &&
        Math.abs(adjustedZ - baseZ) <= EDGE_PROFILE_TABLETOP_BOUNDS_TOLERANCE
      ) {
        continue;
      }

      adjustedPartPosition.set(adjustedX, adjustedY, adjustedZ);
      meshPosition.copy(adjustedPartPosition).applyMatrix4(baseMeshState.partToMeshMatrix);
      positionAttribute.setXYZ(index, meshPosition.x, meshPosition.y, meshPosition.z);
      debugStat.changedVertices += 1;
      changed = true;
    }

    positionAttribute.needsUpdate = true;
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
    if (typeof mesh.geometry.computeVertexNormals === 'function') mesh.geometry.computeVertexNormals();
  });

  if (usesGeneratedCornerProfile && addEdgeProfilePreviewMesh(partRoot, localBounds, profileAddonId, unitsPerInch)) {
    debugStat.edgeProfilePreview = true;
  }

  if (hasChamferedEdgeProfile && addChamferPreviewMesh(partRoot, localBounds, profileAddonId, unitsPerInch)) {
    debugStat.chamferPreview = true;
  }

  if (changed || debugStat.chamferPreview) partRoot.updateWorldMatrix(true, true);
  edgeProfileDebugStats.push(debugStat);
}

function replaceGlassMeshGeometry(glassMesh, nextGeometry, geometryMode) {
  if (!glassMesh || !nextGeometry) return;

  const currentGeometry = glassMesh.geometry;
  if (currentGeometry && currentGeometry !== nextGeometry && typeof currentGeometry.dispose === 'function') {
    currentGeometry.dispose();
  }

  glassMesh.geometry = nextGeometry;
  glassMesh.userData.geometryMode = geometryMode;
}

function ensureGlassBoxGeometry(glassMesh) {
  if (!glassMesh) return;
  if (glassMesh.userData.geometryMode === 'box' && glassMesh.geometry) return;
  replaceGlassMeshGeometry(glassMesh, new THREE.BoxGeometry(1, 1, 1), 'box');
}

function createLiveEdgeGlassGeometry(tabletopRoot, tabletopMetrics, thickness, perimeterInset, unitsPerInch) {
  if (!tabletopRoot || !tabletopMetrics || !Number.isFinite(thickness) || thickness <= 0) return null;

  const tabletopLength = getPartSpan(tabletopMetrics, 'z');
  if (!Number.isFinite(tabletopLength) || tabletopLength <= 0) return null;

  const triangles = getLiveEdgeTopSurfaceTriangles(tabletopRoot, tabletopMetrics);
  if (!triangles.length) return null;

  const inset = Math.max(0, perimeterInset);
  const minZ = tabletopMetrics.min.z + inset;
  const maxZ = tabletopMetrics.max.z - inset;
  if (maxZ <= minZ) return null;

  const targetSampleSpacing = Math.max((Number(unitsPerInch) || 0.0254) * GLASS_TOP_LIVE_EDGE_SAMPLE_SPACING_IN, 0.0254);
  const sampleCount = THREE.MathUtils.clamp(
    Math.round((maxZ - minZ) / targetSampleSpacing),
    GLASS_TOP_LIVE_EDGE_MIN_SAMPLE_COUNT,
    GLASS_TOP_LIVE_EDGE_MAX_SAMPLE_COUNT
  );
  const centerX = tabletopMetrics.center.x;
  const centerZ = tabletopMetrics.center.z;
  const samples = [];

  for (let sampleIndex = 0; sampleIndex <= sampleCount; sampleIndex += 1) {
    const interpolation = sampleCount === 0 ? 0 : sampleIndex / sampleCount;
    const sampleZ = THREE.MathUtils.lerp(minZ, maxZ, interpolation);
    const intervals = getLiveEdgeIntervalsAtZ(triangles, sampleZ);
    if (!intervals.length) continue;

    const leftBoundary = intervals[0][0] + inset;
    const rightBoundary = intervals[intervals.length - 1][1] - inset;
    if (!Number.isFinite(leftBoundary) || !Number.isFinite(rightBoundary) || rightBoundary <= leftBoundary) continue;

    samples.push({
      leftX: leftBoundary - centerX,
      rightX: rightBoundary - centerX,
      z: sampleZ - centerZ
    });
  }

  if (samples.length < 4) return null;

  const minSampleZ = minZ - centerZ;
  const maxSampleZ = maxZ - centerZ;
  const endpointTolerance = Math.max(targetSampleSpacing * 0.25, GLASS_TOP_LIVE_EDGE_POINT_TOLERANCE);
  const firstSample = samples[0];
  if (firstSample && Math.abs(firstSample.z - minSampleZ) > endpointTolerance) {
    // Keep the glass flush to the slab ends even when the first top-surface hit lands one sample inside the perimeter.
    samples.unshift({
      leftX: firstSample.leftX,
      rightX: firstSample.rightX,
      z: minSampleZ
    });
  }

  const lastSample = samples[samples.length - 1];
  if (lastSample && Math.abs(lastSample.z - maxSampleZ) > endpointTolerance) {
    samples.push({
      leftX: lastSample.leftX,
      rightX: lastSample.rightX,
      z: maxSampleZ
    });
  }

  const outline = [];
  samples.forEach((sample) => addUniqueShapePoint(outline, sample.leftX, -sample.z));
  [...samples].reverse().forEach((sample) => addUniqueShapePoint(outline, sample.rightX, -sample.z));

  if (outline.length < 3) return null;
  if (THREE.ShapeUtils.isClockWise(outline)) outline.reverse();

  const glassShape = new THREE.Shape(outline);
  const glassGeometry = new THREE.ExtrudeGeometry(glassShape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: Math.max(12, Math.round(samples.length / 2)),
    steps: 1
  });

  // Build the footprint in tabletop X/Z space, then rotate the extrusion into thickness on Y.
  glassGeometry.rotateX(-Math.PI / 2);
  glassGeometry.translate(0, -thickness / 2, 0);
  glassGeometry.computeVertexNormals();
  return glassGeometry;
}

function computeTabletopTransform(partRoot, baseState, scaleMap, selectedUndersideY, unitsPerInch) {
  if (!partRoot || !baseState || !baseState.metrics) return;

  partRoot.scale.x = baseState.scale.x * (Number.isFinite(scaleMap.width) ? scaleMap.width : 1);
  partRoot.scale.z = baseState.scale.z * (Number.isFinite(scaleMap.length) ? scaleMap.length : 1);
  if (getPartConfig(partRoot).fitToSelectedDimensions) {
    const selected = scaleMap.selectedDimensions || {};
    const width = getPartSpan(baseState.metrics, 'x');
    const length = getPartSpan(baseState.metrics, 'z');
    if (Number.isFinite(selected.width) && width > 0) partRoot.scale.x = baseState.scale.x * selected.width * unitsPerInch / width;
    if (Number.isFinite(selected.length) && length > 0) partRoot.scale.z = baseState.scale.z * selected.length * unitsPerInch / length;
  }
  applyTabletopEdgeProfile(partRoot, baseState, unitsPerInch);

  const metrics = getObjectMetrics(partRoot);
  if (!metrics) return;

  partRoot.position.x += baseState.metrics.center.x - metrics.center.x;
  partRoot.position.z += baseState.metrics.center.z - metrics.center.z;

  const desiredUnderside = Number.isFinite(selectedUndersideY)
    ? selectedUndersideY
    : baseState.metrics.min.y;
  partRoot.position.y += desiredUnderside - metrics.min.y;
}

function computeEpoxyTransform(partRoot, baseState, scaleMap, tabletopMetrics, tabletopRoot, unitsPerInch) {
  if (!partRoot || !baseState || !baseState.metrics || !tabletopMetrics) return;

  const liveEdgeResinFit = getLiveEdgeResinFit(tabletopRoot, tabletopMetrics);
  const epoxyBaseWidth = getPartSpan(baseState.metrics, 'x');
  const targetEpoxyWidth = liveEdgeResinFit && Number.isFinite(liveEdgeResinFit.width)
    ? liveEdgeResinFit.width
    : null;

  partRoot.scale.x = Number.isFinite(targetEpoxyWidth) && Number.isFinite(epoxyBaseWidth) && epoxyBaseWidth > 0
    ? baseState.scale.x * (targetEpoxyWidth / epoxyBaseWidth)
    : baseState.scale.x * (Number.isFinite(scaleMap.width) ? scaleMap.width : 1);
  partRoot.scale.z = baseState.scale.z * (Number.isFinite(scaleMap.length) ? scaleMap.length : 1);

  const tabletopThickness = getPartSpan(tabletopMetrics, 'y');
  const epoxyBaseThickness = getPartSpan(baseState.metrics, 'y');
  const targetEpoxyThickness = Number.isFinite(tabletopThickness)
    ? Math.max(tabletopThickness - (EPOXY_VERTICAL_INSET * 2), tabletopThickness * 0.85)
    : null;
  if (Number.isFinite(targetEpoxyThickness) && Number.isFinite(epoxyBaseThickness) && epoxyBaseThickness > 0) {
    partRoot.scale.y = baseState.scale.y * (targetEpoxyThickness / epoxyBaseThickness);
  }

  const metrics = getObjectMetrics(partRoot);
  if (!metrics) return;

  partRoot.position.x += liveEdgeResinFit && Number.isFinite(liveEdgeResinFit.centerX)
    ? liveEdgeResinFit.centerX - metrics.center.x
    : tabletopMetrics.center.x - metrics.center.x;
  partRoot.position.z += tabletopMetrics.center.z - metrics.center.z;
  partRoot.position.y += (tabletopMetrics.min.y + EPOXY_VERTICAL_INSET) - metrics.min.y;
}

function getLegTransformTargets(partConfig = {}, selectedDimensions = {}, legId = '') {
  const length = Number(selectedDimensions.length);
  const width = Number(selectedDimensions.width);

  if (legId === LEG_CUBE_ID) {
    return {
      spanX: Number.isFinite(width) ? Math.max(width - (CUBE_EDGE_SETBACK_IN * 2), 8) : null,
      spanZ: Number.isFinite(length) ? Math.max(length - (CUBE_EDGE_SETBACK_IN * 2), 8) : null,
      endSetback: 0
    };
  }

  if (legId === LEG_TRIPOD_ID) {
    return {
      spanX: Number.isFinite(width) ? Math.max(width - (TRIPOD_EDGE_SETBACK_IN * 2), width * 0.45) : null,
      spanZ: Number.isFinite(length) ? Math.max(length - (TRIPOD_EDGE_SETBACK_IN * 2), length * 0.45) : null,
      endSetback: 0
    };
  }

  return {
    spanX: getLegWidthForTable(width, { modelId: selectedDimensions.modelId }),
    spanZ: null,
    endSetback: getLegEndSetbackValue({ modelId: selectedDimensions.modelId, length, hasLegs: true })
  };
}

function computeLegTransform(partRoot, baseState, scaleMap, unitsPerInch, selectedUndersideY) {
  if (!partRoot || !baseState || !baseState.metrics) return;

  const partConfig = getPartConfig(partRoot);
  if (partConfig.preserveFrameScale) {
    const selectedDimensions = scaleMap && scaleMap.selectedDimensions ? scaleMap.selectedDimensions : {};
    const metrics = getObjectMetrics(partRoot);
    if (!metrics) return;
    if (partConfig.scaleLengthWithTabletop) {
      const tabletopLength = Number(selectedDimensions.length);
      const endSetback = Number(partConfig.endSetback);
      const maxLength = Number(partConfig.maxLength);
      const baseSpanZ = getPartSpan(baseState.metrics, 'z');
      const requestedLength = Number.isFinite(tabletopLength) && Number.isFinite(endSetback)
        ? Math.max(0, tabletopLength - (endSetback * 2))
        : null;
      const targetLength = Number.isFinite(maxLength) && maxLength > 0 && Number.isFinite(requestedLength)
        ? Math.min(requestedLength, maxLength)
        : requestedLength;
      if (Number.isFinite(targetLength) && targetLength > 0 && Number.isFinite(baseSpanZ) && baseSpanZ > 0) {
        partRoot.scale.z = baseState.scale.z * ((targetLength * unitsPerInch) / baseSpanZ);
      }
    }
    const scaledMetrics = getObjectMetrics(partRoot);
    if (!scaledMetrics) return;
    partRoot.position.x += -scaledMetrics.center.x;
    partRoot.position.y += -scaledMetrics.min.y;
    partRoot.position.z += -scaledMetrics.center.z;
    return;
  }
  const selectedDimensions = scaleMap && scaleMap.selectedDimensions
    ? { ...scaleMap.selectedDimensions, modelId: (state && state.selections && state.selections.model) || null }
    : {};
  const targets = getLegTransformTargets(partConfig, selectedDimensions, partConfig.legId);

  const baseSpanX = getPartSpan(baseState.metrics, 'x');
  const baseSpanY = getPartSpan(baseState.metrics, 'y');
  const baseSpanZ = getPartSpan(baseState.metrics, 'z');
  const basePlateMetrics = getNamedMeshMetrics(partRoot, /plate/i);
  const baseContactSpanY = basePlateMetrics
    ? Math.max(0, basePlateMetrics.max.y - baseState.metrics.min.y)
    : baseSpanY;
  const desiredLegHeight = Number.isFinite(selectedUndersideY) ? selectedUndersideY : baseSpanY;
  const scaleY = Number.isFinite(baseContactSpanY) && baseContactSpanY > 0 && Number.isFinite(desiredLegHeight)
    ? desiredLegHeight / baseContactSpanY
    : 1;
  const scaleX = Number.isFinite(baseSpanX) && baseSpanX > 0 && Number.isFinite(targets.spanX)
    ? targets.spanX * unitsPerInch / baseSpanX
    : 1;
  const scaleZ = Number.isFinite(baseSpanZ) && baseSpanZ > 0 && Number.isFinite(targets.spanZ)
    ? targets.spanZ * unitsPerInch / baseSpanZ
    : (Number.isFinite(partConfig.tubeFallbackScale) ? partConfig.tubeFallbackScale : 1);

  partRoot.scale.x = baseState.scale.x * scaleX;
  partRoot.scale.y = baseState.scale.y * scaleY;
  partRoot.scale.z = baseState.scale.z * scaleZ;

  const metrics = getObjectMetrics(partRoot);
  if (!metrics) return;

  const centerX = 0;
  let centerZ = 0;
  if (partConfig.layout === 'paired-supports') {
    const totalLength = Number.isFinite(selectedDimensions.length)
      ? selectedDimensions.length * unitsPerInch
      : null;
    const endSetback = Number.isFinite(targets.endSetback)
      ? targets.endSetback * unitsPerInch
      : 0;
    const maxOffset = Number.isFinite(totalLength)
      ? Math.max(0, (totalLength / 2) - endSetback - ((metrics.max.z - metrics.min.z) / 2))
      : Math.abs(baseState.position.z);

    if (partConfig.placement === 'front') centerZ = maxOffset;
    else if (partConfig.placement === 'back') centerZ = -maxOffset;
  }

  partRoot.position.x += centerX - metrics.center.x;
  partRoot.position.y += 0 - metrics.min.y;
  partRoot.position.z += centerZ - metrics.center.z;
}

function getUChannelTransformContext(scaleMap = {}) {
  const selections = getSelections();
  const options = selections && selections.options && typeof selections.options === 'object'
    ? selections.options
    : {};
  const selectedDimensions = scaleMap && scaleMap.selectedDimensions
    ? scaleMap.selectedDimensions
    : {};

  return {
    modelId: selections.model || null,
    designId: selections.design || null,
    legId: options.legs || null,
    waterfallCount: getWaterfallEdgeCount(state),
    visibleLegCount: getVisibleLegCount(state),
    length: Number.isFinite(Number(selectedDimensions.length)) ? Number(selectedDimensions.length) : null,
    width: Number.isFinite(Number(selectedDimensions.width)) ? Number(selectedDimensions.width) : null
  };
}

function computeUChannelTransform(partRoot, baseState, scaleMap, unitsPerInch, tabletopMetrics, selectedUndersideY) {
  if (!partRoot || !baseState || !baseState.metrics || !tabletopMetrics) return;

  const partConfig = getPartConfig(partRoot);
  const placementSpec = getUChannelPlacementSpec(getUChannelTransformContext(scaleMap));
  const baseSpanZ = getPartSpan(baseState.metrics, 'z');
  if (!placementSpec || !Number.isFinite(baseSpanZ) || baseSpanZ <= 0) {
    partRoot.visible = false;
    return;
  }

  const targetLength = placementSpec.length * unitsPerInch;
  if (!Number.isFinite(targetLength) || targetLength <= 0) {
    partRoot.visible = false;
    return;
  }

  partRoot.visible = true;
  partRoot.scale.z = baseState.scale.z * (targetLength / baseSpanZ);

  const metrics = getObjectMetrics(partRoot);
  if (!metrics) {
    partRoot.visible = false;
    return;
  }

  const channelWidth = getPartSpan(metrics, 'x');
  const sideSetback = placementSpec.sideSetback * unitsPerInch;
  if (!Number.isFinite(channelWidth) || !Number.isFinite(sideSetback)) {
    partRoot.visible = false;
    return;
  }

  const isRightSide = partConfig.placement === 'right';
  const outerEdgeX = isRightSide
    ? tabletopMetrics.max.x - sideSetback
    : tabletopMetrics.min.x + sideSetback;
  const centerX = isRightSide
    ? outerEdgeX - (channelWidth / 2)
    : outerEdgeX + (channelWidth / 2);
  const undersideY = Number.isFinite(tabletopMetrics.min.y)
    ? tabletopMetrics.min.y
    : selectedUndersideY;
  // Keep the exposed channel face visually flush with the underside without z-fighting.
  const channelBottomY = undersideY - U_CHANNEL_UNDERSIDE_RENDER_OFFSET;

  partRoot.position.x += centerX - metrics.center.x;
  partRoot.position.y += channelBottomY - metrics.min.y;
  partRoot.position.z += tabletopMetrics.center.z - metrics.center.z;
}

function computeUChannelTransforms(renderRoot, basePartStates = {}, scaleMap, unitsPerInch, tabletopMetrics, selectedUndersideY) {
  if (!renderRoot || !tabletopMetrics) return;
  renderRoot.children.forEach((partRoot) => {
    const partConfig = getPartConfig(partRoot);
    const isUChannel = partConfig.role === U_CHANNEL_ROLE || partRoot.name.startsWith('u-channel-');
    if (!isUChannel) return;
    computeUChannelTransform(partRoot, basePartStates[partRoot.name], scaleMap, unitsPerInch, tabletopMetrics, selectedUndersideY);
  });
}

function computeGlassTopTransform(renderRoot, unitsPerInch) {
  if (!renderRoot) return;

  const glassRoot = renderRoot.getObjectByName(GLASS_TOP_PART_NAME);
  if (!glassRoot) return;

  if (!hasGlassTopAddon()) {
    glassRoot.visible = false;
    return;
  }

  const tabletopRoot = renderRoot.getObjectByName('tabletop');
  const tabletopMetrics = getObjectMetrics(tabletopRoot);
  if (!tabletopRoot || !tabletopMetrics) {
    glassRoot.visible = false;
    return;
  }

  const glassMesh = glassRoot.getObjectByName(`${GLASS_TOP_PART_NAME}-mesh`);
  if (!glassMesh) {
    glassRoot.visible = false;
    return;
  }

  const tabletopWidth = getPartSpan(tabletopMetrics, 'x');
  const tabletopLength = getPartSpan(tabletopMetrics, 'z');
  const shrinkAmount = GLASS_TOP_AXIS_REDUCTION_IN * unitsPerInch;
  const thickness = GLASS_TOP_THICKNESS_IN * unitsPerInch;
  const perimeterInset = shrinkAmount / 2;

  const glassWidth = Number.isFinite(tabletopWidth) ? Math.max(tabletopWidth - shrinkAmount, thickness * 3) : null;
  const glassLength = Number.isFinite(tabletopLength) ? Math.max(tabletopLength - shrinkAmount, thickness * 3) : null;
  if (!Number.isFinite(glassWidth) || !Number.isFinite(glassLength) || !Number.isFinite(thickness)) {
    glassRoot.visible = false;
    return;
  }

  const liveEdgeGlassGeometry = hasSelectedAddon(LIVE_EDGE_ADDON_ID)
    ? createLiveEdgeGlassGeometry(tabletopRoot, tabletopMetrics, thickness, perimeterInset, unitsPerInch)
    : null;

  glassRoot.visible = true;
  glassRoot.scale.set(1, 1, 1);
  glassMesh.scale.set(1, 1, 1);
  glassMesh.position.set(0, 0, 0);

  if (liveEdgeGlassGeometry) {
    replaceGlassMeshGeometry(glassMesh, liveEdgeGlassGeometry, 'live-edge');
  } else {
    ensureGlassBoxGeometry(glassMesh);
    glassRoot.scale.set(glassWidth, thickness, glassLength);
  }

  glassRoot.position.set(
    tabletopMetrics.center.x,
    tabletopMetrics.max.y + (thickness / 2) + GLASS_TOP_SURFACE_GAP,
    tabletopMetrics.center.z
  );
}

function clearGeneratedPart(root) {
  if (!root) return;
  root.children.forEach((child) => disposeObject3D(child));
  root.clear();
}

function cloneWaterfallMaterial(material) {
  const clonedMaterial = cloneReusableMaterial(material);
  if (!clonedMaterial || typeof clonedMaterial !== 'object') return null;
  if ('shadowSide' in clonedMaterial) clonedMaterial.shadowSide = THREE.FrontSide;
  clonedMaterial.needsUpdate = true;
  return clonedMaterial;
}

function cloneWaterfallMaterials(material) {
  if (Array.isArray(material)) return material.map((entry) => cloneWaterfallMaterial(entry));
  return cloneWaterfallMaterial(material);
}

function cloneVector3AttributeValues(attribute) {
  if (!attribute || !Number.isFinite(attribute.count)) return null;

  const values = new Float32Array(attribute.count * 3);
  for (let index = 0; index < attribute.count; index += 1) {
    const offset = index * 3;
    values[offset] = attribute.getX(index);
    values[offset + 1] = attribute.getY(index);
    values[offset + 2] = attribute.getZ(index);
  }
  return values;
}

function restoreVector3AttributeValues(attribute, values) {
  if (!attribute || !values || values.length !== attribute.count * 3) return false;

  for (let index = 0; index < attribute.count; index += 1) {
    const offset = index * 3;
    attribute.setXYZ(index, values[offset], values[offset + 1], values[offset + 2]);
  }
  attribute.needsUpdate = true;
  return true;
}

function getWaterfallMiterGeometryState(mesh) {
  const geometry = mesh && mesh.geometry;
  const positionAttribute = geometry && geometry.getAttribute('position');
  if (!geometry || !positionAttribute) return null;

  const normalAttribute = geometry.getAttribute('normal');
  const expectedPositionLength = positionAttribute.count * 3;
  const expectedNormalLength = normalAttribute ? normalAttribute.count * 3 : 0;
  const userData = mesh.userData || (mesh.userData = {});
  const currentState = userData.waterfallMiterBaseState || {};
  const shouldCapturePositions = !currentState.positions || currentState.positions.length !== expectedPositionLength;
  const shouldCaptureNormals = normalAttribute
    && (!currentState.normals || currentState.normals.length !== expectedNormalLength);

  if (shouldCapturePositions || shouldCaptureNormals || (!normalAttribute && currentState.normals)) {
    userData.waterfallMiterBaseState = {
      positions: shouldCapturePositions
        ? cloneVector3AttributeValues(positionAttribute)
        : currentState.positions,
      normals: normalAttribute
        ? (shouldCaptureNormals ? cloneVector3AttributeValues(normalAttribute) : currentState.normals)
        : null
    };
  }

  return userData.waterfallMiterBaseState;
}

function refreshGeometryBounds(geometry) {
  if (!geometry) return;
  if (typeof geometry.computeBoundingBox === 'function') geometry.computeBoundingBox();
  if (typeof geometry.computeBoundingSphere === 'function') geometry.computeBoundingSphere();
}

function resetMeshWaterfallMiterGeometry(mesh) {
  const geometry = mesh && mesh.geometry;
  const state = mesh && mesh.userData ? mesh.userData.waterfallMiterBaseState : null;
  if (!geometry || !state || !state.positions) return false;

  const positionAttribute = geometry.getAttribute('position');
  if (!restoreVector3AttributeValues(positionAttribute, state.positions)) return false;

  const normalAttribute = geometry.getAttribute('normal');
  if (state.normals && normalAttribute) restoreVector3AttributeValues(normalAttribute, state.normals);
  else if (typeof geometry.computeVertexNormals === 'function') geometry.computeVertexNormals();

  refreshGeometryBounds(geometry);
  return true;
}

function resetWaterfallMiterGeometry(root) {
  if (!root) return;
  root.traverse((child) => {
    if (!child || !child.isMesh) return;
    resetMeshWaterfallMiterGeometry(child);
  });
}

function applyWaterfallMiterGeometry(root, referenceMetrics, placements, depth) {
  if (!root || !referenceMetrics || !Array.isArray(placements) || !placements.length) return;

  const referenceThickness = Math.max(getPartSpan(referenceMetrics, 'y') || depth, WATERFALL_MIN_SOURCE_SPAN);
  if (!Number.isFinite(depth) || depth <= 0 || !Number.isFinite(referenceThickness) || referenceThickness <= 0) return;

  const hasFrontMiter = placements.includes('front');
  const hasBackMiter = placements.includes('back');
  if (!hasFrontMiter && !hasBackMiter) return;

  root.updateWorldMatrix(true, true);
  const localPoint = new THREE.Vector3();
  const worldPoint = new THREE.Vector3();
  const worldToLocal = new THREE.Matrix4();

  root.traverse((child) => {
    if (!child || !child.isMesh || !child.geometry) return;

    const geometryState = getWaterfallMiterGeometryState(child);
    const positionAttribute = child.geometry.getAttribute('position');
    if (!geometryState || !positionAttribute) return;

    resetMeshWaterfallMiterGeometry(child);
    worldToLocal.copy(child.matrixWorld).invert();

    let changed = false;
    for (let index = 0; index < positionAttribute.count; index += 1) {
      localPoint.fromBufferAttribute(positionAttribute, index);
      worldPoint.copy(localPoint).applyMatrix4(child.matrixWorld);
      let vertexChanged = false;

      const yProgress = THREE.MathUtils.clamp(
        (worldPoint.y - referenceMetrics.min.y) / referenceThickness,
        0,
        1
      );

      if (hasFrontMiter) {
        const frontLimitZ = referenceMetrics.max.z - depth + (yProgress * depth);
        if (worldPoint.z > frontLimitZ + WATERFALL_MITER_EPSILON) {
          worldPoint.z = frontLimitZ;
          vertexChanged = true;
        }
      }

      if (hasBackMiter) {
        const backLimitZ = referenceMetrics.min.z + depth - (yProgress * depth);
        if (worldPoint.z < backLimitZ - WATERFALL_MITER_EPSILON) {
          worldPoint.z = backLimitZ;
          vertexChanged = true;
        }
      }

      if (vertexChanged) {
        localPoint.copy(worldPoint).applyMatrix4(worldToLocal);
        positionAttribute.setXYZ(index, localPoint.x, localPoint.y, localPoint.z);
        changed = true;
      }
    }

    if (!changed) return;
    positionAttribute.needsUpdate = true;
    if (typeof child.geometry.computeVertexNormals === 'function') child.geometry.computeVertexNormals();
    refreshGeometryBounds(child.geometry);
  });
}

function getFallbackWaterfallUv(point, sourceMetrics, placement) {
  const sourceWidth = Math.max(getPartSpan(sourceMetrics, 'x') || 1, WATERFALL_MIN_SOURCE_SPAN);
  const sourceLength = Math.max(getPartSpan(sourceMetrics, 'z') || 1, WATERFALL_MIN_SOURCE_SPAN);
  const u = (point.x - sourceMetrics.min.x) / sourceWidth;
  const v = placement === 'front'
    ? (sourceMetrics.max.z - point.z) / sourceLength
    : (point.z - sourceMetrics.min.z) / sourceLength;
  return [u, v];
}

function createWaterfallMapContext({
  placement,
  sourceMetrics,
  tabletopMetrics,
  depth,
  floorY
}) {
  const referenceMetrics = sourceMetrics;
  const sourceLength = Math.max(getPartSpan(referenceMetrics, 'z') || 0, WATERFALL_MIN_SOURCE_SPAN);
  const sourceThickness = Math.max(getPartSpan(referenceMetrics, 'y') || depth, WATERFALL_MIN_SOURCE_SPAN);
  const isFront = placement === 'front';
  const outerZ = isFront
    ? tabletopMetrics.max.z
    : tabletopMetrics.min.z;

  return {
    mapPoint(point) {
      const lengthProgress = isFront
        ? (referenceMetrics.max.z - point.z) / sourceLength
        : (point.z - referenceMetrics.min.z) / sourceLength;
      const clampedLengthProgress = THREE.MathUtils.clamp(lengthProgress, 0, 1);
      const thicknessProgress = THREE.MathUtils.clamp(
        (referenceMetrics.max.y - point.y) / sourceThickness,
        0,
        1
      );
      const miterTopY = tabletopMetrics.max.y - (thicknessProgress * depth);
      const targetPoint = new THREE.Vector3(point.x, 0, 0);
      targetPoint.y = floorY + ((miterTopY - floorY) * (1 - clampedLengthProgress));
      targetPoint.z = isFront
        ? outerZ - (thicknessProgress * depth)
        : outerZ + (thicknessProgress * depth);
      return targetPoint;
    }
  };
}

function cloneWaterfallGeometryAttributes(sourceGeometry, targetGeometry, fallbackUvValues) {
  const uvAttribute = sourceGeometry.getAttribute('uv');
  const uv2Attribute = sourceGeometry.getAttribute('uv2');
  const colorAttribute = sourceGeometry.getAttribute('color');

  if (uvAttribute) targetGeometry.setAttribute('uv', uvAttribute.clone());
  else targetGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(fallbackUvValues, 2));
  if (uv2Attribute) targetGeometry.setAttribute('uv2', uv2Attribute.clone());
  if (colorAttribute) targetGeometry.setAttribute('color', colorAttribute.clone());

  if (sourceGeometry.index) targetGeometry.setIndex(sourceGeometry.index.clone());
  if (Array.isArray(sourceGeometry.groups) && sourceGeometry.groups.length) {
    sourceGeometry.groups.forEach((group) => {
      targetGeometry.addGroup(group.start, group.count, group.materialIndex);
    });
  }
  if (sourceGeometry.drawRange) {
    targetGeometry.setDrawRange(sourceGeometry.drawRange.start, sourceGeometry.drawRange.count);
  }
}

function createWaterfallMeshClone({
  sourceMesh,
  sourceMetrics,
  tabletopMetrics,
  placement,
  depth,
  floorY,
  materialRole,
  meshIndex
}) {
  const sourceGeometry = sourceMesh && sourceMesh.geometry;
  const sourcePosition = sourceGeometry && sourceGeometry.getAttribute('position');
  if (!sourceMesh || !sourceGeometry || !sourcePosition) return null;

  const sourceMaterial = cloneWaterfallMaterials(sourceMesh.material);
  if (!sourceMaterial || (Array.isArray(sourceMaterial) && !sourceMaterial.some(Boolean))) return null;

  sourceMesh.updateWorldMatrix(true, false);
  const sourceToWorld = sourceMesh.matrixWorld;
  const mapContext = createWaterfallMapContext({
    placement,
    sourceMetrics,
    tabletopMetrics,
    depth,
    floorY
  });
  const positions = [];
  const fallbackUvValues = [];
  const point = new THREE.Vector3();
  const mappedPoint = new THREE.Vector3();

  for (let index = 0; index < sourcePosition.count; index += 1) {
    point.fromBufferAttribute(sourcePosition, index).applyMatrix4(sourceToWorld);
    mappedPoint.copy(point);

    const targetPoint = mapContext.mapPoint(mappedPoint);
    positions.push(targetPoint.x, targetPoint.y, targetPoint.z);

    const fallbackUv = getFallbackWaterfallUv(point, sourceMetrics, placement);
    fallbackUvValues.push(fallbackUv[0], fallbackUv[1]);
  }

  const targetGeometry = new THREE.BufferGeometry();
  targetGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cloneWaterfallGeometryAttributes(sourceGeometry, targetGeometry, fallbackUvValues);
  targetGeometry.computeVertexNormals();
  targetGeometry.computeBoundingBox();
  targetGeometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(targetGeometry, sourceMaterial);
  mesh.name = `${WATERFALL_PART_NAME}-${placement}-${materialRole}-${meshIndex + 1}`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = materialRole === 'resin' ? 0 : 4;
  return mesh;
}

function createInsetAxisRange(min, max, inset = 0) {
  const span = max - min;
  if (!Number.isFinite(span) || span <= WATERFALL_MIN_SOURCE_SPAN) return null;

  const safeInset = Math.min(Math.max(Number(inset) || 0, 0), span * 0.45);
  const insetMin = min + safeInset;
  const insetMax = max - safeInset;
  const insetSpan = insetMax - insetMin;

  if (!Number.isFinite(insetSpan) || insetSpan <= WATERFALL_MIN_SOURCE_SPAN) return null;
  return {
    min: insetMin,
    max: insetMax,
    center: (insetMin + insetMax) / 2,
    span: insetSpan
  };
}

function getRangeProgress(value, range) {
  if (!range || !Number.isFinite(range.span) || range.span <= WATERFALL_MIN_SOURCE_SPAN) return 0;
  return THREE.MathUtils.clamp((value - range.min) / range.span, 0, 1);
}

function applyWaterfallResinMiterTop(geometry, {
  isFront,
  outerZ,
  depth,
  tabletopMetrics,
  yRange
}) {
  const positionAttribute = geometry && geometry.getAttribute('position');
  if (!positionAttribute || !tabletopMetrics || !yRange || !Number.isFinite(depth) || depth <= 0) return;

  const tabletopThickness = Math.max(getPartSpan(tabletopMetrics, 'y') || depth, WATERFALL_MIN_SOURCE_SPAN);
  const topVertexThreshold = yRange.center;

  for (let index = 0; index < positionAttribute.count; index += 1) {
    const currentY = positionAttribute.getY(index);
    if (currentY < topVertexThreshold) continue;

    const vertexZ = positionAttribute.getZ(index);
    const distanceFromOuter = isFront ? outerZ - vertexZ : vertexZ - outerZ;
    const miterProgress = THREE.MathUtils.clamp(distanceFromOuter / depth, 0, 1);
    const miterY = tabletopMetrics.max.y - (miterProgress * tabletopThickness) - WATERFALL_RESIN_MITER_RELIEF;
    positionAttribute.setY(index, THREE.MathUtils.clamp(miterY, yRange.min + WATERFALL_MIN_SOURCE_SPAN, yRange.max));
  }

  positionAttribute.needsUpdate = true;
}

function applyWaterfallResinBoxUvs(geometry, {
  isFront,
  outerZ,
  depth,
  tabletopMetrics,
  xRange,
  yRange
}) {
  const positionAttribute = geometry && geometry.getAttribute('position');
  const normalAttribute = geometry && geometry.getAttribute('normal');
  if (!positionAttribute || !tabletopMetrics || !xRange || !yRange || !Number.isFinite(depth) || depth <= 0) return;

  if (!geometry.getAttribute('uv') || geometry.getAttribute('uv').count !== positionAttribute.count) {
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(positionAttribute.count * 2, 2));
  }

  const uvAttribute = geometry.getAttribute('uv');
  const tabletopThickness = Math.max(getPartSpan(tabletopMetrics, 'y') || depth, WATERFALL_MIN_SOURCE_SPAN);

  for (let index = 0; index < positionAttribute.count; index += 1) {
    const vertexX = positionAttribute.getX(index);
    const vertexY = positionAttribute.getY(index);
    const vertexZ = positionAttribute.getZ(index);
    const distanceFromOuter = isFront ? outerZ - vertexZ : vertexZ - outerZ;
    const depthProgress = THREE.MathUtils.clamp(distanceFromOuter / depth, 0, 1);
    const miterTopY = tabletopMetrics.max.y - (depthProgress * tabletopThickness) - WATERFALL_RESIN_MITER_RELIEF;
    const verticalSpan = Math.max(miterTopY - yRange.min, WATERFALL_MIN_SOURCE_SPAN);
    const verticalProgress = THREE.MathUtils.clamp((vertexY - yRange.min) / verticalSpan, 0, 1);
    const xProgress = getRangeProgress(vertexX, xRange);

    const normalY = normalAttribute ? Math.abs(normalAttribute.getY(index)) : 0;
    const normalX = normalAttribute ? Math.abs(normalAttribute.getX(index)) : 0;
    const u = normalX > 0.5 ? depthProgress : xProgress;
    // Mirror from the tabletop edge down the waterfall face instead of using BoxGeometry's default face UVs.
    const v = normalY > 0.5 ? depthProgress : 1 - verticalProgress;

    uvAttribute.setXY(index, u, v);
  }

  uvAttribute.needsUpdate = true;
}

function createWaterfallResinBoxMesh({
  sourceRoot,
  epoxyMetrics,
  tabletopMetrics,
  placement,
  depth,
  floorY,
  meshIndex
}) {
  if (!sourceRoot || !epoxyMetrics || !tabletopMetrics || !Number.isFinite(depth) || depth <= 0) return null;

  const sourceMaterial = getFirstMeshMaterial(sourceRoot);
  const material = cloneWaterfallMaterial(sourceMaterial);
  if (!material) return null;

  const xRange = createInsetAxisRange(
    Math.max(epoxyMetrics.min.x, tabletopMetrics.min.x),
    Math.min(epoxyMetrics.max.x, tabletopMetrics.max.x),
    WATERFALL_RESIN_BOX_INSET
  );
  const yRange = createInsetAxisRange(floorY, tabletopMetrics.max.y, WATERFALL_RESIN_BOX_INSET);
  const isFront = placement === 'front';
  const outerZ = isFront ? tabletopMetrics.max.z : tabletopMetrics.min.z;
  const resinDepth = Math.max(depth * WATERFALL_RESIN_BOX_DEPTH_SCALE, WATERFALL_MIN_SOURCE_SPAN);
  const zRange = createInsetAxisRange(
    isFront ? outerZ - resinDepth : outerZ,
    isFront ? outerZ : outerZ + resinDepth,
    WATERFALL_RESIN_BOX_INSET
  );

  if (!xRange || !yRange || !zRange) return null;

  const geometry = new THREE.BoxGeometry(xRange.span, yRange.span, zRange.span);
  geometry.translate(xRange.center, yRange.center, zRange.center);
  applyWaterfallResinMiterTop(geometry, {
    isFront,
    outerZ,
    depth,
    tabletopMetrics,
    yRange
  });
  geometry.computeVertexNormals();
  applyWaterfallResinBoxUvs(geometry, {
    isFront,
    outerZ,
    depth,
    tabletopMetrics,
    xRange,
    yRange
  });
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = `${WATERFALL_PART_NAME}-${placement}-resin-box-${meshIndex + 1}`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  // Keep transparent waterfall resin in normal sorting so it does not draw over nearer tabletop resin.
  mesh.renderOrder = 0;
  return mesh;
}

function getWaterfallPlacementNames(config = {}) {
  const waterfallCount = getWaterfallEdgeCount(state);
  if (waterfallCount <= 0) return [];
  if (waterfallCount >= 2) return ['front', 'back'];

  const cameraSettings = getCameraSettings(config);
  return Number(cameraSettings.offset[2]) < 0 ? ['back'] : ['front'];
}

function addWaterfallSourceClones({
  sourceRoot,
  sourceMetrics,
  waterfallRoot,
  tabletopMetrics,
  placements,
  depth,
  floorY,
  materialRole
}) {
  if (!sourceRoot || !sourceMetrics || !waterfallRoot) return;

  placements.forEach((placement) => {
    let meshIndex = 0;
    sourceRoot.traverse((child) => {
      if (!child || !child.isMesh) return;
      const clone = createWaterfallMeshClone({
        sourceMesh: child,
        sourceMetrics,
        tabletopMetrics,
        placement,
        depth,
        floorY,
        materialRole,
        meshIndex
      });
      meshIndex += 1;
      if (clone) waterfallRoot.add(clone);
    });
  });
}

function addWaterfallResinBoxClones({
  sourceRoot,
  epoxyMetrics,
  waterfallRoot,
  tabletopMetrics,
  placements,
  depth,
  floorY
}) {
  if (!sourceRoot || !epoxyMetrics || !waterfallRoot || !tabletopMetrics || !Array.isArray(placements)) return;

  placements.forEach((placement, meshIndex) => {
    const resinBox = createWaterfallResinBoxMesh({
      sourceRoot,
      epoxyMetrics,
      tabletopMetrics,
      placement,
      depth,
      floorY,
      meshIndex
    });
    if (resinBox) waterfallRoot.add(resinBox);
  });
}

function computeWaterfallTransform(renderRoot, config = {}, unitsPerInch, tabletopMetrics, epoxyMetrics) {
  if (!renderRoot) return;

  const waterfallRoot = renderRoot.getObjectByName(WATERFALL_PART_NAME);
  if (!waterfallRoot) return;

  clearGeneratedPart(waterfallRoot);

  const placements = getWaterfallPlacementNames(config);
  const floorY = 0;
  const tabletopThickness = tabletopMetrics ? getPartSpan(tabletopMetrics, 'y') : null;
  const fallbackDepth = WATERFALL_DEPTH_IN * unitsPerInch;
  const depth = Number.isFinite(tabletopThickness) && tabletopThickness > 0
    ? tabletopThickness
    : fallbackDepth;
  const height = tabletopMetrics ? tabletopMetrics.max.y - floorY : null;
  const width = tabletopMetrics ? getPartSpan(tabletopMetrics, 'x') : null;
  const tabletopRoot = renderRoot.getObjectByName('tabletop');
  const epoxyRoot = renderRoot.getObjectByName(EPOXY_PREVIEW_PART_NAME);

  resetWaterfallMiterGeometry(tabletopRoot);
  resetWaterfallMiterGeometry(epoxyRoot);

  if (
    !placements.length
    || !tabletopMetrics
    || !Number.isFinite(width)
    || !Number.isFinite(height)
    || !Number.isFinite(depth)
    || width <= 0
    || height <= 0
    || depth <= 0
  ) {
    waterfallRoot.visible = false;
    return;
  }

  if (!tabletopRoot) {
    waterfallRoot.visible = false;
    return;
  }

  renderRoot.updateWorldMatrix(true, true);

  addWaterfallSourceClones({
    sourceRoot: tabletopRoot,
    sourceMetrics: tabletopMetrics,
    waterfallRoot,
    tabletopMetrics,
    placements,
    depth,
    floorY,
    materialRole: 'wood'
  });
  addWaterfallResinBoxClones({
    sourceRoot: epoxyRoot,
    waterfallRoot,
    tabletopMetrics,
    epoxyMetrics,
    placements,
    depth,
    floorY
  });

  applyWaterfallMiterGeometry(tabletopRoot, tabletopMetrics, placements, depth);
  applyWaterfallMiterGeometry(epoxyRoot, tabletopMetrics, placements, depth);
  waterfallRoot.visible = waterfallRoot.children.length > 0;
}

function getFirstMeshMaterial(root) {
  if (!root) return null;
  let material = null;
  root.traverse((child) => {
    if (material || !child.isMesh || !child.material) return;
    material = Array.isArray(child.material) ? child.material.find(Boolean) : child.material;
  });
  return material || null;
}

function rotateLowerShelfTexture(texture) {
  if (!texture) return texture;
  texture.center.set(0.5, 0.5);
  texture.rotation = Math.PI / 2;
  texture.needsUpdate = true;
  return texture;
}

function rotateLowerShelfMaterialTextures(material) {
  if (!material) return;
  ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach((key) => {
    if (material[key]) rotateLowerShelfTexture(material[key]);
  });
  material.needsUpdate = true;
}

function computeLowerShelfTransform(renderRoot, scaleMap, unitsPerInch, tabletopRoot = null) {
  if (!renderRoot) return;
  const lowerShelfRoot = renderRoot.getObjectByName(LOWER_SHELF_PART_NAME);
  if (!lowerShelfRoot) return;

  const selections = getSelections();
  const options = selections && selections.options && typeof selections.options === 'object'
    ? selections.options
    : {};
  const modelId = selections.model || null;
  const legId = options.legs || null;
  const shelfDimensions = getLowerShelfDimensions({
    modelId,
    legId,
    tubeId: options['tube-size'] || null,
    length: scaleMap && scaleMap.selectedDimensions ? Number(scaleMap.selectedDimensions.length) : NaN,
    width: scaleMap && scaleMap.selectedDimensions ? Number(scaleMap.selectedDimensions.width) : NaN,
    height: scaleMap && scaleMap.selectedDimensions ? Number(scaleMap.selectedDimensions.height) : NaN
  });

  if (!hasSelectedAddon(LOWER_SHELF_ADDON_ID) || !shelfDimensions) {
    lowerShelfRoot.visible = false;
    return;
  }

  const shelfMesh = lowerShelfRoot.getObjectByName(`${LOWER_SHELF_PART_NAME}-mesh`);
  const shelfWidth = shelfDimensions.width * unitsPerInch;
  const shelfLength = shelfDimensions.length * unitsPerInch;
  const shelfThickness = shelfDimensions.thickness * unitsPerInch;
  const shelfCenterY = (shelfDimensions.topHeightFromFloor * unitsPerInch) - (shelfThickness / 2);
  if (!shelfMesh || !Number.isFinite(shelfWidth) || !Number.isFinite(shelfLength) || !Number.isFinite(shelfThickness)) {
    lowerShelfRoot.visible = false;
    return;
  }

  lowerShelfRoot.visible = true;
  lowerShelfRoot.position.set(0, shelfCenterY, 0);
  lowerShelfRoot.scale.set(shelfWidth, shelfThickness, shelfLength);
}

function applyConfiguredPartTransforms(renderRoot, config = {}) {
  if (!renderRoot) return null;
  if (!renderRoot.userData.basePartStates) captureRenderRootBaseState(renderRoot);
  resetWaterfallMiterGeometry(renderRoot);

  const basePartStates = renderRoot.userData.basePartStates || {};
  const rules = getDimensionRules(config);
  const scaleMap = getDimensionScaleMap(config);
  const selectedHeight = scaleMap && scaleMap.selectedDimensions
    ? Number(scaleMap.selectedDimensions.height)
    : NaN;
  const sourceHeight = rules && rules.sourceDimensions ? Number(rules.sourceDimensions.height) : NaN;
  const unitsPerInch = Number.isFinite(Number(rules.unitsPerInch)) ? Number(rules.unitsPerInch) : 0.0254;
  const heightDeltaUnits = Number.isFinite(selectedHeight) && Number.isFinite(sourceHeight)
    ? (selectedHeight - sourceHeight) * unitsPerInch
    : 0;
  const tabletopBaseState = basePartStates.tabletop && basePartStates.tabletop.metrics
    ? basePartStates.tabletop
    : null;
  const selectedUndersideY = tabletopBaseState
    ? tabletopBaseState.metrics.min.y + heightDeltaUnits
    : null;
  let tabletopMetrics = null;
  let epoxyMetrics = null;
  let tabletopRoot = null;
  edgeProfileDebugStats = [];

  Object.entries(basePartStates).forEach(([partName, baseState]) => {
    const partRoot = renderRoot.getObjectByName(partName);
    if (!partRoot || !baseState) return;

    partRoot.position.copy(baseState.position);
    partRoot.scale.copy(baseState.scale);
    partRoot.visible = true;

    const partConfig = getPartConfig(partRoot);
    const role = partConfig.role || '';

    if (role === 'waterfall' || partName === WATERFALL_PART_NAME) return;

    if (partName === EPOXY_PREVIEW_PART_NAME && tabletopMetrics) {
      computeEpoxyTransform(partRoot, baseState, scaleMap, tabletopMetrics, tabletopRoot, unitsPerInch);
      epoxyMetrics = getObjectMetrics(partRoot);
      return;
    }

    if (role === 'tabletop' || partName === 'tabletop') {
      computeTabletopTransform(partRoot, baseState, scaleMap, selectedUndersideY, unitsPerInch);
      if (partName === 'tabletop') {
        tabletopRoot = partRoot;
        tabletopMetrics = getObjectMetrics(partRoot);
      }
      return;
    }

    if (role === 'leg' || partName.startsWith('leg-')) {
      computeLegTransform(partRoot, baseState, scaleMap, unitsPerInch, selectedUndersideY);
      return;
    }

    if (role === U_CHANNEL_ROLE || partName.startsWith('u-channel-')) return;

    const metrics = getObjectMetrics(partRoot);
    if (!metrics || !baseState.metrics) return;
    partRoot.position.x += baseState.metrics.center.x - metrics.center.x;
    partRoot.position.z += baseState.metrics.center.z - metrics.center.z;
  });

  computeUChannelTransforms(renderRoot, basePartStates, scaleMap, unitsPerInch, tabletopMetrics, selectedUndersideY);
  computeGlassTopTransform(renderRoot, unitsPerInch);
  computeLowerShelfTransform(renderRoot, scaleMap, unitsPerInch, tabletopRoot);
  computeWaterfallTransform(renderRoot, config, unitsPerInch, tabletopMetrics, epoxyMetrics);
  setActiveResinPreviewMaterialsFromRoot(renderRoot);
  updateResinPreviewMaterialsForView();

  applyLegVisibility(renderRoot);
  return scaleMap;
}

function getScaleVector(scaleValue) {
  if (Array.isArray(scaleValue) && scaleValue.length === 3) {
    return new THREE.Vector3(
      Number(scaleValue[0]) || 1,
      Number(scaleValue[1]) || 1,
      Number(scaleValue[2]) || 1
    );
  }
  if (Number.isFinite(Number(scaleValue))) {
    const uniform = Number(scaleValue) || 1;
    return new THREE.Vector3(uniform, uniform, uniform);
  }
  return new THREE.Vector3(1, 1, 1);
}

function getVectorTriplet(value, fallback = 0) {
  if (Array.isArray(value) && value.length === 3) {
    return value.map((entry) => Number(entry) || 0);
  }
  return [fallback, fallback, fallback];
}

function resolvePartConfig(partConfig = {}) {
  const defaultAssetPath = typeof partConfig.assetPath === 'string' ? partConfig.assetPath.trim() : '';
  const selectedAddons = getSelectedAddons();
  if (
    selectedAddons.includes('addon-angled-corners')
    && selectedAddons.includes(CHAMFERED_EDGE_ADDON_ID)
  ) {
    return {
      ...partConfig,
      assetPath: defaultAssetPath
    };
  }
  const addonAssetPaths = partConfig.addonAssetPaths && typeof partConfig.addonAssetPaths === 'object'
    ? partConfig.addonAssetPaths
    : null;
  if (!addonAssetPaths) return { ...partConfig, assetPath: defaultAssetPath };

  const selectedAddonOverride = selectedAddons.find((addonId) => (
    typeof addonId === 'string'
    && addonAssetPaths[addonId]
    && (
      (typeof addonAssetPaths[addonId] === 'string' && addonAssetPaths[addonId].trim())
      || (
        typeof addonAssetPaths[addonId] === 'object'
        && typeof addonAssetPaths[addonId].assetPath === 'string'
        && addonAssetPaths[addonId].assetPath.trim()
      )
    )
  ));

  if (!selectedAddonOverride) return { ...partConfig, assetPath: defaultAssetPath };

  const selectedOverrideValue = addonAssetPaths[selectedAddonOverride];
  if (typeof selectedOverrideValue === 'string') {
    return {
      ...partConfig,
      assetPath: selectedOverrideValue.trim()
    };
  }

  if (selectedOverrideValue && typeof selectedOverrideValue === 'object') {
    const overrideAssetPath = typeof selectedOverrideValue.assetPath === 'string'
      ? selectedOverrideValue.assetPath.trim()
      : defaultAssetPath;
    return {
      ...partConfig,
      ...selectedOverrideValue,
      assetPath: overrideAssetPath
    };
  }

  return { ...partConfig, assetPath: defaultAssetPath };
}

function resolvePartAssetPath(partConfig = {}) {
  return resolvePartConfig(partConfig).assetPath || '';
}

function normalizeRenderablePart(partConfig = {}, index = 0) {
  const resolvedPartConfig = resolvePartConfig(partConfig);
  const assetPath = resolvedPartConfig.assetPath || '';
  return {
    name: typeof resolvedPartConfig.name === 'string' && resolvedPartConfig.name.trim()
      ? resolvedPartConfig.name.trim()
      : `part-${index + 1}`,
    role: typeof resolvedPartConfig.role === 'string' && resolvedPartConfig.role.trim()
      ? resolvedPartConfig.role.trim()
      : '',
    placement: typeof resolvedPartConfig.placement === 'string' && resolvedPartConfig.placement.trim()
      ? resolvedPartConfig.placement.trim()
      : '',
    layout: typeof resolvedPartConfig.layout === 'string' && resolvedPartConfig.layout.trim()
      ? resolvedPartConfig.layout.trim()
      : '',
    legId: typeof resolvedPartConfig.legId === 'string' && resolvedPartConfig.legId.trim()
      ? resolvedPartConfig.legId.trim()
      : '',
    preserveFrameScale: resolvedPartConfig.preserveFrameScale === true,
    scaleLengthWithTabletop: resolvedPartConfig.scaleLengthWithTabletop === true,
    endSetback: Number.isFinite(Number(resolvedPartConfig.endSetback))
      ? Number(resolvedPartConfig.endSetback)
      : null,
    maxLength: Number.isFinite(Number(resolvedPartConfig.maxLength))
      ? Number(resolvedPartConfig.maxLength)
      : null,
    preserveMaterial: resolvedPartConfig.preserveMaterial === true,
    fitToSelectedDimensions: resolvedPartConfig.fitToSelectedDimensions === true,
    textureRotation: typeof resolvedPartConfig.textureRotation === 'number' ? resolvedPartConfig.textureRotation : null,
    tubeFallbackScale: Number.isFinite(Number(resolvedPartConfig.tubeFallbackScale))
      ? Number(resolvedPartConfig.tubeFallbackScale)
      : 1,
    assetPath,
    materialSourceAssetPath: typeof resolvedPartConfig.materialSourceAssetPath === 'string'
      ? resolvedPartConfig.materialSourceAssetPath.trim()
      : '',
    scale: Array.isArray(resolvedPartConfig.scale) && resolvedPartConfig.scale.length === 3
      ? resolvedPartConfig.scale.map((entry) => Number(entry) || 1)
      : (Number.isFinite(Number(resolvedPartConfig.scale)) ? Number(resolvedPartConfig.scale) || 1 : 1),
    surfaceInsetScale: Array.isArray(resolvedPartConfig.surfaceInsetScale) && resolvedPartConfig.surfaceInsetScale.length === 3
      ? resolvedPartConfig.surfaceInsetScale.map((entry) => Number(entry) || 1)
      : null,
    surfaceInsetOffset: Array.isArray(resolvedPartConfig.surfaceInsetOffset) && resolvedPartConfig.surfaceInsetOffset.length === 3
      ? resolvedPartConfig.surfaceInsetOffset.map((entry) => Number(entry) || 0)
      : DEFAULT_SURFACE_INSET_OFFSET,
    rotation: getVectorTriplet(resolvedPartConfig.rotation),
    positionOffset: getVectorTriplet(resolvedPartConfig.positionOffset),
    receiveModelShadows: resolvedPartConfig.receiveModelShadows === true
  };
}

function createGlassTopPart() {
  const glassRoot = new THREE.Group();
  glassRoot.name = GLASS_TOP_PART_NAME;
  glassRoot.userData.partConfig = {
    role: 'glass'
  };

  const glassGeometry = new THREE.BoxGeometry(1, 1, 1);
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xe7f5ff,
    metalness: 0,
    roughness: 0.08,
    transmission: 0,
    transparent: true,
    opacity: 0.2,
    envMapIntensity: 0.96,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    side: THREE.FrontSide
  });
  // Use a thin-tint overlay so the glass reads clearly without swallowing the epoxy preview beneath it.
  glassMaterial.depthWrite = false;
  glassMaterial.premultipliedAlpha = true;

  const glassMesh = new THREE.Mesh(glassGeometry, glassMaterial);
  glassMesh.name = `${GLASS_TOP_PART_NAME}-mesh`;
  glassMesh.userData.geometryMode = 'box';
  glassMesh.castShadow = false;
  glassMesh.receiveShadow = false;
  glassMesh.renderOrder = 12;
  glassRoot.add(glassMesh);
  glassRoot.visible = false;
  return glassRoot;
}

function createWaterfallPart() {
  const waterfallRoot = new THREE.Group();
  waterfallRoot.name = WATERFALL_PART_NAME;
  waterfallRoot.userData.partConfig = {
    role: 'waterfall'
  };
  waterfallRoot.visible = false;
  return waterfallRoot;
}

function createLowerShelfPart() {
  const shelfRoot = new THREE.Group();
  shelfRoot.name = LOWER_SHELF_PART_NAME;
  shelfRoot.userData.partConfig = {
    role: 'lower-shelf'
  };

  const shelfMaterial = new THREE.MeshStandardMaterial({
    color: 0x7a5334,
    roughness: 0.5,
    metalness: 0.02
  });
  shelfMaterial.userData = { lowerShelfMaterial: true };

  const shelfMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), shelfMaterial);
  shelfMesh.name = `${LOWER_SHELF_PART_NAME}-mesh`;
  shelfMesh.castShadow = true;
  shelfMesh.receiveShadow = true;
  shelfMesh.frustumCulled = false;
  shelfRoot.add(shelfMesh);
  shelfRoot.visible = false;
  return shelfRoot;
}

function applySurfaceInsetTransform(assetRoot, partConfig = {}) {
  if (!assetRoot || !partConfig.surfaceInsetScale) return;

  // Keep epoxy marginally inside the wood shell by design so the viewer avoids z-fighting.
  assetRoot.scale.multiply(getScaleVector(partConfig.surfaceInsetScale));
}

function getRenderableParts(config = {}) {
  const candidateParts = Array.isArray(config.parts) && config.parts.length
    ? config.parts
    : [config];

  return candidateParts
    .filter((partConfig) => partConfig && resolvePartAssetPath(partConfig))
    .map((partConfig, index) => normalizeRenderablePart(partConfig, index));
}

function getRenderSignature(config = {}) {
  return JSON.stringify(getRenderableParts(config));
}

function getRenderAssetPaths(config = {}) {
  return getRenderableParts(config).map((partConfig) => partConfig.assetPath);
}

async function loadTabletopTexture(texturePath) {
  if (!texturePath) return null;
  if (!tabletopTexturePromises.has(texturePath)) {
    const textureLoader = new THREE.TextureLoader();
    tabletopTexturePromises.set(texturePath, textureLoader.loadAsync(texturePath).then((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.flipY = false;
      texture.center.set(0.5, 0.5);
      texture.rotation = Math.PI / 2;
      if (renderer && renderer.capabilities) {
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      }
      return texture;
    }).catch((error) => {
      tabletopTexturePromises.delete(texturePath);
      throw error;
    }));
  }

  return tabletopTexturePromises.get(texturePath);
}

async function loadLowerShelfTexture(texturePath) {
  if (!texturePath) return null;
  if (!lowerShelfTexturePromises.has(texturePath)) {
    const textureLoader = new THREE.TextureLoader();
    lowerShelfTexturePromises.set(texturePath, textureLoader.loadAsync(texturePath).then((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.flipY = false;
      if (renderer && renderer.capabilities) {
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      }
      return rotateLowerShelfTexture(texture);
    }).catch((error) => {
      lowerShelfTexturePromises.delete(texturePath);
      throw error;
    }));
  }

  return lowerShelfTexturePromises.get(texturePath);
}

function cloneReusableMaterial(material) {
  if (!material || typeof material.clone !== 'function') return material;

  const clonedMaterial = material.clone();
  Object.keys(clonedMaterial).forEach((key) => {
    const value = clonedMaterial[key];
    if (value && value.isTexture && typeof value.clone === 'function') {
      clonedMaterial[key] = value.clone();
      if (renderer && renderer.capabilities) {
        clonedMaterial[key].anisotropy = renderer.capabilities.getMaxAnisotropy();
      }
    }
  });

  if ('normalScale' in material && material.normalScale && typeof material.normalScale.clone === 'function') {
    clonedMaterial.normalScale = material.normalScale.clone();
  }
  if (
    'clearcoatNormalScale' in material
    && material.clearcoatNormalScale
    && typeof material.clearcoatNormalScale.clone === 'function'
  ) {
    clonedMaterial.clearcoatNormalScale = material.clearcoatNormalScale.clone();
  }

  clonedMaterial.needsUpdate = true;
  return clonedMaterial;
}

async function loadMaterialSourceTemplates(assetPath) {
  if (!assetPath) return [];
  if (!materialSourcePromises.has(assetPath)) {
    if (!loader) loader = new GLTFLoader();
    materialSourcePromises.set(assetPath, loader.loadAsync(assetPath).then((gltf) => {
      const sourceRoot = gltf.scene || (Array.isArray(gltf.scenes) ? gltf.scenes[0] : null);
      if (!sourceRoot) throw new Error('Material donor GLB did not contain a scene.');

      const templates = [];
      sourceRoot.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        templates.push(materials.filter(Boolean));
      });

      if (!templates.length) throw new Error('Material donor GLB did not contain any mesh materials.');
      return templates;
    }).catch((error) => {
      materialSourcePromises.delete(assetPath);
      throw error;
    }));
  }

  return materialSourcePromises.get(assetPath);
}

async function applyConfiguredMaterialSource(assetRoot, partConfig = {}) {
  const materialSourceAssetPath = partConfig && typeof partConfig.materialSourceAssetPath === 'string'
    ? partConfig.materialSourceAssetPath.trim()
    : '';
  if (!assetRoot || !materialSourceAssetPath) return;

  const templates = await loadMaterialSourceTemplates(materialSourceAssetPath);
  if (!Array.isArray(templates) || !templates.length) return;

  let meshIndex = 0;
  assetRoot.traverse((child) => {
    if (!child.isMesh) return;
    const templateSet = templates[Math.min(meshIndex, templates.length - 1)] || [];
    meshIndex += 1;
    if (!templateSet.length) return;

    const clonedMaterials = templateSet.map((material) => cloneReusableMaterial(material)).filter(Boolean);
    if (!clonedMaterials.length) return;
    child.material = clonedMaterials.length === 1 ? clonedMaterials[0] : clonedMaterials;
  });
}

async function loadLegFinishDefinitions() {
  if (!legFinishDataPromise) {
    legFinishDataPromise = loadData(LEG_FINISH_DATA_PATH).then((entries) => {
      if (!Array.isArray(entries)) throw new Error('Leg finish catalog must be an array.');
      return entries;
    }).catch((error) => {
      legFinishDataPromise = null;
      throw error;
    });
  }

  return legFinishDataPromise;
}

async function loadColorDefinitions() {
  if (!colorDataPromise) {
    colorDataPromise = loadData(COLOR_DATA_PATH).then((entries) => {
      if (!Array.isArray(entries)) throw new Error('Color catalog must be an array.');
      return entries;
    }).catch((error) => {
      colorDataPromise = null;
      throw error;
    });
  }

  return colorDataPromise;
}

async function loadFinishDefinitions() {
  if (!finishDataPromise) {
    finishDataPromise = loadData(FINISH_DATA_PATH).then((entries) => {
      if (!entries || typeof entries !== 'object') throw new Error('Finish catalog must be an object.');
      return entries;
    }).catch((error) => {
      finishDataPromise = null;
      throw error;
    });
  }

  return finishDataPromise;
}

async function loadResinPreviewTexture(texturePath) {
  const textureLoader = new THREE.TextureLoader();
  const texture = await textureLoader.loadAsync(texturePath);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  if (renderer && renderer.capabilities) {
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }
  return texture;
}

function cloneMaterialWithTexture(material, texture) {
  if (!material || typeof material.clone !== 'function') return material;
  const clonedMaterial = material.clone();
  if ('color' in clonedMaterial && clonedMaterial.color && typeof clonedMaterial.color.setHex === 'function') {
    clonedMaterial.color.setHex(0xffffff);
  }
  if ('map' in clonedMaterial) clonedMaterial.map = texture;
  clonedMaterial.needsUpdate = true;
  return clonedMaterial;
}

function cloneMaterialForResinPreview(material, texture, resinTint = DEFAULT_RESIN_VIEWER_TINT) {
  const sourceMaterial = material && typeof material === 'object' ? material : null;
  const previewMaterial = sourceMaterial && sourceMaterial.isMeshPhysicalMaterial
    ? sourceMaterial.clone()
    : new THREE.MeshPhysicalMaterial();
  const selectedColorId = state && state.selections && state.selections.options
    ? state.selections.options.color || null
    : null;
  const isSolidBlack = selectedColorId === 'color-08';

  if (sourceMaterial) {
    if ('side' in sourceMaterial) previewMaterial.side = sourceMaterial.side;
    if ('alphaMap' in sourceMaterial) previewMaterial.alphaMap = sourceMaterial.alphaMap || null;
    if ('normalMap' in sourceMaterial) previewMaterial.normalMap = sourceMaterial.normalMap || null;
    if ('normalScale' in sourceMaterial && sourceMaterial.normalScale) {
      previewMaterial.normalScale = typeof sourceMaterial.normalScale.clone === 'function'
        ? sourceMaterial.normalScale.clone()
        : sourceMaterial.normalScale;
    }
    if ('aoMap' in sourceMaterial) previewMaterial.aoMap = sourceMaterial.aoMap || null;
    if ('aoMapIntensity' in sourceMaterial && Number.isFinite(Number(sourceMaterial.aoMapIntensity))) {
      previewMaterial.aoMapIntensity = Number(sourceMaterial.aoMapIntensity);
    }
  }

  if (previewMaterial.color && typeof previewMaterial.color.setHex === 'function') {
    previewMaterial.color.setHex(0xffffff);
  }
  previewMaterial.map = texture;
  previewMaterial.transparent = false;
  previewMaterial.opacity = 1;
  if ('metalness' in previewMaterial) previewMaterial.metalness = 0.03;
  if ('roughness' in previewMaterial) previewMaterial.roughness = 0.16;
  if ('transmission' in previewMaterial) previewMaterial.transmission = isSolidBlack ? 0 : RESIN_PREVIEW_TOP_VIEW_TRANSMISSION;
  if ('thickness' in previewMaterial) previewMaterial.thickness = 1.1;
  if ('ior' in previewMaterial) previewMaterial.ior = 1.46;
  if ('envMapIntensity' in previewMaterial) previewMaterial.envMapIntensity = 1.08;
  if ('clearcoat' in previewMaterial) previewMaterial.clearcoat = 0.24;
  if ('clearcoatRoughness' in previewMaterial) previewMaterial.clearcoatRoughness = 0.18;
  if ('attenuationDistance' in previewMaterial) previewMaterial.attenuationDistance = RESIN_PREVIEW_TOP_VIEW_ATTENUATION_DISTANCE;
  if ('attenuationColor' in previewMaterial) previewMaterial.attenuationColor = new THREE.Color(resinTint);
  previewMaterial.userData = {
    ...(previewMaterial.userData || {}),
    resinPreviewMaterial: !isSolidBlack
  };
  previewMaterial.needsUpdate = true;
  return previewMaterial;
}

function getDedicatedGradientTexturePath(selectedColor, selectedGradientId) {
  if (!selectedColor || selectedGradientId !== COLOR_GRADIENT_LIGHT_CENTER_ID) return '';
  const gradientImages = selectedColor.gradientImages && typeof selectedColor.gradientImages === 'object'
    ? selectedColor.gradientImages
    : {};
  return typeof gradientImages['light-center'] === 'string'
    ? gradientImages['light-center'].trim()
    : '';
}

function getResinPreviewViewBlend() {
  if (!camera) return 1;
  camera.getWorldDirection(cameraViewDirection);
  const verticalViewAmount = THREE.MathUtils.clamp(Math.abs(cameraViewDirection.y), 0, 1);
  return THREE.MathUtils.smoothstep(verticalViewAmount, RESIN_PREVIEW_VIEW_BLEND_MIN, RESIN_PREVIEW_VIEW_BLEND_MAX);
}

function updateResinPreviewMaterialsForView() {
  if (!activeResinPreviewMaterials.length) return;
  const viewBlend = getResinPreviewViewBlend();
  const transmission = THREE.MathUtils.lerp(
    RESIN_PREVIEW_END_VIEW_TRANSMISSION,
    RESIN_PREVIEW_TOP_VIEW_TRANSMISSION,
    viewBlend
  );
  const attenuationDistance = THREE.MathUtils.lerp(
    RESIN_PREVIEW_END_VIEW_ATTENUATION_DISTANCE,
    RESIN_PREVIEW_TOP_VIEW_ATTENUATION_DISTANCE,
    viewBlend
  );

  activeResinPreviewMaterials.forEach((material) => {
    if (!material || !material.userData?.resinPreviewMaterial) return;
    if ('transmission' in material) material.transmission = transmission;
    if ('attenuationDistance' in material) material.attenuationDistance = attenuationDistance;
  });
}

function setActiveResinPreviewMaterialsFromRoot(renderRoot) {
  activeResinPreviewMaterials = [];
  if (!renderRoot) return;

  renderRoot.traverse((child) => {
    if (!child?.isMesh || !child.material) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => {
      if (material?.userData?.resinPreviewMaterial) activeResinPreviewMaterials.push(material);
    });
  });
}

function cloneMaterialWithFinish(material, finishMaterial = {}) {
  if (!material || typeof material.clone !== 'function') return material;

  const clonedMaterial = material.clone();
  const {
    baseColor,
    metalness,
    roughness,
    envIntensity,
    clearcoat,
    clearcoatRoughness
  } = finishMaterial;

  if (
    typeof baseColor === 'string'
    && 'color' in clonedMaterial
    && clonedMaterial.color
    && typeof clonedMaterial.color.set === 'function'
  ) {
    clonedMaterial.color.set(baseColor);
  }
  if (Number.isFinite(Number(metalness)) && 'metalness' in clonedMaterial) {
    clonedMaterial.metalness = Number(metalness);
  }
  if (Number.isFinite(Number(roughness)) && 'roughness' in clonedMaterial) {
    clonedMaterial.roughness = Number(roughness);
  }
  if (Number.isFinite(Number(envIntensity)) && 'envMapIntensity' in clonedMaterial) {
    clonedMaterial.envMapIntensity = Number(envIntensity);
  }
  if (Number.isFinite(Number(clearcoat)) && 'clearcoat' in clonedMaterial) {
    clonedMaterial.clearcoat = Number(clearcoat);
  }
  if (Number.isFinite(Number(clearcoatRoughness)) && 'clearcoatRoughness' in clonedMaterial) {
    clonedMaterial.clearcoatRoughness = Number(clearcoatRoughness);
  }

  clonedMaterial.needsUpdate = true;
  return clonedMaterial;
}

function cloneMaterialWithTabletopTint(material, tintConfig = {}) {
  if (!material || typeof material.clone !== 'function') return material;

  const clonedMaterial = material.clone();
  const previousOnBeforeCompile = clonedMaterial.onBeforeCompile;
  const previousCustomProgramCacheKey = typeof clonedMaterial.customProgramCacheKey === 'function'
    ? clonedMaterial.customProgramCacheKey.bind(clonedMaterial)
    : null;
  const brightness = Number.isFinite(Number(tintConfig.brightness)) ? Number(tintConfig.brightness) : 1;
  const saturation = Number.isFinite(Number(tintConfig.saturation)) ? Number(tintConfig.saturation) : 1;
  const tintMix = Number.isFinite(Number(tintConfig.tintMix)) ? Number(tintConfig.tintMix) : 0;
  const tintColor = typeof tintConfig.tintColor === 'string' && tintConfig.tintColor.trim()
    ? new THREE.Color(tintConfig.tintColor)
    : new THREE.Color(0xffffff);

  // Tint in shader space so texture-backed walnut can get lighter, darker, and less saturated.
  clonedMaterial.onBeforeCompile = (shader, rendererInstance) => {
    if (typeof previousOnBeforeCompile === 'function') previousOnBeforeCompile.call(clonedMaterial, shader, rendererInstance);
    shader.uniforms.tabletopTintColor = { value: tintColor };
    shader.uniforms.tabletopTintBrightness = { value: brightness };
    shader.uniforms.tabletopTintSaturation = { value: saturation };
    shader.uniforms.tabletopTintMix = { value: tintMix };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 tabletopTintColor;
        uniform float tabletopTintBrightness;
        uniform float tabletopTintSaturation;
        uniform float tabletopTintMix;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float tabletopTintGray = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = mix(vec3(tabletopTintGray), diffuseColor.rgb, tabletopTintSaturation);
        diffuseColor.rgb *= tabletopTintBrightness;
        diffuseColor.rgb = mix(diffuseColor.rgb, tabletopTintColor, tabletopTintMix);
        diffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 1.0);`
      );
  };
  clonedMaterial.customProgramCacheKey = () => [
    'tabletop-finish-tint',
    previousCustomProgramCacheKey ? previousCustomProgramCacheKey() : '',
    brightness,
    saturation,
    tintConfig.tintColor || '',
    tintMix
  ].join(':');
  clonedMaterial.needsUpdate = true;
  return clonedMaterial;
}

async function applySelectedTabletopSheen(renderRoot) {
  if (!renderRoot) return;

  const selectedSheenId = state && state.selections && state.selections.options
    ? state.selections.options['finish-sheen'] || null
    : null;
  if (!selectedSheenId) return;

  const tabletopRoot = renderRoot.getObjectByName('tabletop');
  if (!tabletopRoot) return;

  try {
    const finishDefinitions = await loadFinishDefinitions();
    const sheens = Array.isArray(finishDefinitions && finishDefinitions.sheens)
      ? finishDefinitions.sheens
      : [];
    const selectedSheen = sheens.find((entry) => entry && entry.id === selectedSheenId);
    const finishMaterial = selectedSheen && selectedSheen.viewerMaterial;
    if (!finishMaterial || typeof finishMaterial !== 'object') return;

    tabletopRoot.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      if (Array.isArray(child.material)) {
        child.material = child.material.map((material) => cloneMaterialWithFinish(material, finishMaterial));
      } else {
        child.material = cloneMaterialWithFinish(child.material, finishMaterial);
      }
    });

    log.info('Applied tabletop sheen material override', {
      sheenId: selectedSheenId,
      finishMaterial
    });
  } catch (error) {
    log.warn('Failed to apply tabletop sheen material override', {
      sheenId: selectedSheenId,
      error
    });
  }
}

async function applySelectedTabletopTint(renderRoot) {
  if (!renderRoot) return;

  const selectedTintId = state && state.selections && state.selections.options
    ? state.selections.options['finish-tint'] || null
    : null;
  const tintConfig = TABLETOP_FINISH_TINTS[selectedTintId];
  if (!tintConfig) return;

  const tabletopRoot = renderRoot.getObjectByName('tabletop');
  if (!tabletopRoot) return;

  tabletopRoot.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    if (Array.isArray(child.material)) {
      child.material = child.material.map((material) => cloneMaterialWithTabletopTint(material, tintConfig));
    } else {
      child.material = cloneMaterialWithTabletopTint(child.material, tintConfig);
    }
  });

  log.info('Applied tabletop finish tint override', {
    tintId: selectedTintId,
    tintLabel: tintConfig.label
  });
}

async function applySelectedTabletopMaterial(renderRoot) {
  if (!renderRoot) return;

  const selectedMaterialId = state && state.selections && state.selections.options
    ? state.selections.options.material
    : null;
  const texturePath = TABLETOP_MATERIAL_TEXTURES[selectedMaterialId];
  if (!texturePath) return;

  const tabletopRoot = renderRoot.getObjectByName('tabletop');
  if (!tabletopRoot) return;

  try {
    let texture = await loadTabletopTexture(texturePath);
    if (!texture) return;
    const textureRotation = getPartConfig(tabletopRoot).textureRotation;
    if (typeof textureRotation === 'number' && Number.isFinite(textureRotation)) {
      texture = texture.clone();
      texture.rotation = textureRotation;
      texture.needsUpdate = true;
    }
    tabletopRoot.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      if (Array.isArray(child.material)) {
        child.material = child.material.map((material) => cloneMaterialWithTexture(material, texture));
      } else {
        child.material = cloneMaterialWithTexture(child.material, texture);
      }
    });
    log.info('Applied tabletop material texture override', {
      materialId: selectedMaterialId,
      texturePath
    });
  } catch (error) {
    log.warn('Failed to apply tabletop material texture override', {
      materialId: selectedMaterialId,
      texturePath,
      error
    });
  }
}

async function applySelectedLowerShelfMaterial(renderRoot) {
  if (!renderRoot) return;

  const lowerShelfRoot = renderRoot.getObjectByName(LOWER_SHELF_PART_NAME);
  const shelfMesh = lowerShelfRoot && lowerShelfRoot.getObjectByName(`${LOWER_SHELF_PART_NAME}-mesh`);
  if (!shelfMesh) return;

  const tabletopRoot = renderRoot.getObjectByName('tabletop');
  const sourceMaterial = getFirstMeshMaterial(tabletopRoot);
  const previousMaterial = shelfMesh.material;
  let nextMaterial = sourceMaterial && typeof sourceMaterial.clone === 'function'
    ? cloneReusableMaterial(sourceMaterial)
    : previousMaterial;

  const selectedMaterialId = state && state.selections && state.selections.options
    ? state.selections.options.material || null
    : null;

  if (selectedMaterialId === MATERIAL_BLACK_WALNUT_ID) {
    try {
      const texture = await loadLowerShelfTexture(LOWER_SHELF_LINEAR_WALNUT_TEXTURE_PATH);
      if (texture) {
        const texturedMaterial = cloneMaterialWithTexture(nextMaterial, texture);
        if (texturedMaterial !== nextMaterial && nextMaterial !== previousMaterial) disposeMaterial(nextMaterial);
        nextMaterial = texturedMaterial;
      }
    } catch (error) {
      log.warn('Failed to apply lower shelf walnut texture', {
        texturePath: LOWER_SHELF_LINEAR_WALNUT_TEXTURE_PATH,
        error
      });
    }
  }

  rotateLowerShelfMaterialTextures(nextMaterial);
  if (nextMaterial && typeof nextMaterial === 'object') {
    nextMaterial.userData = {
      ...(nextMaterial.userData || {}),
      lowerShelfMaterial: true
    };
  }

  shelfMesh.material = nextMaterial;
  shelfMesh.userData.sourceMaterialUuid = sourceMaterial && sourceMaterial.uuid ? sourceMaterial.uuid : '';

  if (
    previousMaterial
    && previousMaterial !== nextMaterial
    && previousMaterial.userData
    && previousMaterial.userData.lowerShelfMaterial
  ) {
    disposeMaterial(previousMaterial);
  }
}

async function applySelectedResinPreview(renderRoot) {
  if (!renderRoot) return;
  activeResinPreviewMaterials = [];

  const selectedColorId = state && state.selections && state.selections.options
    ? state.selections.options.color || null
    : null;
  const selectedGradientId = state && state.selections && state.selections.options
    ? state.selections.options['color-gradient'] || null
    : null;
  if (!selectedColorId) return;

  const epoxyRoot = renderRoot.getObjectByName(EPOXY_PREVIEW_PART_NAME);
  if (!epoxyRoot) return;

  try {
    const colorDefinitions = await loadColorDefinitions();
    const selectedColor = colorDefinitions.find((entry) => entry && entry.id === selectedColorId);
    const gradientTexturePath = getDedicatedGradientTexturePath(selectedColor, selectedGradientId);
    const texturePath = gradientTexturePath || (selectedColor && typeof selectedColor.image === 'string'
      ? selectedColor.image.trim()
      : '');
    if (!texturePath) return;

    const texture = await loadResinPreviewTexture(texturePath);
    const resinTint = RESIN_VIEWER_TINTS[selectedColorId] || DEFAULT_RESIN_VIEWER_TINT;

    epoxyRoot.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      if (Array.isArray(child.material)) {
        child.material = child.material.map((material) => cloneMaterialForResinPreview(material, texture, resinTint));
      } else {
        child.material = cloneMaterialForResinPreview(child.material, texture, resinTint);
      }
    });
    setActiveResinPreviewMaterialsFromRoot(renderRoot);
    updateResinPreviewMaterialsForView();

    log.info('Applied resin preview test material override', {
      colorId: selectedColorId,
      gradientId: selectedGradientId,
      texturePath,
      epoxyPartName: EPOXY_PREVIEW_PART_NAME
    });
  } catch (error) {
    log.warn('Failed to apply resin preview test material override', {
      colorId: selectedColorId,
      gradientId: selectedGradientId,
      error
    });
  }
}

async function applySelectedLegFinish(renderRoot) {
  if (!renderRoot) return;

  const selectedLegFinishId = state && state.selections && state.selections.options
    ? state.selections.options['leg-finish'] || null
    : null;
  if (!selectedLegFinishId) return;

  try {
    const legFinishDefinitions = await loadLegFinishDefinitions();
    const selectedFinish = legFinishDefinitions.find((entry) => entry && entry.id === selectedLegFinishId);
    const finishMaterial = selectedFinish && selectedFinish.viewerMaterial;
    if (!finishMaterial || typeof finishMaterial !== 'object') return;

    renderRoot.children.forEach((partRoot) => {
      const role = partRoot && partRoot.userData && partRoot.userData.partConfig
        ? partRoot.userData.partConfig.role
        : '';
      if (role !== 'leg' && !partRoot.name.startsWith('leg-')) return;
      if (partRoot.userData.partConfig && partRoot.userData.partConfig.preserveMaterial) return;

      partRoot.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        if (Array.isArray(child.material)) {
          child.material = child.material.map((material) => cloneMaterialWithFinish(material, finishMaterial));
        } else {
          child.material = cloneMaterialWithFinish(child.material, finishMaterial);
        }
      });
    });

    log.info('Applied leg finish material override', {
      legFinishId: selectedLegFinishId,
      finishMaterial
    });
  } catch (error) {
    log.warn('Failed to apply leg finish material override', {
      legFinishId: selectedLegFinishId,
      error
    });
  }
}

function disposeMaterial(material) {
  if (!material) return;
  ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'].forEach((key) => {
    if (material[key] && typeof material[key].dispose === 'function') material[key].dispose();
  });
  if (typeof material.dispose === 'function') material.dispose();
}

function disposeObject3D(root) {
  if (!root) return;
  root.traverse((child) => {
    if (!child.isMesh) return;
    if (child.geometry && typeof child.geometry.dispose === 'function') child.geometry.dispose();
    if (Array.isArray(child.material)) child.material.forEach(disposeMaterial);
    else disposeMaterial(child.material);
  });
}

function setLiveStatus(message) {
  if (dom.liveRegion) dom.liveRegion.textContent = message;
}

function formatDebugAxisLabelColor(color) {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function createDebugAxisLabel(text, color) {
  const canvas = document.createElement('canvas');
  const size = 128;
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  context.clearRect(0, 0, size, size);
  context.font = '700 72px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineWidth = 12;
  context.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  context.fillStyle = formatDebugAxisLabelColor(color);
  context.strokeText(text, size / 2, size / 2);
  context.fillText(text, size / 2, size / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(DEBUG_AXIS_LABEL_SIZE, DEBUG_AXIS_LABEL_SIZE, 1);
  return sprite;
}

function addDebugAxis(name, direction, color) {
  if (!debugAxisRoot) return;
  const axis = new THREE.ArrowHelper(
    direction,
    new THREE.Vector3(0, 0, 0),
    DEBUG_AXIS_LENGTH,
    color,
    DEBUG_AXIS_HEAD_LENGTH,
    DEBUG_AXIS_HEAD_WIDTH
  );
  axis.name = `debug-axis-${name}`;
  debugAxisRoot.add(axis);

  const label = createDebugAxisLabel(name.toUpperCase(), color);
  label.position.copy(direction).multiplyScalar(DEBUG_AXIS_LENGTH + DEBUG_AXIS_LABEL_OFFSET);
  label.name = `debug-axis-${name}-label`;
  debugAxisRoot.add(label);
}

function createDebugAxisScene() {
  debugAxisScene = new THREE.Scene();
  debugAxisCamera = new THREE.OrthographicCamera(-1.9, 1.9, 1.9, -1.9, 0.1, 10);
  debugAxisCamera.position.set(0, 0, 4);
  debugAxisCamera.lookAt(0, 0, 0);

  debugAxisRoot = new THREE.Group();
  debugAxisScene.add(debugAxisRoot);
  addDebugAxis('x', new THREE.Vector3(1, 0, 0), DEBUG_AXIS_COLORS.x);
  addDebugAxis('y', new THREE.Vector3(0, 1, 0), DEBUG_AXIS_COLORS.y);
  addDebugAxis('z', new THREE.Vector3(0, 0, 1), DEBUG_AXIS_COLORS.z);
}

function mountDebugAxisIndicator() {
  if (!dom.surface || debugAxisContainer) return;

  debugAxisContainer = document.createElement('div');
  debugAxisContainer.className = 'viewer-debug-axis';
  debugAxisContainer.hidden = !viewerDebugEnabled;
  debugAxisContainer.setAttribute('aria-hidden', 'true');

  debugAxisRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  debugAxisRenderer.outputColorSpace = THREE.SRGBColorSpace;
  debugAxisRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  debugAxisRenderer.setSize(DEBUG_AXIS_SIZE, DEBUG_AXIS_SIZE, false);
  debugAxisRenderer.domElement.setAttribute('aria-hidden', 'true');
  debugAxisContainer.appendChild(debugAxisRenderer.domElement);

  createDebugAxisScene();
  dom.surface.appendChild(debugAxisContainer);
}

function updateDebugAxisVisibility() {
  if (!viewerDebugEnabled && !debugAxisContainer) return;
  mountDebugAxisIndicator();
  if (debugAxisContainer) debugAxisContainer.hidden = !viewerDebugEnabled;
}

function renderDebugAxisIndicator() {
  if (
    !viewerDebugEnabled
    || !debugAxisRenderer
    || !debugAxisScene
    || !debugAxisCamera
    || !debugAxisRoot
    || !camera
  ) return;

  debugAxisRoot.quaternion.copy(camera.quaternion).invert();
  debugAxisRenderer.render(debugAxisScene, debugAxisCamera);
}

function setViewerDebugMode(enabled) {
  viewerDebugEnabled = enabled === true;
  setDebugModeEnabled(viewerDebugEnabled, { source: 'WLViewerDebug' });
  updateDebugAxisVisibility();
  console.info(`Viewer debug mode ${viewerDebugEnabled ? 'enabled' : 'disabled'}.`);
  return viewerDebugEnabled;
}

function installViewerDebugConsoleApi() {
  if (typeof window === 'undefined') return;
  window.WLViewerDebug = {
    enable: () => setViewerDebugMode(true),
    disable: () => setViewerDebugMode(false),
    toggle: () => setViewerDebugMode(!viewerDebugEnabled),
    isEnabled: () => viewerDebugEnabled || isDebugModeEnabled(),
    getModelContract: async (modelId = null) => {
      const manifest = await loadManifest();
      const selectedModelId = modelId || (state && state.selections ? state.selections.model : null);
      const config = resolveViewerConfig(manifest, selectedModelId);
      return config ? config.modelContract || null : null;
    },
    auditModelContract: async (modelId = null) => {
      const manifest = await loadManifest();
      const selectedModelId = modelId || (state && state.selections ? state.selections.model : null);
      const config = resolveViewerConfig(manifest, selectedModelId);
      return config ? getModelContractWarnings(config) : ['No viewer config found for selected model.'];
    },
    getEdgeProfileStats: () => edgeProfileDebugStats.map((entry) => ({ ...entry })),
    getPartBounds: () => (currentRenderRoot?.children || []).map(part => {
      const metrics = getObjectMetrics(part);
      const size = metrics ? metrics.bounds.getSize(new THREE.Vector3()) : null;
      return { name: part.name, visible: part.visible,
        size: size ? { width: size.x, height: size.y, length: size.z } : null,
        textureRotation: getFirstMeshMaterial(part)?.map?.rotation ?? null };
    })
  };
}

function hideStatusBox() {
  if (!dom.statusBox) return;
  dom.statusBox.hidden = true;
  if (dom.statusSpinner) dom.statusSpinner.hidden = true;
  if (dom.statusBox.dataset) delete dom.statusBox.dataset.statusTone;
}

function showStatusBox({ title = '', copy = '', loading = false, options = [] } = {}) {
  if (!dom.statusBox || !dom.statusTitle || !dom.statusCopy || !dom.statusSpinner) return;
  dom.statusTitle.textContent = title;
  dom.statusCopy.replaceChildren();
  if (Array.isArray(options) && options.length) {
    dom.statusCopy.append(document.createTextNode('Not fully shown: '));
    options.forEach((option, index) => {
      if (index) dom.statusCopy.append(document.createTextNode(', '));
      const label = String(option && option.label ? option.label : '').trim();
      const stageIndex = Number(option && option.stageIndex);
      const optionId = String(option && option.optionId ? option.optionId : '').trim();
      if (!label || !Number.isInteger(stageIndex) || !optionId) {
        dom.statusCopy.append(document.createTextNode(label));
        return;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'viewer-status-option-link';
      button.dataset.stageIndex = String(stageIndex);
      button.dataset.optionId = optionId;
      button.textContent = label;
      dom.statusCopy.append(button);
    });
    dom.statusCopy.append(document.createTextNode('.'));
  } else {
    dom.statusCopy.textContent = copy;
  }
  dom.statusSpinner.hidden = !loading;
  dom.statusBox.dataset.statusTone = loading ? 'loading' : 'note';
  dom.statusBox.hidden = false;
}

function setViewerState(mode, { errorCopy } = {}) {
  if (dom.surface) dom.surface.dataset.viewerState = mode;
  if (dom.empty) dom.empty.hidden = mode !== 'empty';
  if (dom.error) dom.error.hidden = mode !== 'error';
  if (typeof errorCopy === 'string' && dom.errorCopy) dom.errorCopy.textContent = errorCopy;
  if (mode !== 'ready') {
    chairRequestToken += 1;
    if (chairPreview) chairPreview.hide();
    if (dom.surface) dom.surface.dataset.viewerChairCount = '0';
  }
}

function escapeSelectorValue(value) {
  const text = String(value || '');
  if (typeof window !== 'undefined' && window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(text);
  return text.replace(/["\\]/g, '\\$&');
}

function cleanSelectOptionLabel(label) {
  return String(label || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function getFirstTextContent(selectors = []) {
  if (typeof document === 'undefined' || !Array.isArray(selectors)) return '';
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    const text = element ? String(element.textContent || '').trim() : '';
    if (text) return text;
  }
  return '';
}

function getOptionDisplayName(category, id, fallback = '') {
  if (!category || !id) return fallback || '';
  const safeId = escapeSelectorValue(id);
  const safeCategory = escapeSelectorValue(category);
  if (category === 'addon') {
    const addonLabel = getFirstTextContent([
      `.addons-dropdown-option[data-addon-id="${safeId}"] .addons-dropdown-option-label`,
      `.addons-tile[data-addon-id="${safeId}"] .addons-tile-label`,
      `.addons-dropdown-select option[value="${safeId}"]`
    ]);
    return cleanSelectOptionLabel(addonLabel) || fallback || id;
  }

  const optionLabel = getFirstTextContent([
    `.option-card[data-category="${safeCategory}"][data-id="${safeId}"] .title`,
    `.option-card[data-id="${safeId}"] .title`
  ]);
  return optionLabel || fallback || id;
}

function formatCustomSelectionName(optionTitle, contextualName) {
  return String(optionTitle || '').trim().toLowerCase() === 'custom'
    ? contextualName
    : optionTitle;
}

function formatSelectionWithDescriptor(optionTitle, descriptor) {
  const title = String(optionTitle || '').trim();
  const label = String(descriptor || '').trim();
  if (!title || !label) return title || label;
  return title.toLowerCase().includes(label.toLowerCase()) ? title : `${title} ${label}`;
}

function formatJoinedSelectionNames(names = []) {
  const uniqueNames = [];
  names.forEach((name) => {
    const text = String(name || '').trim();
    if (text && !uniqueNames.includes(text)) uniqueNames.push(text);
  });
  return uniqueNames;
}

function createViewerNoticeOption(label, stageIndex, optionId) {
  return { label: String(label || '').trim(), stageIndex, optionId };
}

function pushViewerNotice(notices, title, reason, selectionNames = title, selectionOptions = []) {
  if (!title || !reason) return;
  if (notices.some((notice) => notice.title === title && notice.reason === reason)) return;
  const names = Array.isArray(selectionNames) ? selectionNames : [selectionNames];
  const options = Array.isArray(selectionOptions)
    ? selectionOptions.filter((option) => option && option.label && Number.isInteger(option.stageIndex) && option.optionId)
    : [];
  notices.push({
    title,
    reason,
    selectionNames: formatJoinedSelectionNames(names),
    selectionOptions: options
  });
}

function summarizeViewerNotices(notices = []) {
  if (!Array.isArray(notices) || !notices.length) return null;
  const selectionOptions = notices.flatMap((notice) => notice.selectionOptions || []);
  const selectionNames = formatJoinedSelectionNames(selectionOptions.length
    ? selectionOptions.map((option) => option.label)
    : notices.flatMap((notice) => notice.selectionNames || notice.title));
  if (!selectionNames.length) return VIEWER_SUPPORT_NOTICE;

  return {
    title: VIEWER_SUPPORT_NOTICE.title,
    copy: `Not fully shown: ${selectionNames.join(', ')}.`,
    options: selectionOptions
  };
}

function getLegPreviewNotice(manifest = {}, modelId) {
  const selectionContext = getCurrentViewerSelectionContext(modelId);
  const legId = selectionContext.legId;
  if (!legId) return null;
  const legTitle = getOptionDisplayName('legs', legId, 'Leg preview');
  const tubeTitle = selectionContext.tubeId
    ? getOptionDisplayName('tube-size', selectionContext.tubeId, selectionContext.tubeId)
    : '';
  const legAndTubeTitle = tubeTitle ? `${legTitle} + ${tubeTitle}` : legTitle;

  if (selectionContext.waterfallCount >= 2 && selectionContext.visibleLegCount <= 0) return null;

  if (legId === LEG_NONE_ID) {
    return {
      title: 'No legs',
      reason: 'Leg preview is hidden because this configuration is set to use no legs.',
      selectionNames: [legTitle],
      selectionOptions: [createViewerNoticeOption(legTitle, 5, legId)]
    };
  }

  if (legId === LEG_CUSTOM_ID) {
    return {
      title: 'Custom leg',
      reason: 'Custom leg bases are quoted separately and do not have a dedicated 3D asset yet.',
      selectionNames: [formatCustomSelectionName(legTitle, 'Custom leg')],
      selectionOptions: [createViewerNoticeOption(formatCustomSelectionName(legTitle, 'Custom leg'), 5, legId)]
    };
  }

  if (legId === LEG_SIGNATURE_ID) {
    return {
      title: 'Signature base',
      reason: 'The signature base does not have a dedicated local 3D asset yet.',
      selectionNames: [legTitle],
      selectionOptions: [createViewerNoticeOption(legTitle, 5, legId)]
    };
  }

  const defaults = manifest && manifest.defaults && typeof manifest.defaults === 'object'
    ? manifest.defaults
    : {};
  const legCatalog = defaults.legAssets && typeof defaults.legAssets === 'object'
    ? defaults.legAssets
    : {};
  const definition = legCatalog[legId];
  if (!definition || typeof definition !== 'object') {
    return {
      title: 'Leg preview',
      reason: 'The selected leg style does not have a local 3D asset yet.',
      selectionNames: [legTitle],
      selectionOptions: [createViewerNoticeOption(legTitle, 5, legId)]
    };
  }

  const variant = resolveLegVariant(definition, selectionContext);
  if (variant) return null;

  return {
    title: 'Leg preview',
    reason: 'The selected leg and tube combination does not have a local 3D asset yet.',
    selectionNames: [legAndTubeTitle],
    selectionOptions: [
      createViewerNoticeOption(legTitle, 5, legId),
      ...(tubeTitle ? [createViewerNoticeOption(tubeTitle, 5, selectionContext.tubeId)] : [])
    ]
  };
}

function collectViewerSelectionNotices(manifest = {}, modelId) {
  const selections = getSelections();
  const options = selections && selections.options && typeof selections.options === 'object'
    ? selections.options
    : {};
  const notices = [];
  const designId = selections && typeof selections.design === 'string' ? selections.design : null;
  const designNotice = designId ? DESIGN_VIEWER_NOTICES[designId] : null;
  if (designNotice) {
    const designTitle = getOptionDisplayName('design', designId, designNotice.title);
    const selectionName = formatSelectionWithDescriptor(designTitle, 'design');
    pushViewerNotice(notices, designNotice.title, designNotice.reason, selectionName, [
      createViewerNoticeOption(selectionName, 1, designId)
    ]);
  }

  if (options.material === MATERIAL_CUSTOM_ID) {
    const materialTitle = getOptionDisplayName('material', options.material, 'Custom wood');
    pushViewerNotice(
      notices,
      'Custom wood',
      'Custom wood species are quoted to spec, so the viewer keeps the standard slab material.',
      formatCustomSelectionName(materialTitle, 'Custom wood'),
      [createViewerNoticeOption(formatCustomSelectionName(materialTitle, 'Custom wood'), 2, options.material)]
    );
  } else if (options.material === MATERIAL_COOKIE_EXCLUSIVE_ID) {
    const materialTitle = getOptionDisplayName('material', options.material, 'Cookie exclusive wood');
    pushViewerNotice(
      notices,
      'Cookie exclusive wood',
      'This quoted wood option does not have a dedicated viewer texture yet.',
      materialTitle,
      [createViewerNoticeOption(materialTitle, 2, options.material)]
    );
  }

  if (options.color === COLOR_CUSTOM_ID) {
    const colorTitle = getOptionDisplayName('color', options.color, 'Custom epoxy color');
    pushViewerNotice(
      notices,
      'Custom epoxy color',
      'Custom epoxy colors are mixed to spec, so the viewer keeps the standard resin preview.',
      formatCustomSelectionName(colorTitle, 'Custom epoxy color'),
      [createViewerNoticeOption(formatCustomSelectionName(colorTitle, 'Custom epoxy color'), 2, options.color)]
    );
  }

  const selectedGradientId = options['color-gradient'] || null;
  if (selectedGradientId === COLOR_GRADIENT_CUSTOM_ID) {
    const gradientTitle = getOptionDisplayName('color-gradient', selectedGradientId, 'Custom epoxy gradient');
    pushViewerNotice(
      notices,
      'Custom epoxy gradient',
      'Custom gradient transitions are quoted to spec and are not rendered in the viewer.',
      formatCustomSelectionName(gradientTitle, 'Custom epoxy gradient'),
      [createViewerNoticeOption(formatCustomSelectionName(gradientTitle, 'Custom epoxy gradient'), 2, selectedGradientId)]
    );
  } else if (
    selectedGradientId === COLOR_GRADIENT_SINGLE_COLOR_ID
    && !VIEWER_SINGLE_COLOR_RENDERED_COLOR_IDS.has(options.color)
  ) {
    const gradientTitle = getOptionDisplayName('color-gradient', selectedGradientId, 'Single color epoxy');
    pushViewerNotice(
      notices,
      'Single color epoxy',
      'Single-color epoxy is not rendered for multi-color epoxy palettes in the local 3D viewer yet.',
      formatSelectionWithDescriptor(gradientTitle, 'epoxy'),
      [createViewerNoticeOption(formatSelectionWithDescriptor(gradientTitle, 'epoxy'), 2, selectedGradientId)]
    );
  } else if (
    selectedGradientId
    && selectedGradientId !== COLOR_GRADIENT_SINGLE_COLOR_ID
    && selectedGradientId !== COLOR_GRADIENT_LIGHT_CENTER_ID
    && selectedGradientId !== COLOR_GRADIENT_DARK_TO_LIGHT_ID
  ) {
    const gradientTitle = getOptionDisplayName('color-gradient', selectedGradientId, 'Epoxy gradient');
    pushViewerNotice(
      notices,
      'Epoxy gradient',
      'Gradient transitions are not rendered in the local 3D viewer yet.',
      formatSelectionWithDescriptor(gradientTitle, 'gradient'),
      [createViewerNoticeOption(formatSelectionWithDescriptor(gradientTitle, 'gradient'), 2, selectedGradientId)]
    );
  }

  if (options['leg-finish'] === LEG_FINISH_CUSTOM_ID) {
    const legFinishTitle = getOptionDisplayName('leg-finish', options['leg-finish'], 'Custom leg finish');
    pushViewerNotice(
      notices,
      'Custom leg finish',
      'The viewer uses a neutral stand-in because custom metal finishes are finalized after quoting.',
      formatCustomSelectionName(legFinishTitle, 'Custom leg finish'),
      [createViewerNoticeOption(formatCustomSelectionName(legFinishTitle, 'Custom leg finish'), 5, options['leg-finish'])]
    );
  }

  const legNotice = getLegPreviewNotice(manifest, modelId);
  if (legNotice) pushViewerNotice(notices, legNotice.title, legNotice.reason, legNotice.selectionNames, legNotice.selectionOptions);

  const selectedAddons = Array.isArray(options.addon) ? options.addon : [];
  if (selectedAddons.some((addonId) => MONITOR_ARM_ADDON_IDS.has(addonId))) {
    const monitorArmIds = selectedAddons.filter((addonId) => MONITOR_ARM_ADDON_IDS.has(addonId));
    const monitorArmNames = monitorArmIds
      .map((addonId) => getOptionDisplayName('addon', addonId, 'Monitor arm'));
    pushViewerNotice(
      notices,
      'Monitor arms',
      'Monitor arms are installed to spec and are not shown in the 3D viewer.',
      monitorArmNames,
      monitorArmIds.map((addonId) => createViewerNoticeOption(getOptionDisplayName('addon', addonId, 'Monitor arm'), 6, addonId))
    );
  }
  if (selectedAddons.includes(WATERFALL_ART_ADDON_ID)) {
    pushViewerNotice(
      notices,
      'Waterfall art',
      'Waterfall art is quoted to spec and is not shown in the standard viewer.',
      getOptionDisplayName('addon', WATERFALL_ART_ADDON_ID, 'Waterfall art'),
      [createViewerNoticeOption(getOptionDisplayName('addon', WATERFALL_ART_ADDON_ID, 'Waterfall art'), 6, WATERFALL_ART_ADDON_ID)]
    );
  }
  if (selectedAddons.some((addonId) => EDGE_PROFILE_VIEWER_ADDON_IDS.has(addonId))) {
    const edgeProfileNames = selectedAddons
      .filter((addonId) => EDGE_PROFILE_VIEWER_ADDON_IDS.has(addonId))
      .map((addonId) => getOptionDisplayName('addon', addonId, 'Edge profile'));
    pushViewerNotice(
      notices,
      'Edge profile',
      'Edge profile changes are not modeled in the local viewer yet.',
      edgeProfileNames,
      selectedAddons
        .filter((addonId) => EDGE_PROFILE_VIEWER_ADDON_IDS.has(addonId))
        .map((addonId) => createViewerNoticeOption(getOptionDisplayName('addon', addonId, 'Edge profile'), 6, addonId))
    );
  }
  if (selectedAddons.includes('addon-squoval')) {
    pushViewerNotice(
      notices,
      'Squoval design',
      'Squoval changes the tabletop footprint and needs a dedicated tabletop source model before it can be shown accurately.',
      getOptionDisplayName('addon', 'addon-squoval', 'Squoval')
    );
  }
  if (
    selectedAddons.includes('addon-angled-corners')
    && selectedAddons.includes(CHAMFERED_EDGE_ADDON_ID)
  ) {
    pushViewerNotice(
      notices,
      'Angled corners with chamfered edges',
      'This combined edge treatment is not shown in the local 3D viewer.',
      [
        getOptionDisplayName('addon', 'addon-angled-corners', 'Angled corners'),
        getOptionDisplayName('addon', CHAMFERED_EDGE_ADDON_ID, 'Chamfered edges')
      ]
    );
  }
  if (
    selectedAddons.includes(LOWER_SHELF_ADDON_ID)
    && !isLowerShelfCompatibleContext({ modelId, legId: options.legs || null })
  ) {
    pushViewerNotice(
      notices,
      'Lower shelf',
      'Lower shelf geometry is only shown for compatible coffee table bases.',
      getOptionDisplayName('addon', LOWER_SHELF_ADDON_ID, 'Lower shelf'),
      [createViewerNoticeOption(getOptionDisplayName('addon', LOWER_SHELF_ADDON_ID, 'Lower shelf'), 6, LOWER_SHELF_ADDON_ID)]
    );
  }
  if (selectedAddons.includes('addon-embedded-logo')) {
    pushViewerNotice(
      notices,
      'Embedded logo',
      'Embedded logo placement is laid out to spec and is not shown in the standard viewer.',
      getOptionDisplayName('addon', 'addon-embedded-logo', 'Embedded logo'),
      [createViewerNoticeOption(getOptionDisplayName('addon', 'addon-embedded-logo', 'Embedded logo'), 6, 'addon-embedded-logo')]
    );
  }
  if (selectedAddons.includes('addon-custom-river')) {
    pushViewerNotice(
      notices,
      'Custom river design',
      'Custom river layouts are quoted to spec and do not have a standard 3D preview.',
      getOptionDisplayName('addon', 'addon-custom-river', 'Custom river design'),
      [createViewerNoticeOption(getOptionDisplayName('addon', 'addon-custom-river', 'Custom river design'), 6, 'addon-custom-river')]
    );
  }
  if (selectedAddons.some((addonId) => TECH_VIEWER_ADDON_IDS.has(addonId))) {
    const techAddonNames = selectedAddons
      .filter((addonId) => TECH_VIEWER_ADDON_IDS.has(addonId))
      .map((addonId) => getOptionDisplayName('addon', addonId, 'Tech add-on'));
    pushViewerNotice(
      notices,
      'Tech add-ons',
      'Power, data, and lighting hardware is installed to spec and is not shown in the 3D viewer.',
      techAddonNames,
      selectedAddons
        .filter((addonId) => TECH_VIEWER_ADDON_IDS.has(addonId))
        .map((addonId) => createViewerNoticeOption(getOptionDisplayName('addon', addonId, 'Tech add-on'), 6, addonId))
    );
  }

  return notices;
}

function applyViewerSupportNotice(manifest = {}, modelId) {
  if (!dom.surface || dom.surface.dataset.viewerState !== 'ready') return;
  const notice = summarizeViewerNotices(collectViewerSelectionNotices(manifest, modelId));
  if (!notice) {
    hideStatusBox();
    return;
  }

  showStatusBox({
    title: notice.title,
    copy: notice.copy,
    loading: false,
    options: notice.options
  });
  setLiveStatus(`${getModelTitle(modelId)} 3D preview loaded. ${notice.copy}`);
}

async function syncViewerSupportNotice(modelId) {
  if (!initialized || !modelId) {
    hideStatusBox();
    return;
  }

  if (!dom.surface || dom.surface.dataset.viewerState !== 'ready') return;

  const manifest = await loadManifest();
  const selectedModelId = state && state.selections ? state.selections.model : null;
  if (!manifest || selectedModelId !== modelId || !currentRenderRoot) return;
  applyViewerSupportNotice(manifest, modelId);
}

function applyViewerTheme() {
  if (!scene || !floorMesh) return;
  const resolvedTheme = document.body?.getAttribute('data-resolved-theme')
    || document.documentElement.getAttribute('data-resolved-theme')
    || 'light';
  const isDark = resolvedTheme === 'dark';

  scene.background = new THREE.Color(isDark ? 0x0f172a : 0xf3f7fb);
  floorMesh.material.color.setHex(isDark ? 0x1b2538 : 0xe7eef6);
  if (roomGroup) {
    roomGroup.children.forEach((mesh) => {
      mesh.material.color.setHex(mesh.name === 'room-floor'
        ? (isDark ? 0x364152 : 0xd5cec2)
        : (isDark ? 0x596474 : 0xe5e1d9));
    });
  }
}

function createRoom() {
  roomGroup = new THREE.Group();
  roomGroup.name = 'preview-room';
  ['room-floor', 'room-back-wall', 'room-side-wall'].forEach((name) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 })
    );
    mesh.name = name;
    mesh.receiveShadow = true;
    roomGroup.add(mesh);
  });
  roomGroup.visible = roomVisible;
  scene.add(roomGroup);
}

function fitRoomToTable(metrics) {
  if (!roomGroup) return;
  const { size, target, maxDim } = metrics;
  // Keep ample circulation space around every table without affecting camera framing.
  const clearance = maxDim * 0.75;
  const width = size.x + clearance * 2;
  const depth = size.z + clearance * 2;
  const height = Math.max(size.y * 2.5, maxDim * 1.1);
  const ground = -0.012;
  const [floor, back, side] = roomGroup.children;
  floor.rotation.x = -Math.PI / 2;
  floor.scale.set(width, depth, 1);
  floor.position.set(target.x, ground, target.z);
  back.scale.set(width, height, 1);
  back.position.set(target.x, ground + height / 2, target.z - depth / 2);
  side.rotation.y = Math.PI / 2;
  side.scale.set(depth, height, 1);
  side.position.set(target.x - width / 2, ground + height / 2, target.z);
}

function setRoomVisible(visible) {
  roomVisible = Boolean(visible);
  if (roomGroup) roomGroup.visible = roomVisible;
  if (floorMesh) floorMesh.visible = !roomVisible;
  const checkbox = document.getElementById('viewer-toggle-room');
  if (checkbox) checkbox.checked = roomVisible;
}

function syncLegControls() {
  const modelId = state.selections?.model || null;
  const legId = getSelectedOption('legs');
  if (modelId !== legVisibilityModel || legId !== legVisibilitySelection) {
    legsVisible = !!legId && legId !== LEG_NONE_ID;
    fallbackLegPreview = false;
    legVisibilityModel = modelId;
    legVisibilitySelection = legId;
  }
  const checkbox = document.getElementById('viewer-toggle-legs');
  if (checkbox) {
    checkbox.checked = legsVisible;
    checkbox.disabled = legId === LEG_NONE_ID;
  }
  const status = document.getElementById('viewer-leg-status');
  if (status) status.textContent = legId === LEG_NONE_ID
    ? 'No legs in this configuration'
    : (!legId && fallbackLegPreview ? 'Squared preview only' : '');
}

function applyLegVisibility(root = currentRenderRoot) {
  if (!root) return;
  root.children.forEach((part) => {
    if (getPartConfig(part).role !== 'leg') return;
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (!legMeshVisibilityDefaults.has(mesh)) {
        legMeshVisibilityDefaults.set(mesh, { castShadow: mesh.castShadow });
      }
      mesh.castShadow = legsVisible && legMeshVisibilityDefaults.get(mesh).castShadow;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.filter(Boolean).forEach((material) => {
        if (!legMaterialVisibilityDefaults.has(material)) {
          legMaterialVisibilityDefaults.set(material, {
            opacity: material.opacity,
            transparent: material.transparent,
            depthWrite: material.depthWrite
          });
        }
        const original = legMaterialVisibilityDefaults.get(material);
        const transparent = legsVisible ? original.transparent : true;
        if (material.transparent !== transparent) {
          material.transparent = transparent;
          material.needsUpdate = true;
        }
        material.opacity = original.opacity * (legsVisible ? 1 : 0.05);
        material.depthWrite = legsVisible ? original.depthWrite : false;
      });
    });
  });
}

function syncChairControls() {
  const supported = ['mdl-dining', 'mdl-conference'].includes(state.selections?.model);
  const option = document.getElementById('viewer-chair-option');
  const checkbox = document.getElementById('viewer-toggle-chairs');
  if (option) option.hidden = !supported;
  if (!supported) {
    chairsEnabled = false;
    chairRequestToken += 1;
    if (chairPreview) chairPreview.hide();
    if (dom.surface) dom.surface.dataset.viewerChairCount = '0';
  }
  if (checkbox) checkbox.checked = chairsEnabled;
  return supported;
}

async function syncChairPreview() {
  const supported = syncChairControls();
  const request = ++chairRequestToken;
  const status = document.getElementById('viewer-chair-status');
  if (!supported || !chairsEnabled || !currentRenderRoot || dom.surface?.dataset.viewerState !== 'ready') {
    if (chairPreview) chairPreview.hide();
    if (status) status.textContent = '';
    if (dom.surface) dom.surface.dataset.viewerChairCount = '0';
    return;
  }
  try {
    if (!chairPreview) {
      if (status) status.textContent = 'Loading chairs…';
      if (!chairPreviewPromise) {
        chairPreviewPromise = import('./chairPreview.js')
          .then((module) => module.createChairPreview(scene))
          .then((preview) => { chairPreview = preview; return preview; })
          .catch((error) => { chairPreviewPromise = null; throw error; });
      }
      await chairPreviewPromise;
    }
    // A late download must not re-show chairs after disabling or changing models.
    if (request !== chairRequestToken) return;
    const selected = {
      ...getSelectedDimensions(chairConfig || {}),
      modelId: state.selections.model,
      presetId: state.selections.dimensionsDetail?.presetId || state.selections.options?.dimensions
    };
    const bounds = getFramingBounds(currentRenderRoot);
    if (!bounds) return;
    const count = chairPreview.update(selected, bounds);
    if (dom.surface) dom.surface.dataset.viewerChairCount = String(count);
    if (status) status.textContent = `${count} chairs · estimated`;
  } catch (error) {
    if (request !== chairRequestToken) return;
    chairsEnabled = false;
    syncChairControls();
    if (status) status.textContent = 'Chairs unavailable. Toggle to retry.';
    console.warn('[Viewer] Chair preview unavailable', error);
  }
}

function applyUChannelMaterial(material) {
  if (!material) return;
  if ('color' in material && material.color && typeof material.color.setHex === 'function') {
    material.color.setHex(0x111111);
  }
  if ('metalness' in material) material.metalness = 0.65;
  if ('roughness' in material) material.roughness = 0.72;
  if ('envMapIntensity' in material) material.envMapIntensity = 0.8;
  material.name = material.name || 'Matte Black U-Channel';
  material.needsUpdate = true;
}

function configureModelMeshes(root, config = {}) {
  const receiveModelShadows = config && config.receiveModelShadows === true;
  const usesUChannelMaterial = config && config.role === U_CHANNEL_ROLE;
  root.traverse((child) => {
    if (!child.isMesh) return;

    if (child.geometry && !child.geometry.getAttribute('normal') && typeof child.geometry.computeVertexNormals === 'function') {
      child.geometry.computeVertexNormals();
    }

    child.castShadow = true;
    child.receiveShadow = receiveModelShadows;
    child.frustumCulled = false;

    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => {
      if (!material) return;
      if (usesUChannelMaterial) applyUChannelMaterial(material);
      if ('shadowSide' in material) material.shadowSide = THREE.FrontSide;
      material.needsUpdate = true;
    });
  });
}

function replaceCurrentRenderRoot(nextRoot) {
  if (currentRenderRoot && currentRenderRoot.parent) {
    currentRenderRoot.parent.remove(currentRenderRoot);
    disposeObject3D(currentRenderRoot);
  }
  currentRenderRoot = nextRoot;
  if (scene && currentRenderRoot) scene.add(currentRenderRoot);
  setActiveResinPreviewMaterialsFromRoot(currentRenderRoot);
}

function clearCurrentRenderRoot() {
  if (currentRenderRoot && currentRenderRoot.parent) {
    currentRenderRoot.parent.remove(currentRenderRoot);
    disposeObject3D(currentRenderRoot);
  }
  activeResinPreviewMaterials = [];
  currentRenderRoot = null;
  displayedModelId = null;
  displayedRenderSignature = null;
  syncTabletopGlareLight(null);
}

function getFramingBounds(root) {
  if (!root) return null;

  root.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3();
  let hasVisibleBounds = false;

  root.children.forEach((child) => {
    if (!child || child.visible === false || child.name === GLASS_TOP_PART_NAME) return;

    const childBounds = new THREE.Box3().setFromObject(child);
    if (childBounds.isEmpty()) return;

    if (!hasVisibleBounds) {
      bounds.copy(childBounds);
      hasVisibleBounds = true;
      return;
    }

    bounds.union(childBounds);
  });

  return hasVisibleBounds ? bounds : null;
}

function getModelFramingMetrics(root) {
  if (!root) return null;
  const bounds = getFramingBounds(root);

  if (!bounds || bounds.isEmpty()) throw new Error('Loaded model has no visible bounds.');

  const size = bounds.getSize(new THREE.Vector3());
  const target = bounds.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 1);
  return { bounds, size, target, maxDim };
}

function applyFramingMetrics(metrics, config = {}, { preserveView = false, previousTarget = null } = {}) {
  if (!metrics || !camera || !controls) return null;
  const { size, target, maxDim } = metrics;
  const cameraSettings = getCameraSettings(config);
  camera.near = Math.max(0.1, maxDim / 100);
  camera.far = Math.max(120, maxDim * 20);
  camera.updateProjectionMatrix();
  controls.minDistance = Math.max(0.5, maxDim * cameraSettings.minDistanceMultiplier);
  controls.maxDistance = Math.max(controls.minDistance + 1, maxDim * cameraSettings.maxDistanceMultiplier);

  if (preserveView) {
    const anchorTarget = previousTarget instanceof THREE.Vector3
      ? previousTarget
      : controls.target.clone();
    const delta = target.clone().sub(anchorTarget);
    camera.position.add(delta);
    controls.target.add(delta);
    controls.update();
  } else {
    const offset = new THREE.Vector3(
      Number(cameraSettings.offset[0]) || FALLBACK_CAMERA_OFFSET[0],
      Number(cameraSettings.offset[1]) || FALLBACK_CAMERA_OFFSET[1],
      Number(cameraSettings.offset[2]) || FALLBACK_CAMERA_OFFSET[2]
    );
    const cameraPosition = target.clone().add(offset.multiplyScalar(maxDim));
    camera.position.copy(cameraPosition);
    controls.target.copy(target);
    controls.update();
    controls.saveState();
    defaultCameraPosition = camera.position.clone();
    defaultCameraTarget = controls.target.clone();
  }

  if (preserveView) {
    if (controls.minDistance > controls.maxDistance) {
      controls.maxDistance = controls.minDistance + 1;
    }
  }
  controls.update();

  if (floorMesh) {
    const floorScale = Math.max(maxDim * 3, 6);
    floorMesh.scale.setScalar(floorScale);
  }
  fitRoomToTable(metrics);

  return {
    size: {
      x: Number(size.x.toFixed(3)),
      y: Number(size.y.toFixed(3)),
      z: Number(size.z.toFixed(3))
    },
    maxDim: Number(maxDim.toFixed(3)),
    target: {
      x: Number(target.x.toFixed(3)),
      y: Number(target.y.toFixed(3)),
      z: Number(target.z.toFixed(3))
    }
  };
}

function frameModel(root, config = {}, options = {}) {
  if (!root || !camera || !controls) return null;
  const metrics = getModelFramingMetrics(root);
  const framing = applyFramingMetrics(metrics, config, options);
  syncTabletopGlareLight(root);
  return framing;
}

async function loadManifest() {
  if (!manifestPromise) {
    log.info('Requesting viewer manifest', { path: VIEWER_MANIFEST_PATH });
    manifestPromise = loadData(VIEWER_MANIFEST_PATH);
  }
  const manifest = await manifestPromise;
  if (manifest && !hasLoggedManifestSummary) {
    hasLoggedManifestSummary = true;
    log.info('Viewer manifest loaded', {
      path: VIEWER_MANIFEST_PATH,
      modelIds: Object.keys(manifest.models || {})
    });
  } else if (!manifest) {
    log.warn('Viewer manifest failed to load', { path: VIEWER_MANIFEST_PATH });
  }
  return manifest && typeof manifest === 'object' ? manifest : null;
}

function resolveViewerConfig(manifest, modelId) {
  if (!manifest || !modelId) return null;
  const defaults = manifest.defaults && typeof manifest.defaults === 'object' ? manifest.defaults : {};
  const modelEntry = manifest.models && typeof manifest.models === 'object' ? manifest.models[modelId] : null;
  if (!modelEntry || typeof modelEntry !== 'object') return null;
  const designEntry = manifest.designs?.[getSelections().design] || {};
  const defaultDimensionRules = defaults.dimensionRules && typeof defaults.dimensionRules === 'object'
    ? defaults.dimensionRules
    : {};
  const modelDimensionRules = modelEntry.dimensionRules && typeof modelEntry.dimensionRules === 'object'
    ? modelEntry.dimensionRules
    : null;
  const camera = {
    ...(defaults.camera && typeof defaults.camera === 'object' ? defaults.camera : {}),
    ...(modelEntry.camera && typeof modelEntry.camera === 'object' ? modelEntry.camera : {})
  };
  const dimensionRules = {
    ...defaultDimensionRules,
    ...(modelDimensionRules || {}),
    baseDimensions: {
      ...(defaultDimensionRules.baseDimensions && typeof defaultDimensionRules.baseDimensions === 'object'
        ? defaultDimensionRules.baseDimensions
        : {}),
      ...(modelDimensionRules && modelDimensionRules.baseDimensions && typeof modelDimensionRules.baseDimensions === 'object'
        ? modelDimensionRules.baseDimensions
        : {})
    },
    heightOptions: {
      ...(defaultDimensionRules.heightOptions && typeof defaultDimensionRules.heightOptions === 'object'
        ? defaultDimensionRules.heightOptions
        : {}),
      ...(modelDimensionRules && modelDimensionRules.heightOptions && typeof modelDimensionRules.heightOptions === 'object'
        ? modelDimensionRules.heightOptions
        : {})
    },
    partBehaviors: {
      ...(defaultDimensionRules.partBehaviors && typeof defaultDimensionRules.partBehaviors === 'object'
        ? defaultDimensionRules.partBehaviors
        : {}),
      ...(modelDimensionRules && modelDimensionRules.partBehaviors && typeof modelDimensionRules.partBehaviors === 'object'
        ? modelDimensionRules.partBehaviors
        : {})
    }
  };
  const selectionContext = getCurrentViewerSelectionContext(modelId, { dimensionRules });
  const legPreviewContext = !selectionContext.legId && fallbackLegPreview
    ? { ...selectionContext, legId: 'leg-sample-04', tubeId: selectionContext.tubeId || 'tube-1x3' }
    : selectionContext;
  const modelContract = mergeModelContract(
    mergeModelContract(defaults.modelContract, modelEntry.modelContract, dimensionRules),
    designEntry.modelContract,
    dimensionRules
  );

  const resolvedConfig = {
    ...defaults,
    ...modelEntry,
    parts: [
      ...getRenderableParts({ parts: designEntry.parts || defaults.parts || [] }),
      ...getConfiguredLegParts(manifest, modelId, legPreviewContext),
      ...buildUChannelRenderableParts(selectionContext)
    ],
    camera,
    dimensionRules,
    modelContract
  };
  reportModelContractWarnings(resolvedConfig);
  return resolvedConfig;
}

async function buildRenderAsset(partConfig, index = 0) {
  if (!loader) loader = new GLTFLoader();
  const assetPath = partConfig && typeof partConfig.assetPath === 'string' ? partConfig.assetPath : '';
  if (!assetPath) throw new Error('No asset path configured for viewer model.');

  const gltf = await loader.loadAsync(assetPath);
  const sourceRoot = gltf.scene || (Array.isArray(gltf.scenes) ? gltf.scenes[0] : null);
  if (!sourceRoot) throw new Error('GLB did not contain a scene.');

  const assetRoot = new THREE.Group();
  assetRoot.name = partConfig.name || `viewer-part-${index + 1}`;
  assetRoot.userData.partConfig = {
    role: partConfig.role || '',
    placement: partConfig.placement || '',
    layout: partConfig.layout || '',
    legId: partConfig.legId || '',
    preserveFrameScale: partConfig.preserveFrameScale === true,
    scaleLengthWithTabletop: partConfig.scaleLengthWithTabletop === true,
    endSetback: Number(partConfig.endSetback),
    maxLength: Number(partConfig.maxLength),
    preserveMaterial: partConfig.preserveMaterial === true,
    fitToSelectedDimensions: partConfig.fitToSelectedDimensions === true,
    textureRotation: typeof partConfig.textureRotation === 'number' ? partConfig.textureRotation : null,
    tubeFallbackScale: Number.isFinite(Number(partConfig.tubeFallbackScale))
      ? Number(partConfig.tubeFallbackScale)
      : 1
  };
  assetRoot.add(sourceRoot);
  assetRoot.scale.copy(getScaleVector(partConfig.scale));
  applySurfaceInsetTransform(assetRoot, partConfig);
  assetRoot.rotation.set(
    Number(partConfig.rotation[0]) || 0,
    Number(partConfig.rotation[1]) || 0,
    Number(partConfig.rotation[2]) || 0
  );

  await applyConfiguredMaterialSource(assetRoot, partConfig);
  configureModelMeshes(assetRoot, partConfig);

  const initialBounds = new THREE.Box3().setFromObject(assetRoot);
  if (initialBounds.isEmpty()) throw new Error('Loaded model has no mesh bounds.');

  const center = initialBounds.getCenter(new THREE.Vector3());
  assetRoot.position.set(-center.x, -initialBounds.min.y, -center.z);
  assetRoot.position.x += Number(partConfig.positionOffset[0]) || 0;
  assetRoot.position.y += Number(partConfig.positionOffset[1]) || 0;
  assetRoot.position.z += Number(partConfig.positionOffset[2]) || 0;
  assetRoot.position.x += Number(partConfig.surfaceInsetOffset[0]) || 0;
  assetRoot.position.y += Number(partConfig.surfaceInsetOffset[1]) || 0;
  assetRoot.position.z += Number(partConfig.surfaceInsetOffset[2]) || 0;

  return assetRoot;
}

async function buildRenderRoot(config) {
  const renderableParts = getRenderableParts(config);
  if (!renderableParts.length) throw new Error('No asset path configured for viewer model.');

  const renderRoot = new THREE.Group();
  renderRoot.name = `viewer-model-${requestedModelId || 'selection'}`;

  const parts = await Promise.all(renderableParts.map((partConfig, index) => buildRenderAsset(partConfig, index)));
  parts.forEach((partRoot) => renderRoot.add(partRoot));
  renderRoot.add(createGlassTopPart());
  renderRoot.add(createWaterfallPart());
  renderRoot.add(createLowerShelfPart());
  await applySelectedTabletopMaterial(renderRoot);
  await applySelectedTabletopSheen(renderRoot);
  await applySelectedTabletopTint(renderRoot);
  await applySelectedLowerShelfMaterial(renderRoot);
  await applySelectedResinPreview(renderRoot);
  await applySelectedLegFinish(renderRoot);
  captureRenderRootBaseState(renderRoot);
  applyConfiguredPartTransforms(renderRoot, config);

  return renderRoot;
}

async function refreshCurrentRenderState(modelId) {
  if (!initialized || !currentRenderRoot || !modelId) return;

  const manifest = await loadManifest();
  if (!manifest) return;

  const config = resolveViewerConfig(manifest, modelId);
  if (!config) return;

  const previousMetrics = getModelFramingMetrics(currentRenderRoot);
  const previousTarget = previousMetrics ? previousMetrics.target.clone() : controls.target.clone();
  const scaleMap = applyConfiguredPartTransforms(currentRenderRoot, config);
  const framing = frameModel(currentRenderRoot, config, { preserveView: true, previousTarget });
  log.info('Applied viewer state transforms', {
    modelId,
    scales: scaleMap
      ? {
        length: Number(scaleMap.length.toFixed(3)),
        width: Number(scaleMap.width.toFixed(3)),
        height: Number(scaleMap.height.toFixed(3))
      }
      : null,
    selection: scaleMap ? scaleMap.selectedDimensions : null,
    framing
  });
  showReadyState(modelId, config, manifest);
}

function showEmptyState() {
  pendingRequestToken += 1;
  isLoading = false;
  requestedModelId = null;
  clearCurrentRenderRoot();
  log.info('Showing viewer empty state');
  setViewerState('empty');
  hideStatusBox();
  setLiveStatus('3D preview ready. Choose a model to begin.');
}

function showErrorState(title, errorCopy = ERROR_COPY) {
  isLoading = false;
  log.warn('Showing viewer error state', { title, errorCopy });
  setViewerState('error', { errorCopy });
  hideStatusBox();
  setLiveStatus(`3D preview unavailable for ${title}.`);
}

function showReadyState(modelId, config = {}, manifest = null) {
  const title = getModelTitle(modelId, config);
  log.info('Showing viewer ready state', { modelId, title });
  setViewerState('ready');
  setLiveStatus(`${title} 3D preview loaded.`);
  applyViewerSupportNotice(manifest || {}, modelId);
  syncLegControls();
  applyLegVisibility();
  chairConfig = config;
  void syncChairPreview();
}

export async function updateModel(modelId, { force = false } = {}) {
  if (!initialized) return;
  syncLegControls();

  if (!modelId) {
    showEmptyState();
    return;
  }

  if (!force && isLoading && requestedModelId === modelId) return;

  log.info('Viewer update requested', { modelId, force });
  const manifest = await loadManifest();
  if (!manifest) {
    showErrorState(getModelTitle(modelId), ERROR_COPY);
    return;
  }

  const config = resolveViewerConfig(manifest, modelId);
  const renderableParts = getRenderableParts(config || {});
  if (!config || !renderableParts.length) {
    showErrorState(getModelTitle(modelId), MISSING_CONFIGURATION_MODEL_COPY);
    return;
  }
  const renderSignature = getRenderSignature(config);

  const title = getModelTitle(modelId, config);
  requestedModelId = modelId;
  log.info('Viewer config resolved', {
    modelId,
    title,
    assetPaths: getRenderAssetPaths(config),
    renderSignature,
    camera: getCameraSettings(config)
  });

  if (!force && currentRenderRoot && displayedModelId === modelId && displayedRenderSignature === renderSignature) {
    const previousMetrics = getModelFramingMetrics(currentRenderRoot);
    const previousTarget = previousMetrics ? previousMetrics.target.clone() : controls.target.clone();
    applyConfiguredPartTransforms(currentRenderRoot, config);
    const framing = frameModel(currentRenderRoot, config, { preserveView: true, previousTarget });
    log.info('Reused existing viewer asset for same model', { modelId, framing });
    showReadyState(modelId, config, manifest);
    return;
  }

  if (!force && currentRenderRoot && displayedRenderSignature === renderSignature) {
    displayedModelId = modelId;
    const previousMetrics = getModelFramingMetrics(currentRenderRoot);
    const previousTarget = previousMetrics ? previousMetrics.target.clone() : controls.target.clone();
    applyConfiguredPartTransforms(currentRenderRoot, config);
    const framing = frameModel(currentRenderRoot, config, { preserveView: true, previousTarget });
    log.info('Reused existing viewer asset across model mapping', { modelId, framing });
    showReadyState(modelId, config, manifest);
    return;
  }

  const requestToken = ++pendingRequestToken;
  isLoading = true;
  setViewerState('loading');
  showStatusBox({
    title: VIEWER_LOADING_STATUS.title,
    copy: VIEWER_LOADING_STATUS.copy,
    loading: true
  });
  setLiveStatus(`Loading ${title} 3D preview.`);

  try {
    // Keep the user's camera when the preview is rebuilt for same-model option changes.
    const preserveView = !!currentRenderRoot && displayedModelId === modelId && !!controls;
    const previousMetrics = preserveView ? getModelFramingMetrics(currentRenderRoot) : null;
    const previousTarget = previousMetrics ? previousMetrics.target.clone() : null;
    log.info('Starting GLB load', { modelId, assetPaths: getRenderAssetPaths(config) });
    const nextRoot = await buildRenderRoot(config);
    if (requestToken !== pendingRequestToken) {
      disposeObject3D(nextRoot);
      return;
    }

    replaceCurrentRenderRoot(nextRoot);
    displayedModelId = modelId;
    displayedRenderSignature = renderSignature;
    const framing = frameModel(nextRoot, config, preserveView ? { preserveView: true, previousTarget } : {});
    log.info('GLB load succeeded', {
      modelId,
      assetPaths: getRenderAssetPaths(config),
      framing
    });
    showReadyState(modelId, config, manifest);
  } catch (error) {
    log.warn('Failed to load 3D preview', { modelId, error });
    console.error('[Viewer] Failed to load 3D preview', {
      modelId,
      assetPaths: getRenderAssetPaths(config),
      error
    });
    if (requestToken !== pendingRequestToken) return;
    showErrorState(title, ERROR_COPY);
  } finally {
    if (requestToken === pendingRequestToken) isLoading = false;
  }
}

function orbitCamera(direction = 1) {
  if (!camera || !controls || !currentRenderRoot) return;
  const offset = camera.position.clone().sub(controls.target);
  const spherical = new THREE.Spherical().setFromVector3(offset);
  spherical.theta += (Math.PI / 8) * direction;
  const nextOffset = new THREE.Vector3().setFromSpherical(spherical);
  camera.position.copy(controls.target.clone().add(nextOffset));
  controls.update();
  syncTabletopGlareLight();
}

function zoomCamera(direction = 1) {
  if (!camera || !controls || !currentRenderRoot) return;
  const offset = camera.position.clone().sub(controls.target);
  const currentDistance = offset.length();
  const zoomScale = direction > 0 ? 0.84 : 1.18;
  const nextDistance = THREE.MathUtils.clamp(
    currentDistance * zoomScale,
    controls.minDistance || 0.5,
    controls.maxDistance || currentDistance
  );
  offset.setLength(nextDistance);
  camera.position.copy(controls.target.clone().add(offset));
  controls.update();
  syncTabletopGlareLight();
}

export function resetView() {
  if (!camera || !controls || !currentRenderRoot) return;
  camera.position.copy(defaultCameraPosition);
  controls.target.copy(defaultCameraTarget);
  controls.reset();
  controls.update();
  syncTabletopGlareLight();
}

export function resizeViewer() {
  if (!renderer || !camera || !dom.canvas) return;
  const width = dom.canvas.clientWidth;
  const height = dom.canvas.clientHeight;
  if (!width || !height) return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  if (debugAxisRenderer) {
    debugAxisRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    debugAxisRenderer.setSize(DEBUG_AXIS_SIZE, DEBUG_AXIS_SIZE, false);
  }
}

export function initViewerControls() {
  const actions = {
    'viewer-orbit-left': () => orbitCamera(-1),
    'viewer-orbit-right': () => orbitCamera(1),
    'viewer-zoom-in': () => zoomCamera(1),
    'viewer-zoom-out': () => zoomCamera(-1),
    'reset-view': () => resetView()
  };

  Object.entries(actions).forEach(([id, handler]) => {
    const button = document.getElementById(id);
    if (!button || button.dataset.viewerBound === 'true') return;
    button.addEventListener('click', handler);
    button.dataset.viewerBound = 'true';
  });

  const roomCheckbox = document.getElementById('viewer-toggle-room');
  if (roomCheckbox) {
    roomCheckbox.checked = roomVisible;
    if (roomCheckbox.dataset.viewerBound !== 'true') {
      roomCheckbox.addEventListener('change', () => setRoomVisible(roomCheckbox.checked));
      roomCheckbox.dataset.viewerBound = 'true';
    }
  }

  const chairCheckbox = document.getElementById('viewer-toggle-chairs');
  if (chairCheckbox && chairCheckbox.dataset.viewerBound !== 'true') {
    chairCheckbox.addEventListener('change', () => {
      chairsEnabled = chairCheckbox.checked;
      void syncChairPreview();
    });
    chairCheckbox.dataset.viewerBound = 'true';
  }
  syncChairControls();

  const legCheckbox = document.getElementById('viewer-toggle-legs');
  if (legCheckbox && legCheckbox.dataset.viewerBound !== 'true') {
    legCheckbox.addEventListener('change', () => {
      legsVisible = legCheckbox.checked;
      const needsFallback = legsVisible && !getSelectedOption('legs') && !fallbackLegPreview;
      if (needsFallback) fallbackLegPreview = true;
      syncLegControls();
      applyLegVisibility();
      if (needsFallback) void updateModel(state.selections?.model, { force: true });
    });
    legCheckbox.dataset.viewerBound = 'true';
  }
  syncLegControls();

  const retryButton = document.getElementById('viewer-retry');
  if (retryButton && retryButton.dataset.viewerBound !== 'true') {
    retryButton.addEventListener('click', () => {
      const modelId = (state && state.selections && state.selections.model) || requestedModelId;
      if (!modelId) return;
      void updateModel(modelId, { force: true });
    });
    retryButton.dataset.viewerBound = 'true';
  }
}

export async function initViewer() {
  dom.surface = document.getElementById('viewer');
  dom.canvas = document.getElementById('viewer-canvas');
  dom.statusBox = document.getElementById('viewer-status-box');
  dom.statusTitle = document.getElementById('viewer-status-box-title');
  dom.statusCopy = document.getElementById('viewer-status-box-copy');
  dom.statusSpinner = document.getElementById('viewer-status-spinner');
  dom.empty = document.getElementById('viewer-empty-state');
  dom.error = document.getElementById('viewer-error-state');
  dom.errorCopy = document.getElementById('viewer-error-copy');
  dom.liveRegion = document.getElementById('viewer-status');
  dom.retryButton = document.getElementById('viewer-retry');

  if (dom.statusCopy && dom.statusCopy.dataset.viewerBound !== 'true') {
    dom.statusCopy.addEventListener('click', (event) => {
      const button = event.target && event.target.closest
        ? event.target.closest('.viewer-status-option-link')
        : null;
      if (!button) return;
      const stageIndex = Number(button.dataset.stageIndex);
      const optionId = button.dataset.optionId || '';
      if (!Number.isInteger(stageIndex) || !optionId) return;
      event.preventDefault();
      document.dispatchEvent(new CustomEvent('request-tooltip-option-focus', {
        detail: { stageIndex, optionId }
      }));
    });
    dom.statusCopy.dataset.viewerBound = 'true';
  }

  if (!dom.surface || !dom.canvas) {
    log.warn('Viewer shell not found. Viewer initialization deferred.');
    return;
  }

  log.info('Initializing viewer shell', {
    hasSurface: !!dom.surface,
    hasCanvas: !!dom.canvas,
    hasEmptyState: !!dom.empty,
    hasControls: !!document.getElementById('viewer-controls')
  });

  if (initialized) {
    log.info('Viewer already initialized, refreshing size and state');
    resizeViewer();
    initViewerControls();
    await updateModel(state && state.selections ? state.selections.model : null);
    return;
  }

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.copy(defaultCameraPosition);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.className = 'viewer-webgl';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  dom.canvas.appendChild(renderer.domElement);
  log.info('Viewer renderer mounted', {
    canvasWidth: dom.canvas.clientWidth,
    canvasHeight: dom.canvas.clientHeight
  });

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnvironment = new RoomEnvironment();
  // Keep the PMREM blur below Three's sample cap so the environment map does not log clipping warnings.
  scene.environment = pmremGenerator.fromScene(roomEnvironment, ROOM_ENVIRONMENT_BLUR).texture;
  roomEnvironment.dispose();
  pmremGenerator.dispose();

  const ambientLight = new THREE.HemisphereLight(0xffffff, 0xcfd8e3, 1.15);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.7);
  keyLight.position.set(24, 34, 18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -80;
  keyLight.shadow.camera.right = 80;
  keyLight.shadow.camera.top = 80;
  keyLight.shadow.camera.bottom = -80;
  keyLight.shadow.bias = -0.00005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdfe9f7, 0.8);
  fillLight.position.set(-22, 14, 18);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 0.45);
  rimLight.position.set(-12, 20, -18);
  scene.add(rimLight);

  tabletopGlareLight = new THREE.DirectionalLight(TABLETOP_GLARE_LIGHT_COLOR, TABLETOP_GLARE_LIGHT_INTENSITY.default);
  tabletopGlareLight.name = 'tabletop-glare-light';
  tabletopGlareLight.visible = false;
  scene.add(tabletopGlareLight);
  scene.add(tabletopGlareLight.target);

  floorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(1, 80),
    new THREE.MeshStandardMaterial({
      color: 0xe7eef6,
      roughness: 0.98,
      metalness: 0.02
    })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -0.01;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);
  createRoom();

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
  controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = Math.PI / 2.02;
  controls.target.copy(defaultCameraTarget);
  controls.addEventListener('change', () => syncTabletopGlareLight());
  controls.update();

  applyViewerTheme();
  renderer.setAnimationLoop(() => {
    if (!renderer || !scene || !camera) return;
    if (controls) controls.update();
    updateResinPreviewMaterialsForView();
    renderer.render(scene, camera);
    renderDebugAxisIndicator();
  });

  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => resizeViewer());
    resizeObserver.observe(dom.canvas);
  }

  if (typeof MutationObserver === 'function' && document.body) {
    themeObserver = new MutationObserver(() => applyViewerTheme());
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-resolved-theme'] });
  }

  initialized = true;
  updateDebugAxisVisibility();
  initViewerControls();
  resizeViewer();
  showEmptyState();
  await updateModel(state && state.selections ? state.selections.model : null);
}

installViewerDebugConsoleApi();

window.addEventListener('resize', () => {
  if (resizeTimeout) clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => resizeViewer(), 120);
});

document.addEventListener('statechange', () => {
  if (!initialized) return;
  syncChairControls();
  syncLegControls();
  const nextModelId = state && state.selections ? state.selections.model : null;
  const nextDesignId = state && state.selections ? state.selections.design || null : null;
  const nextMaterialId = state && state.selections && state.selections.options
    ? state.selections.options.material || null
    : null;
  const nextFinishSheenId = state && state.selections && state.selections.options
    ? state.selections.options['finish-sheen'] || null
    : null;
  const nextFinishTintId = state && state.selections && state.selections.options
    ? state.selections.options['finish-tint'] || null
    : null;
  const nextColorId = state && state.selections && state.selections.options
    ? state.selections.options.color || null
    : null;
  const nextColorGradientId = state && state.selections && state.selections.options
    ? state.selections.options['color-gradient'] || null
    : null;
  const nextLegId = state && state.selections && state.selections.options
    ? state.selections.options.legs || null
    : null;
  const nextTubeId = state && state.selections && state.selections.options
    ? state.selections.options['tube-size'] || null
    : null;
  const nextLegFinishId = state && state.selections && state.selections.options
    ? state.selections.options['leg-finish'] || null
    : null;
  const nextAddonsSignature = JSON.stringify(
    state && state.selections && state.selections.options
      ? (state.selections.options.addon || null)
      : null
  );
  const nextDimensionsSignature = JSON.stringify(
    state && state.selections ? (state.selections.dimensionsDetail || null) : null
  );
  const modelChanged = nextModelId !== lastObservedModelId;
  const designChanged = nextDesignId !== lastObservedDesignId;
  const materialChanged = nextMaterialId !== lastObservedMaterialId;
  const finishSheenChanged = nextFinishSheenId !== lastObservedFinishSheenId;
  const finishTintChanged = nextFinishTintId !== lastObservedFinishTintId;
  const colorChanged = nextColorId !== lastObservedColorId;
  const colorGradientChanged = nextColorGradientId !== lastObservedColorGradientId;
  const legChanged = nextLegId !== lastObservedLegId;
  const tubeChanged = nextTubeId !== lastObservedTubeId;
  const legFinishChanged = nextLegFinishId !== lastObservedLegFinishId;
  const addonsChanged = nextAddonsSignature !== lastObservedAddonsSignature;
  const dimensionsChanged = nextDimensionsSignature !== lastObservedDimensionsSignature;

  if (nextModelId !== lastObservedModelId) {
    log.info('Viewer observed model selection change', {
      previousModelId: lastObservedModelId,
      nextModelId
    });
  }
  if (designChanged) {
    log.info('Viewer observed design selection change', {
      previousDesignId: lastObservedDesignId,
      nextDesignId
    });
  }
  if (materialChanged) {
    log.info('Viewer observed material selection change', {
      previousMaterialId: lastObservedMaterialId,
      nextMaterialId
    });
  }
  if (finishSheenChanged) {
    log.info('Viewer observed finish sheen selection change', {
      previousFinishSheenId: lastObservedFinishSheenId,
      nextFinishSheenId
    });
  }
  if (finishTintChanged) {
    log.info('Viewer observed finish tint selection change', {
      previousFinishTintId: lastObservedFinishTintId,
      nextFinishTintId
    });
  }
  if (colorChanged) {
    log.info('Viewer observed resin color selection change', {
      previousColorId: lastObservedColorId,
      nextColorId
    });
  }
  if (colorGradientChanged) {
    log.info('Viewer observed resin gradient selection change', {
      previousColorGradientId: lastObservedColorGradientId,
      nextColorGradientId
    });
  }
  if (legChanged) {
    log.info('Viewer observed leg selection change', {
      previousLegId: lastObservedLegId,
      nextLegId
    });
  }
  if (tubeChanged) {
    log.info('Viewer observed tube selection change', {
      previousTubeId: lastObservedTubeId,
      nextTubeId
    });
  }
  if (legFinishChanged) {
    log.info('Viewer observed leg finish selection change', {
      previousLegFinishId: lastObservedLegFinishId,
      nextLegFinishId
    });
  }
  if (addonsChanged) {
    log.info('Viewer observed addon selection change', {
      previousAddonsSignature: lastObservedAddonsSignature,
      nextAddonsSignature
    });
  }
  if (dimensionsChanged) {
    log.info('Viewer observed dimensions change', {
      previousDimensionsSignature: lastObservedDimensionsSignature,
      nextDimensionsSignature
    });
  }

  lastObservedModelId = nextModelId;
  lastObservedDesignId = nextDesignId;
  lastObservedMaterialId = nextMaterialId;
  lastObservedFinishSheenId = nextFinishSheenId;
  lastObservedFinishTintId = nextFinishTintId;
  lastObservedColorId = nextColorId;
  lastObservedColorGradientId = nextColorGradientId;
  lastObservedLegId = nextLegId;
  lastObservedTubeId = nextTubeId;
  lastObservedLegFinishId = nextLegFinishId;
  lastObservedAddonsSignature = nextAddonsSignature;
  lastObservedDimensionsSignature = nextDimensionsSignature;

  if (modelChanged) {
    void updateModel(nextModelId);
    return;
  }

  if ((materialChanged || finishSheenChanged || finishTintChanged || colorChanged || colorGradientChanged || legFinishChanged) && nextModelId) {
    void updateModel(nextModelId, { force: true });
    return;
  }

  if ((legChanged || tubeChanged || addonsChanged) && nextModelId) {
    void updateModel(nextModelId);
    return;
  }

  if ((designChanged || dimensionsChanged) && nextModelId) {
    void updateModel(nextModelId);
    return;
  }

});
