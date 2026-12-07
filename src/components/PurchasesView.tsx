import React, { useMemo, useState } from "react";
import { PlusCircle, ShoppingBag, Trash2, Edit3, X, Calendar, User, Package, Check, Search, ArrowLeft, DollarSign, FileText, Users, CreditCard, Wallet } from "lucide-react";

type SupplierFields = { name: string; phone: string; address: string };
type PurchaseFields = {
  invoiceNo: string; supplierId: string; productId: string; quantity: number;
  unitPrice: number; totalAmount: number; date: string; note: string;
  updatedSellPrice?: number; cashPaid?: number; dueAmount?: number;
};
interface PurchasesViewProps {
  purchases: any[];
  products: any[];
  contacts: any[];
  onAddPurchase: (purchase: PurchaseFields) => void;
  onDeletePurchase: (id: string) => void;
  onEditPurchase: (id: string, purchase: PurchaseFields) => void;
  onAddSupplier?: (supplier: SupplierFields) => string;
  onEditSupplier?: (id: string, supplier: SupplierFields) => void;
  onDeleteSupplier?: (id: string) => Promise<boolean> | boolean;
  currencySymbol: string;
}
type Section = "home" | "add-purchase" | "suppliers" | "history";

const fieldClass = "w-full rounded-xl border border-white/10 bg-[#090b12] px-3.5 py-3 text-sm text-white outline-none transition focus:border-white/35";
const cardClass = "rounded-2xl border border-white/10 bg-white/[0.045] p-4 shadow-lg backdrop-blur-2xl";

export function PurchasesView({
  purchases, products, contacts, onAddPurchase, onDeletePurchase, onEditPurchase,
  onAddSupplier, onEditSupplier, onDeleteSupplier, currencySymbol = "৳"
}: PurchasesViewProps) {
  const [section, setSection] = useState<Section>("home");
  const [productId, setProductId] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [paymentType, setPaymentType] = useState<"cash" | "credit">("cash");
  const [supplierId, setSupplierId] = useState("");
  const [supplierSearch, setSupplierSearch] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceNo, setInvoiceNo] = useState("");
  const [note, setNote] = useState("");
  const [newSupplier, setNewSupplier] = useState<SupplierFields>({ name: "", phone: "", address: "" });
  const [editingSupplier, setEditingSupplier] = useState<any | null>(null);
  const [supplierDeleteId, setSupplierDeleteId] = useState<string | null>(null);
  const [editingPurchase, setEditingPurchase] = useState<any | null>(null);
  const [editInvoice, setEditInvoice] = useState("");
  const [editSupplier, setEditSupplier] = useState("");
  const [editProduct, setEditProduct] = useState("");
  const [editQty, setEditQty] = useState("1");
  const [editPrice, setEditPrice] = useState("0");
  const [editCashPaid, setEditCashPaid] = useState("0");
  const [editDate, setEditDate] = useState("");
  const [editNote, setEditNote] = useState("");
  const [deletePurchaseId, setDeletePurchaseId] = useState<string | null>(null);
  const [historyDateFilter, setHistoryDateFilter] = useState<"all" | "today" | "yesterday" | "weekly" | "monthly" | "yearly" | "custom">("all");
  const localDateKey = (dateValue: Date) => {
    const year = dateValue.getFullYear();
    const month = String(dateValue.getMonth() + 1).padStart(2, "0");
    const day = String(dateValue.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const [historyCustomStart, setHistoryCustomStart] = useState(() => localDateKey(new Date()));
  const [historyCustomEnd, setHistoryCustomEnd] = useState(() => localDateKey(new Date()));
  const [purchaseSummaryYear, setPurchaseSummaryYear] = useState(() => String(new Date().getFullYear()));

  const suppliers = useMemo(() => contacts.filter(c => c.type === "supplier"), [contacts]);
  const selectedProduct = products.find(p => p.id === productId);
  const total = Math.max(0, (Number(quantity) || 0) * (Number(unitPrice) || 0));
  const filteredProducts = products.filter(p => (p.name || "").toLowerCase().includes(productSearch.toLowerCase()) || String(p.sku || "").toLowerCase().includes(productSearch.toLowerCase()));
  const filteredSuppliers = suppliers.filter(s => (s.name || "").toLowerCase().includes(supplierSearch.toLowerCase()) || String(s.phone || "").includes(supplierSearch));
  const purchaseYears = Array.from(new Set(purchases.map(p => String(p.date || "").slice(0, 4)).filter(year => /^\d{4}$/.test(year)))).sort((a, b) => b.localeCompare(a));
  const supplierPurchaseSummary = (() => {
    const totals = new Map<string, { name: string; amount: number; count: number }>();
    purchases.filter(p => String(p.date || "").slice(0, 4) === purchaseSummaryYear).forEach(p => {
      const key = p.supplierId || "walk-in-supplier";
      const supplier = suppliers.find(s => s.id === key);
      const row = totals.get(key) || { name: supplier?.name || p.supplierName || "Walk-in Supplier", amount: 0, count: 0 };
      row.name = supplier?.name || p.supplierName || row.name;
      row.amount += Number(p.totalAmount || 0);
      row.count += 1;
      totals.set(key, row);
    });
    return Array.from(totals.entries()).sort((a, b) => b[1].amount - a[1].amount);
  })();
  const yearPurchaseTotal = supplierPurchaseSummary.reduce((sum, [, row]) => sum + row.amount, 0);
  const historyPresets = [
    { id: "all", label: "All" }, { id: "today", label: "Today" },
    { id: "yesterday", label: "Yesterday" }, { id: "weekly", label: "7 Days" },
    { id: "monthly", label: "This Month" }, { id: "yearly", label: "This Year" },
    { id: "custom", label: "Custom" }
  ] as const;
  const visiblePurchases = purchases.filter(p => {
    if (historyDateFilter === "all") return true;
    const key = String(p.date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const today = localDateKey(new Date());
    if (historyDateFilter === "today") return key === today;
    if (historyDateFilter === "yesterday") {
      const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
      return key === localDateKey(yesterday);
    }
    if (historyDateFilter === "weekly") {
      const start = new Date(); start.setDate(start.getDate() - 6);
      return key >= localDateKey(start) && key <= today;
    }
    if (historyDateFilter === "monthly") return key.slice(0, 7) === today.slice(0, 7);
    if (historyDateFilter === "yearly") return key.slice(0, 4) === today.slice(0, 4);
    return key >= historyCustomStart && key <= historyCustomEnd;
  });
  const supplierDue = (id: string) => purchases.filter(p => p.supplierId === id).reduce((sum, p) => sum + Math.max(0, Number(p.dueAmount ?? (Number(p.totalAmount || 0) - Number(p.cashPaid || 0)))), 0);
  const supplierName = (id: string, fallback?: string) => suppliers.find(s => s.id === id)?.name || fallback || (id === "walk-in-supplier" ? "Walk-in Supplier" : "Supplier record unavailable");
  const productName = (id: string, fallback?: string) => products.find(p => p.id === id)?.name || fallback || "Deleted Product";

  const resetPurchase = () => {
    setProductId(""); setProductSearch(""); setQuantity("1"); setUnitPrice(""); setPaymentType("cash");
    setSupplierId(""); setSupplierSearch(""); setDate(new Date().toISOString().slice(0, 10));
    setInvoiceNo(""); setNote("");
  };
  const submitPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !supplierId || Number(quantity) <= 0 || Number(unitPrice) < 0) return;
    const paid = paymentType === "cash" ? total : 0;
    onAddPurchase({
      invoiceNo: invoiceNo.trim() || `PUR-${Date.now().toString().slice(-6)}`,
      supplierId, productId, quantity: Number(quantity), unitPrice: Number(unitPrice), totalAmount: total,
      date, note: note.trim() || `Purchase of ${selectedProduct?.name || "product"}`,
      cashPaid: paid, dueAmount: Math.max(0, total - paid)
    });
    resetPurchase();
    setSection("home");
  };
  const submitSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplier.name.trim() || !newSupplier.phone.trim()) return;
    if (editingSupplier) onEditSupplier?.(editingSupplier.id, newSupplier);
    else {
      const id = onAddSupplier?.(newSupplier);
      if (!id) return;
    }
    setNewSupplier({ name: "", phone: "", address: "" });
    setEditingSupplier(null);
  };
  const startEditSupplier = (supplier: any) => {
    setEditingSupplier(supplier);
    setNewSupplier({ name: supplier.name || "", phone: supplier.phone || "", address: supplier.address || "" });
  };
  const startEditPurchase = (p: any) => {
    setEditingPurchase(p); setEditInvoice(p.invoiceNo || "");
    setEditSupplier(p.supplierId || ""); setEditProduct(p.productId || "");
    setEditQty(String(p.quantity || 1)); setEditPrice(String(p.buyPrice ?? p.unitPrice ?? 0));
    setEditCashPaid(String(p.cashPaid || 0)); setEditDate(p.date || ""); setEditNote(p.note || "");
  };
  const savePurchaseEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPurchase || !editProduct || !editSupplier || Number(editQty) <= 0) return;
    const amount = Number(editQty) * Number(editPrice);
    const paid = Math.min(amount, Math.max(0, Number(editCashPaid) || 0));
    onEditPurchase(editingPurchase.id, {
      invoiceNo: editInvoice, supplierId: editSupplier, productId: editProduct,
      quantity: Number(editQty), unitPrice: Number(editPrice), totalAmount: amount,
      cashPaid: paid, dueAmount: Math.max(0, amount - paid), date: editDate, note: editNote
    });
    setEditingPurchase(null);
  };

  return (
    <div className="space-y-5 animate-fadeIn font-sans" id="purchases-premium-module">
      {section === "home" && (
        <>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" id="purchase-main-actions">
          {[
            { id: "add-purchase" as const, title: "Add Purchase", subtitle: "Record products, cost and payment", Icon: PlusCircle },
            { id: "suppliers" as const, title: "Add Supplier", subtitle: "Manage supplier profiles and balances", Icon: Users },
            { id: "history" as const, title: "Purchase History", subtitle: "Edit or delete previous purchases", Icon: FileText }
          ].map(({ id, title, subtitle, Icon }, index) => (
            <button key={id} type="button" onClick={() => setSection(id)} className="group relative min-h-[142px] overflow-hidden rounded-2xl border border-white/15 bg-white/[0.055] p-5 text-left text-white shadow-xl backdrop-blur-2xl transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.085] active:scale-[0.985]">
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07]"><Icon className="h-5 w-5" /></span>
                <span className="text-[10px] font-bold tracking-widest text-white/40">0{index + 1}</span>
              </div>
              <div className="mt-5">
                <h3 className="text-base font-black">{title}</h3>
                <p className="mt-1 text-xs text-white/55">{subtitle}</p>
              </div>
            </button>
          ))}
        </div>
        <section className={cardClass + " space-y-3"} id="annual-supplier-purchase-breakdown">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="text-sm font-bold text-white">Supplier-wise Purchase Breakdown</h3><p className="mt-1 text-[10px] text-white/45">Selected full year · Total value of cash and credit purchases</p></div>
            <select aria-label="Purchase summary year" value={purchaseSummaryYear} onChange={e => setPurchaseSummaryYear(e.target.value)} className="rounded-xl border border-white/10 bg-[#090b12] px-3 py-2 text-xs text-white outline-none">
              {Array.from(new Set([String(new Date().getFullYear()), ...purchaseYears])).sort((a,b)=>b.localeCompare(a)).map(year => <option key={year} value={year}>{year}</option>)}
            </select>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-3"><span className="text-[10px] uppercase tracking-wider text-white/45">Total purchases in {purchaseSummaryYear}</span><strong className="mt-1 block font-mono text-xl text-white">{currencySymbol} {yearPurchaseTotal.toLocaleString()}</strong></div>
          <div className="space-y-2">
            {supplierPurchaseSummary.length ? supplierPurchaseSummary.map(([id, row]) => <div key={id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5"><div className="min-w-0"><p className="truncate text-xs font-semibold text-white">{row.name}</p><p className="mt-0.5 text-[10px] text-white/40">{row.count} purchase record{row.count === 1 ? "" : "s"}</p></div><strong className="shrink-0 font-mono text-xs text-white">{currencySymbol} {row.amount.toLocaleString()}</strong></div>) : <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-white/45">No purchases found for {purchaseSummaryYear}.</p>}
          </div>
        </section>
        </>
      )}

      {section !== "home" && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={() => setSection("home")} className="rounded-xl border border-white/10 bg-white/[0.06] p-2 text-white hover:bg-white/10" aria-label="Back to Purchase"><ArrowLeft className="h-4 w-4" /></button>
            <h2 className="truncate text-sm font-black text-white">{section === "add-purchase" ? "Add Purchase" : section === "suppliers" ? "Add Supplier" : "Purchase History"}</h2>
          </div>
          {section === "history" && <span className="text-[10px] text-white/55">{purchases.length} records</span>}
        </div>
      )}

      {section === "add-purchase" && (
        <form onSubmit={submitPurchase} className={cardClass + " space-y-4"} id="purchase-entry-form">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3"><ShoppingBag className="h-4 w-4 text-white/75" /><h3 className="text-sm font-bold text-white">Purchase Details</h3></div>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-white/70">1. Search Product</label>
            <input
              className={fieldClass}
              value={productSearch}
              onChange={e => { setProductSearch(e.target.value); setProductId(""); }}
              placeholder="পণ্যের নামের প্রথম অক্ষর লিখুন..."
              autoComplete="off"
              required
              aria-label="Search product"
            />
            {productSearch.trim() && !productId && (
              <div className="max-h-64 overflow-y-auto rounded-xl border border-white/12 bg-[#090b12] shadow-xl">
                {filteredProducts.length > 0 ? filteredProducts.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { setProductId(p.id); setProductSearch(p.name); setUnitPrice(String(p.buyPrice || 0)); }}
                    className="flex w-full items-center justify-between gap-3 border-b border-white/[0.07] px-3.5 py-3 text-left text-xs text-white transition hover:bg-white/[0.09] last:border-b-0"
                  >
                    <span className="min-w-0"><strong className="block truncate">{p.name}</strong><span className="mt-1 block text-[10px] text-white/45">SKU: {p.sku || "—"}</span></span>
                    <span className="shrink-0 text-right text-[10px] text-white/55">Stock: {p.stock} {p.unit || ""}</span>
                  </button>
                )) : <p className="p-4 text-center text-xs text-white/45">No matching products found.</p>}
              </div>
            )}
            {selectedProduct && <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5"><span className="min-w-0 truncate text-xs font-semibold text-white">{selectedProduct.name}</span><button type="button" onClick={() => { setProductId(""); setProductSearch(""); setUnitPrice(""); }} className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1 text-[10px] text-white/70">Change</button></div>}
            {selectedProduct && <p className="text-[11px] text-white/50">Current stock: {selectedProduct.stock} {selectedProduct.unit || ""}</p>}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold text-white/70">2. Purchase Quantity<input className={fieldClass} type="number" min="0.01" step="any" required value={quantity} onChange={e=>setQuantity(e.target.value)} /></label>
            <label className="space-y-1 text-xs font-semibold text-white/70">3. Purchase Price (per unit)<input className={fieldClass} type="number" min="0" step="any" required value={unitPrice} onChange={e=>setUnitPrice(e.target.value)} /></label>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-3">
            <p className="text-xs font-semibold text-white/70">4. Payment Type</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={()=>setPaymentType("cash")} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold transition ${paymentType==="cash" ? "border-emerald-300/50 bg-emerald-400/10 text-emerald-200" : "border-white/10 bg-white/[0.03] text-white/60"}`}><Wallet className="h-4 w-4"/>Cash</button>
              <button type="button" onClick={()=>setPaymentType("credit")} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold transition ${paymentType==="credit" ? "border-amber-300/50 bg-amber-400/10 text-amber-200" : "border-white/10 bg-white/[0.03] text-white/60"}`}><CreditCard className="h-4 w-4"/>Due / Credit</button>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs"><span className="text-white/55">Total purchase value</span><strong className="font-mono text-white">{currencySymbol} {total.toLocaleString()}</strong></div>
            <div className="mt-1 flex items-center justify-between text-xs"><span className="text-white/55">Amount added to supplier due</span><strong className={paymentType==="credit" ? "font-mono text-amber-300" : "font-mono text-emerald-300"}>{currencySymbol} {(paymentType==="credit" ? total : 0).toLocaleString()}</strong></div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-white/70">5. Select Supplier</label>
            <input className={fieldClass} value={supplierSearch} onChange={e=>setSupplierSearch(e.target.value)} placeholder="Search supplier name or phone..." />
            <select className={fieldClass} value={supplierId} onChange={e=>setSupplierId(e.target.value)} required>
              <option value="">Select supplier</option>
              <option value="walk-in-supplier">Walk-in Supplier</option>
              {filteredSuppliers.map(s=><option key={s.id} value={s.id}>{s.name} · {s.phone}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold text-white/70">Purchase Date<input className={fieldClass} type="date" value={date} onChange={e=>setDate(e.target.value)} required /></label>
            <label className="space-y-1 text-xs font-semibold text-white/70">Invoice Number<input className={fieldClass} value={invoiceNo} onChange={e=>setInvoiceNo(e.target.value)} placeholder="Auto-generated if blank" /></label>
          </div>
          <label className="block space-y-1 text-xs font-semibold text-white/70">Note (optional)<input className={fieldClass} value={note} onChange={e=>setNote(e.target.value)} placeholder="Purchase note..." /></label>
          <button type="submit" disabled={!productId || !supplierId || Number(quantity)<=0 || Number(unitPrice)<0} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.13] px-4 py-3 text-sm font-black text-white shadow-lg backdrop-blur-2xl transition hover:bg-white/[0.19] disabled:cursor-not-allowed disabled:opacity-40"><Check className="h-4 w-4"/>Done · Complete Purchase</button>
        </form>
      )}

      {section === "suppliers" && (
        <div className="space-y-4">
          <form onSubmit={submitSupplier} className={cardClass + " space-y-3"}>
            <h3 className="text-sm font-bold text-white">{editingSupplier ? "Edit Supplier" : "Add New Supplier"}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-white/70">Supplier Name<input className={fieldClass} required value={newSupplier.name} onChange={e=>setNewSupplier(v=>({...v,name:e.target.value}))} placeholder="Supplier name"/></label>
              <label className="space-y-1 text-xs text-white/70">Phone Number<input className={fieldClass} required value={newSupplier.phone} onChange={e=>setNewSupplier(v=>({...v,phone:e.target.value}))} placeholder="01XXXXXXXXX"/></label>
            </div>
            <label className="block space-y-1 text-xs text-white/70">Address<input className={fieldClass} value={newSupplier.address} onChange={e=>setNewSupplier(v=>({...v,address:e.target.value}))} placeholder="Supplier address"/></label>
            <div className="flex justify-end gap-2">
              {editingSupplier && <button type="button" onClick={()=>{setEditingSupplier(null);setNewSupplier({name:"",phone:"",address:""});}} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-white/70">Cancel</button>}
              <button type="submit" className="rounded-xl border border-white/20 bg-white/[0.13] px-4 py-2.5 text-xs font-bold text-white">{editingSupplier ? "Save Changes" : "Add Supplier"}</button>
            </div>
          </form>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {suppliers.map(s=>{
              const due=supplierDue(s.id);
              return <div key={s.id} className={cardClass+" space-y-3"}>
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h4 className="truncate text-sm font-bold text-white">{s.name}</h4><p className="mt-1 text-xs text-white/50">{s.phone}</p><p className="mt-1 text-xs text-white/40">{s.address || "Address not added"}</p></div><User className="h-5 w-5 shrink-0 text-white/45"/></div>
                <div className="flex items-center justify-between border-t border-white/10 pt-3"><span className="text-xs text-white/55">Outstanding supplier due</span><strong className={due>0?"font-mono text-amber-300":"font-mono text-emerald-300"}>{currencySymbol} {due.toLocaleString()}</strong></div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={()=>startEditSupplier(s)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/75 hover:bg-white/10"><Edit3 className="h-3.5 w-3.5"/>Edit</button>
                  {supplierDeleteId===s.id ? <><button type="button" onClick={async()=>{const ok=await onDeleteSupplier?.(s.id);if(ok)setSupplierDeleteId(null);}} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white">Confirm Delete</button><button type="button" onClick={()=>setSupplierDeleteId(null)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white">Cancel</button></> : <button type="button" onClick={()=>setSupplierDeleteId(s.id)} className="flex items-center gap-1 rounded-lg border border-rose-400/20 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"><Trash2 className="h-3.5 w-3.5"/>Delete</button>}
                </div>
              </div>;
            })}
            {suppliers.length===0 && <p className="col-span-full rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-white/45">No suppliers added yet.</p>}
          </div>
        </div>
      )}

      {section === "history" && (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-xl backdrop-blur-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 p-4"><h3 className="text-sm font-bold text-white">Purchase History</h3><span className="text-[10px] text-white/50">{visiblePurchases.length} of {purchases.length} records</span></div>
          <div className="space-y-3 border-b border-white/10 bg-[#0b0f19] p-3" id="purchase-history-date-filter">
            <div className="flex flex-wrap gap-1.5">
              {historyPresets.map(preset => <button key={preset.id} type="button" onClick={() => setHistoryDateFilter(preset.id)} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${historyDateFilter === preset.id ? "border-white/30 bg-white text-[#111] shadow-md" : "border-transparent text-white/55 hover:bg-white/[0.07] hover:text-white"}`}>{preset.label}</button>)}
            </div>
            {historyDateFilter === "custom" && <div className="flex flex-wrap items-center gap-2"><input aria-label="Purchase history start date" type="date" value={historyCustomStart} onChange={e => setHistoryCustomStart(e.target.value)} className="rounded-lg border border-white/10 bg-[#090b12] px-2 py-2 text-xs text-white outline-none"/><span className="text-xs text-white/40">to</span><input aria-label="Purchase history end date" type="date" value={historyCustomEnd} onChange={e => setHistoryCustomEnd(e.target.value)} className="rounded-lg border border-white/10 bg-[#090b12] px-2 py-2 text-xs text-white outline-none"/></div>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-xs text-white/75">
              <thead className="bg-black/25 text-[10px] uppercase tracking-wider text-white/45"><tr><th className="p-3">Date / Invoice</th><th className="p-3">Product</th><th className="p-3">Supplier</th><th className="p-3 text-right">Qty</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Payment / Due</th><th className="p-3 text-center">Actions</th></tr></thead>
              <tbody className="divide-y divide-white/[0.07]">
                {visiblePurchases.length===0 ? <tr><td colSpan={7} className="p-10 text-center text-white/40">No purchase history found for this date filter.</td></tr> : visiblePurchases.map(p=>{
                  const due=Number(p.dueAmount ?? (Number(p.totalAmount||0)-Number(p.cashPaid||0)));
                  return <tr key={p.id} className="hover:bg-white/[0.035]">
                    <td className="p-3"><span className="block text-white">{p.date || "—"}</span><span className="mt-1 block text-[10px] text-white/40">{p.invoiceNo || "—"}</span></td>
                    <td className="p-3 font-semibold text-white">{productName(p.productId,p.productName)}</td>
                    <td className="p-3">{supplierName(p.supplierId,p.supplierName)}</td>
                    <td className="p-3 text-right font-mono">{p.quantity}</td>
                    <td className="p-3 text-right font-mono">{currencySymbol} {Number(p.totalAmount||0).toLocaleString()}</td>
                    <td className="p-3 text-right"><span className="block text-emerald-300">{currencySymbol} {Number(p.cashPaid||0).toLocaleString()} paid</span><span className={due>0?"text-amber-300":"text-white/40"}>{currencySymbol} {due.toLocaleString()} due</span></td>
                    <td className="p-3"><div className="flex justify-center gap-2">{deletePurchaseId===p.id ? <><button onClick={()=>{onDeletePurchase(p.id);setDeletePurchaseId(null);}} className="rounded bg-rose-600 px-2.5 py-1.5 text-[10px] font-bold text-white">Confirm</button><button onClick={()=>setDeletePurchaseId(null)} className="rounded border border-white/10 px-2 py-1.5 text-[10px] text-white">Cancel</button></> : <><button onClick={()=>startEditPurchase(p)} className="rounded-lg border border-white/10 p-2 text-white/65 hover:bg-white/10" title="Edit purchase"><Edit3 className="h-3.5 w-3.5"/></button><button onClick={()=>setDeletePurchaseId(p.id)} className="rounded-lg border border-rose-400/15 p-2 text-rose-300 hover:bg-rose-500/10" title="Delete purchase"><Trash2 className="h-3.5 w-3.5"/></button></>}</div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editingPurchase && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-md">
          <form onSubmit={savePurchaseEdit} className="my-auto w-full max-w-xl space-y-3 rounded-2xl border border-white/15 bg-[#171920] p-4 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-white">Edit Purchase Record</h3><button type="button" onClick={()=>setEditingPurchase(null)} className="rounded-lg p-2 text-white/60 hover:bg-white/10"><X className="h-4 w-4"/></button></div>
            <label className="block space-y-1 text-xs text-white/65">Invoice Number<input className={fieldClass} value={editInvoice} onChange={e=>setEditInvoice(e.target.value)}/></label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-white/65">Supplier<select className={fieldClass} value={editSupplier} onChange={e=>setEditSupplier(e.target.value)}><option value="walk-in-supplier">Walk-in Supplier</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <label className="space-y-1 text-xs text-white/65">Product<select className={fieldClass} value={editProduct} onChange={e=>{setEditProduct(e.target.value);const p=products.find(x=>x.id===e.target.value);if(p)setEditPrice(String(p.buyPrice||0));}}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              <label className="space-y-1 text-xs text-white/65">Quantity<input className={fieldClass} type="number" min="0.01" step="any" value={editQty} onChange={e=>setEditQty(e.target.value)}/></label>
              <label className="space-y-1 text-xs text-white/65">Unit Purchase Price<input className={fieldClass} type="number" min="0" step="any" value={editPrice} onChange={e=>setEditPrice(e.target.value)}/></label>
              <label className="space-y-1 text-xs text-white/65">Cash Paid<input className={fieldClass} type="number" min="0" max={Number(editQty)*Number(editPrice)} value={editCashPaid} onChange={e=>setEditCashPaid(e.target.value)}/></label>
              <label className="space-y-1 text-xs text-white/65">Purchase Date<input className={fieldClass} type="date" value={editDate} onChange={e=>setEditDate(e.target.value)}/></label>
            </div>
            <label className="block space-y-1 text-xs text-white/65">Note<input className={fieldClass} value={editNote} onChange={e=>setEditNote(e.target.value)}/></label>
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 p-3 text-xs"><span className="text-white/55">Total / Remaining due</span><strong className="text-white">{currencySymbol} {(Number(editQty)*Number(editPrice)).toLocaleString()} / {currencySymbol} {Math.max(0,Number(editQty)*Number(editPrice)-Math.min(Number(editQty)*Number(editPrice),Number(editCashPaid)||0)).toLocaleString()}</strong></div>
            <div className="flex justify-end gap-2"><button type="button" onClick={()=>setEditingPurchase(null)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-white/70">Cancel</button><button type="submit" className="rounded-xl border border-white/20 bg-white/[0.13] px-4 py-2 text-xs font-bold text-white">Save Changes</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
