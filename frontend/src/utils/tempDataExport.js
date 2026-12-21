/**
 * Helpers for exporting and restoring client-side temporary data
 * (Realistic Studio site photo + visual settings, and browser session cache).
 */

export const STUDIO_SESSION_SCHEMA = 'kitchencraft-studio-temp-v1';

/**
 * Sanitize a user/project string for safe download filenames.
 */
export const sanitizeFilenamePart = (value, fallback = 'kitchencraft') => {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
};

/**
 * Infer a file extension from a base64/UTF-8 data URL mime type.
 */
export const inferImageExtensionFromDataUrl = (dataUrl) => {
  if (typeof dataUrl !== 'string') return 'png';
  const match = /^data:image\/([a-zA-Z0-9.+-]+)[;,]/i.exec(dataUrl);
  if (!match) return 'png';
  const subtype = match[1].toLowerCase();
  if (subtype === 'jpeg') return 'jpg';
  if (subtype.includes('svg')) return 'svg';
  return subtype;
};

/**
 * Trigger a client-side file download from a data URL or Blob URL.
 */
export const triggerFileDownload = (href, filename) => {
  if (typeof document === 'undefined' || !href) return false;
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
};

/**
 * Download an arbitrary JSON object as a formatted .json file.
 */
export const downloadJsonFile = (payload, filename) => {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined') return false;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    return triggerFileDownload(url, filename);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};

/**
 * Download the temporary uploaded site/wall photo kept in Studio memory.
 */
export const downloadSitePhoto = ({ dataUrl, fileName, projectName }) => {
  if (!dataUrl) return false;
  const ext = inferImageExtensionFromDataUrl(dataUrl);
  const baseName = fileName
    ? fileName.replace(/\.[a-zA-Z0-9]+$/, '')
    : `${sanitizeFilenamePart(projectName, 'Kitchen')}_site_photo`;
  const targetName = `${sanitizeFilenamePart(baseName, 'site_photo')}.${ext}`;
  return triggerFileDownload(dataUrl, targetName);
};

/**
 * Build a portable JSON snapshot of all non-persisted Realistic Studio data.
 */
export const buildStudioTempSessionPayload = ({ project, design, studioState }) => ({
  schema: STUDIO_SESSION_SCHEMA,
  exportedAt: new Date().toISOString(),
  storageScope: 'browser_memory_temporary',
  project: {
    id: project?.id ?? null,
    name: project?.name ?? null
  },
  design: {
    id: design?.id ?? null,
    name: design?.name ?? null,
    version: design?.version ?? null,
    layoutType: design?.layoutType ?? null
  },
  sitePhoto: studioState?.uploadedSitePhoto
    ? {
        name: studioState.sitePhotoName || 'site_photo',
        dataUrl: studioState.uploadedSitePhoto,
        projection: studioState.sitePhotoProjection || 'BACK_WALL',
        showBacksplashOnSitePhoto: Boolean(studioState.showBacksplashOnSitePhoto)
      }
    : null,
  studioSettings: {
    environmentMode: studioState?.environmentMode || 'ARCHITECTURAL_STUDIO',
    viewMode: studioState?.viewMode || 'full',
    sliderPosition: studioState?.sliderPosition ?? 50,
    cameraPreset: studioState?.cameraPreset || 'FRONT',
    finishStyle: studioState?.finishStyle || 'CUSTOM',
    countertopStyle: studioState?.countertopStyle || 'TERRAZZO',
    lightingPreset: studioState?.lightingPreset || 'WARM_EVENING',
    includeAppliances: studioState?.includeAppliances ?? true,
    studioAppliances: studioState?.studioAppliances || {},
    applianceOptions: studioState?.applianceOptions || {},
    applianceOffsets: studioState?.applianceOffsets || {},
    globalHandleOverride: studioState?.globalHandleOverride || 'CUSTOM',
    globalRollingColorOverride: studioState?.globalRollingColorOverride || 'CUSTOM',
    enableGlassShowcase: Boolean(studioState?.enableGlassShowcase),
    calibration: studioState?.calibration || {
      scale: 1.0,
      offsetX: 0.0,
      offsetY: 0.0,
      offsetZ: 0.0,
      rotationY: 0.0
    }
  }
});

/**
 * Parse and validate an exported Realistic Studio temporary session JSON file.
 */
export const parseStudioTempSessionPayload = (rawText) => {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid temporary studio data file.');
  }
  if (parsed.schema !== STUDIO_SESSION_SCHEMA && !parsed.studioSettings && !parsed.sitePhoto) {
    throw new Error('Unrecognized temporary studio session format.');
  }

  const sitePhoto = parsed.sitePhoto && typeof parsed.sitePhoto.dataUrl === 'string'
    ? {
        name: parsed.sitePhoto.name || 'Restored site photo',
        dataUrl: parsed.sitePhoto.dataUrl,
        projection: parsed.sitePhoto.projection === 'ALL_WALLS' ? 'ALL_WALLS' : 'BACK_WALL',
        showBacksplashOnSitePhoto: Boolean(parsed.sitePhoto.showBacksplashOnSitePhoto)
      }
    : null;

  return {
    sitePhoto,
    studioSettings: parsed.studioSettings && typeof parsed.studioSettings === 'object'
      ? parsed.studioSettings
      : {}
  };
};

/**
 * Build a JSON snapshot of the temporary browser cache (sessionStorage projects list).
 */
export const buildBrowserTempCachePayload = ({ email, fullName, projectsCache }) => ({
  schema: 'kitchencraft-browser-cache-v1',
  exportedAt: new Date().toISOString(),
  storageScope: 'sessionStorage_temporary',
  user: {
    email: email || null,
    fullName: fullName || null
  },
  cachedProjectsCount: Array.isArray(projectsCache) ? projectsCache.length : 0,
  cachedProjects: Array.isArray(projectsCache) ? projectsCache : []
});
