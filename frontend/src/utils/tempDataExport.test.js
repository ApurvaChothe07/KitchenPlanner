import assert from 'node:assert';
import {
  STUDIO_SESSION_SCHEMA,
  sanitizeFilenamePart,
  inferImageExtensionFromDataUrl,
  buildStudioTempSessionPayload,
  parseStudioTempSessionPayload,
  buildBrowserTempCachePayload
} from './tempDataExport.js';

console.log('Running Temporary Data Export Utility Verification...');

// 1. Filename sanitization & image extension inference
assert.strictEqual(sanitizeFilenamePart('Villa Kitchen #1!'), 'Villa_Kitchen_1');
assert.strictEqual(sanitizeFilenamePart('   ', 'fallback'), 'fallback');
assert.strictEqual(inferImageExtensionFromDataUrl('data:image/jpeg;base64,abc'), 'jpg');
assert.strictEqual(inferImageExtensionFromDataUrl('data:image/png;base64,abc'), 'png');
assert.strictEqual(inferImageExtensionFromDataUrl('data:image/webp;base64,abc'), 'webp');
assert.strictEqual(inferImageExtensionFromDataUrl('data:image/svg+xml;utf8,<svg/>'), 'svg');

// 2. Studio temporary session serialization & round-trip parsing
const payload = buildStudioTempSessionPayload({
  project: { id: 42, name: 'Modern Kitchen' },
  design: { id: 7, name: 'v1', version: 1, layoutType: 'L_SHAPED' },
  studioState: {
    uploadedSitePhoto: 'data:image/jpeg;base64,/9j/4AAQ',
    sitePhotoName: 'site-wall.jpg',
    sitePhotoProjection: 'ALL_WALLS',
    showBacksplashOnSitePhoto: true,
    environmentMode: 'ARCHITECTURAL_STUDIO',
    viewMode: 'full',
    sliderPosition: 65,
    cameraPreset: 'ISO',
    finishStyle: 'SAGE_GLOSS',
    countertopStyle: 'WHITE_QUARTZ',
    lightingPreset: 'BRIGHT_DAYLIGHT',
    includeAppliances: true,
    studioAppliances: { oven: true, airFryer: true },
    applianceOptions: { chimneyStyle: 'CURVED' },
    globalHandleOverride: 'G_PROFILE',
    globalRollingColorOverride: 'BLACK',
    enableGlassShowcase: true,
    calibration: { scale: 1.1, offsetX: 0.2, offsetY: 0, offsetZ: -0.1, rotationY: 5 }
  }
});

assert.strictEqual(payload.schema, STUDIO_SESSION_SCHEMA);
assert.strictEqual(payload.sitePhoto.name, 'site-wall.jpg');
assert.strictEqual(payload.sitePhoto.projection, 'ALL_WALLS');
assert.strictEqual(payload.studioSettings.cameraPreset, 'ISO');

const restored = parseStudioTempSessionPayload(JSON.stringify(payload));
assert.strictEqual(restored.sitePhoto.dataUrl, 'data:image/jpeg;base64,/9j/4AAQ');
assert.strictEqual(restored.sitePhoto.projection, 'ALL_WALLS');
assert.strictEqual(restored.sitePhoto.showBacksplashOnSitePhoto, true);
assert.strictEqual(restored.studioSettings.finishStyle, 'SAGE_GLOSS');
assert.strictEqual(restored.studioSettings.calibration.scale, 1.1);

assert.throws(() => parseStudioTempSessionPayload('{"foo": 123}'), /Unrecognized/);

// 3. Browser session cache payload formatting
const cachePayload = buildBrowserTempCachePayload({
  email: 'designer@example.com',
  fullName: 'Apurva',
  projectsCache: [{ id: 1, name: 'Test Kitchen' }]
});
assert.strictEqual(cachePayload.cachedProjectsCount, 1);
assert.strictEqual(cachePayload.user.email, 'designer@example.com');
assert.strictEqual(cachePayload.storageScope, 'sessionStorage_temporary');

console.log('ALL TEMP DATA EXPORT TESTS PASSED SUCCESSFULLY!');
