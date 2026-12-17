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
  Table2
} from 'lucide-react';
import { quotationService } from '../../services/quotationService';
import {
  QUOTATION_TIERS,
  VENDOR_PRESETS,
  buildMainQuotationSheet,
  buildUnitBreakdownSheet,
  buildKitchenLineArtSvg,
  formatInrInteger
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

  // Structured Quotation Options (derived from reference modular kitchen quotations)
  const [tierId, setTierId] = useState('ONYX');
  const [shutterFinish, setShutterFinish] = useState('AUTO'); // 'AUTO' | 'LAMINATE' | 'ACRYLIC_GLASS'
  const [vendorPresetId, setVendorPresetId] = useState('KITCHENCRAFT');
  const [clientNameInput, setClientNameInput] = useState('');
  const [clientLocationInput, setClientLocationInput] = useState('');
  const [includeCornerUnit, setIncludeCornerUnit] = useState(true);
  const [includePullout, setIncludePullout] = useState(true);
  const [customRowOverrides, setCustomRowOverrides] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setClientNameInput((prev) => prev || project?.clientName || project?.name || 'Valued Client');
    setSnapshotNotice('');
    if (projectId) {
      loadQuotations();
    }
  }, [isOpen, projectId]);

  // Reset manual cell overrides when tier/finish toggles change
  useEffect(() => {
    setCustomRowOverrides({});
  }, [tierId, shutterFinish, includeCornerUnit, includePullout, design?.id]);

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

  const vendorPreset = useMemo(
    () => VENDOR_PRESETS.find((v) => v.id === vendorPresetId) || VENDOR_PRESETS[0],
    [vendorPresetId]
  );

  const mainSheet = useMemo(
    () =>
      buildMainQuotationSheet(design, {
        tierId,
        shutterFinish,
        includeCornerUnit,
        includePullout
      }),
    [design, tierId, shutterFinish, includeCornerUnit, includePullout]
  );

  const unitBreakdown = useMemo(
    () =>
      buildUnitBreakdownSheet(design, {
        tierId,
        shutterFinish
      }),
    [design, tierId, shutterFinish]
  );

  const lineArtSvg = useMemo(() => buildKitchenLineArtSvg(design), [design]);

  // Apply optional inline row overrides for total computation
  const effectiveMainRows = useMemo(() => {
    return mainSheet.rows.map((row, idx) => {
      if (row.amount === null || row.isHeader) return row;
      const override = customRowOverrides[idx];
      return override !== undefined ? { ...row, amount: Number(override) || 0 } : row;
    });
  }, [mainSheet.rows, customRowOverrides]);

  const effectiveBasketTotal = useMemo(() => {
    if (!mainSheet.isStainlessSteel) return 0;
    return effectiveMainRows
      .filter((r) => r.section === 'BASKET' && r.amount !== null)
      .reduce((sum, r) => sum + r.amount, 0);
  }, [effectiveMainRows, mainSheet.isStainlessSteel]);

  const effectiveMainTotal = useMemo(
    () => effectiveMainRows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0),
    [effectiveMainRows]
  );

  const handleRowAmountChange = (idx, rawValue) => {
    const clean = rawValue.replace(/[^\d]/g, '');
    setCustomRowOverrides((prev) => ({
      ...prev,
      [idx]: clean === '' ? 0 : Number(clean)
    }));
  };

  const todayFormatted = useMemo(() => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }, []);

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

    const basketRowsHtml = mainSheet.isStainlessSteel
      ? `
        ${effectiveMainRows
          .filter((r) => r.section === 'BASKET')
          .map(
            (r) => `
            <tr>
              <td class="sr">${r.srNo || ''}</td>
              <td class="${r.isHeader ? 'bold' : ''}">${r.subLabel ? `<strong>${r.subLabel}</strong> ` : ''}${r.particular}</td>
              <td class="amt">${r.amount !== null ? formatInrInteger(r.amount) : ''}</td>
            </tr>`
          )
          .join('')}
        <tr class="subtotal-row">
          <td></td>
          <td class="right bold">Total basket fitting</td>
          <td class="amt bold">${formatInrInteger(effectiveBasketTotal)}</td>
        </tr>
        <tr><td colspan="3" class="spacer"></td></tr>
        ${effectiveMainRows
          .filter((r) => r.section === 'FITTING')
          .map(
            (r) => `
            <tr>
              <td class="sr"></td>
              <td>${r.subLabel ? `<strong>${r.subLabel}</strong> ` : ''}${r.particular}</td>
              <td class="amt">${formatInrInteger(r.amount)}</td>
            </tr>`
          )
          .join('')}
      `
      : effectiveMainRows
          .map(
            (r) => `
            <tr>
              <td class="sr">${r.srNo}</td>
              <td>${r.particular}</td>
              <td class="amt">${formatInrInteger(r.amount)}</td>
            </tr>`
          )
          .join('');

    const unitBlocksHtml = unitBreakdown.units
      .map(
        (u) => `
        <table class="qtable unit-table">
          <tbody>
            <tr class="unit-head">
              <td class="sr bold">${u.srNo}</td>
              <td class="bold">${u.title} (${u.moduleCount} module${u.moduleCount > 1 ? 's' : ''})</td>
              <td class="amt"></td>
            </tr>
            ${u.items
              .map(
                (it) => `
                <tr>
                  <td></td>
                  <td>${it.code} ${it.label}</td>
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
      <div class="vendor-name">${vendorPreset.name}</div>
      <div class="vendor-meta">
        ${vendorPreset.addressLine1 ? `${vendorPreset.addressLine1}<br/>` : ''}
        ${vendorPreset.addressLine2 ? `${vendorPreset.addressLine2}<br/>` : ''}
        ${vendorPreset.phone ? `Phone no. ${vendorPreset.phone}` : ''}
      </div>
    </div>
    <div class="date-block">Date : ${todayFormatted}</div>
  </div>
  <div class="to-block">
    <div>To,</div>
    <div class="bold">${clientLine}</div>
  </div>
  <div class="intro">Given below is our quotation of <strong>KITCHEN</strong> as per your specified sizes &amp; requirement.</div>
  <table class="qtable">
    <thead>
      <tr>
        <th style="width:46px">SR.No.</th>
        <th>PARTICULARS</th>
        <th style="width:135px">${mainSheet.columnHeader}</th>
      </tr>
    </thead>
    <tbody>
      ${basketRowsHtml}
      <tr class="subtotal-row">
        <td></td>
        <td class="right bold">${mainSheet.isStainlessSteel ? 'TOTAL AMOUNT' : 'AMOUNT'}</td>
        <td class="amt bold">${formatInrInteger(effectiveMainTotal)}</td>
      </tr>
    </tbody>
  </table>
  <div class="notes-box">
    <strong>NOTE-</strong>
    ${mainSheet.notes.map((n) => `<div>${n}</div>`).join('')}
  </div>

  <div class="page-break">
    <div class="to-block">
      <div style="display:flex;justify-content:space-between;">
        <span class="bold">${clientLine}</span>
        <span>Date: ${todayFormatted}</span>
      </div>
      <div class="intro" style="margin-top:4px;">Unit-by-Unit Kitchen Cabinet Breakdown (${mainSheet.columnHeader} / ${unitBreakdown.shutterFinish === 'ACRYLIC_GLASS' ? 'Acrylic' : 'Laminate'}):</div>
    </div>
    ${unitBlocksHtml}
    <table class="qtable">
      <tbody>
        <tr class="subtotal-row">
          <td class="bold">COMBINED UNIT BREAKDOWN TOTAL</td>
          <td class="amt bold">${formatInrInteger(unitBreakdown.grandTotal)}</td>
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
      const summaryNote = `Tier: ${mainSheet.columnHeader} | Shutter: ${mainSheet.shutterFinish} | Sheet Total: INR ${formatInrInteger(effectiveMainTotal)} | ${mainSheet.notes.join(' | ')}`;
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
                  {mainSheet.columnHeader}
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
                <span>Unit Breakdown ({unitBreakdown.units.length})</span>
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
                onChange={(e) => setVendorPresetId(e.target.value)}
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

        {/* TAB 1: STRUCTURED MAIN QUOTATION SHEET */}
        {activeTab === 'MAIN_SHEET' && (
          <div className="flex-1 overflow-y-auto p-6 bg-slate-950/60">
            <div className="max-w-3xl mx-auto bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-300 p-6 sm:p-8 font-serif">
              {/* Top 3D Perspective CAD Sketch */}
              <div
                className="w-full mb-3 border border-slate-200 rounded bg-white overflow-hidden"
                dangerouslySetInnerHTML={{ __html: lineArtSvg }}
              />

              {/* Studio Letterhead */}
              <div className="flex flex-wrap justify-between items-end border-b-2 border-slate-900 pb-2 mb-3 gap-2">
                <div>
                  <h3 className="text-base font-bold tracking-wide text-slate-900">
                    {vendorPreset.name}
                  </h3>
                  <div className="text-[11px] text-slate-700 leading-snug">
                    {vendorPreset.addressLine1 && <div>{vendorPreset.addressLine1}</div>}
                    {vendorPreset.addressLine2 && <div>{vendorPreset.addressLine2}</div>}
                    {vendorPreset.phone && <div>Phone no. {vendorPreset.phone}</div>}
                  </div>
                </div>
                <div className="text-xs font-semibold text-slate-900">Date : {todayFormatted}</div>
              </div>

              {/* Client Greeting */}
              <div className="mb-2 text-xs leading-relaxed">
                <div>To,</div>
                <div className="font-bold uppercase">
                  {clientNameInput || 'VALUED CLIENT'}
                  {clientLocationInput ? ` (${clientLocationInput.toUpperCase()})` : ''}
                </div>
                <div className="mt-1 text-slate-800">
                  Given below is our quotation of <strong>KITCHEN</strong> as per your specified sizes &amp; requirement.
                </div>
              </div>

              {/* Quotation Table (SR.No. | PARTICULARS | <TIER>) */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-900 text-xs">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-900 px-2 py-1.5 text-center w-14">SR.No.</th>
                      <th className="border border-slate-900 px-3 py-1.5 text-center">PARTICULARS</th>
                      <th className="border border-slate-900 px-3 py-1.5 text-center w-36">
                        {mainSheet.columnHeader}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {effectiveMainRows.map((row, idx) => {
                      const isFirstFitting =
                        mainSheet.isStainlessSteel &&
                        row.section === 'FITTING' &&
                        effectiveMainRows[idx - 1]?.section === 'BASKET';
                      return (
                        <React.Fragment key={`${row.particular}-${idx}`}>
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
                              </tr>
                              <tr>
                                <td colSpan={3} className="border border-slate-900 h-2 bg-white" />
                              </tr>
                            </>
                          )}
                          <tr>
                            <td className="border border-slate-900 px-2 py-1 text-center font-bold">
                              {row.srNo || ''}
                            </td>
                            <td
                              className={`border border-slate-900 px-3 py-1 ${
                                row.isHeader ? 'font-bold bg-slate-50' : ''
                              }`}
                            >
                              {row.subLabel && <span className="font-bold mr-1">{row.subLabel}</span>}
                              {row.particular}
                            </td>
                            <td className="border border-slate-900 px-2 py-1 text-right font-mono">
                              {row.amount === null ? (
                                ''
                              ) : (
                                <input
                                  type="text"
                                  value={row.amount}
                                  onChange={(e) => handleRowAmountChange(idx, e.target.value)}
                                  aria-label={`Amount for ${row.particular}`}
                                  className="w-full text-right bg-transparent hover:bg-amber-50 focus:bg-amber-50 focus:outline-none px-1 rounded font-mono text-slate-900"
                                />
                              )}
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })}
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-slate-900 px-2 py-1.5" />
                      <td className="border border-slate-900 px-3 py-1.5 text-right">
                        {mainSheet.isStainlessSteel ? 'TOTAL AMOUNT' : 'AMOUNT'}
                      </td>
                      <td className="border border-slate-900 px-3 py-1.5 text-right font-mono text-sm">
                        {formatInrInteger(effectiveMainTotal)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* NOTE Footer */}
              <div className="border border-t-0 border-slate-900 p-2.5 text-[11px] leading-relaxed bg-slate-50">
                <span className="font-bold mr-1">NOTE-</span>
                {mainSheet.notes.map((line, i) => (
                  <div key={i} className={i === 0 ? 'inline' : 'pl-9'}>
                    {line}
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 mt-2 font-sans">
                Tip: Click any figure in the right column to adjust line amounts before printing or saving as PDF.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: PAGE 2 UNIT-BY-UNIT CABINET BREAKDOWN */}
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
                    Unit-by-Unit Kitchen Cabinet Quotation ({mainSheet.columnHeader} /{' '}
                    {unitBreakdown.shutterFinish === 'ACRYLIC_GLASS' ? 'Acrylic' : 'Laminate'})
                  </div>
                </div>
                <div className="font-semibold">Date: {todayFormatted}</div>
              </div>

              {unitBreakdown.units.map((unit) => (
                <table key={unit.srNo} className="w-full border-collapse border border-slate-900 text-xs">
                  <tbody>
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-slate-900 px-2 py-1.5 text-center w-14">{unit.srNo}</td>
                      <td className="border border-slate-900 px-3 py-1.5">
                        {unit.title}{' '}
                        <span className="font-normal text-[11px] text-slate-600">
                          ({unit.moduleCount} module{unit.moduleCount > 1 ? 's' : ''})
                        </span>
                      </td>
                      <td className="border border-slate-900 px-3 py-1.5 w-36" />
                    </tr>
                    {unit.items.map((it) => (
                      <tr key={it.code}>
                        <td className="border border-slate-900 px-2 py-1" />
                        <td className="border border-slate-900 px-3 py-1">
                          {it.code} {it.label}
                        </td>
                        <td className="border border-slate-900 px-3 py-1 text-right font-mono">
                          {formatInrInteger(it.amount)}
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
                    </tr>
                  </tbody>
                </table>
              ))}

              <table className="w-full border-collapse border border-slate-900 text-xs">
                <tbody>
                  <tr className="bg-slate-100 font-bold">
                    <td className="border border-slate-900 px-3 py-2">
                      COMBINED UNIT BREAKDOWN TOTAL
                    </td>
                    <td className="border border-slate-900 px-3 py-2 text-right font-mono text-sm w-36">
                      {formatInrInteger(unitBreakdown.grandTotal)}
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
              ? `${mainSheet.columnHeader} Quotation • ${mainSheet.rows.length} line items • Total ₹${formatInrInteger(effectiveMainTotal)}`
              : activeTab === 'UNIT_BREAKDOWN'
                ? `${unitBreakdown.units.length} Unit Groups • Total ₹${formatInrInteger(unitBreakdown.grandTotal)}`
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
