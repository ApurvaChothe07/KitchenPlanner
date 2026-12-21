import React, { useState, useEffect, useCallback } from 'react';
import { KitchenCanvas } from '../canvas/KitchenCanvas';
import { KitchenScene3D } from '../canvas3d/KitchenScene3D';
import { CabinetCatalogPanel } from './CabinetCatalogPanel';
import { CabinetInspectorPanel } from './CabinetInspectorPanel';
import { RoomDimensionsPanel } from './RoomDimensionsPanel';
import { EditorToolbar } from './EditorToolbar';
import { EstimateModal } from '../estimate/EstimateModal';
import { ComparisonModal } from '../estimate/ComparisonModal';
import { QuotationsModal } from '../quotation/QuotationsModal';
import { designService } from '../../services/designService';
import { clampWithinRoom, isCabinetColliding } from '../../utils/coordinates';
import {
  getDesignAppliances,
  withDesignAppliances,
  createPlacedAppliance,
  findSupportingBaseHeightMm,
  generateApplianceId,
  getApplianceSpec
} from '../../utils/applianceHelpers';
import { alignComponentWithNearby } from '../../utils/alignmentHelpers';
import {
  generateLayoutCabinets,
  autoArrangeExistingCabinets,
  autoArrangeLayoutAndAppliances,
  generateAestheticReferenceKitchen
} from '../../utils/layoutTemplates';
import { RealisticVisualizer } from '../studio/RealisticVisualizer';
import { AlertCircle } from 'lucide-react';

let tempCabinetIdCounter = 1;
const generateUniqueTempId = () => {
  return -Date.now() * 1000 - (tempCabinetIdCounter++ % 1000);
};

export const KitchenEditor = ({
  project,
  initialDesign,
  onBackToProjects,
  onOpenAiAssistant
}) => {
  // Normalized Design State
  const [design, setDesign] = useState(initialDesign || {
    id: null,
    name: 'Initial Kitchen Layout',
    version: 1,
    roomWidthMm: 4500,
    roomLengthMm: 3600,
    roomHeightMm: 2800,
    layoutType: 'L_SHAPED',
    cabinets: []
  });

  const [viewMode, setViewMode] = useState('2D'); // '2D' | '3D'
  const [selectedCabinetId, setSelectedCabinetId] = useState(null);
  const [selectedApplianceId, setSelectedApplianceId] = useState(null);
  const [autoArrangeSeed, setAutoArrangeSeed] = useState(0);
  const [deletedCabinetIds, setDeletedCabinetIds] = useState([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  // Cost Estimation, Comparison & Quotation Modals
  const [isEstimateOpen, setIsEstimateOpen] = useState(false);
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [isQuotationsOpen, setIsQuotationsOpen] = useState(false);

  // Unsaved changes warning
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = 'You have unsaved layout changes that will be lost.';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Load design from backend
  const loadDesign = useCallback(async () => {
    if (!design.id) return;
    try {
      setSaveStatus('saving');
      const data = await designService.getDesign(design.id);
      setDesign(data);
      setDeletedCabinetIds([]);
      setIsDirty(false);
      setSaveStatus('saved');
    } catch (err) {
      console.error('Failed to load design:', err);
      setErrorMessage(err.response?.data?.message || 'Failed to load design');
      setSaveStatus('error');
    }
  }, [design.id]);

  // Room Dimensions Change Handler
  const handleChangeDimensions = (field, value) => {
    setDesign((prev) => {
      const updated = { ...prev, [field]: value };
      // Clamp all existing cabinets inside the new room boundary
      const clampedCabinets = prev.cabinets.map((cab) => {
        const clamped = clampWithinRoom(
          cab.posX,
          cab.posY,
          cab.widthMm,
          cab.depthMm,
          field === 'roomWidthMm' ? value : prev.roomWidthMm,
          field === 'roomLengthMm' ? value : prev.roomLengthMm
        );
        return { ...cab, posX: clamped.posX, posY: clamped.posY };
      });
      return { ...updated, cabinets: clampedCabinets };
    });
    setIsDirty(true);
  };

  // Layout Shape Change Handler
  const handleChangeLayoutType = (type) => {
    setDesign((prev) => {
      // If room is empty (0 cabinets), automatically populate starter layout for that shape!
      if (prev.cabinets.length === 0) {
        const autoCabinets = generateLayoutCabinets(
          type,
          prev.roomWidthMm,
          prev.roomLengthMm,
          prev.roomHeightMm
        );
        return {
          ...prev,
          layoutType: type,
          cabinets: autoCabinets
        };
      }
      // If cabinets already exist, update room walls and blueprint guides
      return { ...prev, layoutType: type };
    });
    setIsDirty(true);
  };

  // Auto-Arrange ALL Cabinets AND Placed Appliances cleanly with zero overlaps (varies on each click)
  const handleAutoArrange = () => {
    const nextSeed = autoArrangeSeed + 1;
    setAutoArrangeSeed(nextSeed);
    const currentAppliances = getDesignAppliances(design);

    // If no cabinets exist yet, generate starter cabinets AND arrange any placed appliances onto them
    if (!design.cabinets || design.cabinets.length === 0) {
      const starters = generateLayoutCabinets(
        design.layoutType,
        design.roomWidthMm,
        design.roomLengthMm,
        design.roomHeightMm
      );
      const { cabinets: arrangedCabs, appliances: arrangedApps } =
        autoArrangeLayoutAndAppliances(
          starters,
          currentAppliances,
          design.layoutType,
          design.roomWidthMm,
          design.roomLengthMm,
          design.roomHeightMm,
          nextSeed
        );
      setDesign((prev) =>
        withDesignAppliances({ ...prev, cabinets: arrangedCabs }, arrangedApps)
      );
      setSelectedCabinetId(null);
      setSelectedApplianceId(null);
      setIsDirty(true);
      return;
    }

    // Seamlessly arrange all existing and added cabinets + appliances along active walls
    const { cabinets: arrangedCabs, appliances: arrangedApps } =
      autoArrangeLayoutAndAppliances(
        design.cabinets,
        currentAppliances,
        design.layoutType,
        design.roomWidthMm,
        design.roomLengthMm,
        design.roomHeightMm,
        nextSeed
      );

    setDesign((prev) =>
      withDesignAppliances({ ...prev, cabinets: arrangedCabs }, arrangedApps)
    );
    setSelectedCabinetId(null);
    setSelectedApplianceId(null);
    setIsDirty(true);
  };

  // Apply the Aesthetic Reference Kitchen (Taupe/Greige + Cream + Glass + Open Shelves + T-Chimney + Air Fryer)
  const handleApplyAestheticPreset = () => {
    const existingDbIds = (design.cabinets || [])
      .filter((c) => c.id > 0)
      .map((c) => c.id);
    if (existingDbIds.length > 0) {
      setDeletedCabinetIds((prev) => Array.from(new Set([...prev, ...existingDbIds])));
    }

    const aesthetic = generateAestheticReferenceKitchen(
      design.roomWidthMm,
      design.roomLengthMm,
      design.roomHeightMm
    );

    setDesign((prev) =>
      withDesignAppliances(
        {
          ...prev,
          layoutType: aesthetic.layoutType,
          cabinets: aesthetic.cabinets
        },
        aesthetic.appliances
      )
    );
    setSelectedCabinetId(null);
    setSelectedApplianceId(null);
    setIsDirty(true);
  };

  // Add Cabinet Handler from Catalog (supports Click-to-Add and Canvas Drag-and-Drop)
  const handleAddCabinet = (catalogItem, dropCoords = null) => {
    const rawX = dropCoords?.posX ?? Math.min(100, Math.max(0, design.roomWidthMm - catalogItem.widthMm));
    const rawY = dropCoords?.posY ?? Math.min(100, Math.max(0, design.roomLengthMm - catalogItem.depthMm));
    const clamped = clampWithinRoom(
      rawX,
      rawY,
      catalogItem.widthMm,
      catalogItem.depthMm,
      design.roomWidthMm,
      design.roomLengthMm,
      0
    );

    // Temporary unique negative ID for locally created items before database persistence
    const tempId = generateUniqueTempId();

    const baseCabinet = {
      id: tempId,
      designId: design.id,
      cabinetType: catalogItem.cabinetType,
      widthMm: catalogItem.widthMm,
      depthMm: catalogItem.depthMm,
      heightMm: catalogItem.heightMm,
      posX: clamped.posX,
      posY: clamped.posY,
      posZ: catalogItem.posZ || 0,
      rotation: 0,
      carcassMaterial: catalogItem.carcassMaterial,
      shutterMaterial: catalogItem.shutterMaterial,
      finishColor: catalogItem.finishColor,
      notes: catalogItem.notes
    };

    setDesign((prev) => {
      const aligned = alignComponentWithNearby(baseCabinet, {
        cabinets: prev.cabinets,
        appliances: getDesignAppliances(prev),
        roomWidthMm: prev.roomWidthMm,
        roomLengthMm: prev.roomLengthMm,
        roomHeightMm: prev.roomHeightMm,
        isAppliance: false,
        allowAutoRotate: true
      });
      return {
        ...prev,
        cabinets: [...prev.cabinets, aligned]
      };
    });
    setSelectedApplianceId(null);
    setSelectedCabinetId(tempId);
    setIsDirty(true);
  };

  // Placed Appliances CRUD (Synced across 2D, 3D & Realistic Studio)
  const placedAppliances = React.useMemo(() => getDesignAppliances(design), [design]);

  const handleSelectCabinet = (id) => {
    setSelectedCabinetId(id);
    if (id !== null && id !== undefined) setSelectedApplianceId(null);
  };

  const handleSelectAppliance = (id) => {
    setSelectedApplianceId(id);
    if (id !== null && id !== undefined) setSelectedCabinetId(null);
  };

  const handleAddAppliance = (specOrKind, dropCoords = {}) => {
    let createdApp = null;
    setDesign((prev) => {
      const current = getDesignAppliances(prev);
      const rawCreated = createPlacedAppliance(specOrKind, dropCoords, prev);
      createdApp = alignComponentWithNearby(rawCreated, {
        cabinets: prev.cabinets,
        appliances: current,
        roomWidthMm: prev.roomWidthMm,
        roomLengthMm: prev.roomLengthMm,
        roomHeightMm: prev.roomHeightMm,
        isAppliance: true,
        allowAutoRotate: true
      });
      return withDesignAppliances(prev, [...current, createdApp]);
    });
    if (createdApp?.id) {
      setSelectedCabinetId(null);
      setSelectedApplianceId(createdApp.id);
    }
    setIsDirty(true);
    return createdApp;
  };

  const handleMoveAppliance = (id, posX, posY, posZ, rotation, options = {}) => {
    setDesign((prev) => {
      const current = getDesignAppliances(prev);
      const next = current.map((app) => {
        if (app.id !== id) return app;
        const nextRot = rotation !== undefined && rotation !== null ? rotation : app.rotation || 0;
        let nextPosZ = posZ !== undefined && posZ !== null ? posZ : app.posZ || 0;
        // When dragged in 2D (posZ undefined), snap countertop appliances onto base cabinet top height
        if ((posZ === undefined || posZ === null) && getApplianceSpec(app.kind).placementSurface === 'COUNTERTOP') {
          const supportH = findSupportingBaseHeightMm(
            posX,
            posY,
            app.widthMm,
            app.depthMm,
            nextRot,
            prev.cabinets || []
          );
          if (supportH) nextPosZ = supportH;
        }
        let updatedApp = {
          ...app,
          posX,
          posY,
          posZ: nextPosZ,
          rotation: nextRot
        };
        if (options?.alignNearby) {
          updatedApp = alignComponentWithNearby(updatedApp, {
            cabinets: prev.cabinets,
            appliances: current,
            roomWidthMm: prev.roomWidthMm,
            roomLengthMm: prev.roomLengthMm,
            roomHeightMm: prev.roomHeightMm,
            isAppliance: true
          });
        }
        return updatedApp;
      });
      return withDesignAppliances(prev, next);
    });
    setIsDirty(true);
  };

  const handleUpdateAppliance = (updatedApp) => {
    setDesign((prev) => {
      const current = getDesignAppliances(prev);
      return withDesignAppliances(
        prev,
        current.map((app) => (app.id === updatedApp.id ? updatedApp : app))
      );
    });
    setIsDirty(true);
  };

  const handleDuplicateAppliance = (app) => {
    const newId = generateApplianceId();
    const duplicated = {
      ...app,
      id: newId,
      posX: Math.min(Math.max(0, design.roomWidthMm - app.widthMm), app.posX + 50),
      posY: Math.min(Math.max(0, design.roomLengthMm - app.depthMm), app.posY + 50)
    };
    setDesign((prev) => {
      const current = getDesignAppliances(prev);
      return withDesignAppliances(prev, [...current, duplicated]);
    });
    setSelectedCabinetId(null);
    setSelectedApplianceId(newId);
    setIsDirty(true);
  };

  const handleDeleteAppliance = (id) => {
    setDesign((prev) => {
      const current = getDesignAppliances(prev);
      return withDesignAppliances(
        prev,
        current.filter((a) => a.id !== id)
      );
    });
    if (selectedApplianceId === id) {
      setSelectedApplianceId(null);
    }
    setIsDirty(true);
  };

  const handleDropCatalogItem = (payload, dropCoords) => {
    if (!payload || !payload.item) return;
    if (payload.kind === 'appliance') {
      handleAddAppliance(payload.item, dropCoords);
    } else {
      handleAddCabinet(payload.item, dropCoords);
    }
  };

  // Cabinet Move / Drag Handler (supports 2D and 3D)
  const handleMoveCabinet = (id, posX, posY, posZ, rotation, options = {}) => {
    setDesign((prev) => ({
      ...prev,
      cabinets: prev.cabinets.map((cab) => {
        if (cab.id !== id) return cab;
        let updated = { ...cab, posX, posY };
        if (posZ !== undefined && posZ !== null) updated.posZ = posZ;
        if (rotation !== undefined && rotation !== null) updated.rotation = rotation;
        if (options?.alignNearby) {
          updated = alignComponentWithNearby(updated, {
            cabinets: prev.cabinets,
            appliances: getDesignAppliances(prev),
            roomWidthMm: prev.roomWidthMm,
            roomLengthMm: prev.roomLengthMm,
            roomHeightMm: prev.roomHeightMm,
            isAppliance: false
          });
        }
        return updated;
      })
    }));
    setIsDirty(true);
  };

  // Cabinet Update Handler (from Inspector Panel)
  const handleUpdateCabinet = (updatedCab) => {
    setDesign((prev) => ({
      ...prev,
      cabinets: prev.cabinets.map((cab) =>
        cab.id === updatedCab.id ? updatedCab : cab
      )
    }));
    setIsDirty(true);
  };

  // Apply Finish Color to All Cabinets in Same Category (e.g. all Base or Wall units)
  const handleApplyColorToType = (cabinetType, color) => {
    const isBaseCategory = cabinetType.includes('BASE');
    setDesign((prev) => ({
      ...prev,
      cabinets: prev.cabinets.map((cab) => {
        const matches = isBaseCategory
          ? cab.cabinetType.includes('BASE')
          : cab.cabinetType === cabinetType;
        return matches ? { ...cab, finishColor: color } : cab;
      })
    }));
    setIsDirty(true);
  };

  // Apply Handle Style (G-Profile, Top-Edge, Slim Handle) to All Cabinets
  const handleApplyHandleToAll = (handleType) => {
    setDesign((prev) => ({
      ...prev,
      cabinets: prev.cabinets.map((cab) => {
        const cleanedNotes = (cab.notes || '').replace(/\s*\[handle:[^\]]*\]/gi, '').trim();
        return {
          ...cab,
          handleType,
          notes: cleanedNotes ? `${cleanedNotes} [handle:${handleType}]` : `[handle:${handleType}]`
        };
      })
    }));
    setIsDirty(true);
  };

  // Cabinet Duplicate Handler
  const handleDuplicateCabinet = (cab) => {
    const tempId = generateUniqueTempId();
    const duplicated = {
      ...cab,
      id: tempId,
      posX: Math.min(design.roomWidthMm - cab.widthMm, cab.posX + 50),
      posY: Math.min(design.roomLengthMm - cab.depthMm, cab.posY + 50)
    };

    setDesign((prev) => ({
      ...prev,
      cabinets: [...prev.cabinets, duplicated]
    }));
    setSelectedCabinetId(tempId);
    setIsDirty(true);
  };

  // Cabinet Delete Handler
  const handleDeleteCabinet = (id) => {
    if (id > 0) {
      setDeletedCabinetIds((prev) => [...prev, id]);
    }
    setDesign((prev) => ({
      ...prev,
      cabinets: prev.cabinets.filter((c) => c.id !== id)
    }));
    if (selectedCabinetId === id) {
      setSelectedCabinetId(null);
    }
    setIsDirty(true);
  };

  // Save Design to Backend API
  const handleSave = async () => {
    if (!design.id) {
      setErrorMessage('No active design loaded to save');
      setSaveStatus('error');
      return;
    }

    try {
      setSaveStatus('saving');
      setErrorMessage('');

      // 1. Update Room Dimensions and Design Metadata (preserving AI room obstacles/openings/utilities)
      let existingMeta = {};
      if (design.layoutDataJson) {
        try {
          existingMeta = JSON.parse(design.layoutDataJson) || {};
        } catch {
          existingMeta = {};
        }
      }
      await designService.updateDesign(design.id, {
        name: design.name,
        roomWidthMm: design.roomWidthMm,
        roomLengthMm: design.roomLengthMm,
        roomHeightMm: design.roomHeightMm,
        layoutType: design.layoutType,
        layoutDataJson: JSON.stringify({
          ...existingMeta,
          savedAt: new Date().toISOString(),
          cabinetCount: design.cabinets.length
        })
      });

      // 2. Process Deleted Cabinets
      for (const delId of deletedCabinetIds) {
        try {
          await designService.deleteCabinet(design.id, delId);
        } catch (e) {
          console.warn('Failed to delete cabinet on backend:', delId, e);
        }
      }

      // 3. Process Created or Updated Cabinets
      for (const cab of design.cabinets) {
        const payload = {
          cabinetType: cab.cabinetType,
          widthMm: cab.widthMm,
          depthMm: cab.depthMm,
          heightMm: cab.heightMm,
          posX: cab.posX,
          posY: cab.posY,
          posZ: cab.posZ || 0,
          rotation: cab.rotation || 0,
          carcassMaterial: cab.carcassMaterial,
          shutterMaterial: cab.shutterMaterial,
          finishColor: cab.finishColor,
          notes: cab.notes
        };

        if (cab.id < 0) {
          // Newly added local cabinet
          await designService.addCabinet(design.id, payload);
        } else {
          // Existing cabinet update
          await designService.updateCabinet(design.id, cab.id, payload);
        }
      }

      // 4. Reload from database to synchronize real database IDs
      const reloaded = await designService.getDesign(design.id);
      setDesign(reloaded);
      setDeletedCabinetIds([]);
      setIsDirty(false);
      setSaveStatus('saved');
    } catch (err) {
      console.error('Failed to save design:', err);
      setErrorMessage(err.response?.data?.message || 'Error saving layout');
      setSaveStatus('error');
    }
  };

  const selectedCabinet = design.cabinets.find((c) => c.id === selectedCabinetId);
  const selectedAppliance = placedAppliances.find((a) => a.id === selectedApplianceId) || null;
  const isSelectedColliding = selectedCabinet
    ? design.cabinets.some((other) => isCabinetColliding(selectedCabinet, other))
    : false;

  const roomMetadata = React.useMemo(() => {
    if (!design.layoutDataJson) return {};
    try {
      return JSON.parse(design.layoutDataJson) || {};
    } catch {
      return {};
    }
  }, [design.layoutDataJson]);

  return (
    <div className="flex flex-col h-screen w-full bg-slate-950 overflow-hidden">
      {/* Top Toolbar */}
      <EditorToolbar
        projectName={project?.name}
        designVersion={design.version}
        isDirty={isDirty}
        saveStatus={saveStatus}
        errorMessage={errorMessage}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        onSave={handleSave}
        onReload={loadDesign}
        onBackToProjects={onBackToProjects}
        onOpenEstimate={() => setIsEstimateOpen(true)}
        onOpenComparison={() => setIsComparisonOpen(true)}
        onOpenQuotations={() => setIsQuotationsOpen(true)}
        onOpenAiAssistant={onOpenAiAssistant}
      />

      {/* Room Dimensions Bar (Visible in 2D & 3D planning modes) */}
      {viewMode !== 'REALISTIC' && (
        <RoomDimensionsPanel
          roomWidthMm={design.roomWidthMm}
          roomLengthMm={design.roomLengthMm}
          roomHeightMm={design.roomHeightMm}
          layoutType={design.layoutType}
          onChangeDimensions={handleChangeDimensions}
          onChangeLayoutType={handleChangeLayoutType}
          onAutoArrangeLayout={handleAutoArrange}
          onApplyAestheticPreset={handleApplyAestheticPreset}
        />
      )}

      {/* Main Work Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Cabinet & Appliance Catalogue (Visible in 2D & 3D planning modes) */}
        {viewMode !== 'REALISTIC' && (
          <CabinetCatalogPanel
            onAddCabinet={handleAddCabinet}
            onAddAppliance={handleAddAppliance}
          />
        )}

        {/* Center: Interactive Viewport (2D Konva, 3D React Three Fiber, or Realistic Studio) */}
        <div className="flex-1 h-full relative">
          {viewMode === '2D' ? (
            <KitchenCanvas
              roomWidthMm={design.roomWidthMm}
              roomLengthMm={design.roomLengthMm}
              layoutType={design.layoutType}
              cabinets={design.cabinets}
              appliances={placedAppliances}
              roomMetadata={roomMetadata}
              selectedCabinetId={selectedCabinetId}
              selectedApplianceId={selectedApplianceId}
              onSelectCabinet={handleSelectCabinet}
              onSelectAppliance={handleSelectAppliance}
              onMoveCabinet={handleMoveCabinet}
              onMoveAppliance={handleMoveAppliance}
              onDropCatalogItem={handleDropCatalogItem}
            />
          ) : viewMode === '3D' ? (
            <KitchenScene3D
              roomWidthMm={design.roomWidthMm}
              roomLengthMm={design.roomLengthMm}
              roomHeightMm={design.roomHeightMm}
              layoutType={design.layoutType}
              cabinets={design.cabinets}
              appliances={placedAppliances}
              selectedCabinetId={selectedCabinetId}
              selectedApplianceId={selectedApplianceId}
              onSelectCabinet={handleSelectCabinet}
              onSelectAppliance={handleSelectAppliance}
              onMoveCabinet={handleMoveCabinet}
              onMoveAppliance={handleMoveAppliance}
              onUpdateCabinet={handleUpdateCabinet}
              onUpdateAppliance={handleUpdateAppliance}
              onDeleteCabinet={handleDeleteCabinet}
              onDeleteAppliance={handleDeleteAppliance}
              onDuplicateCabinet={handleDuplicateCabinet}
              onDuplicateAppliance={handleDuplicateAppliance}
              onDropCatalogItem={handleDropCatalogItem}
              onAutoArrange={handleAutoArrange}
              onFallbackTo2D={() => setViewMode('2D')}
            />
          ) : (
            <RealisticVisualizer
              design={design}
              project={project}
              onBackTo3D={() => setViewMode('3D')}
              onUpdateCabinet={handleUpdateCabinet}
              onApplyColorToType={handleApplyColorToType}
              onAddAppliance={handleAddAppliance}
              onMoveAppliance={handleMoveAppliance}
              onUpdateAppliance={handleUpdateAppliance}
              onDeleteAppliance={handleDeleteAppliance}
              onApplyAestheticPreset={handleApplyAestheticPreset}
            />
          )}
        </div>

        {/* Right: Selected Unit Properties Inspector (Visible in 2D & 3D planning modes) */}
        {viewMode !== 'REALISTIC' && (
          <CabinetInspectorPanel
            cabinet={selectedCabinet}
            appliance={selectedAppliance}
            isColliding={isSelectedColliding}
            onUpdateCabinet={handleUpdateCabinet}
            onUpdateAppliance={handleUpdateAppliance}
            onDeleteCabinet={handleDeleteCabinet}
            onDeleteAppliance={handleDeleteAppliance}
            onDuplicateCabinet={handleDuplicateCabinet}
            onDuplicateAppliance={handleDuplicateAppliance}
            onDeselect={() => {
              setSelectedCabinetId(null);
              setSelectedApplianceId(null);
            }}
            onApplyColorToType={handleApplyColorToType}
            onApplyHandleToAll={handleApplyHandleToAll}
          />
        )}
      </div>

      {/* Cost Estimation Modal */}
      <EstimateModal
        designId={design.id}
        isOpen={isEstimateOpen}
        isDirty={isDirty}
        onEnsureSaved={handleSave}
        onClose={() => setIsEstimateOpen(false)}
        onOpenQuotations={() => setIsQuotationsOpen(true)}
      />

      {/* Material & Cost Comparison Modal */}
      <ComparisonModal
        designId={design.id}
        isOpen={isComparisonOpen}
        onClose={() => setIsComparisonOpen(false)}
      />

      {/* Quotations History & PDF Management Modal */}
      <QuotationsModal
        projectId={project?.id || design.project?.id}
        designId={design.id}
        design={design}
        project={project}
        isOpen={isQuotationsOpen}
        onClose={() => setIsQuotationsOpen(false)}
      />
    </div>
  );
};
