import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Plus,
  Trash2,
  Ruler,
  DoorOpen,
  Sliders,
  Wand2,
  GitCompare,
  Info,
  ShieldAlert
} from 'lucide-react';
import { layoutService } from '../../services/layoutService';
import { materialService } from '../../services/materialService';
import { designService } from '../../services/designService';
import { LayoutSchematicPreview } from './LayoutSchematicPreview';
import { UNIT_LABELS, convertToMm, validateRoomMeasurements } from '../../utils/unitConversion';

const APPLIANCE_OPTIONS = [
  { id: 'REFRIGERATOR', label: 'Refrigerator (700mm)' },
  { id: 'SINK', label: 'Sink & Drainboard (900mm)' },
  { id: 'HOB', label: 'Hob / Cooktop (900mm)' },
  { id: 'CHIMNEY', label: 'Chimney / Exhaust Hood' },
  { id: 'OVEN', label: 'Built-in Oven (600mm)' },
  { id: 'DISHWASHER', label: 'Dishwasher (600mm)' },
  { id: 'MICROWAVE', label: 'Microwave' }
];

const STEPS = [
  { id: 1, title: 'Room Measurements', icon: Ruler },
  { id: 2, title: 'Openings & Obstacles', icon: DoorOpen },
  { id: 3, title: 'Budget & Preferences', icon: Sliders },
  { id: 4, title: 'AI Layout Suggestions', icon: Sparkles }
];

export const AiLayoutAssistant = ({
  project,
  activeDesign = null,
  onBack,
  onLayoutSelected
}) => {
  const [step, setStep] = useState(1);

  // Step 1: Measurements
  const [unit, setUnit] = useState('MM');
  const [roomShape, setRoomShape] = useState('RECTANGULAR');
  const [roomWidth, setRoomWidth] = useState(activeDesign?.roomWidthMm || 4500);
  const [roomLength, setRoomLength] = useState(activeDesign?.roomLengthMm || 3600);
  const [ceilingHeight, setCeilingHeight] = useState(activeDesign?.roomHeightMm || 2800);

  // Step 2: Openings, Obstacles & Utilities (all stored internally in mm)
  const [openings, setOpenings] = useState([]);
  const [obstacles, setObstacles] = useState([]);
  const [utilityPoints, setUtilityPoints] = useState([]);

  // Quick-add form states
  const [newOpening, setNewOpening] = useState({
    type: 'DOOR',
    wall: 'BOTTOM',
    offsetMm: 1000,
    widthMm: 900,
    heightMm: 2100,
    sillHeightMm: 0
  });
  const [newObstacle, setNewObstacle] = useState({
    type: 'PILLAR',
    posXMm: 0,
    posYMm: 0,
    widthMm: 300,
    depthMm: 300,
    heightMm: 2800
  });
  const [newUtility, setNewUtility] = useState({
    type: 'PLUMBING',
    wall: 'TOP',
    posXMm: 1500,
    posYMm: 150
  });
  const [step2Error, setStep2Error] = useState('');

  // Step 3: Budget & Preferences
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [preferredStyle, setPreferredStyle] = useState('MODERN');
  const [customStyleName, setCustomStyleName] = useState('');
  const [storageRequirement, setStorageRequirement] = useState('MEDIUM');
  const [preferredCabinetMaterial, setPreferredCabinetMaterial] = useState('');
  const [preferredCountertopMaterial, setPreferredCountertopMaterial] = useState('');
  const [numberOfUsers, setNumberOfUsers] = useState(2);
  const [requiredAppliances, setRequiredAppliances] = useState(['REFRIGERATOR', 'SINK', 'HOB', 'CHIMNEY']);
  const [notes, setNotes] = useState('');

  // Dynamic Catalog Options (no hardcoded prices)
  const [materials, setMaterials] = useState([]);

  // Step 4: Generation & Results
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState('');
  const [result, setResult] = useState(null);
  const [compareTypes, setCompareTypes] = useState([]);

  // Existing designs & confirmation modal state
  const [existingDesigns, setExistingDesigns] = useState([]);
  const [pendingSelection, setPendingSelection] = useState(null);
  const [selectionMode, setSelectionMode] = useState('NEW_VERSION'); // 'NEW_VERSION' | 'OVERWRITE'
  const [confirmOverwriteChecked, setConfirmOverwriteChecked] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    materialService.getAllMaterials().then(setMaterials).catch(() => setMaterials([]));
    if (project?.id) {
      designService.getDesignsByProject(project.id).then(setExistingDesigns).catch(() => setExistingDesigns([]));
    }
  }, [project?.id]);

  // Restore saved obstacles/openings when opening from an existing design
  useEffect(() => {
    if (activeDesign?.layoutDataJson) {
      try {
        const parsed = JSON.parse(activeDesign.layoutDataJson);
        if (Array.isArray(parsed.openings)) setOpenings(parsed.openings);
        if (Array.isArray(parsed.obstacles)) setObstacles(parsed.obstacles);
        if (Array.isArray(parsed.utilityPoints)) setUtilityPoints(parsed.utilityPoints);
        if (parsed.roomShape) setRoomShape(parsed.roomShape);
      } catch {
        // Ignore legacy metadata formats
      }
    }
  }, [activeDesign?.id]);

  const measurementValidation = useMemo(
    () => validateRoomMeasurements({ roomWidth, roomLength, ceilingHeight, unit }),
    [roomWidth, roomLength, ceilingHeight, unit]
  );

  const widthMm = measurementValidation.widthMm || 4500;
  const lengthMm = measurementValidation.lengthMm || 3600;
  const heightMm = measurementValidation.heightMm || 2800;

  const cabinetMaterials = materials.filter((m) => m.category === 'CARCASS' || m.category === 'SHUTTER');
  const countertopMaterials = materials.filter((m) => m.category === 'COUNTERTOP');

  const handleAddOpening = () => {
    setStep2Error('');
    const wallSpan = newOpening.wall === 'TOP' || newOpening.wall === 'BOTTOM' ? widthMm : lengthMm;
    const offset = Number(newOpening.offsetMm);
    const width = Number(newOpening.widthMm);
    if (!Number.isFinite(offset) || offset < 0 || !Number.isFinite(width) || width < 200) {
      setStep2Error('Opening offset must be >= 0 mm and width >= 200 mm.');
      return;
    }
    if (offset + width > wallSpan) {
      setStep2Error(`${newOpening.type} on ${newOpening.wall} wall (${offset} + ${width} = ${offset + width} mm) exceeds wall span (${wallSpan} mm).`);
      return;
    }
    setOpenings((prev) => [
      ...prev,
      {
        ...newOpening,
        offsetMm: Math.round(offset),
        widthMm: Math.round(width),
        heightMm: Math.round(Number(newOpening.heightMm) || 2100),
        sillHeightMm: newOpening.type === 'WINDOW' ? Math.round(Number(newOpening.sillHeightMm) || 900) : 0
      }
    ]);
  };

  const handleAddObstacle = () => {
    setStep2Error('');
    const x = Number(newObstacle.posXMm);
    const y = Number(newObstacle.posYMm);
    const w = Number(newObstacle.widthMm);
    const d = Number(newObstacle.depthMm);
    if (x < 0 || y < 0 || w < 50 || d < 50) {
      setStep2Error('Obstacle coordinates must be >= 0 and dimensions >= 50 mm.');
      return;
    }
    if (x + w > widthMm || y + d > lengthMm) {
      setStep2Error(`Obstacle (${x}+${w}, ${y}+${d}) exceeds room bounds (${widthMm}×${lengthMm} mm).`);
      return;
    }
    setObstacles((prev) => [...prev, { ...newObstacle, posXMm: Math.round(x), posYMm: Math.round(y), widthMm: Math.round(w), depthMm: Math.round(d) }]);
  };

  const handleAddUtility = () => {
    setStep2Error('');
    const x = Number(newUtility.posXMm);
    const y = Number(newUtility.posYMm);
    if (x < 0 || y < 0 || x > widthMm || y > lengthMm) {
      setStep2Error(`Utility point (${x}, ${y}) must sit inside room dimensions (${widthMm}×${lengthMm} mm).`);
      return;
    }
    setUtilityPoints((prev) => [...prev, { ...newUtility, posXMm: Math.round(x), posYMm: Math.round(y) }]);
  };

  const toggleAppliance = (id) => {
    setRequiredAppliances((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const buildRequestPayload = () => ({
    projectId: project?.id || null,
    unit,
    roomShape,
    roomWidth: Number(roomWidth),
    roomLength: Number(roomLength),
    ceilingHeight: Number(ceilingHeight),
    openings,
    obstacles,
    utilityPoints,
    budgetMin: budgetMin !== '' ? Number(budgetMin) : null,
    budgetMax: budgetMax !== '' ? Number(budgetMax) : null,
    preferredStyle,
    customStyleName: preferredStyle === 'CUSTOM' ? customStyleName : null,
    storageRequirement,
    preferredCabinetMaterial: preferredCabinetMaterial || null,
    preferredCountertopMaterial: preferredCountertopMaterial || null,
    numberOfUsers: Number(numberOfUsers) || 2,
    requiredAppliances,
    notes: notes || null
  });

  const handleGenerate = async (validationOnly = false) => {
    if (!measurementValidation.valid) {
      setStep(1);
      return;
    }
    if (budgetMin !== '' && budgetMax !== '' && Number(budgetMin) > Number(budgetMax)) {
      setApiError('Minimum budget cannot exceed maximum budget.');
      return;
    }

    setIsGenerating(true);
    setApiError('');
    try {
      const payload = buildRequestPayload();
      const data = validationOnly
        ? await layoutService.validateLayouts(payload)
        : await layoutService.generateAiSuggestions(payload);
      setResult(data);
      const feasibleTypes = (data.recommendations || []).filter((r) => r.feasible).map((r) => r.layoutType);
      setCompareTypes(feasibleTypes.slice(0, 3));
    } catch (err) {
      console.error('Layout suggestion generation failed:', err);
      setApiError(err.response?.data?.message || err.message || 'Failed to generate layout suggestions.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClickSelectLayout = (suggestion) => {
    if (!suggestion.feasible) return;
    if (existingDesigns.length > 0) {
      setPendingSelection(suggestion);
      setSelectionMode('NEW_VERSION');
      setConfirmOverwriteChecked(false);
      return;
    }
    executeSelectLayout(suggestion, true, false, null);
  };

  const executeSelectLayout = async (suggestion, createNewVersion, confirmOverwrite, targetDesignId) => {
    if (!project?.id) return;
    setIsApplying(true);
    setApiError('');
    try {
      const res = await layoutService.selectLayout(project.id, {
        layoutType: suggestion.layoutType,
        suggestionId: result?.suggestionId || null,
        targetDesignId,
        createNewVersion,
        confirmOverwriteExisting: confirmOverwrite,
        roomRequest: buildRequestPayload()
      });
      setPendingSelection(null);
      onLayoutSelected(res.design);
    } catch (err) {
      console.error('Failed to apply selected layout:', err);
      setApiError(err.response?.data?.message || 'Failed to initialize selected layout.');
    } finally {
      setIsApplying(false);
    }
  };

  const toggleCompare = (layoutType) => {
    setCompareTypes((prev) =>
      prev.includes(layoutType) ? prev.filter((t) => t !== layoutType) : [...prev, layoutType]
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/70 backdrop-blur px-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="p-2 bg-brand-500/10 border border-brand-500/20 rounded-xl text-brand-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base">AI Kitchen Layout Assistant</h1>
            <p className="text-[11px] text-slate-400">
              Project: <span className="text-slate-200 font-medium">{project?.name}</span> • Deterministic Geometry + AI Advisory
            </p>
          </div>
        </div>

        {/* Stepper Pills */}
        <nav className="hidden lg:flex items-center space-x-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <button
                key={s.id}
                onClick={() => setStep(s.id)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  active
                    ? 'bg-brand-600 text-white border-brand-500'
                    : completed
                    ? 'bg-slate-800 text-brand-300 border-slate-700'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{s.id}. {s.title}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 space-y-6">
        {apiError && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center justify-between">
            <span>{apiError}</span>
            <button onClick={() => setApiError('')} className="text-red-300 underline ml-4">Dismiss</button>
          </div>
        )}

        {/* STEP 1: Room Measurements */}
        {step === 1 && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-white">Step 1: Room Measurements</h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter room dimensions in your preferred unit. All values are converted and stored internally in millimetres (mm).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Measurement Unit</label>
                <select
                  aria-label="Measurement Unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  {Object.entries(UNIT_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Room Geometry Shape</label>
                <select
                  aria-label="Room Geometry Shape"
                  value={roomShape}
                  onChange={(e) => setRoomShape(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="RECTANGULAR">Rectangular Room (Fully Supported)</option>
                  <option value="NON_RECTANGULAR">Non-Rectangular / Irregular Room</option>
                </select>
              </div>
            </div>

            {roomShape === 'NON_RECTANGULAR' && (
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex items-start space-x-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Irregular Room Geometry Limitation:</span> The existing 2D/3D planner supports rectangular room walls. Measurements will be evaluated against the bounding rectangle, and non-rectangular notches should be added as structural pillars/obstacles in Step 2.
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Room Width (X Axis)</label>
                <input
                  aria-label="Room Width"
                  type="number"
                  step="any"
                  value={roomWidth}
                  onChange={(e) => setRoomWidth(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Internal: <span className="text-brand-400 font-mono">{convertToMm(roomWidth, unit) ?? '—'} mm</span>
                </p>
                {measurementValidation.errors.roomWidth && (
                  <p className="text-[11px] text-red-400 mt-1">{measurementValidation.errors.roomWidth}</p>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Room Length (Y Axis)</label>
                <input
                  aria-label="Room Length"
                  type="number"
                  step="any"
                  value={roomLength}
                  onChange={(e) => setRoomLength(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Internal: <span className="text-brand-400 font-mono">{convertToMm(roomLength, unit) ?? '—'} mm</span>
                </p>
                {measurementValidation.errors.roomLength && (
                  <p className="text-[11px] text-red-400 mt-1">{measurementValidation.errors.roomLength}</p>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Ceiling Height (Z Axis)</label>
                <input
                  aria-label="Ceiling Height"
                  type="number"
                  step="any"
                  value={ceilingHeight}
                  onChange={(e) => setCeilingHeight(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Internal: <span className="text-brand-400 font-mono">{convertToMm(ceilingHeight, unit) ?? '—'} mm</span>
                </p>
                {measurementValidation.errors.ceilingHeight && (
                  <p className="text-[11px] text-red-400 mt-1">{measurementValidation.errors.ceilingHeight}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => measurementValidation.valid && setStep(2)}
                disabled={!measurementValidation.valid}
                className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-semibold transition"
              >
                <span>Next: Openings & Obstacles</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 2: Openings, Obstacles & Utilities */}
        {step === 2 && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white">Step 2: Room Obstacles & Openings</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Origin <code className="text-brand-400">(0, 0)</code> is the top-left corner. TOP/BOTTOM offsets run left-to-right (0–{widthMm} mm); LEFT/RIGHT offsets run top-to-bottom (0–{lengthMm} mm).
                </p>
              </div>
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                {widthMm} × {lengthMm} × {heightMm} mm
              </span>
            </div>

            {step2Error && (
              <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-red-300 text-xs">
                {step2Error}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Live 2D Preview */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Live Coordinate Blueprint</p>
                <LayoutSchematicPreview
                  roomWidthMm={widthMm}
                  roomLengthMm={lengthMm}
                  openings={openings}
                  obstacles={obstacles}
                  utilityPoints={utilityPoints}
                />
                <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
                  <span className="flex items-center space-x-1"><span className="w-2.5 h-1 bg-amber-400 inline-block" /><span>Door</span></span>
                  <span className="flex items-center space-x-1"><span className="w-2.5 h-1 bg-sky-400 inline-block" /><span>Window</span></span>
                  <span className="flex items-center space-x-1"><span className="w-2.5 h-2.5 bg-red-500/70 inline-block" /><span>Pillar</span></span>
                  <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-sky-400 inline-block" /><span>Plumbing</span></span>
                  <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-orange-500 inline-block" /><span>Gas</span></span>
                </div>
              </div>

              {/* Builders */}
              <div className="lg:col-span-2 space-y-4 text-xs">
                {/* Doors & Windows */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h3 className="font-semibold text-slate-200">Add Door or Window</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <select
                      value={newOpening.type}
                      onChange={(e) => setNewOpening({ ...newOpening, type: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white"
                    >
                      <option value="DOOR">Door</option>
                      <option value="WINDOW">Window</option>
                    </select>
                    <select
                      value={newOpening.wall}
                      onChange={(e) => setNewOpening({ ...newOpening, wall: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white"
                    >
                      <option value="TOP">TOP Wall</option>
                      <option value="LEFT">LEFT Wall</option>
                      <option value="RIGHT">RIGHT Wall</option>
                      <option value="BOTTOM">BOTTOM Wall</option>
                    </select>
                    <input
                      type="number"
                      placeholder="Offset mm"
                      title="Offset from wall start (mm)"
                      value={newOpening.offsetMm}
                      onChange={(e) => setNewOpening({ ...newOpening, offsetMm: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono"
                    />
                    <input
                      type="number"
                      placeholder="Width mm"
                      title="Opening Width (mm)"
                      value={newOpening.widthMm}
                      onChange={(e) => setNewOpening({ ...newOpening, widthMm: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono"
                    />
                    <input
                      type="number"
                      placeholder={newOpening.type === 'WINDOW' ? 'Sill mm' : 'Height mm'}
                      title={newOpening.type === 'WINDOW' ? 'Window Sill Height (mm)' : 'Opening Height (mm)'}
                      value={newOpening.type === 'WINDOW' ? newOpening.sillHeightMm : newOpening.heightMm}
                      onChange={(e) =>
                        newOpening.type === 'WINDOW'
                          ? setNewOpening({ ...newOpening, sillHeightMm: e.target.value })
                          : setNewOpening({ ...newOpening, heightMm: e.target.value })
                      }
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddOpening}
                      className="bg-slate-800 hover:bg-brand-600 text-white rounded px-2.5 py-1.5 flex items-center justify-center space-x-1 transition"
                    >
                      <Plus className="w-3.5 h-3.5" /><span>Add</span>
                    </button>
                  </div>

                  {openings.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {openings.map((op, idx) => (
                        <span key={idx} className="inline-flex items-center space-x-2 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                          <span>{op.type} • {op.wall} @ {op.offsetMm}mm ({op.widthMm}mm wide)</span>
                          <button onClick={() => setOpenings(openings.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-300">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Structural Pillars & Beams */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h3 className="font-semibold text-slate-200">Add Structural Pillar or Beam</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <select
                      value={newObstacle.type}
                      onChange={(e) => setNewObstacle({ ...newObstacle, type: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white"
                    >
                      <option value="PILLAR">Pillar</option>
                      <option value="BEAM">Beam</option>
                    </select>
                    <input type="number" placeholder="X mm" title="Pos X (mm)" value={newObstacle.posXMm} onChange={(e) => setNewObstacle({ ...newObstacle, posXMm: e.target.value })} className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono" />
                    <input type="number" placeholder="Y mm" title="Pos Y (mm)" value={newObstacle.posYMm} onChange={(e) => setNewObstacle({ ...newObstacle, posYMm: e.target.value })} className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono" />
                    <input type="number" placeholder="W mm" title="Width (mm)" value={newObstacle.widthMm} onChange={(e) => setNewObstacle({ ...newObstacle, widthMm: e.target.value })} className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono" />
                    <input type="number" placeholder="D mm" title="Depth (mm)" value={newObstacle.depthMm} onChange={(e) => setNewObstacle({ ...newObstacle, depthMm: e.target.value })} className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono" />
                    <button type="button" onClick={handleAddObstacle} className="bg-slate-800 hover:bg-brand-600 text-white rounded px-2.5 py-1.5 flex items-center justify-center space-x-1 transition">
                      <Plus className="w-3.5 h-3.5" /><span>Add</span>
                    </button>
                  </div>
                  {obstacles.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {obstacles.map((obs, idx) => (
                        <span key={idx} className="inline-flex items-center space-x-2 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                          <span>{obs.type} @ ({obs.posXMm},{obs.posYMm}) {obs.widthMm}×{obs.depthMm}mm</span>
                          <button onClick={() => setObstacles(obstacles.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-300">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Plumbing, Electrical, Gas Points */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h3 className="font-semibold text-slate-200">Add Plumbing, Electrical, or Gas Point (Optional)</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <select
                      value={newUtility.type}
                      onChange={(e) => setNewUtility({ ...newUtility, type: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white"
                    >
                      <option value="PLUMBING">Plumbing</option>
                      <option value="ELECTRICAL">Electrical</option>
                      <option value="GAS">Gas Connection</option>
                    </select>
                    <select
                      value={newUtility.wall}
                      onChange={(e) => setNewUtility({ ...newUtility, wall: e.target.value })}
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white"
                    >
                      <option value="TOP">TOP Wall</option>
                      <option value="LEFT">LEFT Wall</option>
                      <option value="RIGHT">RIGHT Wall</option>
                      <option value="BOTTOM">BOTTOM Wall</option>
                    </select>
                    <input type="number" placeholder="X mm" value={newUtility.posXMm} onChange={(e) => setNewUtility({ ...newUtility, posXMm: e.target.value })} className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono" />
                    <input type="number" placeholder="Y mm" value={newUtility.posYMm} onChange={(e) => setNewUtility({ ...newUtility, posYMm: e.target.value })} className="bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white font-mono" />
                    <button type="button" onClick={handleAddUtility} className="bg-slate-800 hover:bg-brand-600 text-white rounded px-2.5 py-1.5 flex items-center justify-center space-x-1 transition">
                      <Plus className="w-3.5 h-3.5" /><span>Add</span>
                    </button>
                  </div>
                  {utilityPoints.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {utilityPoints.map((u, idx) => (
                        <span key={idx} className="inline-flex items-center space-x-2 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                          <span>{u.type} ({u.wall}) @ ({u.posXMm},{u.posYMm})mm</span>
                          <button onClick={() => setUtilityPoints(utilityPoints.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-300">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button onClick={() => setStep(1)} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium">
                Back
              </button>
              <button onClick={() => setStep(3)} className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-xl text-xs font-semibold">
                <span>Next: Budget & Preferences</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: Budget & Preferences */}
        {step === 3 && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 text-xs">
            <div>
              <h2 className="text-lg font-bold text-white">Step 3: Budget & Designer Preferences</h2>
              <p className="text-slate-400 mt-1">
                Specify optional budget bounds, preferred style, storage capacity, and required appliances.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Minimum Budget (₹)</label>
                <input type="number" min="0" placeholder="e.g. 150000" value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono" />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Maximum Budget (₹)</label>
                <input type="number" min="0" placeholder="e.g. 450000" value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono" />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Preferred Style</label>
                <select value={preferredStyle} onChange={(e) => setPreferredStyle(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white">
                  <option value="MODERN">Modern</option>
                  <option value="MINIMALIST">Minimalist</option>
                  <option value="TRADITIONAL">Traditional</option>
                  <option value="CONTEMPORARY">Contemporary</option>
                  <option value="CUSTOM">Custom</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Storage Requirement</label>
                <select value={storageRequirement} onChange={(e) => setStorageRequirement(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white">
                  <option value="LOW">Low (Compact Prep)</option>
                  <option value="MEDIUM">Medium (Standard Family)</option>
                  <option value="HIGH">High (Max Pantry & Overhead)</option>
                </select>
              </div>
            </div>

            {preferredStyle === 'CUSTOM' && (
              <div>
                <label className="block text-slate-300 font-medium mb-1">Custom Style Description</label>
                <input type="text" placeholder="e.g. Japandi warm oak with matte stone" value={customStyleName} onChange={(e) => setCustomStyleName(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Preferred Cabinet Material</label>
                <select value={preferredCabinetMaterial} onChange={(e) => setPreferredCabinetMaterial(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white">
                  <option value="">Default from Catalog</option>
                  {cabinetMaterials.map((m) => (
                    <option key={m.id} value={m.name}>{m.name} (₹{m.unitPrice}/{m.unit})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Preferred Countertop Material</label>
                <select value={preferredCountertopMaterial} onChange={(e) => setPreferredCountertopMaterial(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white">
                  <option value="">Default from Catalog</option>
                  {countertopMaterials.map((m) => (
                    <option key={m.id} value={m.name}>{m.name} (₹{m.unitPrice}/{m.unit})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Simultaneous Users / Cooks</label>
                <input type="number" min="1" max="20" value={numberOfUsers} onChange={(e) => setNumberOfUsers(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono" />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-2">Required Appliances</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {APPLIANCE_OPTIONS.map((app) => {
                  const checked = requiredAppliances.includes(app.id);
                  return (
                    <label
                      key={app.id}
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border cursor-pointer transition ${
                        checked ? 'bg-brand-950/50 border-brand-500/60 text-brand-200' : 'bg-slate-800/60 border-slate-700 text-slate-300'
                      }`}
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleAppliance(app.id)} className="accent-brand-500" />
                      <span>{app.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Special Requirements & Designer Notes</label>
              <textarea
                rows={3}
                placeholder="e.g. Wheelchair accessible counter clearance, breakfast bar seating, wet/dry kitchen zoning..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div className="flex justify-between pt-2">
              <button onClick={() => setStep(2)} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium">
                Back
              </button>
              <button
                onClick={() => {
                  setStep(4);
                  handleGenerate(false);
                }}
                className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-500 text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow-lg"
              >
                <Wand2 className="w-4 h-4" />
                <span>Generate AI Layout Suggestions</span>
              </button>
            </div>
          </section>
        )}

        {/* STEP 4: Results & Comparison */}
        {step === 4 && (
          <section className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">Step 4: Layout Feasibility & AI Recommendations</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Room: <span className="text-slate-200 font-mono">{widthMm} × {lengthMm} × {heightMm} mm</span> • {openings.length} openings • {obstacles.length} obstacles
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setStep(3)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium"
                >
                  Edit Inputs
                </button>
                <button
                  onClick={() => handleGenerate(false)}
                  disabled={isGenerating}
                  className="flex items-center space-x-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-semibold"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isGenerating ? 'Analyzing...' : 'Generate AI Layout Suggestions'}</span>
                </button>
              </div>
            </div>

            {isGenerating && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
                <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-400 rounded-full animate-spin mx-auto" />
                <p className="text-sm font-semibold text-white">Evaluating room geometry, clearances & AI design fit...</p>
                <p className="text-xs text-slate-400">You can adjust inputs or cancel anytime without blocking the workspace.</p>
              </div>
            )}

            {!isGenerating && result && (
              <>
                {/* AI Status & Disclaimer Banner */}
                <div className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                  result.aiStatus === 'SUCCESS'
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                    : 'bg-amber-950/30 border-amber-500/30 text-amber-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold flex items-center space-x-2">
                      <Info className="w-4 h-4" />
                      <span>
                        {result.aiStatus === 'SUCCESS'
                          ? `AI Advisory Active (${result.aiProvider} • ${result.aiModel})`
                          : `Deterministic Engineering Evaluation (${result.aiStatus})`}
                      </span>
                    </span>
                    {result.recommendedLayout && (
                      <span className="px-2.5 py-0.5 rounded-full bg-brand-600 text-white font-semibold">
                        Top Pick: {result.recommendedLayout.replace('_', '-')}
                      </span>
                    )}
                  </div>
                  <p>{result.aiMessage}</p>
                  <p className="text-[11px] opacity-80">{result.scoreDisclaimer}</p>
                </div>

                {result.allLayoutsInfeasible && (
                  <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex items-start space-x-2.5">
                    <ShieldAlert className="w-5 h-5 text-red-400 flex-shrink-0" />
                    <div>
                      <p className="font-semibold">No Layout Satisfies Mandatory Physical Constraints</p>
                      <p className="mt-1">Review the rejection reasons below. Try adjusting room dimensions, moving door openings, or reducing appliance footprints.</p>
                    </div>
                  </div>
                )}

                {/* Advice, Missing Info & Assumptions */}
                {(result.generalAdvice?.length > 0 || result.missingInformation?.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {result.generalAdvice?.length > 0 && (
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                        <h3 className="font-semibold text-slate-200">Practical Recommendations</h3>
                        <ul className="list-disc pl-4 space-y-1 text-slate-300">
                          {result.generalAdvice.map((a, i) => <li key={i}>{a}</li>)}
                        </ul>
                      </div>
                    )}
                    {result.missingInformation?.length > 0 && (
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                        <h3 className="font-semibold text-amber-300">Missing Information / Assumptions</h3>
                        <ul className="list-disc pl-4 space-y-1 text-slate-300">
                          {result.missingInformation.map((m, i) => <li key={i}>{m}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Suggestion Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {(result.recommendations || []).map((item) => {
                    const isRecommended = result.recommendedLayout === item.layoutType && item.feasible;
                    const cardBorder = !item.feasible
                      ? 'border-red-900/60 bg-slate-900/60'
                      : item.needsAdditionalInfo
                      ? 'border-amber-500/40 bg-slate-900'
                      : isRecommended
                      ? 'border-brand-500 bg-slate-900 shadow-lg shadow-brand-950/40'
                      : 'border-slate-800 bg-slate-900';

                    return (
                      <div key={item.layoutType} className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 ${cardBorder}`}>
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                  Rank #{item.rank}
                                </span>
                                {item.feasible ? (
                                  item.needsAdditionalInfo ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/30">
                                      Feasible (Needs Info)
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30 inline-flex items-center space-x-1">
                                      <CheckCircle2 className="w-3 h-3" /><span>Feasible</span>
                                    </span>
                                  )
                                ) : (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-500/30 inline-flex items-center space-x-1">
                                    <XCircle className="w-3 h-3" /><span>Infeasible</span>
                                  </span>
                                )}
                              </div>
                              <h3 className="text-base font-bold text-white mt-1.5">{item.displayName}</h3>
                            </div>

                            <div className="text-right">
                              <div className="text-xl font-bold font-mono text-brand-400">{item.score}<span className="text-xs text-slate-500">/100</span></div>
                              <div className="text-[10px] text-slate-500">Indicative Score</div>
                            </div>
                          </div>

                          <LayoutSchematicPreview
                            roomWidthMm={widthMm}
                            roomLengthMm={lengthMm}
                            openings={openings}
                            obstacles={obstacles}
                            utilityPoints={utilityPoints}
                            activeWalls={item.activeWalls || []}
                            feasible={item.feasible}
                            compact
                          />

                          <p className="text-xs text-slate-300">{item.reason}</p>

                          <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                            <div>
                              <span className="text-slate-500 block">Usable Counter Run</span>
                              <span className="font-mono text-slate-200">{item.usableRunLengthMm} mm</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Budget Suitability</span>
                              <span className="text-slate-200 font-medium">{(item.budgetFit || '').replace(/_/g, ' ')}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-slate-500 block">Catalog Estimate</span>
                              <span className="text-slate-200 font-mono">
                                {item.pricingAvailable && item.estimatedCostInr != null
                                  ? `₹${Number(item.estimatedCostInr).toLocaleString('en-IN')}`
                                  : 'Pricing data unavailable'}
                              </span>
                            </div>
                          </div>

                          {item.advantages?.length > 0 && (
                            <div className="text-xs">
                              <span className="font-semibold text-emerald-400">Advantages:</span>
                              <ul className="list-disc pl-4 text-slate-300 mt-0.5 space-y-0.5">
                                {item.advantages.map((adv, i) => <li key={i}>{adv}</li>)}
                              </ul>
                            </div>
                          )}

                          {item.disadvantages?.length > 0 && (
                            <div className="text-xs">
                              <span className="font-semibold text-rose-400">{item.feasible ? 'Considerations:' : 'Rejection Reasons:'}</span>
                              <ul className="list-disc pl-4 text-slate-300 mt-0.5 space-y-0.5">
                                {item.disadvantages.map((dis, i) => <li key={i}>{dis}</li>)}
                              </ul>
                            </div>
                          )}

                          {item.warnings?.length > 0 && (
                            <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-500/20 text-[11px] text-amber-200 space-y-0.5">
                              {item.warnings.map((w, i) => <div key={i}>• {w}</div>)}
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                          {item.feasible ? (
                            <label className="flex items-center space-x-1.5 text-xs text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={compareTypes.includes(item.layoutType)}
                                onChange={() => toggleCompare(item.layoutType)}
                                className="accent-brand-500"
                              />
                              <span>Compare</span>
                            </label>
                          ) : (
                            <span className="text-[11px] text-red-400">Blocked by room constraints</span>
                          )}

                          <button
                            onClick={() => handleClickSelectLayout(item)}
                            disabled={!item.feasible || isApplying}
                            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition"
                          >
                            Select This Layout
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Feasible Side-by-Side Comparison Matrix */}
                {compareTypes.length >= 2 && (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 overflow-x-auto">
                    <h3 className="text-sm font-bold text-white mb-3 flex items-center space-x-2">
                      <GitCompare className="w-4 h-4 text-brand-400" />
                      <span>Compare Feasible Suggestions</span>
                    </h3>
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 pr-4">Metric</th>
                          {result.recommendations
                            .filter((r) => compareTypes.includes(r.layoutType))
                            .map((r) => (
                              <th key={r.layoutType} className="py-2 px-3 text-white">{r.displayName}</th>
                            ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        <tr>
                          <td className="py-2 pr-4 text-slate-400">Indicative Score</td>
                          {result.recommendations.filter((r) => compareTypes.includes(r.layoutType)).map((r) => (
                            <td key={r.layoutType} className="py-2 px-3 font-mono text-brand-400 font-bold">{r.score}/100</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 text-slate-400">Usable Counter Run</td>
                          {result.recommendations.filter((r) => compareTypes.includes(r.layoutType)).map((r) => (
                            <td key={r.layoutType} className="py-2 px-3 font-mono">{r.usableRunLengthMm} mm</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 text-slate-400">Aisle / Island Clearance</td>
                          {result.recommendations.filter((r) => compareTypes.includes(r.layoutType)).map((r) => (
                            <td key={r.layoutType} className="py-2 px-3 font-mono">
                              {r.islandClearanceMm ?? r.aisleClearanceMm ?? 'N/A'} mm
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 text-slate-400">Budget Fit</td>
                          {result.recommendations.filter((r) => compareTypes.includes(r.layoutType)).map((r) => (
                            <td key={r.layoutType} className="py-2 px-3">{(r.budgetFit || '').replace(/_/g, ' ')}</td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>

      {/* Existing Design Overwrite Protection Confirmation Modal */}
      {pendingSelection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-white">Confirm Layout Initialization</h3>
            <p className="text-slate-300">
              Project <span className="font-semibold text-white">{project?.name}</span> already has{' '}
              <span className="font-semibold text-brand-400">{existingDesigns.length}</span> saved design(s).
              To protect your work, AI suggestions never overwrite an existing design automatically.
            </p>

            <div className="space-y-2">
              <label className="flex items-start space-x-2.5 p-3 rounded-xl border border-slate-700 bg-slate-800/60 cursor-pointer">
                <input
                  type="radio"
                  name="selectionMode"
                  checked={selectionMode === 'NEW_VERSION'}
                  onChange={() => setSelectionMode('NEW_VERSION')}
                  className="mt-0.5 accent-brand-500"
                />
                <div>
                  <span className="font-semibold text-white block">Create New Design Version (Recommended)</span>
                  <span className="text-slate-400">Keeps all existing saved designs intact and opens {pendingSelection.displayName} in a new version.</span>
                </div>
              </label>

              <label className="flex items-start space-x-2.5 p-3 rounded-xl border border-slate-700 bg-slate-800/60 cursor-pointer">
                <input
                  type="radio"
                  name="selectionMode"
                  checked={selectionMode === 'OVERWRITE'}
                  onChange={() => setSelectionMode('OVERWRITE')}
                  className="mt-0.5 accent-brand-500"
                />
                <div>
                  <span className="font-semibold text-amber-300 block">Overwrite Existing Design ({existingDesigns[0]?.name})</span>
                  <span className="text-slate-400">Replaces room dimensions and cabinets in the latest saved design.</span>
                </div>
              </label>
            </div>

            {selectionMode === 'OVERWRITE' && (
              <label className="flex items-center space-x-2 text-amber-200 bg-amber-950/40 p-2.5 rounded-lg border border-amber-500/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmOverwriteChecked}
                  onChange={(e) => setConfirmOverwriteChecked(e.target.checked)}
                />
                <span>I confirm replacing the existing saved layout & cabinets.</span>
              </label>
            )}

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setPendingSelection(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                Cancel
              </button>
              <button
                disabled={isApplying || (selectionMode === 'OVERWRITE' && !confirmOverwriteChecked)}
                onClick={() =>
                  executeSelectLayout(
                    pendingSelection,
                    selectionMode === 'NEW_VERSION',
                    selectionMode === 'OVERWRITE',
                    selectionMode === 'OVERWRITE' ? (activeDesign?.id || existingDesigns[0]?.id) : null
                  )
                }
                className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-semibold"
              >
                {isApplying ? 'Applying...' : 'Confirm & Open 2D Editor'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
