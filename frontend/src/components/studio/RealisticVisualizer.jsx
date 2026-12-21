import React, { useState, useRef, useMemo } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  Download,
  Eye,
  RefreshCw,
  Layers,
  Maximize2,
  Sliders,
  Sun,
  Palette,
  RotateCcw,
  Box,
  Check,
  ChevronRight,
  Info,
  ArrowLeft,
  GripVertical
} from 'lucide-react';
import { RealisticScene3D } from './RealisticScene3D';
import {
  DEFAULT_STUDIO_APPLIANCES,
  STUDIO_APPLIANCE_ITEMS,
  CHIMNEY_STYLES,
  OVEN_PLACEMENT_OPTIONS,
  AIR_FRYER_PLACEMENT_OPTIONS,
  DEFAULT_APPLIANCE_OPTIONS,
  DEFAULT_APPLIANCE_OFFSETS
} from './StudioAppliances';
import {
  getApplianceSpec,
  getDesignAppliances,
  findSupportingBaseHeightMm
} from '../../utils/applianceHelpers';
import {
  CABINET_COLOR_PALETTE,
  CABINET_HANDLE_TYPES,
  TALL_APPLIANCE_TYPES,
  ROLLING_SHUTTER_COLORS,
  CORNER_LAYOUT_MODES,
  isLightColor,
  isBaseCabinetType,
  isWallElevatedType,
  isTallCabinetType,
  isOpenShelfCabinet,
  isGlassDoorCabinet,
  isMeshDrawerCabinet,
  isRollingShutterCabinet,
  isSplitGlassTallType,
  getCabinetHandleType,
  withCabinetHandleType,
  getCabinetShelfConfig,
  withCabinetShelfConfig,
  isChimneyWallCabinet,
  getTallApplianceType,
  withTallApplianceType,
  getRollingShutterColor,
  withRollingShutterColor,
  getCornerLayoutMode,
  withCornerLayoutMode,
  getDrawerHeightsConfig,
  withDrawerHeightsConfig,
  withDrawerHeightPreset
} from '../../utils/coordinates';
import {
  buildStudioTempSessionPayload,
  downloadJsonFile,
  downloadSitePhoto,
  parseStudioTempSessionPayload,
  sanitizeFilenamePart
} from '../../utils/tempDataExport';

// Clean neutral empty room template for instant preview before uploading custom photo
const DEFAULT_ROOM_TEMPLATE =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><defs><linearGradient id="wall" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="%23f1f5f9"/><stop offset="100%" stop-color="%23e2e8f0"/></linearGradient><linearGradient id="floor" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="%23cbd5e1"/><stop offset="100%" stop-color="%2394a3b8"/></linearGradient><linearGradient id="sun" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23ffffff" stop-opacity="0.6"/><stop offset="100%" stop-color="%23ffffff" stop-opacity="0"/></linearGradient></defs><rect width="1600" height="680" fill="url(%23wall)"/><polygon points="0,680 1600,680 1600,1000 0,1000" fill="url(%23floor)"/><line x1="0" y1="680" x2="1600" y2="680" stroke="%2364748b" stroke-width="4"/><polygon points="200,680 700,680 1100,1000 0,1000" fill="url(%23sun)"/></svg>';

export const RealisticVisualizer = ({
  design,
  project,
  onBackTo3D,
  onUpdateCabinet,
  onApplyColorToType,
  onAddAppliance,
  onMoveAppliance,
  onUpdateAppliance,
  onDeleteAppliance,
  onApplyAestheticPreset
}) => {
  const sceneRef = useRef(null);
  const containerRef = useRef(null);
  const studioDropProjectRef = useRef(null);
  const fileInputRef = useRef(null);
  const sessionImportInputRef = useRef(null);
  const [sessionNotice, setSessionNotice] = useState(null);
  const [isStudioDragOver, setIsStudioDragOver] = useState(false);

  // Site Photo State
  const [uploadedSitePhoto, setUploadedSitePhoto] = useState(null);
  const [sitePhotoName, setSitePhotoName] = useState('');
  const [sitePhotoProjection, setSitePhotoProjection] = useState('BACK_WALL'); // 'BACK_WALL' | 'ALL_WALLS'
  const [showBacksplashOnSitePhoto, setShowBacksplashOnSitePhoto] = useState(false);

  // Studio Display Mode: defaults to full 3D Architectural Room
  const [environmentMode, setEnvironmentMode] = useState('ARCHITECTURAL_STUDIO'); // 'ARCHITECTURAL_STUDIO' | 'ROOM_PHOTO'
  const [viewMode, setViewMode] = useState('full'); // 'full' (complete installed view by default) | 'split'
  const [sliderPosition, setSliderPosition] = useState(50); // 0 to 100%
  const [cameraPreset, setCameraPreset] = useState('FRONT'); // 'FRONT' | 'CORRIDOR' | 'SHOWCASE' | 'ISO'
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);

  // Architectural Finish Controls
  // Default to 'CUSTOM' to automatically reflect individual component colors chosen in 3D scene
  const [finishStyle, setFinishStyle] = useState('CUSTOM'); // 'CUSTOM' (per-component 3D colors) | 'SAGE_GLOSS' | 'ALABASTER' | 'CHARCOAL'
  const [countertopStyle, setCountertopStyle] = useState('TERRAZZO'); // 'TERRAZZO' | 'WHITE_QUARTZ' | 'BLACK_GRANITE'
  const [lightingPreset, setLightingPreset] = useState('WARM_EVENING'); // 'WARM_EVENING' | 'BRIGHT_DAYLIGHT' | 'STUDIO_CLEAN'
  const [includeAppliances, setIncludeAppliances] = useState(true);
  const [studioAppliances, setStudioAppliances] = useState(DEFAULT_STUDIO_APPLIANCES);
  const [applianceOptions, setApplianceOptions] = useState(DEFAULT_APPLIANCE_OPTIONS);
  const [applianceOffsets, setApplianceOffsets] = useState(DEFAULT_APPLIANCE_OFFSETS);
  const [selectedApplianceId, setSelectedApplianceId] = useState('stove');
  const [selectedPlacedApplianceId, setSelectedPlacedApplianceId] = useState(null);
  const [globalHandleOverride, setGlobalHandleOverride] = useState('CUSTOM');
  const [globalRollingColorOverride, setGlobalRollingColorOverride] = useState('CUSTOM');
  const [enableGlassShowcase, setEnableGlassShowcase] = useState(false);

  const placedAppliances = useMemo(() => getDesignAppliances(design), [design]);

  const commitStudioOffset = (applianceId, nextOffset) => {
    setApplianceOffsets((prev) => ({
      ...prev,
      [applianceId]: nextOffset
    }));
  };

  const handleStudioDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isStudioDragOver) setIsStudioDragOver(true);
  };

  const handleStudioDragLeave = () => {
    setIsStudioDragOver(false);
  };

  const handleStudioDrop = (e) => {
    e.preventDefault();
    setIsStudioDragOver(false);

    const raw =
      e.dataTransfer.getData('application/kitchencraft-catalog') ||
      e.dataTransfer.getData('text/plain');
    if (!raw) return;

    let payload = null;
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }
    const kind = payload?.item?.kind || payload?.applianceKind;
    if (!kind) return;

    const spec = getApplianceSpec(kind);
    let dropCoords = {};
    if (studioDropProjectRef.current) {
      const targetYM = (spec.defaultPosZ || 0) / 1000;
      const projected = studioDropProjectRef.current(
        e.clientX,
        e.clientY,
        targetYM,
        spec.widthMm,
        spec.depthMm,
        design.roomWidthMm || 4500,
        design.roomLengthMm || 3600
      );
      if (projected) {
        let posZ = spec.defaultPosZ || 0;
        if (spec.placementSurface === 'COUNTERTOP') {
          const supportH = findSupportingBaseHeightMm(
            projected.posX,
            projected.posY,
            spec.widthMm,
            spec.depthMm,
            0,
            design.cabinets || []
          );
          posZ = supportH ?? spec.defaultPosZ ?? 860;
        }
        dropCoords = { ...projected, posZ };
      }
    }

    setIncludeAppliances(true);
    setStudioAppliances((prev) => ({ ...prev, [spec.kind]: true }));
    setSelectedApplianceId(spec.kind);

    if (onAddAppliance) {
      const created = onAddAppliance(spec, dropCoords);
      if (created?.id) setSelectedPlacedApplianceId(created.id);
    }
  };

  const updateApplianceOffset = (applianceId, axis, rawValue) => {
    const val = Number(rawValue) || 0;
    setApplianceOffsets((prev) => ({
      ...prev,
      [applianceId]: {
        ...(prev[applianceId] || { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 }),
        [axis]: val
      }
    }));
  };

  const resetApplianceOffset = (applianceId) => {
    setApplianceOffsets((prev) => ({
      ...prev,
      [applianceId]: { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 }
    }));
  };

  const toggleStudioAppliance = (applianceId) => {
    setStudioAppliances((prev) => ({
      ...prev,
      [applianceId]: !prev[applianceId]
    }));
  };

  // Selected cabinet for live inspection / color tweaking inside studio
  const [selectedCabinetId, setSelectedCabinetId] = useState(null);

  // AR Photo Calibration (Alignment with user room photo)
  const [calibration, setCalibration] = useState({
    scale: 1.0,
    offsetX: 0.0,
    offsetY: 0.0,
    offsetZ: 0.0,
    rotationY: 0.0
  });

  const activePhoto = uploadedSitePhoto || DEFAULT_ROOM_TEMPLATE;

  // Real-time component breakdown
  const stats = useMemo(() => {
    const baseCount = design.cabinets.filter(
      (c) => isBaseCabinetType(c.cabinetType) || c.cabinetType === 'CORNER'
    ).length;
    const wallCount = design.cabinets.filter((c) => isWallElevatedType(c.cabinetType)).length;
    const tallCount = design.cabinets.filter((c) => isTallCabinetType(c.cabinetType)).length;
    return { baseCount, wallCount, tallCount, total: design.cabinets.length };
  }, [design.cabinets]);

  // Selected cabinet entity
  const selectedCabinet = useMemo(() => {
    return design.cabinets?.find((c) => c.id === selectedCabinetId) || null;
  }, [design.cabinets, selectedCabinetId]);

  // Breakdown of colors currently present across 3D components
  const detectedColors = useMemo(() => {
    const map = new Map();
    (design.cabinets || []).forEach((c) => {
      const col = (c.finishColor || '#475569').toLowerCase();
      map.set(col, (map.get(col) || 0) + 1);
    });
    return Array.from(map.entries()).map(([color, count]) => ({ color, count }));
  }, [design.cabinets]);

  // Handle Photo Upload (reflects inside 3D Architectural Room immediately OR In-Place Room Photo)
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUploadedSitePhoto(event.target.result);
        setSitePhotoName(file.name);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  // Draggable Before/After Split Slider with smooth pointer capture
  const handlePointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingSlider(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (err) {}
  };

  const handlePointerMove = (e) => {
    if (!isDraggingSlider || !containerRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX);
    if (clientX === undefined) return;
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.round((x / rect.width) * 100);
    setSliderPosition(percent);
  };

  const handlePointerUp = (e) => {
    if (isDraggingSlider) {
      setIsDraggingSlider(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch (err) {}
    }
  };

  // Snapshot Export
  const handleDownloadSnapshot = () => {
    if (sceneRef.current) {
      const name = `${project?.name || 'Kitchen'}_realtime_render.jpg`;
      sceneRef.current.captureSnapshot(name);
    }
  };

  const showTempNotice = (message, tone = 'success') => {
    setSessionNotice({ message, tone });
    setTimeout(() => {
      setSessionNotice((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  const handleDownloadSitePhoto = () => {
    if (!uploadedSitePhoto) return;
    downloadSitePhoto({
      dataUrl: uploadedSitePhoto,
      fileName: sitePhotoName,
      projectName: project?.name
    });
    showTempNotice('Site photo downloaded');
  };

  const handleDownloadTempStudioData = () => {
    const payload = buildStudioTempSessionPayload({
      project,
      design,
      studioState: {
        uploadedSitePhoto,
        sitePhotoName,
        sitePhotoProjection,
        showBacksplashOnSitePhoto,
        environmentMode,
        viewMode,
        sliderPosition,
        cameraPreset,
        finishStyle,
        countertopStyle,
        lightingPreset,
        includeAppliances,
        studioAppliances,
        applianceOptions,
        applianceOffsets,
        globalHandleOverride,
        globalRollingColorOverride,
        enableGlassShowcase,
        calibration
      }
    });
    const filename = `${sanitizeFilenamePart(project?.name, 'Kitchen')}_studio_temp_data.json`;
    downloadJsonFile(payload, filename);
    showTempNotice('Temporary studio data downloaded');
  };

  const handleImportTempStudioData = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const { sitePhoto, studioSettings } = parseStudioTempSessionPayload(event.target.result);
        if (sitePhoto) {
          setUploadedSitePhoto(sitePhoto.dataUrl);
          setSitePhotoName(sitePhoto.name);
          setSitePhotoProjection(sitePhoto.projection);
          setShowBacksplashOnSitePhoto(sitePhoto.showBacksplashOnSitePhoto);
        }
        if (studioSettings.environmentMode) setEnvironmentMode(studioSettings.environmentMode);
        if (studioSettings.viewMode) setViewMode(studioSettings.viewMode);
        if (typeof studioSettings.sliderPosition === 'number') setSliderPosition(studioSettings.sliderPosition);
        if (studioSettings.cameraPreset) setCameraPreset(studioSettings.cameraPreset);
        if (studioSettings.finishStyle) setFinishStyle(studioSettings.finishStyle);
        if (studioSettings.countertopStyle) setCountertopStyle(studioSettings.countertopStyle);
        if (studioSettings.lightingPreset) setLightingPreset(studioSettings.lightingPreset);
        if (typeof studioSettings.includeAppliances === 'boolean') setIncludeAppliances(studioSettings.includeAppliances);
        if (studioSettings.studioAppliances) {
          setStudioAppliances({ ...DEFAULT_STUDIO_APPLIANCES, ...studioSettings.studioAppliances });
        }
        if (studioSettings.applianceOptions) {
          setApplianceOptions({ ...DEFAULT_APPLIANCE_OPTIONS, ...studioSettings.applianceOptions });
        }
        if (studioSettings.applianceOffsets) {
          setApplianceOffsets({ ...DEFAULT_APPLIANCE_OFFSETS, ...studioSettings.applianceOffsets });
        }
        if (studioSettings.globalHandleOverride) setGlobalHandleOverride(studioSettings.globalHandleOverride);
        if (studioSettings.globalRollingColorOverride) {
          setGlobalRollingColorOverride(studioSettings.globalRollingColorOverride);
        }
        if (typeof studioSettings.enableGlassShowcase === 'boolean') {
          setEnableGlassShowcase(studioSettings.enableGlassShowcase);
        }
        if (studioSettings.calibration) {
          setCalibration((prev) => ({ ...prev, ...studioSettings.calibration }));
        }
        showTempNotice('Temporary studio data restored');
      } catch (err) {
        showTempNotice(err.message || 'Invalid studio temp data file', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="w-full h-full flex flex-col bg-slate-950 overflow-hidden text-slate-100 select-none">
      {/* ============================================================ */}
      {/* 1. TOP STUDIO CONTROL BAR                                    */}
      {/* ============================================================ */}
      <div className="h-13 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between flex-shrink-0 z-20">
        <div className="flex items-center space-x-3">
          {onBackTo3D && (
            <button
              onClick={onBackTo3D}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 transition"
              title="Return to interactive 3D floor planner"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to 3D View</span>
            </button>
          )}

          <div className="flex items-center space-x-2 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 px-3 py-1 rounded-full">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Realistic Visualizer Studio
            </span>
          </div>

          {/* Real-time sync badge */}
          <div className="hidden lg:flex items-center space-x-2 text-xs text-slate-400 pl-2 border-l border-slate-800">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-950 text-emerald-300 border border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
              Live 3D Reflection
            </span>
            <span>
              Shape: <strong className="text-slate-200">{design.layoutType.replace('_', ' ')}</strong>
            </span>
            <span>•</span>
            <span>
              <strong className="text-slate-200">{stats.total} Components</strong> ({stats.baseCount} Base,{' '}
              {stats.wallCount} Wall, {stats.tallCount} Tall)
            </span>
          </div>
        </div>

        {/* View Mode & Actions */}
        <div className="flex items-center space-x-2">
          {/* Environment Switcher: Room Photo vs 3D Studio */}
          <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700">
            <button
              onClick={() => setEnvironmentMode('ROOM_PHOTO')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                environmentMode === 'ROOM_PHOTO'
                  ? 'bg-brand-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Composite live 3D kitchen directly onto room/wall photo"
            >
              In-Place Room Photo
            </button>
            <button
              onClick={() => setEnvironmentMode('ARCHITECTURAL_STUDIO')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                environmentMode === 'ARCHITECTURAL_STUDIO'
                  ? 'bg-brand-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Full 3D interior studio with polished tiles and ceiling downlights"
            >
              3D Architectural Room
            </button>
          </div>

          {/* Split Mode Switcher (available in Room Photo mode) */}
          <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700">
            <button
              onClick={() => setViewMode('full')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                viewMode === 'full' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Full 100% installed kitchen view"
            >
              Installed View
            </button>
            <button
              onClick={() => {
                setViewMode('split');
                if (environmentMode !== 'ROOM_PHOTO') {
                  setEnvironmentMode('ROOM_PHOTO');
                }
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                viewMode === 'split' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Split Before / After slider"
            >
              Before / After Split
            </button>
          </div>

          {/* Temporary Studio Data Backup & Restore */}
          <input
            type="file"
            ref={sessionImportInputRef}
            onChange={handleImportTempStudioData}
            accept="application/json,.json"
            className="hidden"
          />

          <button
            type="button"
            onClick={handleDownloadTempStudioData}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium flex items-center space-x-1.5 transition"
            title="Download temporary studio data (site photo, appliances, finishes & alignment) as JSON"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Temp Data</span>
          </button>

          <button
            type="button"
            onClick={() => sessionImportInputRef.current?.click()}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium flex items-center space-x-1.5 transition"
            title="Restore previously downloaded temporary studio data (.json)"
          >
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden xl:inline">Restore</span>
          </button>

          {/* Export Snapshot */}
          <button
            onClick={handleDownloadSnapshot}
            className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition shadow"
            title="Download high-resolution image of current view"
          >
            <Download className="w-3.5 h-3.5 text-slate-950" />
            <span className="hidden sm:inline">Export Render</span>
          </button>
        </div>
      </div>

      {sessionNotice && (
        <div
          className={`px-4 py-1.5 text-xs font-medium flex items-center justify-between border-b ${
            sessionNotice.tone === 'error'
              ? 'bg-red-950/70 border-red-700/60 text-red-200'
              : 'bg-emerald-950/60 border-emerald-700/50 text-emerald-200'
          }`}
        >
          <span>{sessionNotice.message}</span>
          <button
            type="button"
            onClick={() => setSessionNotice(null)}
            className="text-[11px] opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. MAIN WORKSPACE: LEFT CONTROLS + RIGHT LIVE 3D STAGE      */}
      {/* ============================================================ */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT CONTROL PANEL */}
        <div className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col h-full overflow-y-auto p-4 space-y-4 flex-shrink-0 text-xs">
          {/* A. Site Photo Upload */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-semibold text-slate-200 uppercase tracking-wide text-[11px] flex items-center space-x-1.5">
                <Camera className="w-3.5 h-3.5 text-brand-400" />
                <span>Site / Wall Photo</span>
              </span>
              {uploadedSitePhoto && (
                <button
                  onClick={() => setUploadedSitePhoto(null)}
                  className="text-[10px] text-red-400 hover:underline"
                >
                  Use Template
                </button>
              )}
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handlePhotoUpload}
              accept="image/*"
              className="hidden"
            />

            {!uploadedSitePhoto ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-brand-500 hover:bg-slate-800/60 p-3.5 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition group"
              >
                <div className="w-9 h-9 rounded-full bg-slate-800 group-hover:bg-brand-950 flex items-center justify-center text-slate-400 group-hover:text-brand-400 mb-1.5 transition">
                  <Upload className="w-4 h-4" />
                </div>
                <p className="font-semibold text-slate-200 text-xs">Upload Room Photo</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Snap a photo of the empty kitchen wall to project components in place.
                </p>
              </div>
            ) : (
              <div className="relative rounded-xl overflow-hidden border border-slate-700 group">
                <img
                  src={uploadedSitePhoto}
                  alt="Uploaded Site"
                  className="w-full h-28 object-cover"
                />
                <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 flex items-center justify-center space-x-2 transition p-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 bg-brand-600 hover:bg-brand-500 text-white rounded text-[11px] font-medium transition"
                  >
                    Replace Photo
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSitePhoto}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 rounded text-[11px] font-medium flex items-center space-x-1 transition"
                    title="Download uploaded site photo"
                  >
                    <Download className="w-3 h-3 text-emerald-400" />
                    <span>Save</span>
                  </button>
                </div>
                <div className="px-2 py-1.5 bg-slate-800/90 text-[10px] text-slate-300 flex items-center justify-between gap-2">
                  <span className="truncate">{sitePhotoName || 'Custom site photo loaded'}</span>
                  <button
                    type="button"
                    onClick={handleDownloadSitePhoto}
                    className="flex-shrink-0 text-emerald-400 hover:text-emerald-300 flex items-center space-x-1 font-medium"
                    title="Download uploaded site photo"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            )}

            {uploadedSitePhoto && environmentMode === 'ARCHITECTURAL_STUDIO' && (
              <div className="mt-2 rounded-lg bg-slate-800/60 border border-slate-700/80 p-2 space-y-1.5">
                <span className="block text-[10px] uppercase tracking-wider font-semibold text-emerald-300">
                  3D Room Site Reflection
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { id: 'BACK_WALL', label: 'Back Wall' },
                    { id: 'ALL_WALLS', label: 'Wrap 3 Walls' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSitePhotoProjection(opt.id)}
                      className={`px-2 py-1 rounded border text-[10px] font-medium transition ${
                        sitePhotoProjection === opt.id
                          ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <label className="flex items-center space-x-2 text-[10px] text-slate-300 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={showBacksplashOnSitePhoto}
                    onChange={(e) => setShowBacksplashOnSitePhoto(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-amber-500"
                  />
                  <span>Overlay stone backsplash strip</span>
                </label>
              </div>
            )}
          </div>

          {/* B. Perspective & Scale Calibration (Only active in Room Photo mode) */}
          {environmentMode === 'ROOM_PHOTO' && (
            <div className="border-t border-slate-800 pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200 uppercase tracking-wide text-[11px] flex items-center space-x-1.5">
                  <Sliders className="w-3.5 h-3.5 text-amber-400" />
                  <span>Photo Perspective Align</span>
                </span>
                <button
                  onClick={() =>
                    setCalibration({
                      scale: 1.0,
                      offsetX: 0.0,
                      offsetY: 0.0,
                      offsetZ: 0.0,
                      rotationY: 0.0
                    })
                  }
                  className="text-[10px] text-slate-400 hover:text-white flex items-center space-x-1"
                  title="Reset alignment"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Scale */}
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                  <span>Scale / Distance</span>
                  <span className="font-mono text-slate-300">{calibration.scale.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.8"
                  step="0.05"
                  value={calibration.scale}
                  onChange={(e) =>
                    setCalibration((prev) => ({ ...prev, scale: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-amber-500 h-1 bg-slate-800 rounded"
                />
              </div>

              {/* Elevation / Floor Level */}
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                  <span>Floor Level (Elevation)</span>
                  <span className="font-mono text-slate-300">{calibration.offsetY.toFixed(2)}m</span>
                </div>
                <input
                  type="range"
                  min="-1.5"
                  max="1.5"
                  step="0.05"
                  value={calibration.offsetY}
                  onChange={(e) =>
                    setCalibration((prev) => ({ ...prev, offsetY: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-amber-500 h-1 bg-slate-800 rounded"
                />
              </div>

              {/* Horizontal Pan */}
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                  <span>Horizontal Pan</span>
                  <span className="font-mono text-slate-300">{calibration.offsetX.toFixed(2)}m</span>
                </div>
                <input
                  type="range"
                  min="-2.0"
                  max="2.0"
                  step="0.05"
                  value={calibration.offsetX}
                  onChange={(e) =>
                    setCalibration((prev) => ({ ...prev, offsetX: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-amber-500 h-1 bg-slate-800 rounded"
                />
              </div>

              {/* Wall Rotation Angle */}
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                  <span>Wall Angle</span>
                  <span className="font-mono text-slate-300">
                    {Math.round((calibration.rotationY * 180) / Math.PI)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-Math.PI / 4}
                  max={Math.PI / 4}
                  step={0.05}
                  value={calibration.rotationY}
                  onChange={(e) =>
                    setCalibration((prev) => ({ ...prev, rotationY: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-amber-500 h-1 bg-slate-800 rounded"
                />
              </div>
            </div>
          )}

          {/* C. Architectural Materials & Finishes */}
          <div className="border-t border-slate-800 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 uppercase tracking-wide text-[11px] block">
                Architectural Finishes
              </span>
              {finishStyle === 'CUSTOM' ? (
                <span className="text-[10px] text-emerald-300 bg-emerald-950/80 border border-emerald-800 px-2 py-0.5 rounded-full font-medium">
                  3D Colors Active
                </span>
              ) : (
                <button
                  onClick={() => setFinishStyle('CUSTOM')}
                  className="text-[10px] text-amber-400 hover:underline flex items-center space-x-1"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Restore 3D Colors</span>
                </button>
              )}
            </div>

            {/* Shutter Finish Tone */}
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Cabinet Shutter Finish</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  {
                    id: 'CUSTOM',
                    name: '3D Design Colors',
                    desc: 'Per-Component (Live)',
                    isMulti: true
                  },
                  { id: 'SAGE_GLOSS', name: 'Sage Olive', desc: 'Gloss Acrylic Theme', color: '#68846f' },
                  { id: 'ALABASTER', name: 'Alabaster', desc: 'Warm Cream Theme', color: '#f1ede4' },
                  { id: 'CHARCOAL', name: 'Charcoal', desc: 'Matte Slate Theme', color: '#1e293b' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setFinishStyle(item.id)}
                    className={`p-1.5 rounded-lg border text-left flex items-center space-x-2 transition ${
                      finishStyle === item.id
                        ? 'border-amber-500 bg-amber-950/40 text-amber-200 shadow-sm'
                        : 'border-slate-800 bg-slate-800/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {item.isMulti ? (
                      <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-sky-400 via-amber-400 to-emerald-400 border border-white/20 flex-shrink-0" />
                    ) : (
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20 flex-shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                    )}
                    <div className="truncate">
                      <div className="text-[11px] font-semibold truncate leading-tight">{item.name}</div>
                      <div className="text-[9px] text-slate-400 truncate">{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Detected 3D Component Colors Summary */}
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider flex items-center space-x-1">
                  <Palette className="w-3 h-3 text-amber-400" />
                  <span>3D Design Colors</span>
                </span>
                <span className="text-[9px] text-slate-400">{stats.total} components</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {detectedColors.map(({ color, count }) => (
                  <div
                    key={color}
                    className="flex items-center space-x-1 bg-slate-800/90 border border-slate-700 px-2 py-0.5 rounded-md text-[10px] text-slate-200"
                    title={`${count} component${count > 1 ? 's' : ''} using ${color}`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/30"
                      style={{ backgroundColor: color }}
                    />
                    <span className="font-mono text-[9px] uppercase">{color}</span>
                    <span className="text-slate-400 font-medium">({count})</span>
                  </div>
                ))}
              </div>
              <p className="text-[9px] text-slate-400 leading-tight">
                Click any cabinet in the realistic scene to inspect or modify its color in real time.
              </p>
            </div>

            {/* Selected Component Quick-Color Inspector */}
            {selectedCabinet && (
              <div className="bg-slate-950 border border-amber-500/50 rounded-xl p-3 space-y-2.5 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    <span className="font-semibold text-slate-100 text-xs truncate max-w-[170px]">
                      {selectedCabinet.cabinetType.replace('_', ' ')}
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedCabinetId(null)}
                    className="text-slate-400 hover:text-white text-xs px-1"
                    title="Deselect"
                  >
                    ✕
                  </button>
                </div>

                <div className="text-[10px] text-slate-400">
                  {selectedCabinet.widthMm}mm × {selectedCabinet.heightMm}mm • {selectedCabinet.shutterMaterial || 'ACRYLIC'}
                </div>

                {/* Color swatches */}
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-300 mb-1">
                    <span>Component Color</span>
                    <span className="font-mono text-amber-300 uppercase">
                      {selectedCabinet.finishColor || '#475569'}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1 mb-2">
                    {CABINET_COLOR_PALETTE.map((swatch) => {
                      const isMatch =
                        (selectedCabinet.finishColor || '#475569').toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => {
                            if (onUpdateCabinet) {
                              onUpdateCabinet({ ...selectedCabinet, finishColor: swatch.hex });
                              setFinishStyle('CUSTOM');
                            }
                          }}
                          className={`w-5 h-5 rounded border transition flex items-center justify-center ${
                            isMatch
                              ? 'border-amber-400 ring-2 ring-amber-500/50 scale-105'
                              : 'border-slate-700 hover:border-slate-500'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                          title={`${swatch.name} (${swatch.hex})`}
                        >
                          {isMatch && (
                            <Check
                              className={`w-2.5 h-2.5 ${
                                isLightColor(swatch.hex) ? 'text-slate-900' : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Native input */}
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={selectedCabinet.finishColor || '#475569'}
                      onChange={(e) => {
                        if (onUpdateCabinet) {
                          onUpdateCabinet({ ...selectedCabinet, finishColor: e.target.value });
                          setFinishStyle('CUSTOM');
                        }
                      }}
                      className="w-5 h-5 rounded cursor-pointer border border-slate-700 bg-transparent"
                    />
                    <input
                      type="text"
                      value={selectedCabinet.finishColor || '#475569'}
                      onChange={(e) => {
                        if (onUpdateCabinet) {
                          onUpdateCabinet({ ...selectedCabinet, finishColor: e.target.value });
                          setFinishStyle('CUSTOM');
                        }
                      }}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-100 font-mono"
                    />
                  </div>
                </div>

                {/* Batch apply to category */}
                {onApplyColorToType && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyColorToType(
                        selectedCabinet.cabinetType,
                        selectedCabinet.finishColor || '#475569'
                      );
                      setFinishStyle('CUSTOM');
                    }}
                    className="w-full py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded text-[10px] font-medium transition border border-slate-700"
                  >
                    Apply to all {selectedCabinet.cabinetType.includes('BASE') ? 'Base' : selectedCabinet.cabinetType === 'WALL' ? 'Wall' : 'Tall'} units
                  </button>
                )}

                {/* Selected Cabinet Handle & Doorless / Shelf Controls */}
                {onUpdateCabinet && (
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    {isTallCabinetType(selectedCabinet.cabinetType) && (
                      <label className="flex items-center justify-between text-[10px] text-slate-200 cursor-pointer">
                        <span>Tall Without Door (Open Shelves)</span>
                        <input
                          type="checkbox"
                          checked={isOpenShelfCabinet(selectedCabinet)}
                          onChange={(e) =>
                            onUpdateCabinet({
                              ...selectedCabinet,
                              shutterMaterial: e.target.checked ? 'OPEN_SHELF' : 'ACRYLIC'
                            })
                          }
                          className="rounded border-slate-700 bg-slate-800 text-amber-500"
                        />
                      </label>
                    )}

                    {isTallCabinetType(selectedCabinet.cabinetType) &&
                      !isOpenShelfCabinet(selectedCabinet) &&
                      !isGlassDoorCabinet(selectedCabinet) &&
                      !isMeshDrawerCabinet(selectedCabinet) &&
                      !isRollingShutterCabinet(selectedCabinet) &&
                      !isSplitGlassTallType(selectedCabinet.cabinetType) && (
                        <div>
                          <label className="block text-[9px] text-cyan-300 font-semibold mb-0.5">
                            Tall Built-in Appliances
                          </label>
                          <select
                            value={getTallApplianceType(selectedCabinet)}
                            onChange={(e) =>
                              onUpdateCabinet(withTallApplianceType(selectedCabinet, e.target.value))
                            }
                            className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-100"
                          >
                            {TALL_APPLIANCE_TYPES.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                    {(isOpenShelfCabinet(selectedCabinet) || isTallCabinetType(selectedCabinet.cabinetType)) &&
                      !isChimneyWallCabinet(selectedCabinet) &&
                      (() => {
                        const shelfCfg = getCabinetShelfConfig(selectedCabinet);
                        const maxD = Math.max(200, (selectedCabinet.depthMm || 600) - 10);
                        return (
                          <div className="grid grid-cols-3 gap-1">
                            <div>
                              <label className="text-[9px] text-slate-400 block">Shelves</label>
                              <input
                                type="number"
                                min={1}
                                max={10}
                                value={shelfCfg.shelfCount}
                                onChange={(e) =>
                                  onUpdateCabinet(
                                    withCabinetShelfConfig(selectedCabinet, { shelfCount: e.target.value })
                                  )
                                }
                                className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-100 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] text-slate-400 block">Thick(mm)</label>
                              <input
                                type="number"
                                min={10}
                                max={60}
                                step={2}
                                value={shelfCfg.shelfThicknessMm}
                                onChange={(e) =>
                                  onUpdateCabinet(
                                    withCabinetShelfConfig(selectedCabinet, { shelfThicknessMm: e.target.value })
                                  )
                                }
                                className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-100 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] text-slate-400 block">Depth(mm)</label>
                              <input
                                type="number"
                                min={150}
                                max={maxD}
                                step={25}
                                value={shelfCfg.shelfDepthMm}
                                onChange={(e) =>
                                  onUpdateCabinet(
                                    withCabinetShelfConfig(selectedCabinet, { shelfDepthMm: e.target.value })
                                  )
                                }
                                className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-100 font-mono"
                              />
                            </div>
                          </div>
                        );
                      })()}

                    {isRollingShutterCabinet(selectedCabinet) && (
                      <div>
                        <span className="block text-[9px] text-emerald-300 font-semibold mb-1">
                          Rolling Shutter Finish
                        </span>
                        <div className="grid grid-cols-2 gap-1">
                          {ROLLING_SHUTTER_COLORS.map((rc) => {
                            const active = getRollingShutterColor(selectedCabinet) === rc.id;
                            return (
                              <button
                                key={rc.id}
                                type="button"
                                onClick={() => {
                                  onUpdateCabinet(withRollingShutterColor(selectedCabinet, rc.id));
                                  setGlobalRollingColorOverride('CUSTOM');
                                }}
                                className={`flex items-center justify-center space-x-1 px-1.5 py-1 rounded border text-[9px] font-medium ${
                                  active
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-white/30"
                                  style={{ backgroundColor: rc.hex }}
                                />
                                <span>{rc.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {selectedCabinet.cabinetType === 'CORNER' && (
                      <div className="space-y-1">
                        <span className="block text-[9px] text-indigo-300 font-semibold">
                          L-Corner Layout (Half Blocked + Drawers)
                        </span>
                        <div className="space-y-1">
                          {CORNER_LAYOUT_MODES.map((m) => {
                            const active = getCornerLayoutMode(selectedCabinet) === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() =>
                                  onUpdateCabinet(withCornerLayoutMode(selectedCabinet, m.id))
                                }
                                className={`w-full text-left px-1.5 py-1 rounded border text-[9px] font-medium ${
                                  active
                                    ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {m.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(() => {
                      const drawerCfg = getDrawerHeightsConfig(selectedCabinet);
                      if (drawerCfg.count <= 0) return null;
                      const minSlot = Math.min(80, Math.floor(drawerCfg.bodyHeightMm / drawerCfg.count));
                      const maxSlot = drawerCfg.bodyHeightMm - minSlot * (drawerCfg.count - 1);
                      return (
                        <div className="space-y-1.5 pt-1 border-t border-slate-700/60">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] text-amber-300 font-semibold">
                              Drawer Heights ({drawerCfg.bodyHeightMm}mm)
                            </span>
                            {drawerCfg.count >= 2 && (
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateCabinet(withDrawerHeightPreset(selectedCabinet, 'EQUAL'))
                                  }
                                  className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[8px] text-slate-300"
                                >
                                  Equal
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateCabinet(
                                      withDrawerHeightPreset(selectedCabinet, 'CUTLERY_DEEP')
                                    )
                                  }
                                  className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[8px] text-slate-300"
                                >
                                  Cutlery+Deep
                                </button>
                              </div>
                            )}
                          </div>
                          {drawerCfg.heightsMm.map((hVal, idx) => (
                            <div key={idx} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[9px] text-slate-300">
                                <span>Drawer {idx + 1}</span>
                                <input
                                  type="number"
                                  min={minSlot}
                                  max={maxSlot}
                                  step={5}
                                  disabled={drawerCfg.count === 1}
                                  value={hVal}
                                  onChange={(e) => {
                                    const next = [...drawerCfg.heightsMm];
                                    next[idx] = Number(e.target.value) || minSlot;
                                    onUpdateCabinet(withDrawerHeightsConfig(selectedCabinet, next, idx));
                                  }}
                                  className="w-12 bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-right font-mono text-[9px] text-slate-100"
                                />
                              </div>
                              {drawerCfg.count > 1 && (
                                <input
                                  type="range"
                                  min={minSlot}
                                  max={maxSlot}
                                  step={5}
                                  value={hVal}
                                  onChange={(e) => {
                                    const next = [...drawerCfg.heightsMm];
                                    next[idx] = Number(e.target.value);
                                    onUpdateCabinet(withDrawerHeightsConfig(selectedCabinet, next, idx));
                                  }}
                                  className="w-full accent-amber-500 h-1"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {!isOpenShelfCabinet(selectedCabinet) &&
                      !isRollingShutterCabinet(selectedCabinet) &&
                      !isChimneyWallCabinet(selectedCabinet) && (
                        <div>
                          <span className="block text-[9px] text-slate-400 mb-1">Unit Handle Style</span>
                          <div className="grid grid-cols-3 gap-1">
                            {CABINET_HANDLE_TYPES.map((h) => {
                              const active = getCabinetHandleType(selectedCabinet) === h.id;
                              return (
                                <button
                                  key={h.id}
                                  type="button"
                                  onClick={() => {
                                    onUpdateCabinet(withCabinetHandleType(selectedCabinet, h.id));
                                    setGlobalHandleOverride('CUSTOM');
                                  }}
                                  className={`px-1 py-1 rounded border text-[9px] font-medium ${
                                    active
                                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-200'
                                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  {h.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            )}

            {/* Global Handle Profile Preview (All Doors & Drawers) */}
            <div>
              <span className="text-[10px] text-slate-400 block mb-1">
                Cabinet Handles (All Units)
              </span>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { id: 'CUSTOM', label: 'Design' },
                  ...CABINET_HANDLE_TYPES
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGlobalHandleOverride(opt.id)}
                    className={`py-1 px-1 rounded border text-[10px] font-medium transition ${
                      globalHandleOverride === opt.id
                        ? 'bg-amber-500/20 border-amber-500/70 text-amber-200'
                        : 'bg-slate-800/70 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                    title={opt.desc || 'Use each cabinet’s assigned handle'}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Global Rolling Shutter Color Preview (Silver vs Black) */}
            <div>
              <span className="text-[10px] text-slate-400 block mb-1">
                Rolling Shutter Finish (All Units)
              </span>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'CUSTOM', label: 'Design', hex: null },
                  ...ROLLING_SHUTTER_COLORS
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGlobalRollingColorOverride(opt.id)}
                    className={`py-1 px-1.5 rounded border text-[10px] font-medium transition flex items-center justify-center space-x-1 ${
                      globalRollingColorOverride === opt.id
                        ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                        : 'bg-slate-800/70 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                    title={opt.desc || 'Use each rolling shutter cabinet’s saved color'}
                  >
                    {opt.hex && (
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/30 flex-shrink-0"
                        style={{ backgroundColor: opt.hex }}
                      />
                    )}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Countertop & Backsplash Material */}
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Countertop & Backsplash Stone</label>
              <select
                value={countertopStyle}
                onChange={(e) => setCountertopStyle(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:border-amber-500 focus:outline-none"
              >
                <option value="GREY_MARBLE">Warm Grey Veined Marble (Reference Luxury)</option>
                <option value="TERRAZZO">Terrazzo Speckle</option>
                <option value="WHITE_QUARTZ">Calacatta White Vein Marble</option>
                <option value="BLACK_GRANITE">Black Galaxy Granite</option>
              </select>
            </div>

            {/* One-Click Reference Aesthetic Layout + Material Sync */}
            {onApplyAestheticPreset && (
              <button
                type="button"
                onClick={() => {
                  onApplyAestheticPreset();
                  setFinishStyle('CUSTOM');
                  setCountertopStyle('GREY_MARBLE');
                  setLightingPreset('WARM_EVENING');
                  setCameraPreset('SHOWCASE');
                  setGlobalHandleOverride('CUSTOM');
                  setIncludeAppliances(true);
                  setApplianceOffsets(DEFAULT_APPLIANCE_OFFSETS);
                }}
                className="w-full py-1.5 px-2.5 rounded-lg bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 border border-amber-500/50 text-amber-200 text-[11px] font-semibold flex items-center justify-center space-x-1.5 transition shadow-sm"
                title="Arrange Greige lower units, Gloss Cream + Glass + Illuminated Open Shelves, T-Chimney, Mesh Basket Base & Grey Marble"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Apply Reference Aesthetic Kitchen</span>
              </button>
            )}

            {/* Lighting & Ambiance */}
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Lighting & Ambiance</label>
              <select
                value={lightingPreset}
                onChange={(e) => setLightingPreset(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:border-amber-500 focus:outline-none"
              >
                <option value="WARM_EVENING">Warm Ceiling Spots + Under-Cabinet LED (2700K)</option>
                <option value="BRIGHT_DAYLIGHT">Natural Window Daylight (Morning Sunlight)</option>
                <option value="STUDIO_CLEAN">Clean Architectural Studio Light</option>
              </select>
            </div>

            {/* Toggles */}
            <div className="space-y-1.5 pt-1">
              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAppliances}
                  onChange={(e) => setIncludeAppliances(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500"
                />
                <span className="text-[11px]">Include Studio Appliances</span>
              </label>

              {includeAppliances && (
                <div className="rounded-lg bg-slate-800/60 border border-slate-700/70 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="uppercase tracking-wider font-semibold text-slate-400">
                      Appliances ({STUDIO_APPLIANCE_ITEMS.filter((item) => studioAppliances[item.id]).length}/{STUDIO_APPLIANCE_ITEMS.length})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setStudioAppliances(
                            STUDIO_APPLIANCE_ITEMS.reduce((acc, item) => ({ ...acc, [item.id]: true }), {})
                          )
                        }
                        className="text-amber-400 hover:text-amber-300 font-medium"
                      >
                        All
                      </button>
                      <span className="text-slate-600">/</span>
                      <button
                        type="button"
                        onClick={() =>
                          setStudioAppliances(
                            STUDIO_APPLIANCE_ITEMS.reduce((acc, item) => ({ ...acc, [item.id]: false }), {})
                          )
                        }
                        className="text-slate-400 hover:text-slate-200 font-medium"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {STUDIO_APPLIANCE_ITEMS.map((item) => {
                      const enabled = Boolean(studioAppliances[item.id]);
                      const hasPlaced = placedAppliances.some((a) => a.kind === item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            const spec = getApplianceSpec(item.id);
                            const payload = JSON.stringify({ kind: 'appliance', item: spec });
                            e.dataTransfer.setData('application/kitchencraft-catalog', payload);
                            e.dataTransfer.setData('text/plain', payload);
                            e.dataTransfer.effectAllowed = 'copy';
                          }}
                          title={`${item.desc} — Drag onto 3D scene or click to toggle`}
                          onClick={() => toggleStudioAppliance(item.id)}
                          className={`text-left px-1.5 py-1 rounded border text-[10px] font-medium transition-colors flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing ${
                            enabled
                              ? 'bg-amber-500/20 border-amber-500/60 text-amber-200'
                              : 'bg-slate-900/60 border-slate-700/60 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span className="truncate">
                            {enabled ? '✓ ' : '+ '}
                            {item.label}
                            {hasPlaced ? ' •' : ''}
                          </span>
                          <GripVertical className="w-3 h-3 opacity-50 flex-shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[9px] text-slate-500">
                    Drag appliances onto the 3D scene to place, or drag placed items in 3D to move (synced with 2D/3D).
                  </p>

                  {/* Chimney Shape Selector (Curve vs T-Shape) */}
                  {studioAppliances.chimney && (
                    <div className="pt-1 border-t border-slate-700/60 space-y-1">
                      <span className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                        Chimney Shape
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {CHIMNEY_STYLES.map((cs) => {
                          const active = applianceOptions.chimneyStyle === cs.id;
                          return (
                            <button
                              key={cs.id}
                              type="button"
                              title={cs.desc}
                              onClick={() =>
                                setApplianceOptions((prev) => ({ ...prev, chimneyStyle: cs.id }))
                              }
                              className={`px-2 py-1 rounded border text-[10px] font-medium transition-colors ${
                                active
                                  ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                                  : 'bg-slate-900/60 border-slate-700/60 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {cs.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Independent Oven Placement Selector */}
                  {studioAppliances.oven && (
                    <div className="pt-1 border-t border-slate-700/60 space-y-1">
                      <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                        Oven Placement
                      </label>
                      <select
                        value={applianceOptions.ovenPlacement}
                        onChange={(e) =>
                          setApplianceOptions((prev) => ({ ...prev, ovenPlacement: e.target.value }))
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200 outline-none focus:border-amber-500"
                      >
                        {OVEN_PLACEMENT_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Independent Air Fryer Placement Selector */}
                  {studioAppliances.airFryer && (
                    <div className="pt-1 border-t border-slate-700/60 space-y-1">
                      <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                        Air Fryer Placement
                      </label>
                      <select
                        value={applianceOptions.airFryerPlacement}
                        onChange={(e) =>
                          setApplianceOptions((prev) => ({
                            ...prev,
                            airFryerPlacement: e.target.value
                          }))
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200 outline-none focus:border-amber-500"
                      >
                        {AIR_FRYER_PLACEMENT_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Adjustable 3D Appliance Position Fine-Tuning */}
                  {(() => {
                    const enabledItems = STUDIO_APPLIANCE_ITEMS.filter(
                      (item) => studioAppliances[item.id]
                    );
                    if (enabledItems.length === 0) return null;
                    const activeId = studioAppliances[selectedApplianceId]
                      ? selectedApplianceId
                      : enabledItems[0].id;
                    const matchingPlaced =
                      placedAppliances.find(
                        (a) => a.id === selectedPlacedApplianceId && a.kind === activeId
                      ) || placedAppliances.find((a) => a.kind === activeId);
                    const curOff = applianceOffsets[activeId] || {
                      xMm: 0,
                      yMm: 0,
                      zMm: 0,
                      rotDeg: 0
                    };
                    return (
                      <div className="pt-2 border-t border-slate-700/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-300">
                            {matchingPlaced ? 'Placed Appliance (2D/3D Synced)' : 'Adjust Appliance Position'}
                          </span>
                          {matchingPlaced && onDeleteAppliance ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteAppliance(matchingPlaced.id);
                                setSelectedPlacedApplianceId(null);
                              }}
                              className="text-[9px] text-red-400 hover:text-red-300 underline"
                            >
                              Remove Placed
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setApplianceOffsets(DEFAULT_APPLIANCE_OFFSETS)}
                              className="text-[9px] text-slate-400 hover:text-white underline"
                            >
                              Reset All
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <select
                            value={activeId}
                            onChange={(e) => setSelectedApplianceId(e.target.value)}
                            aria-label="Select appliance to adjust position"
                            className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-emerald-400"
                          >
                            {enabledItems.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                          {!matchingPlaced && (
                            <button
                              type="button"
                              onClick={() => resetApplianceOffset(activeId)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-300"
                              title="Reset selected appliance position"
                            >
                              Reset
                            </button>
                          )}
                        </div>

                        {matchingPlaced && onUpdateAppliance ? (
                          [
                            { field: 'posX', label: 'X (Left/Right)', min: 0, max: design.roomWidthMm || 4500, step: 25, unit: 'mm' },
                            { field: 'posY', label: 'Y (Back/Front)', min: 0, max: design.roomLengthMm || 3600, step: 25, unit: 'mm' },
                            { field: 'posZ', label: 'Height (Z)', min: 0, max: Math.max(200, (design.roomHeightMm || 2800) - 100), step: 20, unit: 'mm' },
                            { field: 'rotation', label: 'Rotation', min: 0, max: 270, step: 90, unit: '°' }
                          ].map((ctrl) => (
                            <div key={ctrl.field} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px] text-slate-300">
                                <span>{ctrl.label}</span>
                                <div className="flex items-center space-x-1">
                                  <input
                                    type="number"
                                    min={ctrl.min}
                                    max={ctrl.max}
                                    step={ctrl.step}
                                    value={Math.round(matchingPlaced[ctrl.field] || 0)}
                                    onChange={(e) =>
                                      onUpdateAppliance({
                                        ...matchingPlaced,
                                        [ctrl.field]: Number(e.target.value) || 0
                                      })
                                    }
                                    className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-[10px] text-slate-100"
                                  />
                                  <span className="text-[9px] text-slate-500">{ctrl.unit}</span>
                                </div>
                              </div>
                              <input
                                type="range"
                                min={ctrl.min}
                                max={ctrl.max}
                                step={ctrl.step}
                                value={Math.round(matchingPlaced[ctrl.field] || 0)}
                                onChange={(e) =>
                                  onUpdateAppliance({
                                    ...matchingPlaced,
                                    [ctrl.field]: Number(e.target.value) || 0
                                  })
                                }
                                className="w-full accent-amber-400 h-1"
                              />
                            </div>
                          ))
                        ) : (
                          [
                            { axis: 'xMm', label: 'Left / Right (X)', min: -1500, max: 1500, step: 25, unit: 'mm' },
                            { axis: 'zMm', label: 'Back / Front (Z)', min: -1000, max: 1000, step: 25, unit: 'mm' },
                            { axis: 'yMm', label: 'Height (Y)', min: -400, max: 800, step: 20, unit: 'mm' },
                            { axis: 'rotDeg', label: 'Rotation', min: -180, max: 180, step: 15, unit: '°' }
                          ].map((ctrl) => (
                            <div key={ctrl.axis} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px] text-slate-300">
                                <span>{ctrl.label}</span>
                                <div className="flex items-center space-x-1">
                                  <input
                                    type="number"
                                    min={ctrl.min}
                                    max={ctrl.max}
                                    step={ctrl.step}
                                    value={curOff[ctrl.axis] || 0}
                                    onChange={(e) =>
                                      updateApplianceOffset(activeId, ctrl.axis, e.target.value)
                                    }
                                    aria-label={`${activeId} ${ctrl.label}`}
                                    className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-[10px] text-slate-100"
                                  />
                                  <span className="text-[9px] text-slate-500">{ctrl.unit}</span>
                                </div>
                              </div>
                              <input
                                type="range"
                                min={ctrl.min}
                                max={ctrl.max}
                                step={ctrl.step}
                                value={curOff[ctrl.axis] || 0}
                                onChange={(e) =>
                                  updateApplianceOffset(activeId, ctrl.axis, e.target.value)
                                }
                                className="w-full accent-emerald-400 h-1"
                              />
                            </div>
                          ))
                        )}
                        <p className="text-[9px] text-slate-500">
                          Tip: Drag any appliance directly in the 3D scene (hold Shift to drag height).
                        </p>
                      </div>
                    );
                  })()}
                </div>
              )}

              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableGlassShowcase}
                  onChange={(e) => setEnableGlassShowcase(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500"
                />
                <span className="text-[11px]">Fluted Glass Crockery Showcases</span>
              </label>
            </div>
          </div>
        </div>

        {/* RIGHT STAGE: LIVE 3D SCENE + SPLIT SLIDER */}
        <div className="flex-1 bg-black flex flex-col relative overflow-hidden select-none">
          {/* CAMERA PRESET PILLS (Top Left) */}
          <div className="absolute top-3 left-3 flex items-center space-x-1.5 bg-slate-900/85 backdrop-blur border border-slate-700 p-1.5 rounded-xl shadow-2xl z-10">
            {[
              { id: 'FRONT', name: 'Front Elevation', desc: 'Straight eye-level' },
              { id: 'CORRIDOR', name: 'Corridor Walkway', desc: 'Galley perspective' },
              { id: 'SHOWCASE', name: 'Showcase Angle', desc: 'Detail perspective' },
              { id: 'ISO', name: 'Isometric', desc: '3D Cutaway' }
            ].map((cam) => (
              <button
                key={cam.id}
                onClick={() => setCameraPreset(cam.id)}
                className={`px-2.5 py-1 text-xs rounded-lg transition font-medium ${
                  cameraPreset === cam.id
                    ? 'bg-amber-500 text-slate-950 font-bold shadow'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title={cam.desc}
              >
                {cam.name}
              </button>
            ))}
          </div>

          {/* VIEWPORT AREA */}
          <div
            ref={containerRef}
            onDragOver={handleStudioDragOver}
            onDragLeave={handleStudioDragLeave}
            onDrop={handleStudioDrop}
            className={`flex-1 relative w-full h-full overflow-hidden transition ${
              isStudioDragOver ? 'ring-2 ring-inset ring-amber-400/80' : ''
            }`}
          >
            {/* UNDERLYING LAYER: Raw Site Photo (visible in Before/After split) */}
            {environmentMode === 'ROOM_PHOTO' && (
              <div className="absolute inset-0 z-0">
                <img
                  src={activePhoto}
                  alt="Raw Site Photo"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* FOREGROUND LAYER: Live Real-Time 3D Kitchen */}
            <div
              className="absolute inset-0 z-1"
              style={{
                clipPath:
                  viewMode === 'split' && environmentMode === 'ROOM_PHOTO'
                    ? `polygon(${sliderPosition}% 0%, 100% 0%, 100% 100%, ${sliderPosition}% 100%)`
                    : 'none'
              }}
            >
              {/* Optional Room Photo Backdrop inside the 3D layer for complete alignment */}
              {environmentMode === 'ROOM_PHOTO' && (
                <img
                  src={activePhoto}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none -z-10"
                />
              )}

              {/* The Live Three.js 3D Scene Rendering User's Real Components */}
              <RealisticScene3D
                ref={sceneRef}
                design={design}
                environmentMode={environmentMode}
                uploadedSitePhoto={uploadedSitePhoto}
                sitePhotoProjection={sitePhotoProjection}
                showBacksplashOnSitePhoto={showBacksplashOnSitePhoto}
                finishStyle={finishStyle}
                countertopStyle={countertopStyle}
                lightingPreset={lightingPreset}
                includeAppliances={includeAppliances}
                studioAppliances={studioAppliances}
                applianceOptions={applianceOptions}
                applianceOffsets={applianceOffsets}
                globalHandleOverride={globalHandleOverride}
                globalRollingColorOverride={globalRollingColorOverride}
                enableGlassShowcase={enableGlassShowcase}
                cameraPreset={cameraPreset}
                calibration={calibration}
                selectedCabinetId={selectedCabinetId}
                onSelectCabinet={(cab) => setSelectedCabinetId(cab ? cab.id : null)}
                onSelectAppliance={(appId, placedId = null) => {
                  if (appId) setSelectedApplianceId(appId);
                  setSelectedPlacedApplianceId(placedId || null);
                }}
                onCommitStudioOffset={commitStudioOffset}
                onMovePlacedAppliance={onMoveAppliance}
                onRegisterDropProject={(fn) => {
                  studioDropProjectRef.current = fn;
                }}
                isOrbitEnabled={!isDraggingSlider}
              />
            </div>

            {/* INTERACTIVE SPLIT SLIDER DIVIDER */}
            {environmentMode === 'ROOM_PHOTO' && viewMode === 'split' && (
              <div
                className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_16px_rgba(255,255,255,0.95)] cursor-ew-resize z-20 touch-none select-none"
                style={{ left: `${sliderPosition}%` }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                {/* Center Draggable Handle Pill */}
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-slate-900/95 text-white font-semibold text-[10px] shadow-2xl flex items-center space-x-1.5 border border-amber-500/60 hover:scale-105 active:scale-95 transition cursor-ew-resize select-none pointer-events-none">
                  <span className="text-slate-400 font-medium">Before</span>
                  <span className="text-amber-400 font-bold">↔</span>
                  <span className="text-emerald-400 font-medium">After</span>
                </div>
              </div>
            )}
          </div>

          {/* BOTTOM STATUS BAR */}
          <div className="h-10 bg-slate-900/90 border-t border-slate-800 px-4 flex items-center justify-between text-[11px] text-slate-400 flex-shrink-0 z-10">
            <div className="flex items-center space-x-3">
              <span className="flex items-center space-x-1 text-slate-300">
                <Info className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Left-click & drag to rotate 3D camera. Scroll to zoom in/out. Right-click to pan.
                </span>
              </span>
            </div>

            <div className="flex items-center space-x-3">
              <span>
                Room: <strong className="text-slate-200">{design.roomWidthMm}mm × {design.roomLengthMm}mm</strong>
              </span>
              <span>•</span>
              <span>
                Finish:{' '}
                <strong className="text-amber-300">
                  {finishStyle === 'CUSTOM'
                    ? '3D Design Colors (Per-Component)'
                    : finishStyle.replace('_', ' ')}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
