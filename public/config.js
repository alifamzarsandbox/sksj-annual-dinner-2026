/**
 * ============================================================================
 * SKSJ ANNUAL DINNER 2026 — ADMINISTRATOR EVENT CONFIGURATION
 * ============================================================================
 * Edit this file to customise event details, frame defaults, or optional
 * Google Drive archiving without modifying application code.
 */
window.EVENT_CONFIG = {
  event: {
    name: 'Annual Dinner SKSJ 2026',
    shortName: 'SKSJ 2026',
    monogram: 'SKSJ / 2026',
    organisation: 'Sekolah Kebangsaan Subang Jaya',
    galaLabel: 'THE ANNUAL GALA',
    headline: 'A Night to Remember',
    tagline: 'Good company. Beautiful memories.',
    warmSubline: 'Tonight, we celebrate us.',
    keepsakeNote: 'A keepsake from our evening together.',
    date: '29 November 2026',
    fullDate: 'Sunday, 29 November 2026',
    time: '6:30 PM – 10:00 PM',
    venue: 'Nipah @ EQ Plaza',
    dressCode: 'Classy Elegant',
    footerCredit: 'Team BKGK SK Subang Jaya 2026',
    filePrefix: 'SKSJ-Annual-Dinner-2026',
  },

  photobooth: {
    // Three curated luxury frame collections
    availableFrames: ['midnight-noir', 'timeless-ivory', 'midnight-navy'],
    // Three effortless formats: Portrait, Group (Landscape), and 3-Shot Photo Strip
    availableLayouts: ['portrait-4-5', 'landscape-3-2', 'photostrip-3'],
    defaultFrame: 'midnight-noir',
    defaultLayout: 'portrait-4-5',
    defaultCountdown: 3,
    photostripGapSeconds: 3,
    photoQuality: 0.94,
    enableHaptics: true,
  },

  googleDrive: {
    // Set enabled: true and paste your deployed Google Apps Script Web App URL
    // to reveal the optional "Add to Our Memories" upload feature.
    enabled: false,
    uploadEndpoint: '',
    eventPasscode: '',
    maxUploadMB: 12,
    galleryVisible: false,
    galleryUrl: '',
    consentTitle: 'Add to Our Memories',
    consentDescription: 'Share this moment with the SKSJ Annual Dinner collection.',
    consentCheckboxText:
      'I would like to share this photograph with the private SKSJ Annual Dinner 2026 collection.',
  },

  branding: {
    heroBackdropUrl: './assets/textures/hero-editorial.webp',
    paperTextureUrl: './assets/textures/paper-ivory-texture.webp',
  },
};
