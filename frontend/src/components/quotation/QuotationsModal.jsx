import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  FileText,
  Download,
  CheckCircle,
  Clock,
  RefreshCw,
  Send,
  Ban,
  Printer,
  Layers,
  BookmarkPlus,
  Table2,
  Plus,
  Trash2,
  RotateCcw
} from 'lucide-react';
import { quotationService } from '../../services/quotationService';
import {
  QUOTATION_TIERS,
  VENDOR_PRESETS,
  buildMainQuotationSheet,
  buildUnitBreakdownSheet,
  buildKitchenLineArtSvg,
  formatInrInteger,
  createEmptyQuotationRow,
  createEmptyUnitSubItem,
  createEmptyUnitBlock,
  recomputeUnitBreakdownTotals
} from '../../utils/quotationStructure';

export const QuotationsModal = ({ projectId, designId, design, project, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('MAIN_SHEET'); // 'MAIN_SHEET' | 'UNIT_BREAKDOWN' | 'SAVED_RECORDS'
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedQuote, setSelectedQuote] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [snapshotNotice, setSnapshotNotice] = useState('');

  const todayFormatted = useMemo(() => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }, []);

  // Structured Quotation Options (derived from reference modular kitchen quotations)
  const [tierId, setTierId] = useState('ONYX');
  const [shutterFinish, setShutterFinish] = useState('AUTO'); // 'AUTO' | 'LAMINATE' | 'ACRYLIC_GLASS'
  const [vendorPresetId, setVendorPresetId] = useState('KITCHENCRAFT');
  const [vendorInfo, setVendorInfo] = useState(() => ({ ...VENDOR_PRESETS[0] }));
  const [quoteDateInput, setQuoteDateInput] = useState(() => {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  });
  const [introText, setIntroText] = useState(
    'Given below is our quotation of KITCHEN as per your specified sizes & requirement.'
  );
  const [columnHeaderInput, setColumnHeaderInput] = useState('ONYX');
  const [clientNameInput, setClientNameInput] = useState('');
  const [clientLocationInput, setClientLocationInput] = useState('');
  const [includeCornerUnit, setIncludeCornerUnit] = useState(true);
  const [includePullout, setIncludePullout] = useState(true);

  const [editableRows, setEditableRows] = useState([]);
  const [editableNotes, setEditableNotes] = useState([]);
  const [editableUnits, setEditableUnits] = useState([]);
  const [hasCustomEdits, setHasCustomEdits] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setClientNameInput((prev) => prev || project?.clientName || project?.name || 'Valued Client');
    setSnapshotNotice('');
    if (projectId) {
      loadQuotations();
    }
  }, [isOpen, projectId]);

  const loadQuotations = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await quotationService.getQuotationsForProject(projectId);
      setQuotations(data || []);
      if (data?.length > 0 && !selectedQuote) {
        loadQuoteDetails(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load quotations:', err);
      setError(err.response?.data?.message || 'Failed to load project quotations.');
    } finally {
      setLoading(false);
    }
  };

  const loadQuoteDetails = async (id) => {
    try {
      const details = await quotationService.getQuotationById(id);
      setSelectedQuote(details);
    } catch (err) {
      console.error('Failed to load quotation details:', err);
    }
  };

  const generatedMainSheet = useMemo(
    () =>
      buildMainQuotationSheet(design, {
        tierId,
        shutterFinish,
        includeCornerUnit,
        includePullout
      }),
    [design, tierId, shutterFinish, includeCornerUnit, includePullout]
  );

  const generatedUnitBreakdown = useMemo(
    () =>
      buildUnitBreakdownSheet(design, {
        tierId,
        shutterFinish
      }),
    [design, tierId, shutterFinish]
  );

  // Sync generated sheets into editable state when tier/finish/design changes
  useEffect(() => {
    setColumnHeaderInput(generatedMainSheet.columnHeader);
    setEditableRows(
      generatedMainSheet.rows.map((r, i) => ({ ...r, _uid: `r_${Date.now()}_${i}` }))
    );
    setEditableNotes([...generatedMainSheet.notes]);
    setHasCustomEdits(false);
  }, [generatedMainSheet]);

  useEffect(() => {
    setEditableUnits(
      generatedUnitBreakdown.units.map((u, uIdx) => ({
        ...u,
        _uid: `u_${Date.now()}_${uIdx}`,
        items: u.items.map((it, iIdx) => ({ ...it, _uid: `ui_${uIdx}_${iIdx}` }))
      }))
    );
  }, [generatedUnitBreakdown]);

  // Apply vendor preset when chosen from dropdown (fields remain editable inline afterward)
  const handleSelectVendorPreset = (presetId) => {
    setVendorPresetId(presetId);
    const preset = VENDOR_PRESETS.find((v) => v.id === presetId) || VENDOR_PRESETS[0];
    setVendorInfo({ ...preset });
    setHasCustomEdits(true);
  };

  const handleResetFromDesign = () => {
    setColumnHeaderInput(generatedMainSheet.columnHeader);
    setEditableRows(
      generatedMainSheet.rows.map((r, i) => ({ ...r, _uid: `r_${Date.now()}_${i}` }))
    );
    setEditableNotes([...generatedMainSheet.notes]);
    setEditableUnits(
      generatedUnitBreakdown.units.map((u, uIdx) => ({
        ...u,
        _uid: `u_${Date.now()}_${uIdx}`,
        items: u.items.map((it, iIdx) => ({ ...it, _uid: `ui_${uIdx}_${iIdx}` }))
      }))
    );
    setQuoteDateInput(todayFormatted);
    setIntroText('Given below is our quotation of KITCHEN as per your specified sizes & requirement.');
    setHasCustomEdits(false);
    setSnapshotNotice('Quotation sheet reset from current kitchen design.');
  };

  const lineArtSvg = useMemo(() => buildKitchenLineArtSvg(design), [design]);

  const effectiveBasketTotal = useMemo(() => {
    if (!generatedMainSheet.isStainlessSteel) return 0;
    return editableRows
      .filter((r) => r.section === 'BASKET' && r.amount !== null && !r.isHeader)
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  }, [editableRows, generatedMainSheet.isStainlessSteel]);

  const effectiveMainTotal = useMemo(
    () => editableRows.reduce((sum, r) => sum + (r.amount === null || r.isHeader ? 0 : Number(r.amount) || 0), 0),
    [editableRows]
  );

  const unitTotals = useMemo(() => recomputeUnitBreakdownTotals(editableUnits), [editableUnits]);

  // --- Main Sheet Row Handlers ---
  const handleUpdateMainRow = (idx, field, value) => {
    setHasCustomEdits(true);
    setEditableRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'amount') {
          const clean = String(value).replace(/[^\d]/g, '');
          return { ...row, amount: clean === '' ? 0 : Number(clean) };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const handleAddMainRow = (section = null) => {
    setHasCustomEdits(true);
    setEditableRows((prev) => {
      const nextRow = {
        ...createEmptyQuotationRow(prev, section),
        _uid: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      };
      if (section === 'BASKET') {
        const firstFittingIdx = prev.findIndex((r) => r.section === 'FITTING');
        if (firstFittingIdx !== -1) {
          const copy = [...prev];
          copy.splice(firstFittingIdx, 0, nextRow);
          return copy;
        }
      }
      return [...prev, nextRow];
    });
  };

  const handleDeleteMainRow = (idx) => {
    setHasCustomEdits(true);
    setEditableRows((prev) => prev.filter((_, i) => i !== idx));
  };

  // --- Notes Handlers ---
  const handleUpdateNote = (idx, val) => {
    setHasCustomEdits(true);
    setEditableNotes((prev) => prev.map((n, i) => (i === idx ? val : n)));
  };

  const handleAddNote = () => {
    setHasCustomEdits(true);
    setEditableNotes((prev) => [...prev, `${prev.length + 1}) Additional note / terms`]);
  };

  const handleDeleteNote = (idx) => {
    setHasCustomEdits(true);
    setEditableNotes((prev) => prev.filter((_, i) => i !== idx));
  };

  // --- Page 2 Unit-by-Unit Handlers ---
  const handleUpdateUnitField = (uIdx, field, value) => {
    setHasCustomEdits(true);
    setEditableUnits((prev) =>
      prev.map((u, i) =>
        i === uIdx
          ? { ...u, [field]: field === 'moduleCount' ? Math.max(1, Number(value) || 1) : value }
          : u
      )
    );
  };

  const handleUpdateUnitSubItem = (uIdx, itemIdx, field, value) => {
    setHasCustomEdits(true);
    setEditableUnits((prev) =>
      prev.map((u, i) => {
        if (i !== uIdx) return u;
        const nextItems = u.items.map((it, j) => {
          if (j !== itemIdx) return it;
          if (field === 'amount') {
            const clean = String(value).replace(/[^\d]/g, '');
            return { ...it, amount: clean === '' ? 0 : Number(clean) };
          }
          return { ...it, [field]: value };
        });
        return { ...u, items: nextItems };
      })
    );
  };

  const handleAddUnitSubItem = (uIdx) => {
    setHasCustomEdits(true);
    setEditableUnits((prev) =>
      prev.map((u, i) => {
        if (i !== uIdx) return u;
        const newItem = {
          ...createEmptyUnitSubItem(u.items),
          _uid: `ui_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
        };
        return { ...u, items: [...u.items, newItem] };
      })
    );
  };

  const handleDeleteUnitSubItem = (uIdx, itemIdx) => {
    setHasCustomEdits(true);
    setEditableUnits((prev) =>
      prev.map((u, i) =>
        i === uIdx ? { ...u, items: u.items.filter((_, j) => j !== itemIdx) } : u
      )
    );
  };

  const handleAddUnitBlock = () => {
    setHasCustomEdits(true);
    setEditableUnits((prev) => {
      const next = createEmptyUnitBlock(prev, generatedUnitBreakdown.shutterFinish);
      return [
        ...prev,
        {
          ...next,
          _uid: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          items: next.items.map((it, idx) => ({ ...it, _uid: `ui_${Date.now()}_${idx}` }))
        }
      ];
    });
  };

  const handleDeleteUnitBlock = (uIdx) => {
    setHasCustomEdits(true);
    setEditableUnits((prev) => prev.filter((_, i) => i !== uIdx));
  };

  const escapeHtml = (str) =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const handlePrintStructuredSheet = () => {
    if (typeof document === 'undefined') return;
    const printIframe = document.createElement('iframe');
    printIframe.style.position = 'fixed';
    printIframe.style.right = '0';
    printIframe.style.bottom = '0';
    printIframe.style.width = '0';
    printIframe.style.height = '0';
    printIframe.style.border = '0';
    document.body.appendChild(printIframe);

    const basketRowsHtml = generatedMainSheet.isStainlessSteel
      ? `
        ${editableRows
          .filter((r) => r.section === 'BASKET')
          .map(
            (r) => `
            <tr>
              <td class="sr">${escapeHtml(r.srNo || '')}</td>
              <td class="${r.isHeader ? 'bold' : ''}">${r.subLabel ? `<strong>${escapeHtml(r.subLabel)}</strong> ` : ''}${escapeHtml(r.particular)}</td>
              <td class="amt">${r.amount !== null && !r.isHeader ? formatInrInteger(r.amount) : ''}</td>
            </tr>`
          )
          .join('')}
        <tr class="subtotal-row">
          <td></td>
          <td class="right bold">Total basket fitting</td>
          <td class="amt bold">${formatInrInteger(effectiveBasketTotal)}</td>
        </tr>
        <tr><td colspan="3" class="spacer"></td></tr>
        ${editableRows
          .filter((r) => r.section === 'FITTING')
          .map(
            (r) => `
            <tr>
              <td class="sr">${escapeHtml(r.srNo || '')}</td>
              <td>${r.subLabel ? `<strong>${escapeHtml(r.subLabel)}</strong> ` : ''}${escapeHtml(r.particular)}</td>
              <td class="amt">${formatInrInteger(r.amount)}</td>
            </tr>`
          )
          .join('')}
      `
      : editableRows
          .map(
            (r) => `
            <tr>
              <td class="sr">${escapeHtml(r.srNo || '')}</td>
              <td class="${r.isHeader ? 'bold' : ''}">${escapeHtml(r.particular)}</td>
              <td class="amt">${r.amount !== null && !r.isHeader ? formatInrInteger(r.amount) : ''}</td>
            </tr>`
          )
          .join('');

    const unitBlocksHtml = unitTotals.units
      .map(
        (u) => `
        <table class="qtable unit-table">
          <tbody>
            <tr class="unit-head">
              <td class="sr bold">${escapeHtml(u.srNo)}</td>
              <td class="bold">${escapeHtml(u.title)} (${u.moduleCount} module${u.moduleCount > 1 ? 's' : ''})</td>
              <td class="amt"></td>
            </tr>
            ${u.items
              .map(
                (it) => `
                <tr>
                  <td></td>
                  <td>${escapeHtml(it.code)} ${escapeHtml(it.label)}</td>
                  <td class="amt">${formatInrInteger(it.amount)}</td>
                </tr>`
              )
              .join('')}
            <tr class="subtotal-row">
              <td></td>
              <td></td>
              <td class="amt bold">${formatInrInteger(u.subtotal)}</td>
            </tr>
          </tbody>
        </table>`
      )
      .join('');

    const clientLine = escapeHtml(
      `${clientNameInput || 'Valued Client'}${clientLocationInput ? ` (${clientLocationInput.toUpperCase()})` : ''}`
    );
    const safeColumnHeader = escapeHtml(columnHeaderInput || generatedMainSheet.columnHeader);
    const safeQuoteDate = escapeHtml(quoteDateInput || todayFormatted);
    const safeIntroText = escapeHtml(introText);

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<title>Kitchen Quotation - ${clientLine}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: Georgia, "Times New Roman", serif; color: #111827; margin: 0; padding: 0; font-size: 12px; }
  .sketch { width: 100%; max-height: 185px; margin-bottom: 10px; }
  .sketch svg { width: 100%; height: 175px; }
  .letterhead { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1.5px solid #111827; padding-bottom: 6px; margin-bottom: 10px; }
  .vendor-name { font-weight: bold; font-size: 14px; letter-spacing: 0.4px; }
  .vendor-meta { font-size: 11px; color: #334155; line-height: 1.35; }
  .date-block { font-size: 12px; font-weight: bold; text-align: right; }
  .to-block { margin-bottom: 6px; line-height: 1.4; }
  .intro { font-size: 12px; margin-bottom: 6px; }
  table.qtable { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
  table.qtable th, table.qtable td { border: 1px solid #111827; padding: 4px 8px; vertical-align: middle; }
  table.qtable th { font-weight: bold; text-align: center; background: #f8fafc; font-size: 12px; }
  td.sr { width: 46px; text-align: center; font-weight: bold; }
  td.amt { width: 135px; text-align: right; font-variant-numeric: tabular-nums; }
  td.right { text-align: right; }
  .bold { font-weight: bold; }
  .subtotal-row td { background: #f8fafc; }
  .spacer { height: 10px; }
  .notes-box { border: 1px solid #111827; padding: 6px 8px; font-size: 11px; line-height: 1.45; margin-top: -11px; }
  .page-break { page-break-before: always; padding-top: 6px; }
  .unit-head td { background: #f1f5f9; }
</style>
</head>
<body>
  <div class="sketch">${lineArtSvg}</div>
  <div class="letterhead">
    <div>
      <div class="vendor-name">${escapeHtml(vendorInfo.name)}</div>
      <div class="vendor-meta">
        ${vendorInfo.addressLine1 ? `${escapeHtml(vendorInfo.addressLine1)}<br/>` : ''}
        ${vendorInfo.addressLine2 ? `${escapeHtml(vendorInfo.addressLine2)}<br/>` : ''}
        ${vendorInfo.phone ? `Phone no. ${escapeHtml(vendorInfo.phone)}` : ''}
      </div>
    </div>
    <div class="date-block">Date : ${safeQuoteDate}</div>
  </div>
  <div class="to-block">
    <div>To,</div>
    <div class="bold">${clientLine}</div>
  </div>
  <div class="intro">${safeIntroText}</div>
  <table class="qtable">
    <thead>
      <tr>
        <th style="width:46px">SR.No.</th>
        <th>PARTICULARS</th>
        <th style="width:135px">${safeColumnHeader}</th>
      </tr>
    </thead>
    <tbody>
      ${basketRowsHtml}
      <tr class="subtotal-row">
        <td></td>
        <td class="right bold">${generatedMainSheet.isStainlessSteel ? 'TOTAL AMOUNT' : 'AMOUNT'}</td>
        <td class="amt bold">${formatInrInteger(effectiveMainTotal)}</td>
      </tr>
    </tbody>
  </table>
  <div class="notes-box">
    <strong>NOTE-</strong>
    ${editableNotes.map((n) => `<div>${escapeHtml(n)}</div>`).join('')}
  </div>

  <div class="page-break">
    <div class="to-block">
      <div style="display:flex;justify-content:space-between;">
        <span class="bold">${clientLine}</span>
        <span>Date: ${safeQuoteDate}</span>
      </div>
      <div class="intro" style="margin-top:4px;">Unit-by-Unit Kitchen Cabinet Breakdown (${safeColumnHeader} / ${generatedUnitBreakdown.shutterFinish === 'ACRYLIC_GLASS' ? 'Acrylic' : 'Laminate'}):</div>
    </div>
    ${unitBlocksHtml}
    <table class="qtable">
      <tbody>
        <tr class="subtotal-row">
          <td class="bold">COMBINED UNIT BREAKDOWN TOTAL</td>
          <td class="amt bold">${formatInrInteger(unitTotals.grandTotal)}</td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;

    const doc = printIframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        printIframe.contentWindow?.focus();
        printIframe.contentWindow?.print();
        setTimeout(() => {
          if (printIframe.parentNode) printIframe.parentNode.removeChild(printIframe);
        }, 1500);
      }, 250);
    }
  };

  const handleSaveOfficialSnapshot = async () => {
    if (!designId) return;
    try {
      setSavingSnapshot(true);
      setError('');
      const summaryNote = `Tier: ${columnHeaderInput || generatedMainSheet.columnHeader} | Shutter: ${generatedMainSheet.shutterFinish} | Sheet Total: INR ${formatInrInteger(effectiveMainTotal)} | ${editableNotes.join(' | ')}`;
      const created = await quotationService.createQuotation(designId, {
        clientName: clientNameInput || project?.clientName || 'Valued Client',
        notes: summaryNote,
        issueImmediately: false
      });
      await loadQuotations();
      if (created?.id) {
        setSelectedQuote(created);
      }
      setSnapshotNotice(`Saved snapshot ${created?.quotationNumber || ''} to Saved PDF Records.`);
    } catch (err) {
      console.error('Failed to snapshot quotation:', err);
      setError(err.response?.data?.message || 'Could not save quotation snapshot.');
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleDownloadPdf = async (quote, e) => {
    if (e) e.stopPropagation();
    try {
      setDownloadingId(quote.id);
      await quotationService.downloadPdf(quote.id, quote.quotationNumber);
    } catch (err) {
      console.error('Failed to download PDF:', err);
      alert('Could not download quotation PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleStatusChange = async (quoteId, newStatus) => {
    try {
      setUpdatingId(quoteId);
      const updated = await quotationService.updateStatus(quoteId, newStatus);
      setSelectedQuote(updated);
      setQuotations((prev) =>
        prev.map((q) => (q.id === quoteId ? { ...q, status: updated.status, issuedAt: updated.issuedAt } : q))
      );
    } catch (err) {
      console.error('Failed to update status:', err);
      alert(err.response?.data?.message || 'Could not update quotation status.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isOpen) return null;

  const formatCurrency = (val) => {
    const num = Number(val || 0);
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(num);
  };

  const formatDate = (isoStr) => {
    if (!isoStr) return 'N/A';
    return new Date(isoStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ISSUED':
        return (
          <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800">
            <CheckCircle className="w-3 h-3" />
            <span>ISSUED</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-950/60 text-red-400 border border-red-800">
            <Ban className="w-3 h-3" />
            <span>CANCELLED</span>
          </span>
        );
      default:
        return (
          <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-950/60 text-amber-400 border border-amber-800">
            <Clock className="w-3 h-3" />
            <span>DRAFT</span>
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-6xl my-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-brand-600/10 border border-brand-500/20 text-brand-400 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-100 flex items-center space-x-2">
                <span>Kitchen Quotation Structure</span>
                <span className="text-xs bg-slate-800 text-brand-400 font-mono px-2 py-0.5 rounded border border-slate-700">
                  {columnHeaderInput || generatedMainSheet.columnHeader}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Modular hardware &amp; shutter quotation sheets, unit-by-unit breakdown, and saved PDF records
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Structure / History Tab Switcher */}
            <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('MAIN_SHEET')}
                className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg font-medium transition ${
                  activeTab === 'MAIN_SHEET'
                    ? 'bg-brand-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Quotation Sheet</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('UNIT_BREAKDOWN')}
                className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg font-medium transition ${
                  activeTab === 'UNIT_BREAKDOWN'
                    ? 'bg-brand-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Unit Breakdown ({unitTotals.units.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('SAVED_RECORDS')}
                className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg font-medium transition ${
                  activeTab === 'SAVED_RECORDS'
                    ? 'bg-brand-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Saved Records ({quotations.length})</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Configuration Bar for Quotation Structure Tabs */}
        {activeTab !== 'SAVED_RECORDS' && (
          <div className="px-6 py-3 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Brand / Hardware Tier */}
              <div className="flex items-center space-x-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                {Object.values(QUOTATION_TIERS).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTierId(t.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                      tierId === t.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                    title={t.subtitle}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Shutter Finish */}
              <select
                value={shutterFinish}
                onChange={(e) => setShutterFinish(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 outline-none focus:border-brand-500"
                title="Shutter Material"
              >
                <option value="AUTO">Shutter: Auto from Design</option>
                <option value="LAMINATE">Laminate Shutter</option>
                <option value="ACRYLIC_GLASS">Acrylic Glass Shutter</option>
              </select>

              {/* Vendor Letterhead */}
              <select
                value={vendorPresetId}
                onChange={(e) => handleSelectVendorPreset(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 outline-none focus:border-brand-500"
                title="Quotation Header"
              >
                {VENDOR_PRESETS.map((v) => (
                  <option key={v.id} value={v.id}>
                    Header: {v.name}
                  </option>
                ))}
              </select>

              {/* Client & Location */}
              <input
                type="text"
                value={clientNameInput}
                onChange={(e) => setClientNameInput(e.target.value)}
                placeholder="Client Name"
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 w-36 outline-none focus:border-brand-500"
              />
              <input
                type="text"
                value={clientLocationInput}
                onChange={(e) => setClientLocationInput(e.target.value)}
                placeholder="City / Area"
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 w-28 outline-none focus:border-brand-500"
              />

              {activeTab === 'MAIN_SHEET' && (
                <>
                  <label className="flex items-center space-x-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCornerUnit}
                      onChange={(e) => setIncludeCornerUnit(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-brand-500"
                    />
                    <span>Corner Unit</span>
                  </label>
                  <label className="flex items-center space-x-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePullout}
                      onChange={(e) => setIncludePullout(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-brand-500"
                    />
                    <span>Pullout</span>
                  </label>
                </>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleResetFromDesign}
                className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition ${
                  hasCustomEdits
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                }`}
                title="Reset all edited rows, units, and text back to design-calculated defaults"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              {designId && (
                <button
                  type="button"
                  onClick={handleSaveOfficialSnapshot}
                  disabled={savingSnapshot}
                  className="flex items-center space-x-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition"
                  title="Persist a formal quotation snapshot to your project database"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>{savingSnapshot ? 'Saving...' : 'Save Official Quote'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handlePrintStructuredSheet}
                className="flex items-center space-x-1.5 bg-sky-600 hover:bg-sky-500 text-white px-3.5 py-1.5 rounded-lg text-[11px] font-semibold shadow transition"
                title="Print or Save structured quotation sheet (both Main & Unit Breakdown pages) as PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF Sheet</span>
              </button>
            </div>
          </div>
        )}

        {(snapshotNotice || error) && (
          <div
            className={`px-6 py-2 text-xs font-medium border-b flex items-center justify-between ${
              error
                ? 'bg-red-950/60 border-red-800 text-red-200'
                : 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
            }`}
          >
            <span>{error || snapshotNotice}</span>
            <button
              type="button"
              onClick={() => {
                setError('');
                setSnapshotNotice('');
              }}
              className="text-[11px] underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: STRUCTURED MAIN QUOTATION SHEET (FULLY EDITABLE) */}
        {activeTab === 'MAIN_SHEET' && (
          <div className="flex-1 overflow-y-auto p-6 bg-slate-950/60">
            <div className="max-w-3xl mx-auto bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-300 p-6 sm:p-8 font-serif">
              {/* Top 3D Perspective CAD Sketch */}
              <div
                className="w-full mb-3 border border-slate-200 rounded bg-white overflow-hidden"
                dangerouslySetInnerHTML={{ __html: lineArtSvg }}
              />

              {/* Editable Studio Letterhead */}
              <div className="flex flex-wrap justify-between items-end border-b-2 border-slate-900 pb-2 mb-3 gap-3">
                <div className="flex-1 min-w-[220px] space-y-0.5">
                  <input
                    type="text"
                    value={vendorInfo.name}
                    onChange={(e) => {
                      setHasCustomEdits(true);
                      setVendorInfo((prev) => ({ ...prev, name: e.target.value }));
                    }}
                    placeholder="Studio / Company Name"
                    aria-label="Studio Name"
                    className="w-full text-base font-bold tracking-wide text-slate-900 bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 -ml-1 rounded"
                  />
                  <input
                    type="text"
                    value={vendorInfo.addressLine1}
                    onChange={(e) => {
                      setHasCustomEdits(true);
                      setVendorInfo((prev) => ({ ...prev, addressLine1: e.target.value }));
                    }}
                    placeholder="Address line 1"
                    aria-label="Studio Address Line 1"
                    className="w-full text-[11px] text-slate-700 bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 -ml-1 rounded"
                  />
                  <input
                    type="text"
                    value={vendorInfo.addressLine2}
                    onChange={(e) => {
                      setHasCustomEdits(true);
                      setVendorInfo((prev) => ({ ...prev, addressLine2: e.target.value }));
                    }}
                    placeholder="Address line 2 (city, pincode)"
                    aria-label="Studio Address Line 2"
                    className="w-full text-[11px] text-slate-700 bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 -ml-1 rounded"
                  />
                  <div className="flex items-center text-[11px] text-slate-700">
                    <span className="mr-1 text-slate-500">Phone:</span>
                    <input
                      type="text"
                      value={vendorInfo.phone}
                      onChange={(e) => {
                        setHasCustomEdits(true);
                        setVendorInfo((prev) => ({ ...prev, phone: e.target.value }));
                      }}
                      placeholder="Add phone number"
                      aria-label="Studio Phone Number"
                      className="flex-1 bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 rounded"
                    />
                  </div>
                </div>
                <div className="flex items-center text-xs font-semibold text-slate-900">
                  <span className="mr-1">Date :</span>
                  <input
                    type="text"
                    value={quoteDateInput}
                    onChange={(e) => {
                      setHasCustomEdits(true);
                      setQuoteDateInput(e.target.value);
                    }}
                    aria-label="Quotation Date"
                    className="w-24 text-right bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 rounded font-semibold"
                  />
                </div>
              </div>

              {/* Client Greeting */}
              <div className="mb-2 text-xs leading-relaxed">
                <div>To,</div>
                <div className="font-bold uppercase">
                  {clientNameInput || 'VALUED CLIENT'}
                  {clientLocationInput ? ` (${clientLocationInput.toUpperCase()})` : ''}
                </div>
                <input
                  type="text"
                  value={introText}
                  onChange={(e) => {
                    setHasCustomEdits(true);
                    setIntroText(e.target.value);
                  }}
                  aria-label="Quotation Introduction Line"
                  className="w-full mt-1 text-slate-800 bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 -ml-1 rounded"
                />
              </div>

              {/* Editable Quotation Table (SR.No. | PARTICULARS | <TIER>) */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-900 text-xs">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-900 px-1.5 py-1.5 text-center w-14">SR.No.</th>
                      <th className="border border-slate-900 px-3 py-1.5 text-center">PARTICULARS</th>
                      <th className="border border-slate-900 px-2 py-1 text-center w-36">
                        <input
                          type="text"
                          value={columnHeaderInput}
                          onChange={(e) => {
                            setHasCustomEdits(true);
                            setColumnHeaderInput(e.target.value);
                          }}
                          aria-label="Quotation Tier Column Header"
                          className="w-full text-center font-bold bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 rounded"
                        />
                      </th>
                      <th className="border border-slate-900 px-1 py-1.5 text-center w-8 font-sans text-[10px] text-slate-500">
                        ×
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {editableRows.map((row, idx) => {
                      const isFirstFitting =
                        generatedMainSheet.isStainlessSteel &&
                        row.section === 'FITTING' &&
                        editableRows[idx - 1]?.section === 'BASKET';
                      return (
                        <React.Fragment key={row._uid || idx}>
                          {isFirstFitting && (
                            <>
                              <tr className="bg-slate-100 font-bold">
                                <td className="border border-slate-900 px-2 py-1.5" />
                                <td className="border border-slate-900 px-3 py-1.5 text-right">
                                  Total basket fitting
                                </td>
                                <td className="border border-slate-900 px-3 py-1.5 text-right font-mono">
                                  {formatInrInteger(effectiveBasketTotal)}
                                </td>
                                <td className="border border-slate-900" />
                              </tr>
                              <tr>
                                <td colSpan={4} className="border border-slate-900 h-2 bg-white" />
                              </tr>
                            </>
                          )}
                          <tr className="group hover:bg-amber-50/40">
                            <td className="border border-slate-900 px-1 py-0.5 text-center">
                              <input
                                type="text"
                                value={row.srNo || ''}
                                onChange={(e) => handleUpdateMainRow(idx, 'srNo', e.target.value)}
                                aria-label={`Serial number row ${idx + 1}`}
                                className="w-full text-center font-bold bg-transparent focus:bg-amber-50 focus:outline-none px-0.5 rounded"
                              />
                            </td>
                            <td
                              className={`border border-slate-900 px-2 py-0.5 ${
                                row.isHeader ? 'font-bold bg-slate-50' : ''
                              }`}
                            >
                              <div className="flex items-center gap-1">
                                {(row.subLabel || generatedMainSheet.isStainlessSteel) && !row.isHeader && (
                                  <input
                                    type="text"
                                    value={row.subLabel || ''}
                                    onChange={(e) => handleUpdateMainRow(idx, 'subLabel', e.target.value)}
                                    placeholder="a)"
                                    aria-label={`Sub-label row ${idx + 1}`}
                                    className="w-7 font-bold bg-transparent focus:bg-amber-50 focus:outline-none rounded text-center"
                                  />
                                )}
                                <input
                                  type="text"
                                  value={row.particular || ''}
                                  onChange={(e) => handleUpdateMainRow(idx, 'particular', e.target.value)}
                                  aria-label={`Particulars row ${idx + 1}`}
                                  className={`flex-1 bg-transparent focus:bg-amber-50 focus:outline-none px-1 rounded ${
                                    row.isHeader ? 'font-bold' : ''
                                  }`}
                                />
                              </div>
                            </td>
                            <td className="border border-slate-900 px-1.5 py-0.5 text-right font-mono">
                              {row.isHeader || row.amount === null ? (
                                <span className="text-slate-300 text-[10px]">—</span>
                              ) : (
                                <input
                                  type="text"
                                  value={row.amount}
                                  onChange={(e) => handleUpdateMainRow(idx, 'amount', e.target.value)}
                                  aria-label={`Amount for ${row.particular}`}
                                  className="w-full text-right bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 rounded font-mono text-slate-900"
                                />
                              )}
                            </td>
                            <td className="border border-slate-900 px-1 py-0.5 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteMainRow(idx)}
                                title="Remove row"
                                aria-label={`Delete row ${row.particular}`}
                                className="p-0.5 text-slate-400 hover:text-red-600 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })}
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-slate-900 px-2 py-1.5" />
                      <td className="border border-slate-900 px-3 py-1.5 text-right">
                        {generatedMainSheet.isStainlessSteel ? 'TOTAL AMOUNT' : 'AMOUNT'}
                      </td>
                      <td className="border border-slate-900 px-3 py-1.5 text-right font-mono text-sm">
                        {formatInrInteger(effectiveMainTotal)}
                      </td>
                      <td className="border border-slate-900" />
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Add Row Controls */}
              <div className="flex flex-wrap items-center gap-2 py-2 border-x border-slate-900 px-2 bg-slate-50 font-sans">
                {generatedMainSheet.isStainlessSteel ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAddMainRow('BASKET')}
                      className="flex items-center space-x-1 px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 rounded text-[11px] font-medium transition"
                    >
                      <Plus className="w-3 h-3 text-emerald-600" />
                      <span>Add Basket Row</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddMainRow('FITTING')}
                      className="flex items-center space-x-1 px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 rounded text-[11px] font-medium transition"
                    >
                      <Plus className="w-3 h-3 text-sky-600" />
                      <span>Add Fitting Row</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAddMainRow(null)}
                    className="flex items-center space-x-1 px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 rounded text-[11px] font-medium transition"
                  >
                    <Plus className="w-3 h-3 text-emerald-600" />
                    <span>Add Line Item</span>
                  </button>
                )}
              </div>

              {/* Editable NOTE Footer */}
              <div className="border border-slate-900 p-2.5 text-[11px] leading-relaxed bg-slate-50 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold">NOTE-</span>
                  <button
                    type="button"
                    onClick={handleAddNote}
                    className="font-sans text-[10px] text-sky-700 hover:text-sky-900 font-semibold flex items-center space-x-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Note</span>
                  </button>
                </div>
                {editableNotes.map((line, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={line}
                      onChange={(e) => handleUpdateNote(i, e.target.value)}
                      aria-label={`Quotation note ${i + 1}`}
                      className="flex-1 bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 py-0.5 rounded border border-transparent focus:border-amber-300"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(i)}
                      title="Remove note"
                      className="text-slate-400 hover:text-red-600 p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 mt-2 font-sans">
                Click any header text, item description, serial number, amount, or note to edit directly. Totals recalculate automatically.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: PAGE 2 UNIT-BY-UNIT CABINET BREAKDOWN (FULLY EDITABLE) */}
        {activeTab === 'UNIT_BREAKDOWN' && (
          <div className="flex-1 overflow-y-auto p-6 bg-slate-950/60">
            <div className="max-w-3xl mx-auto bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-300 p-6 sm:p-8 font-serif space-y-4">
              <div className="flex items-center justify-between border-b border-slate-900 pb-2 text-xs">
                <div>
                  <div className="font-bold uppercase">
                    {clientNameInput || 'VALUED CLIENT'}
                    {clientLocationInput ? ` (${clientLocationInput.toUpperCase()})` : ''}
                  </div>
                  <div className="text-slate-700 mt-0.5">
                    Unit-by-Unit Kitchen Cabinet Quotation ({columnHeaderInput || generatedMainSheet.columnHeader} /{' '}
                    {generatedUnitBreakdown.shutterFinish === 'ACRYLIC_GLASS' ? 'Acrylic' : 'Laminate'})
                  </div>
                </div>
                <div className="font-semibold">Date: {quoteDateInput}</div>
              </div>

              {unitTotals.units.map((unit, uIdx) => (
                <table key={unit._uid || uIdx} className="w-full border-collapse border border-slate-900 text-xs">
                  <tbody>
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-slate-900 px-1 py-1 text-center w-14">
                        <input
                          type="text"
                          value={unit.srNo}
                          onChange={(e) => handleUpdateUnitField(uIdx, 'srNo', e.target.value)}
                          aria-label={`Unit serial ${uIdx + 1}`}
                          className="w-full text-center font-bold bg-transparent focus:bg-amber-50 focus:outline-none rounded"
                        />
                      </td>
                      <td className="border border-slate-900 px-2 py-1">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={unit.title}
                            onChange={(e) => handleUpdateUnitField(uIdx, 'title', e.target.value)}
                            aria-label={`Unit title ${uIdx + 1}`}
                            className="flex-1 font-bold bg-transparent focus:bg-amber-50 focus:outline-none px-1 rounded uppercase"
                          />
                          <label className="flex items-center gap-1 font-sans text-[10px] font-normal text-slate-600">
                            <span>Modules:</span>
                            <input
                              type="number"
                              min={1}
                              value={unit.moduleCount}
                              onChange={(e) => handleUpdateUnitField(uIdx, 'moduleCount', e.target.value)}
                              className="w-11 px-1 py-0.5 border border-slate-300 rounded bg-white text-center text-slate-800"
                            />
                          </label>
                        </div>
                      </td>
                      <td className="border border-slate-900 px-2 py-1 w-36 text-right font-sans">
                        <button
                          type="button"
                          onClick={() => handleAddUnitSubItem(uIdx)}
                          className="text-[10px] text-emerald-700 hover:text-emerald-900 font-semibold inline-flex items-center gap-0.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Item</span>
                        </button>
                      </td>
                      <td className="border border-slate-900 px-1 py-1 text-center w-8">
                        <button
                          type="button"
                          onClick={() => handleDeleteUnitBlock(uIdx)}
                          title="Remove unit block"
                          aria-label={`Delete unit ${unit.title}`}
                          className="text-slate-400 hover:text-red-600 p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                    {unit.items.map((it, itemIdx) => (
                      <tr key={it._uid || itemIdx} className="hover:bg-amber-50/40">
                        <td className="border border-slate-900 px-2 py-0.5" />
                        <td className="border border-slate-900 px-2 py-0.5">
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={it.code}
                              onChange={(e) => handleUpdateUnitSubItem(uIdx, itemIdx, 'code', e.target.value)}
                              aria-label={`Sub-item code ${uIdx + 1}-${itemIdx + 1}`}
                              className="w-8 bg-transparent focus:bg-amber-50 focus:outline-none text-center rounded"
                            />
                            <input
                              type="text"
                              value={it.label}
                              onChange={(e) => handleUpdateUnitSubItem(uIdx, itemIdx, 'label', e.target.value)}
                              aria-label={`Sub-item label ${uIdx + 1}-${itemIdx + 1}`}
                              className="flex-1 bg-transparent focus:bg-amber-50 focus:outline-none px-1 rounded"
                            />
                          </div>
                        </td>
                        <td className="border border-slate-900 px-2 py-0.5 text-right font-mono">
                          <input
                            type="text"
                            value={it.amount}
                            onChange={(e) => handleUpdateUnitSubItem(uIdx, itemIdx, 'amount', e.target.value)}
                            aria-label={`Amount for ${it.label}`}
                            className="w-full text-right bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 rounded font-mono text-slate-900"
                          />
                        </td>
                        <td className="border border-slate-900 px-1 py-0.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteUnitSubItem(uIdx, itemIdx)}
                            title="Remove sub-item"
                            className="text-slate-400 hover:text-red-600 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold">
                      <td className="border border-slate-900 px-2 py-1" />
                      <td className="border border-slate-900 px-3 py-1 text-right text-slate-600 text-[11px]">
                        Unit Subtotal
                      </td>
                      <td className="border border-slate-900 px-3 py-1 text-right font-mono">
                        {formatInrInteger(unit.subtotal)}
                      </td>
                      <td className="border border-slate-900" />
                    </tr>
                  </tbody>
                </table>
              ))}

              <div className="font-sans">
                <button
                  type="button"
                  onClick={handleAddUnitBlock}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-lg text-xs font-semibold transition"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Add Unit Block (e.g., Kitchen Loft, Refrigerator Unit, Service Counter)</span>
                </button>
              </div>

              <table className="w-full border-collapse border border-slate-900 text-xs">
                <tbody>
                  <tr className="bg-slate-100 font-bold">
                    <td className="border border-slate-900 px-3 py-2">
                      COMBINED UNIT BREAKDOWN TOTAL
                    </td>
                    <td className="border border-slate-900 px-3 py-2 text-right font-mono text-sm w-36">
                      {formatInrInteger(unitTotals.grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: SAVED OFFICIAL DATABASE QUOTATIONS */}
        {activeTab === 'SAVED_RECORDS' && (
          <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
            {/* Left Column: Quotations History List */}
            <div className="w-full md:w-80 border-r border-slate-800 bg-slate-950/40 overflow-y-auto p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-400 tracking-wider pb-2 border-b border-slate-800/80">
                <span>Historical Quotes</span>
                <button
                  onClick={loadQuotations}
                  disabled={loading}
                  className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 transition"
                  title="Refresh list"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {loading && quotations.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500">Loading quotations...</div>
              )}

              {!loading && quotations.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500 space-y-2">
                  <p>No saved database quotes yet.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('MAIN_SHEET')}
                    className="text-brand-400 hover:underline font-medium"
                  >
                    Open Quotation Sheet &amp; Save Official Quote →
                  </button>
                </div>
              )}

              {quotations.map((q) => {
                const isSelected = selectedQuote?.id === q.id;
                return (
                  <div
                    key={q.id}
                    onClick={() => loadQuoteDetails(q.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition text-left space-y-2 ${
                      isSelected
                        ? 'bg-slate-850 border-brand-500/50 shadow-md ring-1 ring-brand-500/20'
                        : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-850/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-slate-200">{q.quotationNumber}</span>
                      {getStatusBadge(q.status)}
                    </div>

                    <div className="flex justify-between items-baseline">
                      <span className="text-[11px] text-slate-400">{formatDate(q.createdAt)}</span>
                      <span className="text-xs font-mono font-bold text-brand-300">
                        {formatCurrency(q.finalTotal)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[11px]">
                      <span className="text-slate-400 truncate max-w-[140px]">{q.clientName || 'Standard Client'}</span>
                      <button
                        onClick={(e) => handleDownloadPdf(q, e)}
                        disabled={downloadingId === q.id}
                        className="p-1 hover:bg-slate-800 text-sky-400 hover:text-sky-300 rounded transition flex items-center space-x-1"
                        title="Download PDF"
                      >
                        <Download className={`w-3.5 h-3.5 ${downloadingId === q.id ? 'animate-bounce' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Column: Selected Quotation Details & Inspection */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {selectedQuote ? (
                <>
                  {/* Quotation Header & Actions */}
                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <div className="flex items-center space-x-3">
                        <h3 className="text-base font-bold font-mono text-slate-100">{selectedQuote.quotationNumber}</h3>
                        {getStatusBadge(selectedQuote.status)}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Project: <span className="text-slate-200">{selectedQuote.projectName}</span> • Design Version:{' '}
                        <span className="text-slate-200">v{selectedQuote.version}</span> • Date:{' '}
                        <span className="text-slate-200">{formatDate(selectedQuote.createdAt)}</span>
                      </p>
                    </div>

                    {/* Top Action Buttons */}
                    <div className="flex items-center space-x-2">
                      {selectedQuote.status === 'DRAFT' && (
                        <button
                          onClick={() => handleStatusChange(selectedQuote.id, 'ISSUED')}
                          disabled={updatingId === selectedQuote.id}
                          className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Issue to Client</span>
                        </button>
                      )}

                      {selectedQuote.status !== 'CANCELLED' && (
                        <button
                          onClick={() => handleStatusChange(selectedQuote.id, 'CANCELLED')}
                          disabled={updatingId === selectedQuote.id}
                          className="flex items-center space-x-1.5 bg-slate-800 hover:bg-red-950 text-slate-300 hover:text-red-300 border border-slate-700 hover:border-red-800 px-3 py-1.5 rounded-lg text-xs font-medium transition"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Cancel Quote</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleDownloadPdf(selectedQuote)}
                        disabled={downloadingId === selectedQuote.id}
                        className="flex items-center space-x-1.5 bg-sky-600 hover:bg-sky-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition"
                      >
                        <Download className={`w-3.5 h-3.5 ${downloadingId === selectedQuote.id ? 'animate-bounce' : ''}`} />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  </div>

                  {/* Client & Material Snapshot Card */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-4 text-xs space-y-1.5">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block mb-1">
                        Client &amp; Site Information
                      </span>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Client Name:</span>
                        <span className="text-slate-200 font-medium">{selectedQuote.clientName || 'N/A'}</span>
                      </div>
                      {selectedQuote.clientEmail && (
                        <div className="flex justify-between">
                          <span className="text-slate-400">Email:</span>
                          <span className="text-slate-200">{selectedQuote.clientEmail}</span>
                        </div>
                      )}
                      {selectedQuote.clientPhone && (
                        <div className="flex justify-between">
                          <span className="text-slate-400">Phone:</span>
                          <span className="text-slate-200">{selectedQuote.clientPhone}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-slate-400">Valid Until:</span>
                        <span className="text-slate-200">{formatDate(selectedQuote.validUntil)}</span>
                      </div>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-4 text-xs space-y-1.5">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block mb-1">
                        Snapshotted Material Specs
                      </span>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Carcass Core:</span>
                        <span className="text-slate-200 font-medium truncate max-w-[200px]" title={selectedQuote.carcassMaterialSnapshot}>
                          {selectedQuote.carcassMaterialSnapshot}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Shutter Finish:</span>
                        <span className="text-slate-200 font-medium truncate max-w-[200px]" title={selectedQuote.shutterMaterialSnapshot}>
                          {selectedQuote.shutterMaterialSnapshot}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Countertop:</span>
                        <span className="text-slate-200 font-medium truncate max-w-[200px]" title={selectedQuote.countertopMaterialSnapshot}>
                          {selectedQuote.countertopMaterialSnapshot}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Snapshotted Items Table */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Snapshotted Bill of Charges ({selectedQuote.items?.length || 0} line items)
                    </h4>
                    <div className="overflow-x-auto border border-slate-800 rounded-xl">
                      <table className="w-full text-left text-xs text-slate-300">
                        <thead className="bg-slate-800/70 text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-2.5 px-3 font-medium">Item Description</th>
                            <th className="py-2.5 px-3 font-medium">Category</th>
                            <th className="py-2.5 px-3 font-medium text-right">Quantity</th>
                            <th className="py-2.5 px-3 font-medium text-right">Unit Price</th>
                            <th className="py-2.5 px-3 font-medium text-right">Total Price</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 bg-slate-900/40">
                          {selectedQuote.items?.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-800/40 transition">
                              <td className="py-2.5 px-3 font-medium text-slate-200">
                                <div>{item.itemDescription}</div>
                                {item.calculationNotes && (
                                  <div className="text-[10px] text-slate-400">{item.calculationNotes}</div>
                                )}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-slate-300 border border-slate-700">
                                  {item.category}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono">
                                {Number(item.quantity).toFixed(2)} {item.unit}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono">{formatCurrency(item.unitPrice)}</td>
                              <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-100">
                                {formatCurrency(item.totalPrice)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Financial Summary Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-400">
                        <span>Materials Subtotal:</span>
                        <span className="font-mono text-slate-200">{formatCurrency(selectedQuote.materialSubtotal)}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Wastage Allowance ({selectedQuote.wastagePercentage}%):</span>
                        <span className="font-mono text-slate-200">{formatCurrency(selectedQuote.wastageAmount)}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Carpentry Labour ({selectedQuote.laborPercentage}%):</span>
                        <span className="font-mono text-slate-200">{formatCurrency(selectedQuote.laborAmount)}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Site Installation ({selectedQuote.installationPercentage}%):</span>
                        <span className="font-mono text-slate-200">{formatCurrency(selectedQuote.installationAmount)}</span>
                      </div>
                      <div className="h-px bg-slate-800 my-1" />
                      <div className="flex justify-between text-slate-300 font-medium">
                        <span>Gross Subtotal:</span>
                        <span className="font-mono">{formatCurrency(selectedQuote.grossSubtotal)}</span>
                      </div>
                      {Number(selectedQuote.discountAmount || 0) > 0 && (
                        <div className="flex justify-between text-emerald-400">
                          <span>Discount ({selectedQuote.discountPercentage}%):</span>
                          <span className="font-mono">- {formatCurrency(selectedQuote.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-400">
                        <span>Net Taxable Amount:</span>
                        <span className="font-mono text-slate-200">{formatCurrency(selectedQuote.netTaxableAmount)}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>GST Tax ({selectedQuote.taxPercentage}%):</span>
                        <span className="font-mono text-slate-200">{formatCurrency(selectedQuote.taxAmount)}</span>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-brand-950/40 via-slate-900 to-slate-900 border border-brand-800/40 rounded-xl p-5 flex flex-col justify-between">
                      <div>
                        <span className="text-xs uppercase tracking-wider text-brand-400 font-semibold">
                          Final Quoted Amount
                        </span>
                        <div className="text-3xl font-extrabold text-brand-300 mt-2 font-mono">
                          {formatCurrency(selectedQuote.finalTotal)}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Locked and legally binding for {formatDate(selectedQuote.validUntil)}. Historical rates are frozen in this document.
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">PDF Document Ready</span>
                        <button
                          onClick={() => handleDownloadPdf(selectedQuote)}
                          className="text-sky-400 hover:text-sky-300 flex items-center space-x-1 font-medium transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download Signed PDF</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center p-8 text-slate-500 text-xs">
                  Select a quotation from the list to view historical item details and download PDF.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>
            {activeTab === 'MAIN_SHEET'
              ? `${columnHeaderInput || generatedMainSheet.columnHeader} Quotation • ${editableRows.length} line items • Total ₹${formatInrInteger(effectiveMainTotal)}`
              : activeTab === 'UNIT_BREAKDOWN'
                ? `${unitTotals.units.length} Unit Groups • Total ₹${formatInrInteger(unitTotals.grandTotal)}`
                : `${quotations.length} Saved Database Record(s)`}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
