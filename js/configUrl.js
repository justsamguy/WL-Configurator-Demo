// Versioned, client-only configuration URLs. Keep these numeric registries stable:
// append new IDs, never reorder existing entries. Retired codes can be aliased below.
import { state } from './state.js';

export const CONFIG_URL_VERSION = '1';

const IDS = {
  m: ['mdl-coffee', 'mdl-dining', 'mdl-conference', 'mdl-desk'],
  d: ['des-river', 'des-slab', 'des-encasement', 'des-encased-slab', 'des-keystone', 'des-round', 'des-cookie', 'des-custom'],
  mat: ['mat-01', 'mat-02', 'mat-03', 'mat-04', 'mat-05', 'mat-07', 'mat-08', 'mat-09'],
  col: ['color-01', 'color-02', 'color-03', 'color-04', 'color-05', 'color-06', 'color-07', 'color-08'],
  grad: ['color-gradient-01', 'color-gradient-02', 'color-gradient-04', 'color-gradient-03'],
  coat: ['fin-coat-02', 'fin-coat-01'],
  sh: ['fin-sheen-01', 'fin-sheen-02', 'fin-sheen-03'],
  tint: ['fin-tint-01', 'fin-tint-02', 'fin-tint-03', 'fin-tint-04'],
  leg: ['leg-sample-01', 'leg-sample-02', 'leg-sample-04', 'leg-sample-05', 'leg-sample-06', 'leg-sample-03', 'leg-sample-08', 'leg-sample-07', 'leg-sit-stand', 'leg-signature', 'leg-none'],
  tube: ['tube-1x0.5', 'tube-1x1', 'tube-1x3', 'tube-2x4'],
  lf: ['leg-finish-01', 'leg-finish-02', 'leg-finish-03', 'leg-finish-04', 'leg-finish-05', 'leg-finish-06', 'leg-finish-08'],
  dim: ['dim-preset-01', 'dim-preset-02', 'dim-preset-03', 'dim-preset-04', 'dim-preset-05', 'dim-preset-09', 'dim-preset-06', 'dim-preset-07', 'dim-preset-08', 'dim-desk-60x36', 'dim-desk-72x36', 'dim-desk-84x36', 'dim-round-coffee-30', 'dim-round-coffee-36', 'dim-round-coffee-42', 'dim-round-coffee-48', 'dim-round-coffee-54', 'dim-round-coffee-60', 'dim-round-dining-42', 'dim-round-dining-48', 'dim-round-dining-54', 'dim-round-dining-60', 'dim-round-conference-54', 'dim-round-conference-60', 'dim-round-conference-66', 'dim-round-conference-72'],
  a: ['addon-03', 'addon-installation', 'addon-live-edge', 'addon-waterfall-single', 'addon-waterfall-second', 'addon-waterfall-art', 'addon-lower-shelf', 'addon-glass-top', 'addon-embedded-logo', 'addon-custom-river', 'addon-monitor-arms-single', 'addon-monitor-arms-two-single', 'addon-monitor-arms-dual', 'addon-power-ac', 'addon-power-ac-usb', 'addon-power-ac-usb-usbc', 'addon-wireless-charging', 'addon-ethernet', 'addon-hdmi', 'addon-lighting-white', 'addon-lighting-color-basic', 'addon-lighting-color-fx', 'addon-lighting-custom', 'addon-custom-tech', 'addon-chamfered-edges', 'addon-squoval', 'addon-rounded-corners', 'addon-angled-corners']
};

const OPTION_KEYS = { mat: 'material', col: 'color', grad: 'color-gradient', coat: 'finish-coating', sh: 'finish-sheen', tint: 'finish-tint', leg: 'legs', tube: 'tube-size', lf: 'leg-finish' };
const CONFIG_QUERY_KEYS = ['c', 'm', 'd', 'mat', 'col', 'grad', 'coat', 'sh', 'tint', 'dim', 'size', 'leg', 'tube', 'lf', 'a', 'cable'];
const DIMENSION_BOUNDS = {
  'mdl-coffee': { length: [24, 100], width: [20, 60], height: [14, 22] },
  'mdl-dining': { length: [72, 144], width: [30, 70], height: [26, 46] },
  'mdl-conference': { length: [72, 200], width: [36, 75], height: [26, 42] },
  'mdl-desk': { length: [60, 120], width: [24, 50], height: [26, 52] }
};

function lastParam(params, key) {
  const values = params.getAll(key);
  return values.length ? values[values.length - 1] : null;
}

function decode(key, value) {
  if (!/^[1-9]\d*$/.test(value || '')) return null;
  return IDS[key]?.[Number(value) - 1] || null;
}

function encode(key, id) {
  const index = IDS[key]?.indexOf(id);
  return index >= 0 ? String(index + 1) : null;
}

function mapById(items) {
  return new Map((Array.isArray(items) ? items : []).filter(Boolean).map((item) => [item.id, item]));
}

function validForScope(item, model, design) {
  return !!item && (!item.modelScope || item.modelScope.includes(model)) && (!item.designScope || item.designScope.includes(design));
}

function parseCustomDimensions(value, model, design) {
  const match = /^(\d{1,3})x(\d{1,3})x(standard|bar|custom|\d{1,3})$/i.exec(value || '');
  if (!match) return null;
  const length = Number(match[1]);
  const width = Number(match[2]);
  const heightToken = match[3].toLowerCase();
  const bounds = DIMENSION_BOUNDS[model];
  if (!bounds || length < bounds.length[0] || length > bounds.length[1] || width < bounds.width[0] || width > bounds.width[1]) return null;
  if (design === 'des-round' && length !== width) return null;
  const detail = { length, width, height: heightToken, heightCustom: null, presetId: 'custom' };
  if (/^\d+$/.test(heightToken)) {
    const height = Number(heightToken);
    if (height < bounds.height[0] || height > bounds.height[1]) return null;
    detail.height = 'custom';
    detail.heightCustom = height;
  }
  return detail;
}

function canonicalAddons(addons, design) {
  const next = new Set(addons);
  const edge = ['addon-chamfered-edges', 'addon-squoval', 'addon-rounded-corners', 'addon-angled-corners'];
  if (design === 'des-round') edge.forEach((id) => next.delete(id));
  if (design === 'des-signature') edge.filter((id) => id !== 'addon-live-edge').forEach((id) => next.delete(id));
  if (next.has('addon-squoval')) ['addon-live-edge', 'addon-waterfall-single', 'addon-waterfall-second', 'addon-waterfall-art'].forEach((id) => next.delete(id));
  if (!next.has('addon-waterfall-single')) ['addon-waterfall-second', 'addon-waterfall-art'].forEach((id) => next.delete(id));
  return [...next].sort((a, b) => IDS.a.indexOf(a) - IDS.a.indexOf(b));
}

export async function restoreConfigFromUrl(loadData, setState) {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('c')) return { restored: false, warnings: [] };
  const warnings = [];
  if (lastParam(params, 'c') !== CONFIG_URL_VERSION) return { restored: false, warnings: ['This link uses an unsupported configuration format.'] };

  const [models, designs, materials, colors, gradients, finish, dimensions, legs, tubes, legFinishes, addons] = await Promise.all([
    loadData('data/models.json'), loadData('data/designs.json'), loadData('data/materials.json'), loadData('data/colors.json'), loadData('data/color-gradients.json'), loadData('data/finish.json'), loadData('data/dimensions.json'), loadData('data/legs.json'), loadData('data/tube-sizes.json'), loadData('data/leg-finish.json'), loadData('data/addons.json')
  ]);
  const maps = { m: mapById(models), d: mapById(designs), mat: mapById(materials), col: mapById(colors), grad: mapById(gradients), coat: mapById(finish?.coatings), sh: mapById(finish?.sheens), tint: mapById(finish?.tints), dim: mapById(dimensions?.presets), leg: mapById(legs), tube: mapById(tubes), lf: mapById(legFinishes) };
  const model = decode('m', lastParam(params, 'm'));
  if (!model || !maps.m.has(model)) return { restored: false, warnings: ['This link has no valid model, so a new configuration was started.'] };
  const requestedDesign = decode('d', lastParam(params, 'd'));
  const design = requestedDesign && maps.d.get(requestedDesign)?.prices?.[model] ? requestedDesign : null;
  if (requestedDesign && !design) warnings.push('An unavailable design was skipped.');
  const options = {};
  for (const [queryKey, stateKey] of Object.entries(OPTION_KEYS)) {
    const id = decode(queryKey, lastParam(params, queryKey));
    if (!id) continue;
    const item = maps[queryKey].get(id);
    let valid = !!item;
    if (queryKey === 'mat') valid = valid && (!item.designs || item.designs.includes(design));
    if (queryKey === 'leg') valid = valid && !item.hidden && (!item.compatibleModels?.length || item.compatibleModels.includes(model)) && (!item.compatibleDesigns?.length || item.compatibleDesigns.includes(design));
    if (queryKey === 'tube' && options.legs) valid = valid && maps.leg.get(options.legs)?.compatibleTubes?.includes(id);
    if (valid) options[stateKey] = id;
    else warnings.push('Some unavailable choices were skipped.');
  }
  let dimensionsDetail = null;
  const dimension = decode('dim', lastParam(params, 'dim'));
  if (dimension && validForScope(maps.dim.get(dimension), model, design)) {
    const preset = maps.dim.get(dimension);
    options.dimensions = dimension;
    dimensionsDetail = { length: preset.length, width: preset.width, height: preset.height, heightCustom: preset.height === 'custom' ? preset.heightCustom : null, presetId: dimension };
  } else if (lastParam(params, 'size')) {
    dimensionsDetail = parseCustomDimensions(lastParam(params, 'size'), model, design);
    if (dimensionsDetail) options.dimensions = 'dimensions-custom';
    else warnings.push('Invalid dimensions were replaced with the standard choices.');
  }
  const knownAddons = new Set();
  (Array.isArray(addons) ? addons : []).forEach((group) => {
    (group.options || []).forEach((item) => knownAddons.add(item.id));
    (group.subsections || []).forEach((section) => (section.options || []).forEach((item) => knownAddons.add(item.id)));
  });
  const addonCodes = (lastParam(params, 'a') || '').split(',').filter(Boolean);
  const selectedAddons = addonCodes.map((code) => decode('a', code)).filter((id) => id && knownAddons.has(id));
  if (addonCodes.length !== selectedAddons.length) warnings.push('Some unavailable choices were skipped.');
  const addonsNormalized = canonicalAddons(selectedAddons, design);
  if (addonsNormalized.length) options.addon = addonsNormalized;
  const cableLength = Number(lastParam(params, 'cable'));
  setState({ selections: { model, design, options, dimensionsDetail, techCableLength: Number.isFinite(cableLength) && cableLength > 0 ? cableLength : null } });
  return { restored: true, warnings };
}

export function buildConfigUrl(source = state) {
  const url = new URL(window.location.href);
  // Keep unrelated campaign/analytics parameters intact while making only the
  // configuration portion canonical.
  CONFIG_QUERY_KEYS.forEach((key) => url.searchParams.delete(key));
  const params = url.searchParams;
  const selections = source?.selections || {};
  if (!selections.model) return url.toString();
  params.set('c', CONFIG_URL_VERSION);
  const set = (key, id) => { const code = encode(key, id); if (code) params.set(key, code); };
  set('m', selections.model); set('d', selections.design);
  const options = selections.options || {};
  Object.entries(OPTION_KEYS).forEach(([queryKey, stateKey]) => set(queryKey, options[stateKey]));
  const detail = selections.dimensionsDetail;
  if (options.dimensions && options.dimensions !== 'dimensions-custom') set('dim', options.dimensions);
  else if (detail && Number.isFinite(Number(detail.length)) && Number.isFinite(Number(detail.width))) {
    const height = detail.height === 'custom' ? detail.heightCustom : detail.height;
    if (height !== null && height !== undefined) params.set('size', `${detail.length}x${detail.width}x${height}`);
  }
  const addons = canonicalAddons(Array.isArray(options.addon) ? options.addon : [], selections.design);
  const codes = addons.map((id) => encode('a', id)).filter(Boolean);
  if (codes.length) params.set('a', codes.join(','));
  if (Number.isFinite(Number(selections.techCableLength)) && Number(selections.techCableLength) > 0) params.set('cable', String(selections.techCableLength));
  return url.toString();
}

export function replaceCanonicalConfigUrl() {
  const next = buildConfigUrl();
  if (next !== window.location.href) window.history.replaceState(null, '', next);
}

export function showConfigUrlNotice(messages) {
  if (!messages?.length) return;
  const notice = document.createElement('div');
  notice.className = 'config-url-notice';
  notice.setAttribute('role', 'status');
  notice.textContent = messages[0];
  (document.getElementById('app-main') || document.body).prepend(notice);
}
