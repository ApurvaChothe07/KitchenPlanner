import React, { useState } from 'react';
import { Plus, Box, GripVertical, Sparkles } from 'lucide-react';
import { PREDEFINED_CABINETS } from '../../utils/coordinates';
import { APPLIANCE_CATALOG } from '../../utils/applianceHelpers';

const APPLIANCE_TAB_IDX = PREDEFINED_CABINETS.length;

export const CabinetCatalogPanel = ({ onAddCabinet, onAddAppliance }) => {
  const [activeTab, setActiveTab] = useState(0);

  const handleDragStart = (e, kind, item) => {
    const payload = JSON.stringify({ kind, item });
    e.dataTransfer.setData('application/kitchencraft-catalog', payload);
    e.dataTransfer.setData('text/plain', payload);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const isAppliancesTab = activeTab === APPLIANCE_TAB_IDX;

  return (
    <div className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col h-full overflow-hidden select-none">
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center space-x-2 text-sm font-semibold text-slate-200">
          <Box className="w-4 h-4 text-brand-500" />
          <span>Cabinet &amp; Appliance Catalogue</span>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Drag &amp; drop onto the 2D/3D canvas or click Add.
        </p>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1 mt-3 bg-slate-800/60 p-1 rounded-lg text-xs">
          {PREDEFINED_CABINETS.map((cat, idx) => (
            <button
              key={cat.category}
              onClick={() => setActiveTab(idx)}
              className={`py-1 px-1.5 rounded-md transition text-[11px] font-medium ${
                activeTab === idx
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {idx === 0
                ? 'Base'
                : idx === 1
                ? 'Wall'
                : idx === 2
                ? 'Tall'
                : idx === 3
                ? 'Glass'
                : idx === 4
                ? 'Mesh'
                : 'Rolling'}
            </button>
          ))}
          <button
            onClick={() => setActiveTab(APPLIANCE_TAB_IDX)}
            className={`py-1 px-1.5 rounded-md transition text-[11px] font-semibold col-span-2 flex items-center justify-center space-x-1 ${
              isAppliancesTab
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-amber-300 hover:text-amber-200 bg-amber-500/10'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Appliances</span>
          </button>
        </div>
      </div>

      {/* Catalog Items List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        <div className="text-[11px] font-medium text-slate-400 px-1 uppercase tracking-wider">
          {isAppliancesTab ? 'Kitchen Appliances (Drag & Drop)' : PREDEFINED_CABINETS[activeTab].category}
        </div>

        {isAppliancesTab
          ? APPLIANCE_CATALOG.map((appItem) => (
              <div
                key={appItem.kind}
                draggable
                onDragStart={(e) => handleDragStart(e, 'appliance', appItem)}
                className="group bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 hover:border-amber-500/60 rounded-lg p-3 transition flex flex-col justify-between cursor-grab active:cursor-grabbing"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 flex-shrink-0" />
                      <span className="text-xs font-semibold text-slate-100 group-hover:text-amber-300 truncate">
                        {appItem.name}
                      </span>
                    </div>
                    <span className="text-[9px] bg-amber-950/70 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/40 font-semibold flex-shrink-0">
                      {appItem.placementSurface}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    {appItem.notes}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-700/40 flex items-center justify-between">
                  <div className="text-[11px] font-mono text-slate-300">
                    <span>{appItem.widthMm}</span>
                    <span className="text-slate-500">×</span>
                    <span>{appItem.depthMm}</span>
                    <span className="text-slate-500">×</span>
                    <span>{appItem.heightMm} mm</span>
                  </div>

                  <button
                    onClick={() => onAddAppliance && onAddAppliance(appItem)}
                    className="flex items-center space-x-1 text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-2.5 py-1 rounded transition shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            ))
          : PREDEFINED_CABINETS[activeTab].items.map((item, index) => (
          <div
            key={index}
            draggable
            onDragStart={(e) => handleDragStart(e, 'cabinet', item)}
            className="group bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 hover:border-brand-500/50 rounded-lg p-3 transition flex flex-col justify-between cursor-grab active:cursor-grabbing"
          >
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-200 group-hover:text-brand-400">
                  {item.name}
                </span>
                <div className="flex items-center space-x-1 flex-shrink-0">
                  {item.shutterMaterial === 'OPEN_SHELF' && (
                    <span className="text-[9px] bg-orange-950/80 text-orange-300 px-1.5 py-0.5 rounded border border-orange-500/50 font-medium">
                      NO DOOR
                    </span>
                  )}
                  {item.notes?.includes('[tallAppliance:FRIDGE]') && (
                    <span className="text-[9px] bg-cyan-950/80 text-cyan-300 px-1.5 py-0.5 rounded border border-cyan-500/50 font-medium">
                      FRIDGE
                    </span>
                  )}
                  {item.notes?.includes('[tallAppliance:OVEN_MW]') && (
                    <span className="text-[9px] bg-orange-950/80 text-orange-300 px-1.5 py-0.5 rounded border border-orange-500/50 font-medium">
                      OVEN+MW
                    </span>
                  )}
                  {item.notes?.includes('[tallAppliance:MULTI_APPLIANCE]') && (
                    <span className="text-[9px] bg-amber-950/80 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/50 font-medium">
                      APPLIANCES
                    </span>
                  )}
                  {item.notes?.toLowerCase().includes('chimney') && (
                    <span className="text-[9px] bg-indigo-950/80 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/50 font-medium">
                      CHIMNEY
                    </span>
                  )}
                  {item.shutterMaterial === 'GLASS' && !item.notes?.toLowerCase().includes('chimney') && (
                    <span className="text-[9px] bg-sky-950/80 text-sky-300 px-1.5 py-0.5 rounded border border-sky-600/50 font-medium">
                      GLASS
                    </span>
                  )}
                  {item.shutterMaterial === 'MESH_DRAWER' && (
                    <span className="text-[9px] bg-amber-950/80 text-amber-300 px-1.5 py-0.5 rounded border border-amber-600/50 font-medium">
                      MESH
                    </span>
                  )}
                  {item.shutterMaterial === 'ROLLING_SHUTTER' && (
                    <>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded border font-medium ${
                          item.notes?.includes('[rollingColor:BLACK]')
                            ? 'bg-zinc-900 text-zinc-200 border-zinc-600'
                            : 'bg-slate-200/15 text-slate-200 border-slate-400/50'
                        }`}
                      >
                        {item.notes?.includes('[rollingColor:BLACK]') ? 'BLACK' : 'SILVER'}
                      </span>
                      <span className="text-[9px] bg-emerald-950/80 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-600/50 font-medium">
                        ROLLING
                      </span>
                    </>
                  )}
                  <span className="text-[10px] bg-slate-900 px-1.5 py-0.5 rounded text-slate-400 border border-slate-700">
                    {item.cabinetType}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                {item.notes}
              </p>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-700/40 flex items-center justify-between">
              <div className="text-[11px] font-mono text-slate-300">
                <span>{item.widthMm}</span>
                <span className="text-slate-500">×</span>
                <span>{item.depthMm}</span>
                <span className="text-slate-500">×</span>
                <span>{item.heightMm} mm</span>
              </div>

              <button
                onClick={() => onAddCabinet(item)}
                className="flex items-center space-x-1 text-xs bg-brand-600 hover:bg-brand-500 text-white px-2.5 py-1 rounded transition shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
