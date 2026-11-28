/**
 * Main Application Controller — SKSJ Annual Dinner 2026 Digital Photobooth
 */

import { CONFIG } from './config.js';
import { CameraController, loadOrientedImageFromFile, isIOSDevice } from './camera.js';
import { PHOTO_FILTERS, DEFAULT_ADJUSTMENTS, buildCssFilterString } from './filters.js';
import { FRAME_COLLECTIONS, getCollection, getCollectionsByIds } from '../frames/collections.js';
import { getLayout, getLayoutsByIds, isStripLayout } from '../frames/layouts.js';
import {
  ensureFrameAssets,
  computePhotoDrawRect,
  renderLiveFrameOverlay,
  composeFinalCanvas,
  renderCollectionThumbnail,
} from '../frames/renderer.js';
import {
  nextPhotoSequence,
  buildFilename,
  canvasToBlob,
  triggerDownload,
  sharePhotoBlob,
  triggerHaptic,
  playSoftShutterSound,
} from './export.js';
import { DriveUploader, getPendingQueueCount } from './driveUpload.js';
import { attachPanZoomGestures } from './gestures.js';

const $ = (id) => document.getElementById(id);

export function initPhotoboothApp() {
  const availableCollections = getCollectionsByIds(CONFIG.photobooth.availableFrames);
  const availableLayouts = getLayoutsByIds(CONFIG.photobooth.availableLayouts);
  const singleLayouts = availableLayouts.filter((l) => l.category === 'single');
  const stripLayouts = availableLayouts.filter((l) => l.category === 'strip');

  const els = {
    screens: {
      landing: $('screen-landing'),
      studio: $('screen-studio'),
      preview: $('screen-preview'),
    },
    // Landing
    heroBackdropImg: $('heroBackdropImg'),
    landingMonogram: $('landingMonogram'),
    landingVenueTop: $('landingVenueTop'),
    landingGalaLabel: $('landingGalaLabel'),
    landingHeadline: $('landingHeadline'),
    landingOrg: $('landingOrg'),
    landingDateVenue: $('landingDateVenue'),
    landingTimeDress: $('landingTimeDress'),
    landingTagline: $('landingTagline'),
    enterBoothBtn: $('enterBoothBtn'),
    enterStripBtn: $('enterStripBtn'),
    landingUploadInput: $('landingUploadInput'),
    installPwaBtn: $('installPwaBtn'),
    iosInstallHint: $('iosInstallHint'),
    landingQueuePill: $('landingQueuePill'),

    // Studio
    studioBackBtn: $('studioBackBtn'),
    modeSingleBtn: $('modeSingleBtn'),
    modeStripBtn: $('modeStripBtn'),
    timerCycleBtn: $('timerCycleBtn'),
    timerLabel: $('timerLabel'),
    mirrorToggleBtn: $('mirrorToggleBtn'),
    fullscreenBtn: $('fullscreenBtn'),
    studioCollectionName: $('studioCollectionName'),
    studioFormatBadge: $('studioFormatBadge'),
    studioFormatTrigger: $('studioFormatTrigger'),

    stageArea: $('studioStageArea'),
    stageBox: $('stageFrameBox'),
    stageWindow: $('stagePhotoWindow'),
    video: $('liveVideo'),
    overlayCanvas: $('stageOverlayCanvas'),
    stripProgressHud: $('stripProgressHud'),
    stripProgressLabel: $('stripProgressLabel'),
    stripDots: $('stripDots'),
    stripTray: $('stripTray'),
    countdownOverlay: $('countdownOverlay'),
    countdownNum: $('countdownNum'),
    countdownSub: $('countdownSub'),
    shutterFlash: $('shutterFlash'),
    cameraFallback: $('cameraFallback'),
    cameraFallbackTitle: $('cameraFallbackTitle'),
    cameraFallbackText: $('cameraFallbackText'),
    retryCameraBtn: $('retryCameraBtn'),
    fallbackUploadBtn: $('fallbackUploadBtn'),

    studioDrawer: $('studioDrawer'),
    drawerTitle: $('drawerTitle'),
    drawerCloseBtn: $('drawerCloseBtn'),
    drawerContent: $('drawerContent'),

    studioZoomRange: $('studioZoomRange'),
    studioZoomVal: $('studioZoomVal'),
    galleryInput: $('galleryFileInput'),
    dockFramesBtn: $('dockFramesBtn'),
    shutterBtn: $('shutterBtn'),
    dockFiltersBtn: $('dockFiltersBtn'),
    flipCamBtn: $('flipCamBtn'),

    // Preview
    previewBackBtn: $('previewBackBtn'),
    previewTitleName: $('previewTitleName'),
    previewTitleSub: $('previewTitleSub'),
    previewCanvasWrap: $('previewCanvasWrap'),
    previewImg: $('previewCanvasImg'),
    previewStripSlots: $('previewStripSlots'),
    savePhotoBtn: $('savePhotoBtn'),
    shareMomentBtn: $('shareMomentBtn'),
    previewRetakeBtn: $('previewRetakeBtn'),
    previewTabFrame: $('previewTabFrame'),
    previewTabFormat: $('previewTabFormat'),
    previewTabFilter: $('previewTabFilter'),
    previewTabAdjust: $('previewTabAdjust'),
    previewPanel: $('previewPanel'),
    exportFormatJpg: $('exportFormatJpg'),
    exportFormatPng: $('exportFormatPng'),
    exportHiResBtn: $('exportHiResBtn'),
    exportDimsReadout: $('exportDimsReadout'),

    // Optional Drive Memories
    memoriesCard: $('memoriesCard'),
    memoriesTitle: $('memoriesTitle'),
    memoriesDesc: $('memoriesDesc'),
    memoriesConsentCheck: $('memoriesConsentCheck'),
    memoriesConsentLabel: $('memoriesConsentLabel'),
    memoriesUploadBtn: $('memoriesUploadBtn'),
    memoriesProgressTrack: $('memoriesProgressTrack'),
    memoriesProgressBar: $('memoriesProgressBar'),
    memoriesStatus: $('memoriesStatus'),
    memoriesGalleryLink: $('memoriesGalleryLink'),

    toast: $('appToast'),
  };

  const state = {
    screen: 'landing',
    mode: 'single', // 'single' | 'strip'
    collectionId: CONFIG.photobooth.defaultFrame || availableCollections[0]?.id || 'midnight-noir',
    layoutId: CONFIG.photobooth.defaultLayout || 'portrait-4-5',
    lastSingleLayoutId: CONFIG.photobooth.defaultLayout || 'portrait-4-5',
    lastStripLayoutId: stripLayouts[0]?.id || 'photostrip-3',
    filterId: 'original',
    adjustments: { ...DEFAULT_ADJUSTMENTS },

    countdownSec: CONFIG.photobooth.defaultCountdown ?? 3,
    mirrorSelfie: true,
    liveZoom: 1,
    livePanX: 0,
    livePanY: 0,

    // Active studio drawer: null | 'frames' | 'formats' | 'filters'
    studioDrawer: null,

    // Photostrip live capture buffer
    stripShots: [], // Array<{ source, transform, thumbUrl }>
    activeStripSlot: 0,
    replacingSingleSlotIndex: null,
    isCapturing: false,
    abortCapture: false,

    // Preview composition state
    shots: [], // Array<{ source: HTMLCanvasElement, transform: { zoom, panX, panY, rotation, mirror } }>
    selectedPreviewSlot: 0,
    previewTab: null, // null | 'frames' | 'formats' | 'filters' | 'adjust'
    exportMime: CONFIG.photobooth.defaultExportFormat || 'image/jpeg',
    highResExport: false,
    lastRenderedCanvas: null,
    lastPreviewUrl: null,
    compositionSignature: '',
    currentSequence: '001',
    isRenderingPreview: false,
    renderQueued: false,
  };

  const camera = new CameraController(els.video);
  const uploader = new DriveUploader(CONFIG.googleDrive);

  /* ==========================================================================
     TOAST & FEEDBACK UTILITIES
     ========================================================================== */
  let toastTimer = null;
  function showToast(message, tone = 'default', durationMs = 2800) {
    els.toast.textContent = message;
    els.toast.dataset.tone = tone;
    els.toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('visible');
    }, durationMs);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    els.toast.classList.remove('visible');
  }

  function hydrateEventBranding() {
    const ev = CONFIG.event;
    document.title = `${ev.shortName} — ${ev.headline} | Digital Photobooth`;
    if (els.heroBackdropImg && CONFIG.branding.heroBackdropUrl) {
      els.heroBackdropImg.src = CONFIG.branding.heroBackdropUrl;
    }
    els.landingMonogram.textContent = ev.monogram;
    els.landingVenueTop.textContent = ev.venue;
    els.landingGalaLabel.textContent = ev.galaLabel;
    // Render sculptural two-part italic emphasis on "to Remember" if matching default headline
    if (ev.headline.toLowerCase() === 'a night to remember') {
      els.landingHeadline.innerHTML = 'A Night<br><em>to Remember</em>';
    } else {
      els.landingHeadline.textContent = ev.headline;
    }
    els.landingOrg.textContent = ev.organisation;
    els.landingDateVenue.textContent = `${ev.date}  ·  ${ev.venue}`;
    els.landingTimeDress.textContent = `${ev.time}  ·  Dress Code: ${ev.dressCode}`;
    els.landingTagline.textContent = ev.tagline;

    // Optional Google Drive consent card copy
    const gd = CONFIG.googleDrive;
    els.memoriesTitle.textContent = gd.consentTitle;
    els.memoriesDesc.textContent = gd.consentDescription;
    els.memoriesConsentLabel.textContent = gd.consentCheckboxText;
    if (gd.galleryVisible && gd.galleryUrl) {
      els.memoriesGalleryLink.href = gd.galleryUrl;
      els.memoriesGalleryLink.classList.remove('hidden');
    }
  }

  /* ==========================================================================
     SCREEN NAVIGATION
     ========================================================================== */
  async function navigate(target) {
    state.screen = target;
    Object.entries(els.screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === target);
    });

    if (target === 'studio') {
      syncStudioUI();
      requestAnimationFrame(() => fitStage());
      await Promise.all([
        ensureFrameAssets(CONFIG.branding).then(() => redrawLiveOverlay()),
        initLiveCamera(),
      ]);
    } else {
      cancelActiveCapture();
      camera.stop();
    }

    if (target === 'preview') {
      syncPreviewUI();
      await schedulePreviewRender();
    }

    if (target === 'landing') {
      refreshQueuePill();
    }
  }

  /* ==========================================================================
     LIVE CAMERA & STAGE GEOMETRY
     ========================================================================== */
  async function initLiveCamera() {
    els.cameraFallback.classList.add('hidden');
    const res = await camera.start(camera.facingMode);
    if (!res.ok) {
      showCameraFallback(res);
      return;
    }
    state.mirrorSelfie = res.isFrontCamera;
    els.mirrorToggleBtn.classList.toggle('active', state.mirrorSelfie);
    els.flipCamBtn.disabled = false;
    layoutLiveVideo();
  }

  function showCameraFallback({ reason, inApp }) {
    els.cameraFallback.classList.remove('hidden');
    if (inApp) {
      els.cameraFallbackTitle.textContent = `Open in ${isIOSDevice() ? 'Safari' : 'Chrome'}`;
      els.cameraFallbackText.textContent = `${inApp}'s built-in browser restricts live camera access. Open this link in ${
        isIOSDevice() ? 'Safari' : 'Chrome'
      } for the live booth, or upload a photograph from your gallery now.`;
    } else if (reason === 'denied') {
      els.cameraFallbackTitle.textContent = 'Camera Permission Needed';
      els.cameraFallbackText.textContent =
        'Allow camera access in your browser settings and tap Retry, or upload any photograph directly from your gallery.';
    } else if (reason === 'no-camera') {
      els.cameraFallbackTitle.textContent = 'No Camera Detected';
      els.cameraFallbackText.textContent =
        'Upload a photograph from your device to create your SKSJ 2026 keepsake portrait.';
    } else {
      els.cameraFallbackTitle.textContent = 'Camera Unavailable';
      els.cameraFallbackText.textContent =
        'Live camera could not start right now. You may retry or upload an existing photograph from your gallery.';
    }
  }

  function fitStage() {
    if (state.screen !== 'studio') return;
    const layout = getLayout(state.layoutId);
    const wrap = els.stageArea;
    const cs = getComputedStyle(wrap);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const trayReserve = state.mode === 'strip' ? 68 : 0;
    const availW = Math.max(180, wrap.clientWidth - padX);
    const availH = Math.max(200, wrap.clientHeight - padY - trayReserve);

    const aspect = layout.width / layout.height;
    let w = availW;
    let h = w / aspect;
    if (h > availH) {
      h = availH;
      w = h * aspect;
    }

    els.stageBox.style.width = `${Math.floor(w)}px`;
    els.stageBox.style.height = `${Math.floor(h)}px`;

    // Position the live video window over the active photo slot!
    const slots = layout.getSlots(w, h, state.collectionId);
    const slotIdx = state.mode === 'strip' ? Math.min(state.activeStripSlot, slots.length - 1) : 0;
    const slot = slots[slotIdx] || slots[0];

    Object.assign(els.stageWindow.style, {
      left: `${slot.x}px`,
      top: `${slot.y}px`,
      width: `${slot.w}px`,
      height: `${slot.h}px`,
    });

    layoutLiveVideo();
    redrawLiveOverlay();
  }

  function layoutLiveVideo() {
    const v = els.video;
    const winW = els.stageWindow.clientWidth;
    const winH = els.stageWindow.clientHeight;
    if (!winW || !winH) return;

    const srcW = v.videoWidth || 1280;
    const srcH = v.videoHeight || 960;
    const placement = computePhotoDrawRect(winW, winH, srcW, srcH, {
      zoom: state.liveZoom,
      panX: state.livePanX,
      panY: state.livePanY,
      rotation: 0,
    });

    const left = placement.centerX - placement.rawW / 2;
    const top = placement.centerY - placement.rawH / 2;

    Object.assign(v.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${placement.rawW}px`,
      height: `${placement.rawH}px`,
      transform: state.mirrorSelfie ? 'scaleX(-1)' : 'none',
      filter: buildCssFilterString(state.filterId, state.adjustments),
    });
  }

  function redrawLiveOverlay() {
    if (state.screen !== 'studio') return;
    renderLiveFrameOverlay(els.overlayCanvas, {
      collectionId: state.collectionId,
      layoutId: state.layoutId,
      event: CONFIG.event,
      activeSlotIndex: state.activeStripSlot,
      capturedSlots: state.stripShots,
    });
  }

  /* ==========================================================================
     STUDIO CONTROLS & DRAWERS
     ========================================================================== */
  function syncStudioUI() {
    const col = getCollection(state.collectionId);
    const layout = getLayout(state.layoutId);
    els.modeSingleBtn.setAttribute('aria-pressed', String(state.mode === 'single'));
    els.modeStripBtn.setAttribute('aria-pressed', String(state.mode === 'strip'));
    els.studioCollectionName.textContent = `${col.number} — ${col.name}`;
    els.studioFormatBadge.textContent = layout.shortName;
    els.timerLabel.textContent = state.countdownSec > 0 ? `${state.countdownSec}s` : 'Off';
    els.mirrorToggleBtn.classList.toggle('active', state.mirrorSelfie);
    els.studioZoomRange.value = String(Math.round(state.liveZoom * 100));
    els.studioZoomVal.textContent = `${state.liveZoom.toFixed(1)}×`;

    const isStrip = state.mode === 'strip';
    els.stripProgressHud.classList.toggle('hidden', !isStrip);
    els.stripTray.classList.toggle('hidden', !isStrip);
    if (isStrip) renderStripHudAndTray();

    els.dockFramesBtn.classList.toggle('active', state.studioDrawer === 'frames');
    els.dockFiltersBtn.classList.toggle('active', state.studioDrawer === 'filters');
    els.studioFormatTrigger.classList.toggle('active', state.studioDrawer === 'formats');
  }

  function renderStripHudAndTray() {
    const layout = getLayout(state.layoutId);
    const total = layout.slotsCount;
    const capturedCount = state.stripShots.filter(Boolean).length;

    if (state.replacingSingleSlotIndex !== null) {
      els.stripProgressLabel.textContent = `Retaking Frame ${state.replacingSingleSlotIndex + 1} of ${total}`;
    } else {
      els.stripProgressLabel.textContent = `Shot ${Math.min(state.activeStripSlot + 1, total)} of ${total}`;
    }

    els.stripDots.innerHTML = '';
    els.stripTray.innerHTML = '';

    for (let i = 0; i < total; i++) {
      const dot = document.createElement('span');
      dot.className = 'strip-dot';
      if (state.stripShots[i]) dot.classList.add('captured');
      if (i === state.activeStripSlot) dot.classList.add('current');
      els.stripDots.appendChild(dot);

      const slotBtn = document.createElement('button');
      slotBtn.type = 'button';
      slotBtn.className = 'strip-thumb-slot';
      if (state.stripShots[i]) slotBtn.classList.add('filled');
      if (i === state.activeStripSlot) slotBtn.classList.add('active-slot');
      slotBtn.setAttribute('aria-label', `Select photostrip frame ${i + 1}`);
      if (state.stripShots[i]?.thumbUrl) {
        const img = document.createElement('img');
        img.src = state.stripShots[i].thumbUrl;
        img.alt = `Shot ${i + 1}`;
        slotBtn.appendChild(img);
      } else {
        slotBtn.textContent = `0${i + 1}`;
      }
      slotBtn.addEventListener('click', () => {
        if (state.isCapturing) return;
        state.activeStripSlot = i;
        syncStudioUI();
        fitStage();
      });
      els.stripTray.appendChild(slotBtn);
    }

    // If all shots captured in strip mode while on studio, add quick "Assemble Strip" button
    if (capturedCount === total && !state.isCapturing) {
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'btn btn-primary';
      doneBtn.style.minHeight = '42px';
      doneBtn.style.padding = '0 0.9rem';
      doneBtn.style.fontSize = '0.62rem';
      doneBtn.textContent = 'Preview Strip';
      doneBtn.addEventListener('click', () => openStripPreview());
      els.stripTray.appendChild(doneBtn);
    }
  }

  function setMode(nextMode) {
    if (state.isCapturing) return;
    state.mode = nextMode;
    state.replacingSingleSlotIndex = null;
    if (nextMode === 'strip') {
      if (!isStripLayout(state.layoutId)) {
        state.layoutId = state.lastStripLayoutId;
      }
      state.stripShots = [];
      state.activeStripSlot = 0;
    } else {
      if (isStripLayout(state.layoutId)) {
        state.layoutId = state.lastSingleLayoutId;
      }
    }
    closeStudioDrawer();
    syncStudioUI();
    fitStage();
  }

  function openStudioDrawer(kind) {
    if (state.studioDrawer === kind) {
      closeStudioDrawer();
      return;
    }
    state.studioDrawer = kind;
    els.studioDrawer.classList.remove('hidden');

    if (kind === 'frames') {
      els.drawerTitle.textContent = 'Exclusive Frame Collections';
      renderCollectionsPicker(els.drawerContent, (id) => {
        state.collectionId = id;
        syncStudioUI();
        fitStage();
      });
    } else if (kind === 'formats') {
      els.drawerTitle.textContent = state.mode === 'strip' ? 'Photostrip Format' : 'Frame Format';
      const list = state.mode === 'strip' ? stripLayouts : singleLayouts;
      renderFormatsPicker(els.drawerContent, list, (id) => {
        state.layoutId = id;
        if (isStripLayout(id)) {
          state.lastStripLayoutId = id;
          state.stripShots = state.stripShots.slice(0, getLayout(id).slotsCount);
          state.activeStripSlot = Math.min(state.activeStripSlot, getLayout(id).slotsCount - 1);
        } else {
          state.lastSingleLayoutId = id;
        }
        syncStudioUI();
        fitStage();
      });
    } else if (kind === 'filters') {
      els.drawerTitle.textContent = 'Photographic Presets';
      renderFiltersPicker(els.drawerContent, (id) => {
        state.filterId = id;
        layoutLiveVideo();
      });
    }

    syncStudioUI();
    requestAnimationFrame(() => fitStage());
  }

  function closeStudioDrawer() {
    state.studioDrawer = null;
    els.studioDrawer.classList.add('hidden');
    els.drawerContent.innerHTML = '';
    syncStudioUI();
    requestAnimationFrame(() => fitStage());
  }

  /* ==========================================================================
     SHARED PICKER BUILDERS (Studio & Preview)
     ========================================================================== */
  function renderCollectionsPicker(container, onSelect) {
    container.innerHTML = '';
    const shelf = document.createElement('div');
    shelf.className = 'collection-shelf thin-scroll';

    for (const col of availableCollections) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'collection-card';
      btn.dataset.collectionId = col.id;
      btn.setAttribute('aria-pressed', String(state.collectionId === col.id));

      const swatch = document.createElement('div');
      swatch.className = 'collection-swatch';
      swatch.style.background = col.swatchBg;

      const img = document.createElement('img');
      img.alt = `${col.name} frame preview`;
      img.loading = 'lazy';
      swatch.appendChild(img);

      // Lazily generate authentic miniature frame thumbnail
      renderCollectionThumbnail(col.id, CONFIG.event, CONFIG.branding).then((url) => {
        img.src = url;
      });

      const num = document.createElement('span');
      num.className = 'collection-card-num';
      num.textContent = col.number;

      const title = document.createElement('span');
      title.className = 'collection-card-title';
      title.textContent = col.name;

      btn.append(swatch, num, title);
      btn.addEventListener('click', () => {
        shelf.querySelectorAll('.collection-card').forEach((el) => el.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
        triggerHaptic(8, CONFIG.photobooth.enableHaptics);
        onSelect(col.id);
      });
      shelf.appendChild(btn);
    }

    container.appendChild(shelf);
  }

  function renderFormatsPicker(container, list, onSelect) {
    container.innerHTML = '';
    const shelf = document.createElement('div');
    shelf.className = 'format-shelf thin-scroll';

    for (const lay of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'format-card';
      btn.dataset.layoutId = lay.id;
      btn.setAttribute('aria-pressed', String(state.layoutId === lay.id));

      const iconWrap = document.createElement('div');
      iconWrap.className = 'format-ratio-icon';
      const box = document.createElement('div');
      box.className = 'format-ratio-box';
      box.style.width = `${lay.ratioPreview.w}px`;
      box.style.height = `${lay.ratioPreview.h}px`;
      iconWrap.appendChild(box);

      const name = document.createElement('span');
      name.className = 'format-card-name';
      name.textContent = lay.name;

      const dims = document.createElement('span');
      dims.className = 'format-card-dims';
      dims.textContent = `${lay.width} × ${lay.height}`;

      btn.append(iconWrap, name, dims);
      btn.addEventListener('click', () => {
        shelf.querySelectorAll('.format-card').forEach((el) => el.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
        triggerHaptic(8, CONFIG.photobooth.enableHaptics);
        onSelect(lay.id);
      });
      shelf.appendChild(btn);
    }

    container.appendChild(shelf);
  }

  function renderFiltersPicker(container, onSelect) {
    container.innerHTML = '';
    const shelf = document.createElement('div');
    shelf.className = 'filter-shelf thin-scroll';

    for (const f of PHOTO_FILTERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip';
      btn.dataset.filterId = f.id;
      btn.setAttribute('aria-pressed', String(state.filterId === f.id));

      const dot = document.createElement('span');
      dot.className = 'filter-swatch-dot';
      dot.style.background = f.swatch;

      const label = document.createElement('span');
      label.textContent = f.name;

      btn.append(dot, label);
      btn.addEventListener('click', () => {
        shelf.querySelectorAll('.filter-chip').forEach((el) => el.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
        triggerHaptic(6, CONFIG.photobooth.enableHaptics);
        onSelect(f.id);
      });
      shelf.appendChild(btn);
    }

    container.appendChild(shelf);
  }

  /* ==========================================================================
     CAPTURE ENGINE (Single & Automatic Sequential Photostrip)
     ========================================================================== */
  function waitMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function runCountdown(seconds, subText = '') {
    if (!seconds || seconds <= 0) return true;
    els.countdownSub.textContent = subText;
    els.countdownOverlay.classList.remove('hidden');

    for (let s = seconds; s >= 1; s--) {
      if (state.abortCapture) {
        els.countdownOverlay.classList.add('hidden');
        return false;
      }
      // Restart pop animation cleanly each tick
      els.countdownNum.textContent = String(s);
      els.countdownNum.style.animation = 'none';
      void els.countdownNum.offsetWidth;
      els.countdownNum.style.animation = '';
      triggerHaptic(10, CONFIG.photobooth.enableHaptics);
      await waitMs(1000);
    }

    els.countdownOverlay.classList.add('hidden');
    return !state.abortCapture;
  }

  function fireShutterVisual() {
    els.shutterFlash.classList.remove('fire');
    void els.shutterFlash.offsetWidth;
    els.shutterFlash.classList.add('fire');
    triggerHaptic([18, 30, 12], CONFIG.photobooth.enableHaptics);
    playSoftShutterSound(CONFIG.photobooth.enableShutterSound);
  }

  function cancelActiveCapture() {
    state.abortCapture = true;
    state.isCapturing = false;
    els.countdownOverlay.classList.add('hidden');
    els.shutterBtn.classList.remove('counting');
  }

  async function handleShutterClick() {
    if (state.isCapturing) {
      cancelActiveCapture();
      showToast('Capture cancelled.');
      return;
    }

    if (!camera.isActive || !els.video.videoWidth) {
      showToast('Camera is inactive. Upload a photo from your gallery instead.', 'warn');
      return;
    }

    closeStudioDrawer();
    state.isCapturing = true;
    state.abortCapture = false;
    els.shutterBtn.classList.add('counting');

    try {
      if (state.mode === 'single') {
        const ok = await runCountdown(state.countdownSec, 'Hold still');
        if (!ok) return;
        fireShutterVisual();
        const frameCanvas = camera.captureFrame();
        if (!frameCanvas) throw new Error('Unable to capture camera frame.');

        state.shots = [
          {
            source: frameCanvas,
            transform: {
              zoom: state.liveZoom,
              panX: state.livePanX,
              panY: state.livePanY,
              rotation: 0,
              mirror: state.mirrorSelfie,
            },
          },
        ];
        state.selectedPreviewSlot = 0;
        state.currentSequence = nextPhotoSequence();
        await waitMs(200);
        await navigate('preview');
      } else {
        // CLASSIC SEQUENTIAL PHOTOSTRIP MODE
        const layout = getLayout(state.layoutId);
        const total = layout.slotsCount;

        // Replacing a single specific slot from Preview screen
        if (state.replacingSingleSlotIndex !== null) {
          const idx = state.replacingSingleSlotIndex;
          state.activeStripSlot = idx;
          syncStudioUI();
          fitStage();
          const ok = await runCountdown(state.countdownSec || 3, `Frame ${idx + 1} of ${total}`);
          if (!ok) return;
          fireShutterVisual();
          const cap = captureStripShot();
          if (cap) {
            state.stripShots[idx] = cap;
            state.shots[idx] = { source: cap.source, transform: { ...cap.transform } };
          }
          state.replacingSingleSlotIndex = null;
          await waitMs(220);
          await navigate('preview');
          return;
        }

        // Full sequential automatic capture of remaining shots
        const startSlot = state.stripShots.length >= total ? 0 : state.activeStripSlot;
        if (startSlot === 0 && state.stripShots.filter(Boolean).length === total) {
          state.stripShots = [];
        }

        for (let i = startSlot; i < total; i++) {
          if (state.abortCapture) return;
          state.activeStripSlot = i;
          syncStudioUI();
          fitStage();
          const waitSec = i === startSlot ? state.countdownSec || 3 : CONFIG.photobooth.photostripGapSeconds || 3;
          const ok = await runCountdown(waitSec, `Pose ${i + 1} of ${total}`);
          if (!ok) return;
          fireShutterVisual();
          const cap = captureStripShot();
          if (cap) {
            state.stripShots[i] = cap;
            syncStudioUI();
            redrawLiveOverlay();
          }
          await waitMs(480);
        }

        if (!state.abortCapture && state.stripShots.filter(Boolean).length === total) {
          openStripPreview();
        }
      }
    } catch (err) {
      showToast(err?.message || 'Could not capture photograph.', 'err');
    } finally {
      state.isCapturing = false;
      els.shutterBtn.classList.remove('counting');
    }
  }

  function captureStripShot() {
    const frameCanvas = camera.captureFrame();
    if (!frameCanvas) return null;
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 120;
    thumbCanvas.height = 150;
    const tctx = thumbCanvas.getContext('2d');
    if (state.mirrorSelfie) {
      tctx.translate(120, 0);
      tctx.scale(-1, 1);
    }
    tctx.drawImage(frameCanvas, 0, 0, 120, 150);
    return {
      source: frameCanvas,
      transform: {
        zoom: state.liveZoom,
        panX: state.livePanX,
        panY: state.livePanY,
        rotation: 0,
        mirror: state.mirrorSelfie,
      },
      filterId: state.filterId,
      adjustments: { ...state.adjustments },
      thumbUrl: thumbCanvas.toDataURL('image/jpeg', 0.72),
    };
  }

  async function openStripPreview() {
    state.shots = state.stripShots.map((s) => ({
      source: s.source,
      transform: { ...s.transform },
    }));
    state.selectedPreviewSlot = 0;
    state.currentSequence = nextPhotoSequence();
    hideToast();
    await navigate('preview');
  }

  /* ==========================================================================
     GALLERY UPLOAD HANDLER (Landing, Studio, or Photostrip Slot)
     ========================================================================== */
  async function handleFileUpload(file, { targetSlot = null } = {}) {
    if (!file) return;
    try {
      showToast('Preparing photograph…', 'default', 1600);
      const canvas = await loadOrientedImageFromFile(file, 3200);

      const newShot = {
        source: canvas,
        transform: { zoom: 1, panX: 0, panY: 0, rotation: 0, mirror: false },
      };

      if (targetSlot !== null && state.mode === 'strip') {
        state.shots[targetSlot] = newShot;
        const thumbUrl = canvas.toDataURL('image/jpeg', 0.65);
        state.stripShots[targetSlot] = { ...newShot, thumbUrl, filterId: state.filterId, adjustments: { ...state.adjustments } };
        await schedulePreviewRender();
        showToast(`Frame ${targetSlot + 1} updated.`, 'ok');
        return;
      }

      if (state.mode === 'strip' && state.screen === 'studio') {
        const layout = getLayout(state.layoutId);
        const idx = state.replacingSingleSlotIndex !== null ? state.replacingSingleSlotIndex : state.activeStripSlot;
        const thumbUrl = canvas.toDataURL('image/jpeg', 0.65);
        state.stripShots[idx] = { ...newShot, thumbUrl, filterId: state.filterId, adjustments: { ...state.adjustments } };

        if (state.replacingSingleSlotIndex !== null) {
          state.shots[idx] = newShot;
          state.replacingSingleSlotIndex = null;
          await navigate('preview');
          return;
        }

        if (state.stripShots.filter(Boolean).length >= layout.slotsCount) {
          await openStripPreview();
        } else {
          state.activeStripSlot = Math.min(idx + 1, layout.slotsCount - 1);
          syncStudioUI();
          fitStage();
          showToast(`Frame ${idx + 1} added. Capture or upload next pose.`);
        }
        return;
      }

      // Single photograph upload
      state.mode = 'single';
      if (isStripLayout(state.layoutId)) {
        state.layoutId = state.lastSingleLayoutId;
      }
      state.shots = [newShot];
      state.selectedPreviewSlot = 0;
      state.currentSequence = nextPhotoSequence();
      hideToast();
      await navigate('preview');
    } catch (err) {
      showToast(err?.message || 'Could not load that image file.', 'err');
    }
  }

  /* ==========================================================================
     PREVIEW RENDERING, POST-CAPTURE EDITING & EXPORT
     ========================================================================== */
  function computeSignature() {
    const col = state.collectionId;
    const lay = state.layoutId;
    const flt = state.filterId;
    const adj = JSON.stringify(state.adjustments);
    const tr = JSON.stringify(state.shots.map((s) => s.transform));
    return `${state.currentSequence}|${col}|${lay}|${flt}|${adj}|${tr}|${state.exportMime}|${state.highResExport}`;
  }

  function syncPreviewUI() {
    const col = getCollection(state.collectionId);
    const layout = getLayout(state.layoutId);
    const scale = state.highResExport ? layout.hiResScale : 1;
    const outW = Math.round(layout.width * scale);
    const outH = Math.round(layout.height * scale);

    els.previewTitleName.textContent = `${col.number} — ${col.name}`;
    els.previewTitleSub.textContent = `${layout.name}  ·  ${outW} × ${outH}`;
    els.exportDimsReadout.textContent = `${outW} × ${outH} px`;

    els.exportFormatJpg.setAttribute('aria-pressed', String(state.exportMime === 'image/jpeg'));
    els.exportFormatPng.setAttribute('aria-pressed', String(state.exportMime === 'image/png'));
    els.exportHiResBtn.setAttribute('aria-pressed', String(state.highResExport));
    els.exportHiResBtn.classList.toggle('hidden', !CONFIG.photobooth.allowHighResMode);

    // Photostrip individual frame controls
    const isStrip = isStripLayout(state.layoutId) && state.shots.length > 1;
    els.previewStripSlots.classList.toggle('hidden', !isStrip);
    if (isStrip) {
      els.previewStripSlots.innerHTML = '';
      state.shots.forEach((_, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'preview-slot-btn';
        if (state.selectedPreviewSlot === idx) btn.classList.add('active');
        btn.textContent = `Frame ${idx + 1}`;
        btn.addEventListener('click', () => {
          state.selectedPreviewSlot = idx;
          syncPreviewUI();
          if (state.previewTab === 'adjust') renderPreviewPanel('adjust');
        });
        els.previewStripSlots.appendChild(btn);
      });

      const retakeSlotBtn = document.createElement('button');
      retakeSlotBtn.type = 'button';
      retakeSlotBtn.className = 'preview-slot-btn';
      retakeSlotBtn.textContent = `Retake #${state.selectedPreviewSlot + 1}`;
      retakeSlotBtn.addEventListener('click', () => {
        state.replacingSingleSlotIndex = state.selectedPreviewSlot;
        state.activeStripSlot = state.selectedPreviewSlot;
        navigate('studio');
      });
      els.previewStripSlots.appendChild(retakeSlotBtn);
    }

    // Optional Google Drive Event Gallery Card
    const driveReady = uploader.isConfigured();
    els.memoriesCard.classList.toggle('hidden', !driveReady);
    if (driveReady) {
      syncMemoriesCardState();
    }

    // Active tab states
    const tabs = {
      frames: els.previewTabFrame,
      formats: els.previewTabFormat,
      filters: els.previewTabFilter,
      adjust: els.previewTabAdjust,
    };
    Object.entries(tabs).forEach(([k, el]) => {
      el.setAttribute('aria-expanded', String(state.previewTab === k));
    });
  }

  function syncMemoriesCardState() {
    const alreadySent = uploader.hasAlreadyUploaded(state.compositionSignature);
    if (alreadySent) {
      els.memoriesUploadBtn.disabled = true;
      els.memoriesUploadBtn.textContent = 'Added to Collection';
      els.memoriesStatus.textContent = 'Thank you — this memory has been added to the SKSJ 2026 archive.';
      els.memoriesStatus.dataset.tone = 'ok';
    } else {
      els.memoriesUploadBtn.disabled = !els.memoriesConsentCheck.checked;
      els.memoriesUploadBtn.textContent = 'Add to Our Memories';
    }
  }

  async function schedulePreviewRender() {
    if (state.isRenderingPreview) {
      state.renderQueued = true;
      return;
    }
    state.isRenderingPreview = true;
    try {
      do {
        state.renderQueued = false;
        const { canvas } = await composeFinalCanvas({
          collectionId: state.collectionId,
          layoutId: state.layoutId,
          event: CONFIG.event,
          branding: CONFIG.branding,
          shots: state.shots,
          filterId: state.filterId,
          adjustments: state.adjustments,
          highRes: false,
          // Fast crisp 1x preview render; Hi-Res scales cleanly on actual export
        });
        state.lastRenderedCanvas = canvas;
        state.compositionSignature = computeSignature();

        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
        const nextUrl = URL.createObjectURL(blob);
        if (state.lastPreviewUrl) URL.revokeObjectURL(state.lastPreviewUrl);
        state.lastPreviewUrl = nextUrl;
        els.previewImg.src = nextUrl;

        if (uploader.isConfigured()) syncMemoriesCardState();
      } while (state.renderQueued);
    } catch (err) {
      showToast(err?.message || 'Error composing preview.', 'err');
    } finally {
      state.isRenderingPreview = false;
    }
  }

  function togglePreviewTab(tabName) {
    if (state.previewTab === tabName) {
      state.previewTab = null;
      els.previewPanel.classList.add('hidden');
      els.previewPanel.innerHTML = '';
      syncPreviewUI();
      return;
    }
    state.previewTab = tabName;
    els.previewPanel.classList.remove('hidden');
    renderPreviewPanel(tabName);
    syncPreviewUI();
  }

  function renderPreviewPanel(tabName) {
    const panel = els.previewPanel;
    panel.innerHTML = '';

    if (tabName === 'frames') {
      renderCollectionsPicker(panel, (id) => {
        state.collectionId = id;
        syncPreviewUI();
        schedulePreviewRender();
      });
    } else if (tabName === 'formats') {
      const list = state.shots.length > 1 ? stripLayouts : singleLayouts;
      renderFormatsPicker(panel, list, (id) => {
        state.layoutId = id;
        if (!isStripLayout(id)) state.lastSingleLayoutId = id;
        else state.lastStripLayoutId = id;
        syncPreviewUI();
        schedulePreviewRender();
      });
    } else if (tabName === 'filters') {
      renderFiltersPicker(panel, (id) => {
        state.filterId = id;
        schedulePreviewRender();
      });
    } else if (tabName === 'adjust') {
      const activeShot = state.shots[state.selectedPreviewSlot] || state.shots[0];
      if (!activeShot) return;

      // Transform actions row: Rotate 90, Flip Mirror, Replace from Gallery, Reset
      const topRow = document.createElement('div');
      topRow.className = 'adjust-transform-row';

      const rotateBtn = document.createElement('button');
      rotateBtn.type = 'button';
      rotateBtn.className = 'adjust-mini-btn';
      rotateBtn.textContent = 'Rotate 90°';
      rotateBtn.addEventListener('click', () => {
        activeShot.transform.rotation = (activeShot.transform.rotation + 90) % 360;
        schedulePreviewRender();
      });

      const mirrorBtn = document.createElement('button');
      mirrorBtn.type = 'button';
      mirrorBtn.className = 'adjust-mini-btn';
      mirrorBtn.textContent = 'Flip Mirror';
      mirrorBtn.addEventListener('click', () => {
        activeShot.transform.mirror = !activeShot.transform.mirror;
        schedulePreviewRender();
      });

      const replaceLabel = document.createElement('label');
      replaceLabel.className = 'adjust-mini-btn';
      replaceLabel.style.cursor = 'pointer';
      replaceLabel.textContent = 'Replace Photo';
      const replaceInput = document.createElement('input');
      replaceInput.type = 'file';
      replaceInput.accept = 'image/*';
      replaceInput.hidden = true;
      replaceInput.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (f) handleFileUpload(f, { targetSlot: state.selectedPreviewSlot });
        e.target.value = '';
      });
      replaceLabel.appendChild(replaceInput);

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'adjust-mini-btn';
      resetBtn.textContent = 'Reset All';
      resetBtn.addEventListener('click', () => {
        activeShot.transform = { zoom: 1, panX: 0, panY: 0, rotation: 0, mirror: activeShot.transform.mirror };
        state.adjustments = { ...DEFAULT_ADJUSTMENTS };
        renderPreviewPanel('adjust');
        schedulePreviewRender();
      });

      topRow.append(rotateBtn, mirrorBtn, replaceLabel, resetBtn);
      panel.appendChild(topRow);

      // Sliders: Zoom + Photographic Fine-Tune Controls
      const sliderGrid = document.createElement('div');
      sliderGrid.className = 'slider-grid';

      const sliderDefs = [
        {
          key: 'zoom',
          label: 'Zoom',
          min: 100,
          max: 250,
          value: Math.round((activeShot.transform.zoom || 1) * 100),
          format: (v) => `${(v / 100).toFixed(1)}×`,
          onInput: (v) => {
            activeShot.transform.zoom = v / 100;
            schedulePreviewRender();
          },
        },
        {
          key: 'brightness',
          label: 'Brightness',
          min: -25,
          max: 25,
          value: state.adjustments.brightness,
          format: (v) => (v > 0 ? `+${v}` : String(v)),
          onInput: (v) => {
            state.adjustments.brightness = v;
            schedulePreviewRender();
          },
        },
        {
          key: 'contrast',
          label: 'Contrast',
          min: -25,
          max: 25,
          value: state.adjustments.contrast,
          format: (v) => (v > 0 ? `+${v}` : String(v)),
          onInput: (v) => {
            state.adjustments.contrast = v;
            schedulePreviewRender();
          },
        },
        {
          key: 'warmth',
          label: 'Warmth',
          min: -25,
          max: 25,
          value: state.adjustments.warmth,
          format: (v) => (v > 0 ? `+${v}` : String(v)),
          onInput: (v) => {
            state.adjustments.warmth = v;
            schedulePreviewRender();
          },
        },
        {
          key: 'saturation',
          label: 'Saturation',
          min: -30,
          max: 30,
          value: state.adjustments.saturation,
          format: (v) => (v > 0 ? `+${v}` : String(v)),
          onInput: (v) => {
            state.adjustments.saturation = v;
            schedulePreviewRender();
          },
        },
        {
          key: 'grain',
          label: 'Film Grain',
          min: 0,
          max: 40,
          value: state.adjustments.grain,
          format: (v) => `${v}%`,
          onInput: (v) => {
            state.adjustments.grain = v;
            schedulePreviewRender();
          },
        },
      ];

      for (const def of sliderDefs) {
        const row = document.createElement('div');
        row.className = 'slider-item';

        const lbl = document.createElement('label');
        lbl.textContent = def.label;
        const inputId = `adj-slider-${def.key}`;
        lbl.setAttribute('for', inputId);

        const rng = document.createElement('input');
        rng.id = inputId;
        rng.type = 'range';
        rng.className = 'editorial-range';
        rng.min = String(def.min);
        rng.max = String(def.max);
        rng.value = String(def.value);

        const valOut = document.createElement('span');
        valOut.className = 'slider-val';
        valOut.textContent = def.format(def.value);

        rng.addEventListener('input', () => {
          const num = Number(rng.value);
          valOut.textContent = def.format(num);
          def.onInput(num);
        });

        row.append(lbl, rng, valOut);
        sliderGrid.appendChild(row);
      }

      panel.appendChild(sliderGrid);
    }
  }

  async function buildFinalExportBlob() {
    const { canvas, collection, width, height } = await composeFinalCanvas({
      collectionId: state.collectionId,
      layoutId: state.layoutId,
      event: CONFIG.event,
      branding: CONFIG.branding,
      shots: state.shots,
      filterId: state.filterId,
      adjustments: state.adjustments,
      highRes: state.highResExport,
    });
    const blob = await canvasToBlob(canvas, state.exportMime, CONFIG.photobooth.photoQuality);
    const filename = buildFilename({
      filePrefix: CONFIG.event.filePrefix,
      collectionSlug: collection.fileSlug,
      layoutId: state.layoutId,
      mimeType: state.exportMime,
      sequence: state.currentSequence,
    });
    return { blob, filename, width, height };
  }

  async function handleSavePhoto() {
    els.savePhotoBtn.disabled = true;
    try {
      const { blob, filename, width, height } = await buildFinalExportBlob();
      triggerDownload(blob, filename);
      triggerHaptic(16, CONFIG.photobooth.enableHaptics);
      showToast(`Saved ${filename} (${width} × ${height})`, 'ok', 3200);
    } catch (err) {
      showToast(err?.message || 'Failed to save photograph.', 'err');
    } finally {
      els.savePhotoBtn.disabled = false;
    }
  }

  async function handleShareMoment() {
    els.shareMomentBtn.disabled = true;
    try {
      const { blob, filename } = await buildFinalExportBlob();
      const res = await sharePhotoBlob(blob, filename, CONFIG.event);
      if (res.status === 'shared') {
        showToast('Moment shared.', 'ok');
      } else if (res.status === 'downloaded-fallback') {
        showToast('Saved to your device — ready to share on WhatsApp or Instagram.', 'ok', 3400);
      }
    } catch (err) {
      showToast(err?.message || 'Unable to share right now.', 'err');
    } finally {
      els.shareMomentBtn.disabled = false;
    }
  }

  async function handleConsentedDriveUpload() {
    if (!els.memoriesConsentCheck.checked) {
      showToast('Please confirm consent before adding your photograph.', 'warn');
      return;
    }
    els.memoriesUploadBtn.disabled = true;
    els.memoriesProgressTrack.classList.remove('hidden');
    els.memoriesProgressBar.style.width = '10%';
    els.memoriesStatus.textContent = 'Preparing photograph for the event collection…';
    els.memoriesStatus.dataset.tone = '';

    try {
      const { blob, filename } = await buildFinalExportBlob();
      const res = await uploader.uploadConsentedPhoto({
        blob,
        filename,
        signature: state.compositionSignature,
        collectionId: state.collectionId,
        layoutId: state.layoutId,
        onProgress: (pct) => {
          els.memoriesProgressBar.style.width = `${pct}%`;
        },
      });

      if (res.queuedOffline) {
        els.memoriesStatus.textContent =
          'You appear offline. Your consented photograph is queued and will upload when connection returns.';
        els.memoriesStatus.dataset.tone = 'warn';
        els.memoriesUploadBtn.textContent = 'Queued for Connection';
      } else {
        els.memoriesStatus.textContent = 'Added to the SKSJ Annual Dinner 2026 collection.';
        els.memoriesStatus.dataset.tone = 'ok';
        els.memoriesUploadBtn.textContent = 'Added to Collection';
        showToast('Added to Our Memories.', 'ok');
      }
    } catch (err) {
      els.memoriesStatus.textContent = err?.message || 'Upload failed. You may try again.';
      els.memoriesStatus.dataset.tone = 'err';
      els.memoriesUploadBtn.disabled = false;
      els.memoriesUploadBtn.textContent = 'Retry Upload';
      els.memoriesProgressBar.style.width = '0%';
    }
  }

  /* ==========================================================================
     PWA INSTALL & OFFLINE QUEUE STATUS
     ========================================================================== */
  let deferredInstallPrompt = null;

  async function refreshQueuePill() {
    const count = await getPendingQueueCount();
    if (count > 0 && uploader.isConfigured()) {
      els.landingQueuePill.textContent = `${count} consented ${count === 1 ? 'memory' : 'memories'} awaiting connection`;
      els.landingQueuePill.classList.remove('hidden');
    } else {
      els.landingQueuePill.classList.add('hidden');
    }
  }

  function setupPWA() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      els.installPwaBtn.classList.remove('hidden');
    });

    els.installPwaBtn.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => {});
      deferredInstallPrompt = null;
      els.installPwaBtn.classList.add('hidden');
    });

    window.addEventListener('appinstalled', () => {
      els.installPwaBtn.classList.add('hidden');
      showToast('Photobooth added to your home screen.', 'ok');
    });

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isIOSDevice() && !isStandalone) {
      els.iosInstallHint.classList.remove('hidden');
    }

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }

    window.addEventListener('online', async () => {
      const flushed = await uploader.flushPendingQueue();
      if (flushed > 0) showToast(`Uploaded ${flushed} queued ${flushed === 1 ? 'memory' : 'memories'}.`, 'ok');
      refreshQueuePill();
    });
  }

  /* ==========================================================================
     EVENT WIRING
     ========================================================================== */
  // Landing actions
  els.enterBoothBtn.addEventListener('click', () => {
    state.mode = 'single';
    state.layoutId = state.lastSingleLayoutId;
    navigate('studio');
  });

  els.enterStripBtn.addEventListener('click', () => {
    state.mode = 'strip';
    state.layoutId = state.lastStripLayoutId;
    state.stripShots = [];
    state.activeStripSlot = 0;
    navigate('studio');
  });

  els.landingUploadInput.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) handleFileUpload(f);
    e.target.value = '';
  });

  // Studio top bar
  els.studioBackBtn.addEventListener('click', () => navigate('landing'));
  els.modeSingleBtn.addEventListener('click', () => setMode('single'));
  els.modeStripBtn.addEventListener('click', () => setMode('strip'));

  const countdownChoices = [3, 5, 10, 0];
  els.timerCycleBtn.addEventListener('click', () => {
    const idx = countdownChoices.indexOf(state.countdownSec);
    state.countdownSec = countdownChoices[(idx + 1) % countdownChoices.length];
    syncStudioUI();
    showToast(state.countdownSec ? `Countdown set to ${state.countdownSec} seconds.` : 'Instant shutter (no timer).', 'default', 1600);
  });

  els.mirrorToggleBtn.addEventListener('click', () => {
    state.mirrorSelfie = !state.mirrorSelfie;
    syncStudioUI();
    layoutLiveVideo();
    showToast(state.mirrorSelfie ? 'Mirror preview enabled.' : 'Natural un-mirrored orientation.', 'default', 1500);
  });

  els.fullscreenBtn.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        els.fullscreenBtn.classList.add('active');
      } else {
        await document.exitFullscreen?.();
        els.fullscreenBtn.classList.remove('active');
      }
    } catch {
      showToast('Fullscreen is not supported on this browser.', 'default', 1800);
    }
  });

  els.studioFormatTrigger.addEventListener('click', () => openStudioDrawer('formats'));
  els.dockFramesBtn.addEventListener('click', () => openStudioDrawer('frames'));
  els.dockFiltersBtn.addEventListener('click', () => openStudioDrawer('filters'));
  els.drawerCloseBtn.addEventListener('click', () => closeStudioDrawer());

  els.studioZoomRange.addEventListener('input', () => {
    state.liveZoom = Number(els.studioZoomRange.value) / 100;
    els.studioZoomVal.textContent = `${state.liveZoom.toFixed(1)}×`;
    layoutLiveVideo();
  });

  els.shutterBtn.addEventListener('click', handleShutterClick);

  els.flipCamBtn.addEventListener('click', async () => {
    if (state.isCapturing) return;
    const res = await camera.toggleFacing();
    if (res.ok) {
      state.mirrorSelfie = res.isFrontCamera;
      syncStudioUI();
      layoutLiveVideo();
    } else {
      showToast('Could not switch camera.', 'warn');
    }
  });

  els.galleryInput.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) handleFileUpload(f);
    e.target.value = '';
  });

  els.retryCameraBtn.addEventListener('click', () => initLiveCamera());
  els.fallbackUploadBtn.addEventListener('click', () => els.galleryInput.click());

  // Touch pinch-zoom & pan on live stage
  attachPanZoomGestures(els.stageBox, {
    getState: () => ({ zoom: state.liveZoom, panX: state.livePanX, panY: state.livePanY }),
    onChange: (delta) => {
      if (delta.zoom !== undefined) {
        state.liveZoom = delta.zoom;
        els.studioZoomRange.value = String(Math.round(state.liveZoom * 100));
        els.studioZoomVal.textContent = `${state.liveZoom.toFixed(1)}×`;
      }
      if (delta.panX !== undefined) state.livePanX = delta.panX;
      if (delta.panY !== undefined) state.livePanY = delta.panY;
      layoutLiveVideo();
    },
  });

  // Touch pinch-zoom & drag-to-reposition on Preview stage
  let previewGestureRaf = null;
  attachPanZoomGestures(els.previewCanvasWrap, {
    getState: () => {
      const shot = state.shots[state.selectedPreviewSlot] || state.shots[0];
      return shot ? shot.transform : { zoom: 1, panX: 0, panY: 0 };
    },
    onChange: (delta) => {
      const shot = state.shots[state.selectedPreviewSlot] || state.shots[0];
      if (!shot) return;
      if (delta.zoom !== undefined) shot.transform.zoom = delta.zoom;
      if (delta.panX !== undefined) shot.transform.panX = delta.panX;
      if (delta.panY !== undefined) shot.transform.panY = delta.panY;
      if (!previewGestureRaf) {
        previewGestureRaf = requestAnimationFrame(() => {
          previewGestureRaf = null;
          schedulePreviewRender();
        });
      }
    },
  });

  // Preview actions
  els.previewBackBtn.addEventListener('click', () => navigate('studio'));
  els.previewRetakeBtn.addEventListener('click', () => {
    state.replacingSingleSlotIndex = null;
    if (state.mode === 'strip') {
      state.stripShots = [];
      state.activeStripSlot = 0;
    }
    navigate('studio');
  });
  els.savePhotoBtn.addEventListener('click', handleSavePhoto);
  els.shareMomentBtn.addEventListener('click', handleShareMoment);

  els.previewTabFrame.addEventListener('click', () => togglePreviewTab('frames'));
  els.previewTabFormat.addEventListener('click', () => togglePreviewTab('formats'));
  els.previewTabFilter.addEventListener('click', () => togglePreviewTab('filters'));
  els.previewTabAdjust.addEventListener('click', () => togglePreviewTab('adjust'));

  els.exportFormatJpg.addEventListener('click', () => {
    state.exportMime = 'image/jpeg';
    syncPreviewUI();
  });
  els.exportFormatPng.addEventListener('click', () => {
    state.exportMime = 'image/png';
    syncPreviewUI();
  });
  els.exportHiResBtn.addEventListener('click', () => {
    state.highResExport = !state.highResExport;
    syncPreviewUI();
    showToast(state.highResExport ? 'High-Resolution export enabled.' : 'Standard high-quality export.', 'default', 1600);
  });

  els.memoriesConsentCheck.addEventListener('change', () => syncMemoriesCardState());
  els.memoriesUploadBtn.addEventListener('click', handleConsentedDriveUpload);

  // Lifecycle & keyboard
  window.addEventListener('resize', () => {
    if (state.screen === 'studio') fitStage();
  });
  els.video.addEventListener('loadedmetadata', layoutLiveVideo);
  els.video.addEventListener('resize', layoutLiveVideo);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      camera.stop();
    } else if (state.screen === 'studio') {
      initLiveCamera();
    }
  });

  window.addEventListener('pagehide', () => {
    cancelActiveCapture();
    camera.stop();
  });

  document.addEventListener('keydown', (e) => {
    if (state.screen === 'studio' && e.code === 'Space' && document.activeElement?.tagName !== 'INPUT') {
      e.preventDefault();
      handleShutterClick();
    }
  });

  // Boot!
  hydrateEventBranding();
  setupPWA();
  refreshQueuePill();
  ensureFrameAssets(CONFIG.branding);

  // Expose light diagnostic handle for E2E verification
  window.__SKSJ_BOOTH__ = {
    getState: () => ({
      screen: state.screen,
      mode: state.mode,
      collectionId: state.collectionId,
      layoutId: state.layoutId,
      filterId: state.filterId,
      countdownSec: state.countdownSec,
      shotsCount: state.shots.length,
      highResExport: state.highResExport,
      exportMime: state.exportMime,
    }),
    collections: FRAME_COLLECTIONS.map((c) => c.id),
  };
}
