/**
 * Merges external runtime window.EVENT_CONFIG (public/config.js)
 * with clean application defaults.
 */
const DEFAULT_CONFIG = {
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
    availableFrames: ['midnight-noir', 'timeless-ivory', 'midnight-navy'],
    availableLayouts: ['portrait-4-5', 'landscape-3-2', 'photostrip-3'],
    defaultFrame: 'midnight-noir',
    defaultLayout: 'portrait-4-5',
    defaultCountdown: 3,
    photostripGapSeconds: 3,
    photoQuality: 0.94,
    enableHaptics: true,
  },
  googleDrive: {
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

function deepMerge(target, source) {
  if (!source || typeof source !== 'object') return { ...target };
  const output = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object' &&
      !Array.isArray(target[key])
    ) {
      output[key] = deepMerge(target[key], source[key]);
    } else if (source[key] !== undefined) {
      output[key] = source[key];
    }
  }
  return output;
}

export const CONFIG = deepMerge(
  DEFAULT_CONFIG,
  typeof window !== 'undefined' ? window.EVENT_CONFIG : null
);
