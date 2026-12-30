import { createLogger } from './logger.js';

const log = createLogger('Pricing');

function shouldLogPricing() {
  return typeof window !== 'undefined' && window.__wl_price_debug;
}

function isQuotedLabel(value) {
  return typeof value === 'string' && value.trim() && Number.isNaN(Number(value));
}

function normalizeNumericPrice(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function getHeightPriceForSelection(height) {
  if (height === 'bar') return 120;
  if (height === 'custom') return 250;
  return 0;
}

const DIMENSION_TIER_PRICE = 500;
const DIMENSION_TIER_STEPS = { length: 12, width: 6 };
const DIMENSION_BASELINES = {
  'mdl-coffee': { length: 24, width: 48 },
  'mdl-dining': { length: 72, width: 36 },
  'mdl-conference': { length: 72, width: 36 },
  'mdl-desk': { length: 60, width: 36 }
};

function getDimensionBaseline(modelId, detail) {
  const baseline = DIMENSION_BASELINES[modelId];
  if (baseline) return baseline;
  return {
    length: detail && typeof detail.length === 'number' ? detail.length : 0,
    width: detail && typeof detail.width === 'number' ? detail.width : 0
  };
}

function getTierCount(value, baseline, step) {
  if (!Number.isFinite(value) || !Number.isFinite(baseline) || !Number.isFinite(step) || step <= 0) return 0;
  const delta = value - baseline;
  if (delta <= 0) return 0;
  return Math.ceil(delta / step);
}

function getOversizeCharge(detail, dimensionsData) {
  const thresholds = dimensionsData && dimensionsData.oversizeThresholds ? dimensionsData.oversizeThresholds : null;
  if (!thresholds || !detail) return 0;
  let charge = 0;
  ['length', 'width'].forEach((axis) => {
    const threshold = thresholds[axis];
    const value = detail[axis];
    if (!threshold || !Number.isFinite(value) || !Number.isFinite(threshold.threshold)) return;
    if (value > threshold.threshold && threshold.charge != null) {
      charge += normalizeNumericPrice(threshold.charge);
    }
  });
  return charge;
}

function formatDimensionLabel(detail, preset) {
  if (detail && typeof detail === 'object') {
    const sizeParts = [];
    if (typeof detail.length === 'number') sizeParts.push(`${detail.length} in`);
    if (typeof detail.width === 'number') sizeParts.push(`${detail.width} in`);
    let sizeText = '';
    if (sizeParts.length === 2) sizeText = `${sizeParts[0]} x ${sizeParts[1]}`;
    else if (sizeParts.length === 1) sizeText = sizeParts[0];
    let heightText = '';
    if (detail.height === 'standard') heightText = 'standard height';
    else if (detail.height === 'bar') heightText = 'bar height';
    else if (detail.height === 'custom') {
      if (typeof detail.heightCustom === 'number') heightText = `custom height ${detail.heightCustom} in`;
      else heightText = 'custom height';
    }
    if (heightText) sizeText = sizeText ? `${sizeText}, ${heightText}` : heightText;
    if (sizeText) return sizeText;
  }
  if (preset && preset.title) return preset.title;
  return '';
}

function resolveDimensionPricing(state, dimensionsData) {
  const modelId = state.selections && state.selections.model;
  const dimSel = state.selections && state.selections.dimensionsDetail
    ? state.selections.dimensionsDetail
    : (state.selections && state.selections.options && state.selections.options.dimensions);

  if (!modelId || !dimSel) return { price: 0, label: '' };

  const detail = typeof dimSel === 'object' ? dimSel : null;
  const presetId = detail && detail.presetId && detail.presetId !== 'custom'
    ? detail.presetId
    : (typeof dimSel === 'string' && dimSel !== 'dimensions-custom' ? dimSel : null);
  const presets = dimensionsData && Array.isArray(dimensionsData.presets) ? dimensionsData.presets : [];
  let matchedPreset = null;

  if (presetId) {
    matchedPreset = presets.find(p => p.id === presetId) || null;
  }
  if (!matchedPreset && detail && typeof detail.length === 'number' && typeof detail.width === 'number') {
    matchedPreset = presets.find(p => p.length === detail.length && p.width === detail.width) || null;
  }

  const heightSelection = (detail && detail.height) || (matchedPreset && matchedPreset.height) || 'standard';
  const sitStandSelected = modelId === 'mdl-desk'
    && state.selections?.options?.legs === 'leg-sit-stand';
  const noLegsSelected = state.selections?.options?.legs === 'leg-none';
  const heightPrice = sitStandSelected || noLegsSelected ? 0 : getHeightPriceForSelection(heightSelection);
  let basePrice = 0;

  if (matchedPreset) {
    basePrice = normalizeNumericPrice(matchedPreset.price);
  } else if (detail && typeof detail.length === 'number' && typeof detail.width === 'number') {
    const length = detail.length;
    const width = detail.width;
    const baseline = getDimensionBaseline(modelId, detail);
    const lengthTiers = getTierCount(length, baseline.length, DIMENSION_TIER_STEPS.length);
    const widthTiers = getTierCount(width, baseline.width, DIMENSION_TIER_STEPS.width);
    basePrice = (lengthTiers + widthTiers) * DIMENSION_TIER_PRICE;
  }

  const oversizeCharge = detail ? getOversizeCharge(detail, dimensionsData) : 0;
  const total = basePrice + heightPrice + oversizeCharge;
  if (shouldLogPricing()) {
    log.debug('dimensions', { modelId, presetId, basePrice, heightPrice, oversizeCharge, total, detail });
  }

  const dimensionLabel = formatDimensionLabel(
    (sitStandSelected || noLegsSelected) && detail ? { ...detail, height: null, heightCustom: null } : detail,
    matchedPreset
  );
  return {
    price: total,
    label: sitStandSelected
      ? (dimensionLabel ? `${dimensionLabel}, sit/stand base` : 'Sit/stand base')
      : dimensionLabel
  };
}

// Calculate dimension price based on model and selected dimensions
function calculateDimensionPrice(state, dimensionsData) {
  return resolveDimensionPricing(state, dimensionsData).price;
}

const WATERFALL_EDGE_ADDONS = ['addon-waterfall-single', 'addon-waterfall-second'];
const CENTER_LEG_LENGTH_THRESHOLD = 130;
const CUSTOM_DESIGN_ID = 'des-custom';
const QUOTED_SEPARATELY_LABEL = 'Quoted separately';

function getModelBasePrice(designsData, modelId) {
  if (!Array.isArray(designsData) || !modelId) return 0;
  const customDesign = designsData.find(item => item && item.id === CUSTOM_DESIGN_ID);
  const customPrice = normalizeNumericPrice(customDesign && customDesign.prices ? customDesign.prices[modelId] : 0);
  if (customPrice > 0) return customPrice;

  let lowestPrice = Infinity;
  designsData.forEach((item) => {
    const candidate = normalizeNumericPrice(item && item.prices ? item.prices[modelId] : 0);
    if (candidate > 0 && candidate < lowestPrice) lowestPrice = candidate;
  });
  return Number.isFinite(lowestPrice) ? lowestPrice : 0;
}

export function getWaterfallEdgeCount(appState) {
  const addons = appState && appState.selections && appState.selections.options
    ? appState.selections.options.addon
    : null;
  if (!Array.isArray(addons)) return 0;
  return WATERFALL_EDGE_ADDONS.filter(id => addons.includes(id)).length;
}

export function requiresCenterLeg(appState) {
  const length = appState && appState.selections && appState.selections.dimensionsDetail
    ? appState.selections.dimensionsDetail.length
    : null;
  return typeof length === 'number' && length > CENTER_LEG_LENGTH_THRESHOLD;
}

export function getVisibleLegCount(appState) {
  const baseLegCount = requiresCenterLeg(appState) ? 3 : 2;
  const waterfallCount = getWaterfallEdgeCount(appState);
  if (waterfallCount >= 2) return baseLegCount > 2 ? 1 : 0;
  if (waterfallCount === 1) return Math.max(0, baseLegCount - 1);
  return baseLegCount;
}

export function getLegPriceMultiplier(appState) {
  return getVisibleLegCount(appState) / 2;
}

// Central pricing helper
// computePrice reads the canonical state and DOM (as a fallback) to produce a stable
// pricing breakdown { base, extras, total, breakdown }

export async function computePrice(state) {
  // Read base model price from state.pricing.base if available, otherwise try DOM
  let base = (state.pricing && typeof state.pricing.base === 'number') ? state.pricing.base : 0;
  const breakdown = [];
  let extras = 0;

  try {
    // Load cached data helper
    if (!window.__wl_stage_data_cache) window.__wl_stage_data_cache = {};
    async function _loadDataOnce(path) {
      if (window.__wl_stage_data_cache[path]) return window.__wl_stage_data_cache[path];
      try {
        const res = await fetch(path);
        if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
        const j = await res.json();
        window.__wl_stage_data_cache[path] = j;
        return j;
      } catch (e) {
        window.__wl_stage_data_cache[path] = null;
        return null;
      }
    }

    const dimensionsData = await _loadDataOnce('data/dimensions.json');

    // Resolve the base price from the selected model/design combination.
    if (state.selections && state.selections.model) {
      const modelId = state.selections.model;
      const modelsData = await _loadDataOnce('data/models.json');
      const modelEntry = Array.isArray(modelsData) ? modelsData.find(x => x && x.id === modelId) : null;
      const modelLabel = (modelEntry && modelEntry.title) || modelId;
      const designsData = await _loadDataOnce('data/designs.json');

      if (state.selections.design) {
        const designId = state.selections.design;
        let p = 0;
        let designLabel = designId;
        if (designsData && Array.isArray(designsData)) {
          const d = designsData.find(x => x.id === designId);
          if (d && d.prices && d.prices[modelId]) {
            p = normalizeNumericPrice(d.prices[modelId]);
          }
          if (d && d.title) designLabel = d.title;
        }

        if (designId === CUSTOM_DESIGN_ID) {
          const modelBasePrice = getModelBasePrice(designsData, modelId);
          if (modelBasePrice > 0) {
            base = modelBasePrice;
            breakdown.push({ id: modelId, type: 'model', price: base, label: modelLabel, isBase: true });
          }
          breakdown.push({
            id: designId,
            type: 'design',
            price: 0,
            label: designLabel,
            priceLabel: QUOTED_SEPARATELY_LABEL
          });
        } else {
          if (typeof p === 'number' && p > 0) base = p;
          breakdown.push({ id: designId, type: 'design', price: base, label: designLabel, isBase: true });
        }
      } else if (base > 0) {
        breakdown.push({ id: modelId, type: 'model', price: base, label: modelLabel, isBase: true });
      }
    }

    // Single-choice categories to include in breakdown
    const singleCategories = [
      { key: 'material', label: 'material' },
      { key: 'color', label: 'color' },
      { key: 'color-gradient', label: 'color-gradient' },
      { key: 'finish-coating', label: 'finish-coating' },
      { key: 'finish-sheen', label: 'finish-sheen' },
      { key: 'finish-tint', label: 'finish-tint' },
      { key: 'dimensions', label: 'dimensions' },
      { key: 'legs', label: 'legs' },
      { key: 'tube-size', label: 'tube-size' },
      { key: 'leg-finish', label: 'leg-finish' }
    ];

    // For each category try to resolve price from corresponding data files
    for (const cat of singleCategories) {
      const id = state.selections && state.selections.options ? state.selections.options[cat.key] : null;
      if (!id) continue;
      let p = 0;
      let label = id;
      let priceLabel = '';
      if (cat.key === 'dimensions') {
        // Calculate dynamic dimension price based on model and dimensions
        const dimensionInfo = resolveDimensionPricing(state, dimensionsData);
        p = dimensionInfo.price;
        label = dimensionInfo.label || label;
      } else {
        try {
          // map key to data path
          let path = null;
          if (cat.key === 'material') path = 'data/materials.json';
          else if (cat.key === 'color') path = 'data/colors.json';
          else if (cat.key === 'color-gradient') path = 'data/color-gradients.json';
          else if (cat.key === 'finish-coating' || cat.key === 'finish-sheen' || cat.key === 'finish-tint') path = 'data/finish.json';
          else if (cat.key === 'legs') path = 'data/legs.json';
          else if (cat.key === 'tube-size') path = 'data/tube-sizes.json';
          else if (cat.key === 'leg-finish') path = 'data/leg-finish.json';

          if (path) {
            const d = await _loadDataOnce(path);
            if (d) {
              if (Array.isArray(d)) {
                const entry = d.find(x => x.id === id);
                if (entry) {
                  label = entry.title || label;
                  if (isQuotedLabel(entry.price)) priceLabel = entry.price.trim();
                  p = normalizeNumericPrice(entry.price);
                }
              } else if (typeof d === 'object') {
                // finish.json has coatings and sheens
                const entry = (d.coatings || []).concat(d.sheens || []).concat(d.tints || []).find(x => x.id === id);
                if (entry) {
                  label = entry.title || label;
                  if (isQuotedLabel(entry.price)) priceLabel = entry.price.trim();
                  p = normalizeNumericPrice(entry.price);
                }
              }
            }
          }
        } catch (e) {
          // ignore and fallback to DOM
        }
        if (!p && !priceLabel) {
          const el = document.querySelector(`.option-card[data-id="${id}"]`);
          const priceAttr = el ? el.getAttribute('data-price') : null;
          if (isQuotedLabel(priceAttr)) priceLabel = priceAttr.trim();
          p = normalizeNumericPrice(priceAttr);
        }
      }
      if (cat.key === 'legs') {
        const legMultiplier = getLegPriceMultiplier(state);
        if (legMultiplier === 0) {
          p = 0;
          priceLabel = '';
        } else if (legMultiplier !== 1 && Number.isFinite(p)) {
          p *= legMultiplier;
        }
      }
      if (Number.isFinite(p) && p !== 0) extras += p;
      breakdown.push({ id, type: cat.label, price: p, label, priceLabel });
    }

    // Addons (multi-select)
    const addons = (state.selections && state.selections.options && Array.isArray(state.selections.options.addon)) ? state.selections.options.addon : [];
    if (addons.length) {
      const addonsData = await _loadDataOnce('data/addons.json');
      addons.forEach(id => {
        let p = 0;
        let label = id;
        let priceLabel = '';
        let foundAddon = false;
        if (addonsData && Array.isArray(addonsData)) {
          for (const group of addonsData) {
            if (group.options) {
              const option = group.options.find(o => o.id === id);
              if (option) {
                if (option.title && group.title) label = `${group.title}: ${option.title}`;
                else if (option.title) label = option.title;
                if (isQuotedLabel(option.price)) priceLabel = option.price.trim();
                p = normalizeNumericPrice(option.price);
                foundAddon = true;
                break;
              }
            }
            if (Array.isArray(group.subsections)) {
              for (const subsection of group.subsections) {
                if (!Array.isArray(subsection.options)) continue;
                const option = subsection.options.find(o => o.id === id);
                if (option) {
                  if (option.title && subsection.title && group.title) {
                    label = `${group.title}: ${subsection.title} - ${option.title}`;
                  } else if (option.title && group.title) {
                    label = `${group.title}: ${option.title}`;
                  } else if (option.title) {
                    label = option.title;
                  }
                  if (isQuotedLabel(option.price)) priceLabel = option.price.trim();
                  p = normalizeNumericPrice(option.price);
                  foundAddon = true;
                  break;
                }
              }
              if (foundAddon) break;
            }
            if (foundAddon) break;
          }
        }
        if (!p && !priceLabel) {
          const el = document.querySelector(`.option-card[data-id="${id}"]`);
          const priceAttr = el ? el.getAttribute('data-price') : null;
          if (isQuotedLabel(priceAttr)) priceLabel = priceAttr.trim();
          p = normalizeNumericPrice(priceAttr);
        }
        if (Number.isFinite(p) && p !== 0) extras += p;
        breakdown.push({ id, type: 'addon', price: p, label, priceLabel });
      });
    }
  } catch (e) {
    log.warn('computePrice: failed to compute from DOM/state', e);
  }

  const total = base + extras;
  if (shouldLogPricing()) {
    log.debug('total', { base, extras, total, breakdown });
  }
  return { base, extras, total, breakdown };
}

export default { computePrice };
