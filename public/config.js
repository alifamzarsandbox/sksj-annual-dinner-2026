/**
 * ============================================================================
 * SKSJ ANNUAL DINNER 2026 — ADMINISTRATOR EVENT CONFIGURATION
 * ============================================================================
 * Edit this file to customise event details, available frames, export quality,
 * or optional Google Drive integration without modifying application code.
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
    supportingLines: [
      'An evening worth remembering.',
      'Elegance in every moment.',
      'The people. The moments. The memories.',
      'Tonight, we celebrate us.',
      'Make tonight timeless.',
    ],
    date: '29 November 2026',
    fullDate: 'Sunday, 29 November 2026',
    time: '6:30 PM – 10:00 PM',
    venue: 'Nipah @ EQ Plaza',
    dressCode: 'Classy Elegant',
    filePrefix: 'SKSJ-Annual-Dinner-2026',
  },

  photobooth: {
    // Available frame collection IDs (remove any ID to hide it)
    availableFrames: [
      'midnight-noir',
      'timeless-ivory',
      'emerald-society',
      'royal-bordeaux',
      'the-editorial',
      'golden-hour',
    ],
    // Available layout format IDs
    availableLayouts: [
      'portrait-4-5',
      'story-9-16',
      'square-1-1',
      'landscape-3-2',
      'polaroid',
      'photostrip-3',
      'photostrip-4',
    ],
    defaultFrame: 'midnight-noir',
    defaultLayout: 'portrait-4-5',
    defaultCountdown: 3, // 0, 3, 5, or 10 seconds
    photostripGapSeconds: 3, // Automatic countdown between sequential strip shots
    photoQuality: 0.93, // JPEG quality (0.70 – 0.98)
    defaultExportFormat: 'image/jpeg', // 'image/jpeg' or 'image/png'
    allowHighResMode: true, // Enables optional 1.5x–2x ultra-resolution export
    enableShutterSound: false, // Subtle acoustic shutter (off by default to respect gala ambience)
    enableHaptics: true,
  },

  googleDrive: {
    // Set enabled: true and paste your deployed Google Apps Script Web App URL
    // to reveal the optional "Add to Our Memories" upload feature.
    enabled: false,
    uploadEndpoint: '',
    // Optional shared secret header/token checked by your Apps Script (not a Drive credential)
    eventPasscode: '',
    maxUploadMB: 12,
    galleryVisible: false, // Private event archive by default
    galleryUrl: '',
    consentTitle: 'Add to Our Memories',
    consentDescription: 'Share this moment with the SKSJ Annual Dinner collection.',
    consentCheckboxText:
      'I would like to share this photograph with the private SKSJ Annual Dinner 2026 collection.',
  },

  branding: {
    heroBackdropUrl: './assets/textures/hero-editorial.webp',
    paperTextureUrl: './assets/textures/paper-ivory-texture.webp',
    decoCornerUrl: './assets/ornaments/ornament-deco-corner.png',
    goldenGlowUrl: './assets/textures/golden-hour-glow.webp',
  },
};
