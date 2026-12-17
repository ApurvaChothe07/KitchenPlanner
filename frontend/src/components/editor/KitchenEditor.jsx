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
import { generateLayoutCabinets, autoArrangeExistingCabinets } from '../../utils/layoutTemplates';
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

  // Auto-Arrange ALL Cabinets (including newly added components) into selected Layout Shape
  const handleAutoArrange = () => {
    // If canvas is completely empty, generate starter cabinets for selected shape
    if (!design.cabinets || design.cabinets.length === 0) {
      const arranged = generateLayoutCabinets(
        design.layoutType,
        design.roomWidthMm,
        design.roomLengthMm,
        design.roomHeightMm
      );
      setDesign((prev) => ({
        ...prev,
        cabinets: arranged
      }));
      setSelectedCabinetId(null);
      setIsDirty(true);
      return;
    }

    // Seamlessly arrange all existing and added components along active walls
    const arranged = autoArrangeExistingCabinets(
      design.cabinets,
      design.layoutType,
      design.roomWidthMm,
      design.roomLengthMm,
      design.roomHeightMm
    );

    setDesign((prev) => ({
      ...prev,
      cabinets: arranged
    }));
    setSelectedCabinetId(null);
    setIsDirty(true);
  };

  // Add Cabinet Handler from Catalog
  const handleAddCabinet = (catalogItem) => {
    // Determine spawn position near room corner or center
    const posX = Math.min(100, Math.max(0, design.roomWidthMm - catalogItem.widthMm));
    const posY = Math.min(100, Math.max(0, design.roomLengthMm - catalogItem.depthMm));

    // Temporary unique negative ID for locally created items before database persistence
    const tempId = generateUniqueTempId();

    const newCabinet = {
      id: tempId,
      designId: design.id,
      cabinetType: catalogItem.cabinetType,
      widthMm: catalogItem.widthMm,
      depthMm: catalogItem.depthMm,
      heightMm: catalogItem.heightMm,
      posX,
      posY,
      posZ: catalogItem.posZ || 0,
      rotation: 0,
      carcassMaterial: catalogItem.carcassMaterial,
      shutterMaterial: catalogItem.shutterMaterial,
      finishColor: catalogItem.finishColor,
      notes: catalogItem.notes
    };

    setDesign((prev) => ({
      ...prev,
      cabinets: [...prev.cabinets, newCabinet]
    }));
    setSelectedCabinetId(tempId);
    setIsDirty(true);
  };

  // Cabinet Move / Drag Handler (supports 2D and 3D)
  const handleMoveCabinet = (id, posX, posY, posZ, rotation) => {
    setDesign((prev) => ({
      ...prev,
      cabinets: prev.cabinets.map((cab) => {
        if (cab.id !== id) return cab;
        const updated = { ...cab, posX, posY };
        if (posZ !== undefined && posZ !== null) updated.posZ = posZ;
        if (rotation !== undefined && rotation !== null) updated.rotation = rotation;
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
        />
      )}

      {/* Main Work Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Cabinet Catalogue (Visible in 2D & 3D planning modes) */}
        {viewMode !== 'REALISTIC' && (
          <CabinetCatalogPanel onAddCabinet={handleAddCabinet} />
        )}

        {/* Center: Interactive Viewport (2D Konva, 3D React Three Fiber, or Realistic Studio) */}
        <div className="flex-1 h-full relative">
          {viewMode === '2D' ? (
            <KitchenCanvas
              roomWidthMm={design.roomWidthMm}
              roomLengthMm={design.roomLengthMm}
              layoutType={design.layoutType}
              cabinets={design.cabinets}
              roomMetadata={roomMetadata}
              selectedCabinetId={selectedCabinetId}
              onSelectCabinet={setSelectedCabinetId}
              onMoveCabinet={handleMoveCabinet}
            />
          ) : viewMode === '3D' ? (
            <KitchenScene3D
              roomWidthMm={design.roomWidthMm}
              roomLengthMm={design.roomLengthMm}
              roomHeightMm={design.roomHeightMm}
              layoutType={design.layoutType}
              cabinets={design.cabinets}
              selectedCabinetId={selectedCabinetId}
              onSelectCabinet={setSelectedCabinetId}
              onMoveCabinet={handleMoveCabinet}
              onUpdateCabinet={handleUpdateCabinet}
              onDeleteCabinet={handleDeleteCabinet}
              onDuplicateCabinet={handleDuplicateCabinet}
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
            />
          )}
        </div>

        {/* Right: Selected Cabinet Properties Inspector (Visible in 2D & 3D planning modes) */}
        {viewMode !== 'REALISTIC' && (
          <CabinetInspectorPanel
            cabinet={selectedCabinet}
            isColliding={isSelectedColliding}
            onUpdateCabinet={handleUpdateCabinet}
            onDeleteCabinet={handleDeleteCabinet}
            onDuplicateCabinet={handleDuplicateCabinet}
            onDeselect={() => setSelectedCabinetId(null)}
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
