import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  FileText,
  Languages,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  createBillApi,
  deleteBillApi,
  fetchBillsApi,
  scanBillPhoto,
} from '../services/api';
import { formatPKR } from '../utils/tariffCalc';
import { Skeleton } from '../components/Skeleton';

const DEMO_DECODED_BILL = {
  totalBillPKR: 11180,
  unitsBilled: 214,
  billingType: 'Unprotected (>200 Units)',
  plainSummary:
    'Your bill crossed the 200-unit protected threshold by 14 units, removing the subsidized slab across all 214 units and adding Rs. 1,420 in Fuel Price Adjustment (FPA).',
  romanUrduSummary:
    'Aapka bill 200 units ki protected limit se 14 units zyada ho gaya hai, jiski wajah se poore 214 units par unprotected rate laga aur Rs. 1,420 FPA shamil hua.',
  urduSummary:
    'آپ کا بجلی کا بل 200 یونٹس کی محفوظ حد سے 14 یونٹس تجاوز کر گیا ہے، جس کی وجہ سے تمام 214 یونٹس پر غیر محفوظ (Unprotected) ریٹ لاگو ہوا اور 1,420 روپے فیول پرائس ایڈجسٹمنٹ (FPA) شامل کی گئی۔',
  anomalies: [
    'Crossed 200-unit protected cliff by 14 units (+Rs. 5,900 tariff jump)',
    'Fuel Price Adjustment (FPA) of Rs. 1,420 added for prior cycle',
  ],
  demoFallback: true,
  breakdown: [
    {
      label: 'Energy Charges (Unprotected Slab)',
      amountPKR: 7490,
      note: 'Crossing 200 units removed the protected subsidy across all units.',
    },
    {
      label: 'Fuel Price Adjustment (FPA)',
      amountPKR: 1420,
      note: 'Variable monthly fuel cost passed through from prior generation mix.',
    },
    {
      label: 'Quarterly Tariff Adjustment (QTA)',
      amountPKR: 890,
      note: 'NEPRA-approved quarterly capacity & transmission adjustment.',
    },
    {
      label: 'Taxes, GST & Electricity Duty',
      amountPKR: 1380,
      note: 'General Sales Tax, TV License Fee (Rs. 35), and Provincial Duty.',
    },
  ],
  complaintDraft: `Subject: Request for Meter Reading & Slab Verification — Account #[YOUR_KE_ACCOUNT]

Dear K-Electric Customer Care,

I am writing regarding my electricity bill for the current billing cycle showing 214 units (Rs. 11,180), which pushed my account above the 200-unit protected threshold.

Based on my recorded meter photo, my actual consumption appears lower / requires re-verification. Kindly arrange a physical meter re-read and review the Fuel Price Adjustment (FPA) and slab categorization on my account.

Account Number: [YOUR_KE_ACCOUNT]
Consumer Name: [YOUR_NAME]
Contact Number: [YOUR_PHONE]

Thank you for your prompt assistance.`,
};

export default function BillDecoder() {
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [decodeError, setDecodeError] = useState('');
  const [decoded, setDecoded] = useState(null);
  const [summaryLang, setSummaryLang] = useState('en'); // 'en' | 'ur' | 'ur_script'
  const [copied, setCopied] = useState(false);

  // Bills Ledger State
  const [bills, setBills] = useState([]);
  const [billsLoading, setBillsLoading] = useState(false);
  const [billsError, setBillsError] = useState('');
  const [locName, setLocName] = useState('Gulshan Home');
  const [locType, setLocType] = useState('Home');
  const [billMonth, setBillMonth] = useState('Dec 2026');
  const [manualUnits, setManualUnits] = useState('');
  const [manualCost, setManualCost] = useState('');
  const [savingBill, setSavingBill] = useState(false);

  const loadBills = async (signal) => {
    setBillsLoading(true);
    setBillsError('');
    try {
      const res = await fetchBillsApi(signal);
      if (Array.isArray(res?.bills)) {
        setBills(res.bills);
      }
    } catch (err) {
      if (!err.isCanceled) {
        setBillsError(err.message || 'Unable to load bills ledger.');
      }
    } finally {
      setBillsLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchBillsApi(controller.signal)
      .then((res) => {
        if (Array.isArray(res?.bills)) {
          setBills(res.bills);
        }
      })
      .catch(() => {
        // Ignore if offline
      });
    return () => controller.abort();
  }, []);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setDecoded(null);
    setDecodeError('');
  };

  const handleDecode = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setDecodeError('');
    const controller = new AbortController();
    try {
      const data = await scanBillPhoto(selectedFile, controller.signal);
      if (data && (data.totalBillPKR !== undefined || data.plainSummary)) {
        setDecoded({
          ...DEMO_DECODED_BILL,
          ...data,
          breakdown:
            Array.isArray(data.breakdown) && data.breakdown.length > 0
              ? data.breakdown
              : DEMO_DECODED_BILL.breakdown,
          demoFallback: false,
        });
      } else {
        throw new Error('Could not read a valid K-Electric bill from this image.');
      }
    } catch (err) {
      if (!err.isCanceled) {
        setDecodeError(
          err.message ||
            'Could not read a valid K-Electric bill from this image. Please upload a clearer photo.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyDraft = async () => {
    if (!decoded?.complaintDraft) return;
    try {
      await navigator.clipboard.writeText(decoded.complaintDraft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleSaveDecodedToLedger = async () => {
    if (!decoded) return;
    setSavingBill(true);
    try {
      await createBillApi({
        locationName: locName.trim() || 'Home',
        locationType: locType,
        billingMonth: billMonth.trim() || 'Current Month',
        units: Number(decoded.unitsBilled) || 0,
        costPKR: Number(decoded.totalBillPKR ?? decoded.totalPayablePKR) || 0,
      });
      await loadBills();
    } finally {
      setSavingBill(false);
    }
  };

  const handleAddManualBill = async (e) => {
    e.preventDefault();
    if (!locName.trim() || !billMonth.trim() || !manualUnits || !manualCost) return;
    setSavingBill(true);
    try {
      await createBillApi({
        locationName: locName.trim(),
        locationType: locType,
        billingMonth: billMonth.trim(),
        units: Number(manualUnits),
        costPKR: Number(manualCost),
      });
      setManualUnits('');
      setManualCost('');
      await loadBills();
    } finally {
      setSavingBill(false);
    }
  };

  const handleDeleteBill = async (id) => {
    setBills((prev) => prev.filter((b) => (b._id || b.id) !== id));
    try {
      await deleteBillApi(id);
      await loadBills();
    } catch {
      // Ignore
    }
  };

  const activeSummary =
    summaryLang === 'ur_script'
      ? decoded?.urduSummary
      : summaryLang === 'ur'
      ? decoded?.romanUrduSummary
      : decoded?.plainSummary;

  const spikeCount = bills.filter((b) => b.isSpike).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          KE Bill Decoder &amp; Ledger
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Decode your bill in English, Roman Urdu, or اردو and track monthly spikes across
          Home, Campus, or Hospital
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upload Card */}
        <section className="glass-card rounded-2xl p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-white">Upload Bill Photo</h2>
          <p className="mt-1 text-xs text-slate-400">
            Supports JPG, PNG, or WEBP of the front page of your KE bill
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {!previewUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#293040] bg-[#0B0F19]/60 px-6 py-12 text-center transition hover:border-[#10B981]/50 hover:bg-[#003824]/25"
            >
              <Upload className="h-8 w-8 text-[#10B981]" />
              <span className="mt-3 text-sm font-semibold text-white">
                Select KE Bill Image
              </span>
              <span className="mt-1 text-xs text-slate-400">
                Extracts FPA, QTA, GST &amp; slab status
              </span>
            </button>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-[#293040] bg-[#0B0F19]">
                <img
                  src={previewUrl}
                  alt="KE Bill Preview"
                  className="h-56 w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute right-3 bottom-3 rounded-lg border border-[#293040] bg-[#111827]/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#141B2B]"
                >
                  Replace
                </button>
              </div>

              <button
                type="button"
                onClick={handleDecode}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Decoding KE Bill...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Decode Bill with AI
                  </>
                )}
              </button>
              {decodeError && (
                <p className="rounded-xl border border-[#EF4444]/40 bg-[#68000A]/70 px-3.5 py-2.5 text-xs text-red-200">
                  {decodeError}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Decoded Output */}
        <section className="glass-card rounded-2xl p-6 lg:col-span-7">
          {!decoded ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
              <FileText className="h-10 w-10 text-slate-600" />
              <p className="mt-3 text-sm font-semibold text-slate-300">
                No bill decoded yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Upload a KE bill photo on the left and click &ldquo;Decode Bill with AI&rdquo;
                to inspect hidden surcharges in English, Roman Urdu, or اردو.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-white">Plain-Language Breakdown</h2>
                  <p className="text-xs text-slate-400">
                    {decoded.billingType || decoded.slabStatus} •{' '}
                    <span className="tabular-nums font-semibold text-slate-200">
                      {decoded.unitsBilled} units
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  {decoded.demoFallback && (
                    <span className="mb-1 inline-block rounded-full bg-[#472A00] px-2.5 py-0.5 text-[10px] font-semibold text-[#F59E0B]">
                      Demo Preview
                    </span>
                  )}
                  <p className="tabular-nums text-2xl font-extrabold text-white">
                    {formatPKR(decoded.totalBillPKR ?? decoded.totalPayablePKR)}
                  </p>
                </div>
              </div>

              {/* 3-Way English / Roman Urdu / Urdu Script Summary Toggle */}
              <div className="rounded-xl border border-[#10B981]/30 bg-[#003824]/45 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
                    <Languages className="h-4 w-4" />
                    <span>AI Summary</span>
                  </div>
                  <div className="inline-flex rounded-lg border border-[#293040] bg-[#0B0F19] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSummaryLang('en')}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        summaryLang === 'en'
                          ? 'bg-[#10B981] text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setSummaryLang('ur')}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        summaryLang === 'ur'
                          ? 'bg-[#10B981] text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Roman Urdu
                    </button>
                    <button
                      type="button"
                      onClick={() => setSummaryLang('ur_script')}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        summaryLang === 'ur_script'
                          ? 'bg-[#10B981] text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      اردو
                    </button>
                  </div>
                </div>
                <p
                  dir={summaryLang === 'ur_script' ? 'rtl' : 'ltr'}
                  className={`leading-relaxed text-slate-100 ${
                    summaryLang === 'ur_script' ? 'text-sm font-medium' : 'text-xs'
                  }`}
                >
                  {activeSummary}
                </p>
              </div>

              {/* Save Decoded Bill to Ledger */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#293040] bg-[#141B2B] px-4 py-3">
                <span className="text-xs text-slate-300">
                  Save to <strong>{locName}</strong> ({locType}) for{' '}
                  <strong>{billMonth}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleSaveDecodedToLedger}
                  disabled={savingBill}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save to Bills Ledger
                </button>
              </div>

              {/* Anomalies */}
              {Array.isArray(decoded.anomalies) && decoded.anomalies.length > 0 && (
                <div className="rounded-xl border border-[#F59E0B]/35 bg-[#472A00]/65 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F59E0B]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Detected Billing Anomalies</span>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-100">
                    {decoded.anomalies.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Breakdown Cards */}
              <div className="space-y-2.5">
                {decoded.breakdown.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-xl border border-[#293040] bg-[#141B2B] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{row.label}</span>
                      <span className="tabular-nums text-sm font-bold text-[#10B981]">
                        {formatPKR(row.amountPKR)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{row.note}</p>
                  </div>
                ))}
              </div>

              {/* Copyable Complaint Draft */}
              <div className="rounded-xl border border-[#293040] bg-[#0B0F19]/80 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Copyable KE Complaint Draft
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyDraft}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#293040] bg-[#141B2B] px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-[#1e293b]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#10B981]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Draft
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                  {decoded.complaintDraft}
                </pre>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Bills Ledger & Spike Detection Section */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#472A00] text-[#F59E0B]">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Bills Ledger &amp; Spike Detection
              </h2>
              <p className="text-xs text-slate-400">
                Compare consecutive months across Home, Campus, or Hospital (flags &gt;20%
                jumps)
              </p>
            </div>
          </div>

          {spikeCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/40 bg-[#68000A] px-3 py-1 text-xs font-bold text-[#EF4444]">
              <AlertTriangle className="h-3.5 w-3.5" />
              {spikeCount} Unusual Spike{spikeCount > 1 ? 's' : ''} Detected
            </span>
          )}
        </div>

        {/* Manual Bill Entry Form */}
        <form
          onSubmit={handleAddManualBill}
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-medium text-slate-400">
              Location Name
            </label>
            <input
              type="text"
              required
              value={locName}
              onChange={(e) => setLocName(e.target.value)}
              placeholder="e.g. Gulshan Home"
              className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3 py-2 text-xs text-white focus:border-[#10B981] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400">Type</label>
            <select
              value={locType}
              onChange={(e) => setLocType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3 py-2 text-xs text-white focus:border-[#10B981] focus:outline-none"
            >
              <option value="Home">Home</option>
              <option value="Campus">Campus</option>
              <option value="Hospital">Hospital</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400">Month</label>
            <input
              type="text"
              required
              value={billMonth}
              onChange={(e) => setBillMonth(e.target.value)}
              placeholder="Dec 2026"
              className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3 py-2 text-xs text-white focus:border-[#10B981] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400">Units (kWh)</label>
            <input
              type="number"
              required
              min="0"
              value={manualUnits}
              onChange={(e) => setManualUnits(e.target.value)}
              placeholder="214"
              className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3 py-2 text-xs text-white tabular-nums focus:border-[#10B981] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400">Cost (PKR)</label>
            <input
              type="number"
              required
              min="0"
              value={manualCost}
              onChange={(e) => setManualCost(e.target.value)}
              placeholder="11180"
              className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3 py-2 text-xs text-white tabular-nums focus:border-[#10B981] focus:outline-none"
            />
          </div>
          <div className="flex items-end sm:col-span-1">
            <button
              type="submit"
              disabled={savingBill}
              className="flex w-full items-center justify-center gap-1 rounded-xl bg-[#10B981] px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </form>

        {billsError && (
          <p className="mt-4 rounded-xl border border-[#EF4444]/40 bg-[#68000A]/70 px-3.5 py-2.5 text-xs text-red-200">
            {billsError}
          </p>
        )}

        {/* Ledger Comparison List */}
        {billsLoading ? (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : bills.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#293040] p-6 text-center text-xs text-slate-400">
            No bills logged yet — add a bill manually above or decode a KE bill photo to
            start tracking monthly spikes.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {bills.map((bill) => (
              <div
                key={bill._id || bill.id}
                className={`rounded-xl border p-4 ${
                  bill.isSpike
                    ? 'border-[#EF4444]/40 bg-[#68000A]/45'
                    : 'border-[#293040] bg-[#141B2B]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-xs font-bold text-white">
                        {bill.locationName}
                      </span>
                      <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {bill.locationType}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {bill.billingMonth}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteBill(bill._id || bill.id)}
                    className="rounded-lg p-1 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                    aria-label="Delete bill"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <span className="tabular-nums text-lg font-extrabold text-white">
                    {formatPKR(bill.costPKR)}
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-slate-300">
                    {bill.units} kWh
                  </span>
                </div>

                {bill.comparedToMonth && (
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">vs {bill.comparedToMonth}</span>
                    {bill.isSpike ? (
                      <span className="tabular-nums rounded-full bg-[#68000A] px-2 py-0.5 font-bold text-[#EF4444]">
                        SPIKE +{Math.max(bill.unitDeltaPct, bill.costDeltaPct)}%
                      </span>
                    ) : (
                      <span className="tabular-nums font-semibold text-[#10B981]">
                        {bill.unitDeltaPct >= 0 ? `+${bill.unitDeltaPct}%` : `${bill.unitDeltaPct}%`}{' '}
                        units
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
