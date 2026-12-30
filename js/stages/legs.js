// Legs stage module
// Handles single-choice legs options, tube size, and leg finish (color)
// With model-based filtering and incompatibility constraints
import { getVisibleLegs, getAvailableTubeSizes, getTubeIncompatibilityReasons, isTubeCompatibleWithLeg, isTubeCompatibleWithModel } from './legCompatibility.js';
import { state } from '../state.js';
import { createLogger } from '../logger.js';
import { isSelectionClickHandled, markSelectionClickHandled } from '../ui/selectionEventGuard.js';

const log = createLogger('Legs');

let lastKnownModel = null; // Track the model to detect changes

const SIT_STAND_LEG_ID = 'leg-sit-stand';
const SIT_STAND_MAX_LENGTH = 84;
const SIT_STAND_MAX_WIDTH = 42;
const SIT_STAND_ALLOWED_LEG_FINISH_IDS = new Set(['leg-finish-02', 'leg-finish-08']);
const SIT_STAND_FINISH_TOOLTIP = 'Sit-Stand base is only in black. For other colors, choose custom.';

function getSitStandSizeTooltip(appState = state) {
  const selections = appState && appState.selections ? appState.selections : {};
  if (selections.model !== 'mdl-desk') return '';

  const detail = selections.dimensionsDetail || {};
  const length = Number(detail.length);
  const width = Number(detail.width);
  if (!Number.isFinite(length) || !Number.isFinite(width)) return '';

  if (length > SIT_STAND_MAX_LENGTH) {
    return `Adjustable desks over ${SIT_STAND_MAX_LENGTH} in long require a custom solution.`;
  }
  if (width > SIT_STAND_MAX_WIDTH) {
    return `Adjustable desks over ${SIT_STAND_MAX_WIDTH} in wide require a custom solution.`;
  }
  return '';
}

/** Keep the catalog sit/stand frame selectable only for its approved top sizes. */
export function recomputeLegSizeConstraints(appState = state) {
  const sitStandCard = document.querySelector(`.option-card[data-category="legs"][data-id="${SIT_STAND_LEG_ID}"]`);
  if (!sitStandCard) return;

  const tooltip = getSitStandSizeTooltip(appState);
  if (tooltip) {
    sitStandCard.setAttribute('disabled', 'true');
    sitStandCard.setAttribute('aria-disabled', 'true');
    sitStandCard.setAttribute('data-disabled-by', 'sit-stand-size');
    sitStandCard.setAttribute('data-tooltip', tooltip);
    sitStandCard.classList.add('disabled');
    return;
  }

  if (sitStandCard.getAttribute('data-disabled-by') === 'sit-stand-size') {
    sitStandCard.removeAttribute('disabled');
    sitStandCard.removeAttribute('aria-disabled');
    sitStandCard.removeAttribute('data-disabled-by');
    sitStandCard.removeAttribute('data-tooltip');
    sitStandCard.classList.remove('disabled');
  }
}

/** Limit catalog sit/stand bases to their available black or custom finishes. */
export function recomputeLegFinishConstraints(appState = state) {
  const selectedLegId = appState?.selections?.options?.legs;
  const restrictToSitStandFinishes = selectedLegId === SIT_STAND_LEG_ID;

  document.querySelectorAll('.option-card[data-category="leg-finish"]').forEach((card) => {
    const id = card.getAttribute('data-id');
    const controlledBySitStand = card.getAttribute('data-disabled-by') === 'sit-stand-finish';
    if (restrictToSitStandFinishes && !SIT_STAND_ALLOWED_LEG_FINISH_IDS.has(id)) {
      card.setAttribute('disabled', 'true');
      card.setAttribute('aria-disabled', 'true');
      card.setAttribute('data-disabled-by', 'sit-stand-finish');
      card.setAttribute('data-tooltip', SIT_STAND_FINISH_TOOLTIP);
      card.classList.add('disabled');
    } else if (controlledBySitStand) {
      card.removeAttribute('disabled');
      card.removeAttribute('aria-disabled');
      card.removeAttribute('data-disabled-by');
      card.removeAttribute('data-tooltip');
      card.classList.remove('disabled');
    }
  });
}

/**
 * Check if tube size is optional for the given leg ID
 * @param {string} legId - The leg option ID
 * @returns {boolean} True if tube size is optional for this leg
 */
function isTubeSizeOptional(legId) {
  return legId === 'leg-sample-07' || legId === 'leg-signature' || legId === 'leg-sit-stand'; // Custom, signature, and motorized bases have no selectable tube size
}

export function init() {
  log.debug('init() started');
  log.debug('Module-level state at init time', { ...state });
  log.debug('Adding click listener to document');
  document.addEventListener('click', (ev) => {
    if (isSelectionClickHandled(ev)) return;
    const legCard = ev.target.closest && ev.target.closest('.option-card[data-category="legs"]');
    const tubeSizeCard = ev.target.closest && ev.target.closest('.option-card[data-category="tube-size"]');
    const legFinishCard = ev.target.closest && ev.target.closest('.option-card[data-category="leg-finish"]');
    if (!legCard && !tubeSizeCard && !legFinishCard) return;
    markSelectionClickHandled(ev);

    if (legCard && !legCard.hasAttribute('disabled')) {
      log.debug('Leg card clicked', { id: legCard.getAttribute('data-id') });
      document.querySelectorAll('.option-card[data-category="legs"]').forEach((c) => {
        c.setAttribute('aria-pressed', c === legCard ? 'true' : 'false');
      });
      const id = legCard.getAttribute('data-id');
      const price = Number(legCard.getAttribute('data-price')) || 0;
      document.dispatchEvent(new CustomEvent('option-selected', { detail: { id, price, category: 'legs' } }));
      // Hide/show tube size and leg finish sections based on whether "none" is selected
      updateLegsUIVisibility(id);
      // If "leg-none" is selected, also clear the dependent tube-size and leg-finish selections in state
      if (id === 'leg-none') {
        document.dispatchEvent(new CustomEvent('legs-none-selected'));
      }
      // Recompute tube size constraints when leg changes
      log.debug('Leg clicked, recomputeTubeSizeConstraints without state', { selections: state.selections });
      recomputeTubeSizeConstraints();
    } else if (tubeSizeCard) {
      // Check if the tube size card is disabled; if so, don't allow selection
      if (tubeSizeCard.hasAttribute('disabled')) {
        return; // Block selection of disabled tube sizes
      }

      const selectedLegEl = document.querySelector('.option-card[data-category="legs"][aria-pressed="true"]');
      const selectedLegId = selectedLegEl && selectedLegEl.getAttribute('data-id');
      const isOptional = isTubeSizeOptional(selectedLegId);
      const isAlreadySelected = tubeSizeCard.getAttribute('aria-pressed') === 'true';

      // If optional and already selected, deselect it
      if (isOptional && isAlreadySelected) {
        tubeSizeCard.setAttribute('aria-pressed', 'false');
        document.dispatchEvent(new CustomEvent('tube-size-deselected'));
        return;
      }

      // Otherwise, select it (normal behavior)
      document.querySelectorAll('.option-card[data-category="tube-size"]').forEach((c) => {
        c.setAttribute('aria-pressed', c === tubeSizeCard ? 'true' : 'false');
      });
      const id = tubeSizeCard.getAttribute('data-id');
      const price = Number(tubeSizeCard.getAttribute('data-price')) || 0;
      document.dispatchEvent(new CustomEvent('option-selected', { detail: { id, price, category: 'tube-size' } }));
    } else if (legFinishCard && !legFinishCard.hasAttribute('disabled')) {
      document.querySelectorAll('.option-card[data-category="leg-finish"]').forEach((c) => {
        c.setAttribute('aria-pressed', c === legFinishCard ? 'true' : 'false');
      });
      const id = legFinishCard.getAttribute('data-id');
      const price = Number(legFinishCard.getAttribute('data-price')) || 0;
      document.dispatchEvent(new CustomEvent('option-selected', { detail: { id, price, category: 'leg-finish' } }));
    }
  });
}

/**
 * Recompute tube size constraints based on selected leg and model
 * Similar pattern to recomputeFinishConstraints: manages disabled states and tooltips
 * @param {Object} appState - Optional application state; uses imported global state if not provided
 */
export function recomputeTubeSizeConstraints(appState) {
  try {
    // Use provided state or fall back to imported global state
    const currentState = appState || state;
    log.debug('recomputeTubeSizeConstraints', { hasAppState: !!appState, appState, usingModuleState: !appState });
    
    const selectedLegEl = document.querySelector('.option-card[data-category="legs"][aria-pressed="true"]');
    const selectedLegId = selectedLegEl && selectedLegEl.getAttribute('data-id');
    
    // Get the selected model from application state (more reliable than searching DOM)
    const selectedModelId = currentState.selections && currentState.selections.model;
    const dimensionDetail = currentState.selections && currentState.selections.dimensionsDetail;
    const width = dimensionDetail ? Number(dimensionDetail.width) : NaN;
    const length = dimensionDetail ? Number(dimensionDetail.length) : NaN;
    const requires2x4Tube = (Number.isFinite(width) && width > 48) || (Number.isFinite(length) && length > 120);
    const requiredTubeTooltip = '2x4 Tube is required on tables over 48" wide or 120" long';
    
    log.debug('recomputeTubeSizeConstraints called', { legId: selectedLegId, modelId: selectedModelId });
    
    // Helper: get list of disabled-by sources from element
    function _getDisabledByList(el) {
      const raw = el.getAttribute('data-disabled-by') || '';
      return raw ? raw.split('||').filter(Boolean) : [];
    }
    
    // Helper: add a source to the disabled-by list and mark element as disabled
    function addDisabledBy(el, sourceTitle) {
      if (!el) return;
      const title = (sourceTitle || '').trim();
      if (!title) return;
      const list = _getDisabledByList(el);
      if (!list.includes(title)) list.push(title);
      el.setAttribute('data-disabled-by', list.join('||'));
      el.setAttribute('disabled', 'true');
      el.setAttribute('data-tooltip', `Incompatible with ${list.join(', ')}`);
    }
    
    // Helper: clear all disabled-by sources from element
    function clearAllDisabledBy(el) {
      if (!el) return;
      el.removeAttribute('data-disabled-by');
      el.removeAttribute('data-tooltip');
      el.removeAttribute('disabled');
    }
    
    // Clear all tube size constraints first
    document.querySelectorAll('.option-card[data-category="tube-size"]').forEach(el => {
      clearAllDisabledBy(el);
    });
    
    // Apply constraints if both leg and model are selected
    if (selectedLegId && selectedModelId) {
      const currentlySelectedTubeEl = document.querySelector('.option-card[data-category="tube-size"][aria-pressed="true"]');
      const currentlySelectedTubeId = currentlySelectedTubeEl && currentlySelectedTubeEl.getAttribute('data-id');
      let selectedTubeWasDisabled = false;
      let disabledCount = 0;
      
      log.debug('Applying constraints', { legId: selectedLegId, modelId: selectedModelId });
      
      document.querySelectorAll('.option-card[data-category="tube-size"]').forEach(el => {
        const tubeId = el.getAttribute('data-id');
        if (requires2x4Tube && tubeId !== 'tube-2x4') {
          el.setAttribute('data-disabled-by', 'size-requirement');
          el.setAttribute('disabled', 'true');
          el.setAttribute('data-tooltip', requiredTubeTooltip);
          if (tubeId === currentlySelectedTubeId) {
            selectedTubeWasDisabled = true;
          }
          disabledCount++;
          return;
        }
        const reasons = getTubeIncompatibilityReasons(tubeId, selectedLegId, selectedModelId);
        
        // reasons is an array of incompatible sources (e.g., ["Cube", "model"])
        reasons.forEach(reason => {
          addDisabledBy(el, reason);
        });
        
        if (reasons.length > 0) {
          log.debug('Disabled tube size', { tubeId, reasons });
          disabledCount++;
        }
        
        // Track if the currently selected tube size was just disabled
        if (tubeId === currentlySelectedTubeId && reasons.length > 0) {
          selectedTubeWasDisabled = true;
        }
      });
      
      // If the currently selected tube size is now incompatible, clear the selection and notify state
      if (selectedTubeWasDisabled && currentlySelectedTubeId) {
        if (currentlySelectedTubeEl) {
          currentlySelectedTubeEl.setAttribute('aria-pressed', 'false');
        }
        // Dispatch event to clear the incompatible tube size from state
        document.dispatchEvent(new CustomEvent('tube-size-cleared-due-to-incompatibility'));
      }
    }
  } catch (e) {
    log.warn('Failed to recompute tube size constraints', e);
  }
}

export function restoreFromState(appState) {
  try {
    log.debug('restoreFromState called', { selections: appState.selections });
    
    // Check if model has changed and clear disabled states if needed
    const currentModel = appState && appState.selections && appState.selections.model;
    if (currentModel !== lastKnownModel) {
      log.debug('Model changed, clearing constraints', { from: lastKnownModel, to: currentModel });
      // Clear all disabled states and tooltips when model changes
      document.querySelectorAll('.option-card[data-category="tube-size"]').forEach(el => {
        el.removeAttribute('data-disabled-by');
        el.removeAttribute('data-tooltip');
        el.removeAttribute('disabled');
      });
      lastKnownModel = currentModel;
    }
    
    const legId = appState && appState.selections && appState.selections.options && appState.selections.options.legs;
    if (legId) {
      const el = document.querySelector(`.option-card[data-id="${legId}"]`);
      if (el) {
        document.querySelectorAll('.option-card[data-category="legs"]').forEach(c => c.setAttribute('aria-pressed', 'false'));
        el.setAttribute('aria-pressed', 'true');
        // Update UI visibility based on selected leg
        updateLegsUIVisibility(legId);
      }
    }

    const tubeSizeId = appState && appState.selections && appState.selections.options && appState.selections.options['tube-size'];
    if (tubeSizeId) {
      const el = document.querySelector(`.option-card[data-id="${tubeSizeId}"]`);
      if (el) {
        document.querySelectorAll('.option-card[data-category="tube-size"]').forEach(c => c.setAttribute('aria-pressed', 'false'));
        el.setAttribute('aria-pressed', 'true');
      }
    }

    const legFinishId = appState && appState.selections && appState.selections.options && appState.selections.options['leg-finish'];
    if (legFinishId) {
      const el = document.querySelector(`.option-card[data-id="${legFinishId}"]`);
      if (el) {
        document.querySelectorAll('.option-card[data-category="leg-finish"]').forEach(c => c.setAttribute('aria-pressed', 'false'));
        el.setAttribute('aria-pressed', 'true');
      }
    }

    // Recompute constraints after restoring
    recomputeTubeSizeConstraints(appState);
    recomputeLegSizeConstraints(appState);
    recomputeLegFinishConstraints(appState);
  } catch (e) { /* ignore */ }
}

/**
 * Show/hide tube size and leg finish sections based on leg selection
 * If "leg-none" is selected, hide both sections; otherwise show them
 */
export function updateLegsUIVisibility(legId) {
  const tubeSizeSubsection = document.getElementById('legs-subsection-tube-size');
  const legFinishSubsection = document.getElementById('legs-subsection-leg-finish');
  const tubeSizeOptions = document.querySelector('#tube-size-options');
  const legFinishOptions = document.querySelector('#leg-finish-options');
  const isSignatureDesign = state.selections && state.selections.design === 'des-signature';
  
  if (legId === 'leg-none') {
    // Hide tube size and leg finish sections when no leg style is selected.
    if (tubeSizeSubsection) tubeSizeSubsection.style.display = 'none';
    if (legFinishSubsection) legFinishSubsection.style.display = 'none';
    if (!tubeSizeSubsection && tubeSizeOptions) tubeSizeOptions.style.display = 'none';
    if (!legFinishSubsection && legFinishOptions) legFinishOptions.style.display = 'none';
    // Clear any existing selections when "none" is chosen
    document.querySelectorAll('.option-card[data-category="tube-size"]').forEach(c => {
      c.setAttribute('aria-pressed', 'false');
    });
    document.querySelectorAll('.option-card[data-category="leg-finish"]').forEach(c => {
      c.setAttribute('aria-pressed', 'false');
    });
  } else {
    // Show tube size and leg finish sections for compatible leg choices.
    if (tubeSizeSubsection) tubeSizeSubsection.style.display = isSignatureDesign ? 'none' : '';
    if (legFinishSubsection) legFinishSubsection.style.display = '';
    if (!tubeSizeSubsection && tubeSizeOptions) tubeSizeOptions.style.display = isSignatureDesign ? 'none' : '';
    if (!legFinishSubsection && legFinishOptions) legFinishOptions.style.display = '';
  }
}

export default { init, restoreFromState, updateLegsUIVisibility, recomputeTubeSizeConstraints, recomputeLegSizeConstraints, recomputeLegFinishConstraints };
