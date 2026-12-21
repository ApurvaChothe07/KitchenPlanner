import React from 'react';
import { Sliders, Trash2, RotateCw, AlertTriangle, Layers, Copy, Palette, Check } from 'lucide-react';
import {
  CABINET_COLOR_PALETTE,
  CABINET_HANDLE_TYPES,
  TALL_APPLIANCE_TYPES,
  ROLLING_SHUTTER_COLORS,
  isLightColor,
  isTallCabinetType,
  isGlassDoorCabinet,
  isMeshDrawerCabinet,
  isRollingShutterCabinet,
  isSplitGlassTallType,
  isOpenShelfCabinet,
  getCabinetHandleType,
  withCabinetHandleType,
  getCabinetShelfConfig,
  withCabinetShelfConfig,
  isChimneyWallCabinet,
  getCabinetChimneyStyle,
  withCabinetChimneyStyle,
  getTallApplianceType,
  withTallApplianceType,
  getRollingShutterColor,
  withRollingShutterColor,
  CORNER_LAYOUT_MODES,
  getCornerLayoutMode,
  withCornerLayoutMode,
  getDrawerHeightsConfig,
  withDrawerHeightsConfig,
  withDrawerHeightPreset
} from '../../utils/coordinates';

export const CabinetInspectorPanel = ({
  cabinet,
  appliance = null,
  isColliding,
  onUpdateCabinet,
  onUpdateAppliance,
  onDeleteCabinet,
  onDeleteAppliance,
  onDuplicateCabinet,
  onDuplicateAppliance,
  onDeselect,
  onApplyColorToType,
  onApplyHandleToAll
}) => {
  if (!cabinet && appliance) {
    const updateAppNum = (field, raw) => {
      onUpdateAppliance &&
        onUpdateAppliance({
          ...appliance,
          [field]: Math.max(0, parseInt(raw, 10) || 0)
        });
    };
    return (
      <div className="w-80 bg-slate-900 border-l border-slate-800 flex flex-col h-full overflow-y-auto">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400">
              Appliance Properties
            </span>
            <h3 className="text-sm font-semibold text-slate-100">
              {appliance.name || appliance.kind}
            </h3>
          </div>
          <button
            onClick={onDeselect}
            className="text-xs text-slate-400 hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs flex-1">
          <div>
            <span className="block text-[11px] font-semibold text-slate-300 mb-2 uppercase tracking-wide">
              Dimensions (mm)
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Width</label>
                <input
                  type="number"
                  min={150}
                  max={2400}
                  step={20}
                  value={appliance.widthMm}
                  onChange={(e) => updateAppNum('widthMm', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Depth</label>
                <input
                  type="number"
                  min={150}
                  max={1200}
                  step={20}
                  value={appliance.depthMm}
                  onChange={(e) => updateAppNum('depthMm', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Height</label>
                <input
                  type="number"
                  min={50}
                  max={2800}
                  step={20}
                  value={appliance.heightMm}
                  onChange={(e) => updateAppNum('heightMm', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-slate-300 mb-2 uppercase tracking-wide">
              Coordinates &amp; Elevation (mm)
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">X (Left)</label>
                <input
                  type="number"
                  step={25}
                  value={Math.round(appliance.posX || 0)}
                  onChange={(e) => updateAppNum('posX', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Y (Top)</label>
                <input
                  type="number"
                  step={25}
                  value={Math.round(appliance.posY || 0)}
                  onChange={(e) => updateAppNum('posY', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Z (Floor)</label>
                <input
                  type="number"
                  step={20}
                  value={Math.round(appliance.posZ || 0)}
                  onChange={(e) => updateAppNum('posZ', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-slate-300 mb-2 uppercase tracking-wide">
              Rotation
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateAppliance &&
                onUpdateAppliance({
                  ...appliance,
                  rotation: ((appliance.rotation || 0) + 90) % 360
                })
              }
              className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 py-1.5 px-3 rounded flex items-center justify-center space-x-1.5 transition text-slate-200"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate 90° ({appliance.rotation || 0}°)</span>
            </button>
          </div>

          {appliance.kind === 'chimney' && (
            <div className="bg-slate-800/50 border border-slate-700/80 rounded-lg p-2.5 space-y-1.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                Chimney Shape
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'CURVED', label: 'Curve' },
                  { id: 'T_SHAPE', label: 'T-Shape' }
                ].map((opt) => {
                  const active = (appliance.chimneyStyle || 'CURVED') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateAppliance &&
                        onUpdateAppliance({ ...appliance, chimneyStyle: opt.id })
                      }
                      className={`px-2 py-1.5 rounded border text-[11px] font-medium transition ${
                        active
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex items-center space-x-2">
          {onDuplicateAppliance && (
            <button
              onClick={() => onDuplicateAppliance(appliance)}
              className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 py-1.5 px-2 rounded text-slate-200 text-xs flex items-center justify-center space-x-1 transition"
            >
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>Duplicate</span>
            </button>
          )}
          {onDeleteAppliance && (
            <button
              onClick={() => onDeleteAppliance(appliance.id)}
              className="bg-red-950/40 hover:bg-red-900/60 border border-red-800/50 text-red-300 py-1.5 px-3 rounded text-xs flex items-center justify-center space-x-1 transition"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!cabinet) {
    return (
      <div className="w-80 bg-slate-900 border-l border-slate-800 p-6 flex flex-col items-center justify-center text-center text-slate-500">
        <Sliders className="w-8 h-8 mb-3 opacity-40 text-slate-400" />
        <p className="text-sm font-medium text-slate-400">No Unit Selected</p>
        <p className="text-xs mt-1 text-slate-500">
          Click any cabinet or appliance on the canvas to inspect coordinates, dimensions, and options.
        </p>
      </div>
    );
  }

  const handleNumericChange = (field, value) => {
    onUpdateCabinet({
      ...cabinet,
      [field]: Math.max(0, parseInt(value) || 0)
    });
  };

  const handleStringChange = (field, value) => {
    onUpdateCabinet({
      ...cabinet,
      [field]: value
    });
  };

  const handleRotate = () => {
    const nextRot = ((cabinet.rotation || 0) + 90) % 360;
    onUpdateCabinet({
      ...cabinet,
      rotation: nextRot
    });
  };

  const currentColor = cabinet.finishColor || '#475569';

  return (
    <div className="w-80 bg-slate-900 border-l border-slate-800 flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-brand-400">
            Cabinet Properties
          </span>
          <h3 className="text-sm font-semibold text-slate-100 flex items-center space-x-2">
            <span>{cabinet.cabinetType.replace(/_/g, ' ')}</span>
            <span className="text-xs text-slate-500 font-mono">#{cabinet.id}</span>
          </h3>
        </div>
        <button
          onClick={onDeselect}
          className="text-xs text-slate-400 hover:text-slate-200"
        >
          ✕
        </button>
      </div>

      {/* Collision Warning Banner */}
      {isColliding && (
        <div className="bg-red-950/60 border-y border-red-500/40 p-3 flex items-start space-x-2 text-red-200 text-xs">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-300">Spatial Overlap Detected!</p>
            <p className="text-[11px] text-red-400/90 mt-0.5">
              This unit overlaps with an adjacent unit on the same floor level. Move or resize it.
            </p>
          </div>
        </div>
      )}

      <div className="p-4 space-y-4 text-xs flex-1">
        {/* Dimensions Group */}
        <div>
          <span className="block text-[11px] font-semibold text-slate-300 mb-2 uppercase tracking-wide">
            Dimensions (mm)
          </span>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Width</label>
              <input
                type="number"
                min={150}
                max={3000}
                step={50}
                value={cabinet.widthMm}
                onChange={(e) => handleNumericChange('widthMm', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Depth</label>
              <input
                type="number"
                min={150}
                max={1200}
                step={50}
                value={cabinet.depthMm}
                onChange={(e) => handleNumericChange('depthMm', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Height</label>
              <input
                type="number"
                min={200}
                max={3000}
                step={50}
                value={cabinet.heightMm}
                onChange={(e) => handleNumericChange('heightMm', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Position Group */}
        <div>
          <span className="block text-[11px] font-semibold text-slate-300 mb-2 uppercase tracking-wide">
            Coordinates & Position (mm)
          </span>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">X (Left)</label>
              <input
                type="number"
                step={25}
                value={Math.round(cabinet.posX)}
                onChange={(e) => handleNumericChange('posX', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Y (Top)</label>
              <input
                type="number"
                step={25}
                value={Math.round(cabinet.posY)}
                onChange={(e) => handleNumericChange('posY', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Z (Floor)</label>
              <input
                type="number"
                step={50}
                value={Math.round(cabinet.posZ || 0)}
                onChange={(e) => handleNumericChange('posZ', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Quick Orientation & Rotation */}
        <div>
          <span className="block text-[11px] font-semibold text-slate-300 mb-2 uppercase tracking-wide">
            Rotation
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleRotate}
              className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 py-1.5 px-3 rounded flex items-center justify-center space-x-1.5 transition text-slate-200"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate 90° ({cabinet.rotation || 0}°)</span>
            </button>
          </div>
        </div>

        {/* Shutter Color & Finishes Section */}
        <div className="border-t border-slate-800 pt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wide flex items-center space-x-1.5">
              <Palette className="w-3.5 h-3.5 text-brand-400" />
              <span>Shutter Color</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              {currentColor}
            </span>
          </div>

          {/* Color Preview & Native Picker Row */}
          <div className="flex items-center space-x-2 mb-3 bg-slate-800/80 p-2 rounded-lg border border-slate-700">
            {/* Color Swatch Circle with hidden input */}
            <label className="relative w-7 h-7 rounded-full cursor-pointer overflow-hidden border-2 border-slate-500 shadow-md flex-shrink-0 hover:scale-105 transition">
              <input
                type="color"
                value={currentColor}
                onChange={(e) => handleStringChange('finishColor', e.target.value)}
                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
              />
              <span
                className="w-full h-full block"
                style={{ backgroundColor: currentColor }}
              />
            </label>

            {/* Hex Input */}
            <input
              type="text"
              value={currentColor}
              onChange={(e) => handleStringChange('finishColor', e.target.value)}
              placeholder="#38bdf8"
              className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs focus:border-brand-500 focus:outline-none"
            />
          </div>

          {/* Quick Architectural Swatches Grid */}
          <label className="text-[10px] text-slate-400 block mb-1.5 font-medium">
            Architectural Palette Swatches
          </label>
          <div className="grid grid-cols-6 gap-1.5 mb-3">
            {CABINET_COLOR_PALETTE.map((swatch) => {
              const isSelectedColor = currentColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => handleStringChange('finishColor', swatch.hex)}
                  title={`${swatch.name} (${swatch.hex})`}
                  className={`w-7 h-7 rounded-md border transition relative flex items-center justify-center ${
                    isSelectedColor
                      ? 'border-brand-400 ring-2 ring-brand-500/50 scale-105 shadow-md'
                      : 'border-slate-700 hover:border-slate-500 hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                >
                  {isSelectedColor && (
                    <Check
                      className={`w-3.5 h-3.5 ${
                        isLightColor(swatch.hex) ? 'text-slate-900' : 'text-white'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Apply to All Similar Units */}
          {onApplyColorToType && (
            <button
              type="button"
              onClick={() => onApplyColorToType(cabinet.cabinetType, currentColor)}
              className="w-full text-[11px] bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white py-1 px-2 rounded transition flex items-center justify-center space-x-1"
            >
              <span>Apply color to all {cabinet.cabinetType.replace(/_/g, ' ')}s</span>
            </button>
          )}
        </div>

        {/* Materials & Finish */}
        <div className="border-t border-slate-800 pt-3">
          <span className="block text-[11px] font-semibold text-slate-300 mb-2 uppercase tracking-wide">
            Carcass & Core Materials
          </span>

          <div className="space-y-2">
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Carcass Material</label>
              <select
                value={cabinet.carcassMaterial || 'BWR_PLYWOOD'}
                onChange={(e) => handleStringChange('carcassMaterial', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 text-xs focus:border-brand-500 focus:outline-none"
              >
                <option value="BWR_PLYWOOD">BWR Plywood (Water Resistant)</option>
                <option value="HDHMR">HDHMR (High Density Moisture Resistant)</option>
                <option value="MDF">MDF (Medium Density Fibreboard)</option>
                <option value="COMMERCIAL_PLY">Commercial Plywood</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Shutter Finish Type</label>
              <select
                value={cabinet.shutterMaterial || 'LAMINATE'}
                onChange={(e) => handleStringChange('shutterMaterial', e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 text-xs focus:border-brand-500 focus:outline-none"
              >
                <option value="LAMINATE">Laminate (Matte / Gloss)</option>
                <option value="ACRYLIC">Acrylic High Gloss</option>
                <option value="PU_LACQUER">PU Paint Lacquer</option>
                <option value="PVC_FOIL">PVC Foil Wrap</option>
                <option value="GLASS">Fluted / Toughened Glass Door</option>
                <option value="MESH_DRAWER">Mesh Drawer / Wire Basket Front</option>
                <option value="ROLLING_SHUTTER">Rolling Tambour Shutter</option>
                <option value="OPEN_SHELF">Open Shelving (Without Door)</option>
              </select>
            </div>

            {/* Quick Doorless Toggle for Tall Units */}
            {isTallCabinetType(cabinet.cabinetType) && (
              <label className="flex items-center justify-between bg-slate-800/70 border border-slate-700/80 rounded px-2.5 py-1.5 cursor-pointer">
                <span className="text-[11px] text-slate-200 font-medium">
                  Tall Unit Without Door (Open Shelves)
                </span>
                <input
                  type="checkbox"
                  checked={isOpenShelfCabinet(cabinet)}
                  onChange={(e) =>
                    handleStringChange(
                      'shutterMaterial',
                      e.target.checked ? 'OPEN_SHELF' : 'ACRYLIC'
                    )
                  }
                  className="rounded border-slate-600 bg-slate-900 text-amber-500 focus:ring-amber-500"
                />
              </label>
            )}

            {/* Tall Unit Built-In Appliance Option (None for normal tall unit!) */}
            {isTallCabinetType(cabinet.cabinetType) &&
              !isOpenShelfCabinet(cabinet) &&
              !isGlassDoorCabinet(cabinet) &&
              !isMeshDrawerCabinet(cabinet) &&
              !isRollingShutterCabinet(cabinet) &&
              !isSplitGlassTallType(cabinet.cabinetType) && (
                <div className="bg-slate-800/50 border border-slate-700/80 rounded-lg p-2.5 space-y-1.5">
                  <label className="block text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                    Tall Unit Appliances
                  </label>
                  <select
                    value={getTallApplianceType(cabinet)}
                    onChange={(e) =>
                      onUpdateCabinet(withTallApplianceType(cabinet, e.target.value))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 text-xs focus:border-brand-500 focus:outline-none"
                  >
                    {TALL_APPLIANCE_TYPES.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

            {/* Adjustable Shelf Count & Size (Open / Glass / Tall Units) */}
            {(isOpenShelfCabinet(cabinet) ||
              isGlassDoorCabinet(cabinet) ||
              isTallCabinetType(cabinet.cabinetType)) &&
              !isChimneyWallCabinet(cabinet) &&
              (() => {
                const shelfCfg = getCabinetShelfConfig(cabinet);
                const maxDepthMm = Math.max(200, (cabinet.depthMm || 600) - 10);
                return (
                  <div className="bg-slate-800/50 border border-slate-700/80 rounded-lg p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                        Shelf Count & Size
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        ~{shelfCfg.spacingMm} mm gap
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Shelves</label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={shelfCfg.shelfCount}
                          onChange={(e) =>
                            onUpdateCabinet(
                              withCabinetShelfConfig(cabinet, { shelfCount: e.target.value })
                            )
                          }
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Thick (mm)</label>
                        <input
                          type="number"
                          min={10}
                          max={60}
                          step={2}
                          value={shelfCfg.shelfThicknessMm}
                          onChange={(e) =>
                            onUpdateCabinet(
                              withCabinetShelfConfig(cabinet, { shelfThicknessMm: e.target.value })
                            )
                          }
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Depth (mm)</label>
                        <input
                          type="number"
                          min={150}
                          max={maxDepthMm}
                          step={25}
                          value={shelfCfg.shelfDepthMm}
                          onChange={(e) =>
                            onUpdateCabinet(
                              withCabinetShelfConfig(cabinet, { shelfDepthMm: e.target.value })
                            )
                          }
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

            {/* Rolling Shutter Finish Color (Silver vs Black) */}
            {isRollingShutterCabinet(cabinet) &&
              (() => {
                const currentRolling = getRollingShutterColor(cabinet);
                return (
                  <div className="bg-slate-800/50 border border-slate-700/80 rounded-lg p-2.5 space-y-1.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                      Rolling Shutter Color
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ROLLING_SHUTTER_COLORS.map((rc) => {
                        const active = currentRolling === rc.id;
                        return (
                          <button
                            key={rc.id}
                            type="button"
                            title={rc.desc}
                            onClick={() => onUpdateCabinet(withRollingShutterColor(cabinet, rc.id))}
                            className={`flex items-center justify-center space-x-1.5 px-2 py-1.5 rounded border text-[11px] font-medium transition ${
                              active
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-white/30"
                              style={{ backgroundColor: rc.hex }}
                            />
                            <span>{rc.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

            {/* Adjustable Drawer Heights (mm) */}
            {(() => {
              const drawerCfg = getDrawerHeightsConfig(cabinet);
              if (drawerCfg.count <= 0) return null;
              const minSlot = Math.min(80, Math.floor(drawerCfg.bodyHeightMm / drawerCfg.count));
              const maxSlot = drawerCfg.bodyHeightMm - minSlot * (drawerCfg.count - 1);
              return (
                <div className="bg-slate-800/50 border border-slate-700/80 rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                      Drawer Heights (mm)
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Total {drawerCfg.bodyHeightMm}mm
                    </span>
                  </div>

                  {drawerCfg.count >= 2 && (
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateCabinet(withDrawerHeightPreset(cabinet, 'EQUAL'))}
                        className="px-1.5 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-300"
                      >
                        Equal Heights
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateCabinet(withDrawerHeightPreset(cabinet, 'CUTLERY_DEEP'))}
                        className="px-1.5 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-300"
                      >
                        Cutlery + Deep Pots
                      </button>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {drawerCfg.heightsMm.map((hVal, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-300">
                          <span>
                            Drawer {idx + 1} {idx === 0 ? '(Top)' : idx === drawerCfg.count - 1 ? '(Bottom)' : ''}
                          </span>
                          <div className="flex items-center space-x-1">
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
                                onUpdateCabinet(withDrawerHeightsConfig(cabinet, next, idx));
                              }}
                              aria-label={`Drawer ${idx + 1} height in mm`}
                              className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-[10px] text-slate-100 disabled:opacity-60"
                            />
                            <span className="text-[9px] text-slate-500">mm</span>
                          </div>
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
                              onUpdateCabinet(withDrawerHeightsConfig(cabinet, next, idx));
                            }}
                            className="w-full accent-amber-500 h-1"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* L-Corner Half-Blocked & Drawer Configuration */}
            {cabinet.cabinetType === 'CORNER' && (
              <div className="bg-slate-800/50 border border-slate-700/80 rounded-lg p-2.5 space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-indigo-300">
                  L-Corner Layout (Half Blocked + Drawers)
                </span>
                <div className="space-y-1">
                  {CORNER_LAYOUT_MODES.map((m) => {
                    const active = getCornerLayoutMode(cabinet) === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        title={m.desc}
                        onClick={() => onUpdateCabinet(withCornerLayoutMode(cabinet, m.id))}
                        className={`w-full text-left px-2 py-1.5 rounded border text-[10px] font-medium transition ${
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

            {/* Handle Style Selector (G-Profile, Top-Edge, Slim Handle) */}
            {!isOpenShelfCabinet(cabinet) &&
              !isRollingShutterCabinet(cabinet) &&
              !isChimneyWallCabinet(cabinet) &&
              (() => {
                const currentHandle = getCabinetHandleType(cabinet);
                return (
                  <div className="bg-slate-800/50 border border-slate-700/80 rounded-lg p-2.5 space-y-2">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                      Handle Profile
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {CABINET_HANDLE_TYPES.map((h) => {
                        const active = currentHandle === h.id;
                        return (
                          <button
                            key={h.id}
                            type="button"
                            title={h.desc}
                            onClick={() => onUpdateCabinet(withCabinetHandleType(cabinet, h.id))}
                            className={`px-1.5 py-1.5 rounded border text-[10px] font-medium transition ${
                              active
                                ? 'bg-brand-600/30 border-brand-400 text-brand-200'
                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {h.label}
                          </button>
                        );
                      })}
                    </div>
                    {onApplyHandleToAll && (
                      <button
                        type="button"
                        onClick={() => onApplyHandleToAll(currentHandle)}
                        className="w-full text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white py-1 px-2 rounded transition"
                      >
                        Apply {CABINET_HANDLE_TYPES.find((h) => h.id === currentHandle)?.label} to all cabinets
                      </button>
                    )}
                  </div>
                );
              })()}

            {/* Chimney Shape Selector for Wall Chimney Hoods & Hob Units */}
            {(isChimneyWallCabinet(cabinet) || cabinet.cabinetType === 'HOB_BASE') && (
              <div className="bg-slate-800/50 border border-slate-700/80 rounded-lg p-2.5 space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                  Chimney Shape
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'CURVED', label: 'Curve' },
                    { id: 'T_SHAPE', label: 'T-Shape' }
                  ].map((opt) => {
                    const active = getCabinetChimneyStyle(cabinet) === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateCabinet(withCabinetChimneyStyle(cabinet, opt.id))}
                        className={`px-2 py-1.5 rounded border text-[11px] font-medium transition ${
                          active
                            ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Notes</label>
              <textarea
                rows={2}
                value={cabinet.notes || ''}
                onChange={(e) => handleStringChange('notes', e.target.value)}
                placeholder="Hardware specs, hinges, soft-close details..."
                className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 text-xs focus:border-brand-500 focus:outline-none resize-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex items-center space-x-2">
        <button
          onClick={() => onDuplicateCabinet(cabinet)}
          className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 py-1.5 px-2 rounded text-slate-200 text-xs flex items-center justify-center space-x-1 transition"
        >
          <Copy className="w-3.5 h-3.5 text-slate-400" />
          <span>Duplicate</span>
        </button>

        <button
          onClick={() => onDeleteCabinet(cabinet.id)}
          className="bg-red-950/40 hover:bg-red-900/60 border border-red-800/50 text-red-300 py-1.5 px-3 rounded text-xs flex items-center justify-center space-x-1 transition"
        >
          <Trash2 className="w-3.5 h-3.5 text-red-400" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
};
