"use client";

import { useState } from "react";
import { mockInvoices } from "@/lib/mock-data";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Plus, AlertCircle, Split, BookOpen, CheckCircle, Search, Clock3, CircleCheck, WalletCards } from "lucide-react";
import BillScanner from "@/components/operations/BillScanner";
import { useLocalStorage } from "@/lib/useLocalStorage";
import ThreeWayMatchDrawer, { MatchRecord } from "@/components/operations/ThreeWayMatchDrawer";
import JournalEntryModal, { JournalLine } from "@/components/finance/JournalEntryModal";

const RISK_CLASS: Record<string, string> = {
  Critical: "priority-critical", High: "priority-high",
  Elevated: "priority-medium", Medium: "priority-medium", Low: "priority-low",
};
const STATUS_CLASS: Record<string, string> = {
  Approved: "badge-success", Pending: "badge-info",
  "Under Review": "badge-warning", Draft: "badge-muted",
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useLocalStorage("baraka:invoices", mockInvoices);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [matchRecord, setMatchRecord] = useState<MatchRecord | null>(null);
  const [journalModal, setJournalModal] = useState<{ reference: string; lines: JournalLine[]; description: string } | null>(null);
  const [notification, setNotification] = useState("");
  const [query, setQuery] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState<"all" | "review" | "approved">("all");
  const visibleInvoices = invoices.filter((invoice) => { const matchesText = `${invoice.id} ${invoice.supplier} ${invoice.poRef}`.toLowerCase().includes(query.toLowerCase()); const matchesFilter = invoiceFilter === "all" || (invoiceFilter === "review" ? invoice.status !== "Approved" : invoice.status === "Approved"); return matchesText && matchesFilter; });
  const totalPayable = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);

  const flagged = invoices.filter((inv) => inv.riskLevel === "Elevated" || inv.riskLevel === "High");

  const saveBill = (bill: { supplier: string; invoiceNumber: string; amount: string; poReference: string }) => {
    const supplier = bill.supplier.trim();
    const invoiceNumber = bill.invoiceNumber.trim();
    const amount = Number(bill.amount);
    if (!supplier || supplier.length > 120 || !invoiceNumber || invoiceNumber.length > 80 ||
      bill.poReference.length > 80 || !Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
      setNotification("Check the supplier, invoice number, and positive amount before saving.");
      return;
    }
    if (invoices.some((invoice) => invoice.id.trim().toLowerCase() === invoiceNumber.toLowerCase())) {
      setNotification("That invoice number already exists in this browser.");
      return;
    }
    setInvoices((current) => [{
      id: invoiceNumber,
      supplier,
      amount,
      poRef: bill.poReference.trim() || "Pending match",
      status: "Pending",
      riskLevel: "Medium",
      createdAt: new Date().toISOString()
    }, ...current]);
    setScannerOpen(false);
    setNotification(`Invoice ${invoiceNumber} saved in this browser for review. No payment or ledger entry was created.`);
  };

  const open3WayMatch = (inv: typeof mockInvoices[number]) => {
    if (!inv.poRef || inv.poRef === "Pending match") {
      setNotification("Add a purchase order reference before opening an example comparison.");
      return;
    }
    // Generate realistic 3-way match data
    const isDiscrepant = inv.riskLevel === "High" || inv.riskLevel === "Elevated";
    const poQty = 100;
    const poPrice = isDiscrepant ? 1500 : Math.round(inv.amount / 100);
    const grnQty = isDiscrepant ? 90 : 100;
    const invoiceQty = 100;
    const invoicePrice = isDiscrepant ? 1600 : poPrice;

    setMatchRecord({
      invoiceId: inv.id,
      poId: inv.poRef || "PO-2026-00441",
      grnId: `GRN-2026-${inv.id.slice(-4)}`,
      supplier: inv.supplier,
      poQty,
      poPrice,
      grnQty,
      invoiceQty,
      invoicePrice,
      paymentTerms: "Net 30 Days",
    });
  };

  const previewGL = (inv: typeof mockInvoices[number]) => {
    const netAmount = Math.round(inv.amount / 1.05);
    const vatAmount = inv.amount - netAmount;

    setJournalModal({
      reference: inv.id,
      description: `Purchase invoice entry for ${inv.supplier} against PO ${inv.poRef}`,
      lines: [
        { accountCode: "1300", accountName: "Inventory Asset / Goods Received (GRNI)", debit: netAmount, credit: 0 },
        { accountCode: "2210", accountName: "VAT Input Tax Recoverable (5%)", debit: vatAmount, credit: 0 },
        { accountCode: "2010", accountName: "Accounts Payable (Trade Creditors)", debit: 0, credit: inv.amount },
      ],
    });
  };

  const handleResolve3Way = (action: string) => {
    if (!matchRecord) return;
    setInvoices((current) => current.map((inv) =>
      inv.id === matchRecord.invoiceId ? { ...inv, status: action === "accept_ppv" ? "Approved" : "Under Review", riskLevel: action === "credit_note" ? "High" : "Low" } : inv
    ));
    setNotification(`Review choice saved in this browser (${action}) for invoice ${matchRecord.invoiceId}. No payment or ledger entry was created.`);
    setMatchRecord(null);
  };

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <span className="invoice-eyebrow">FINANCE · ACCOUNTS PAYABLE</span><h2 className="page-title">Supplier invoices</h2><p className="page-description">Review bills against the purchase order and received goods before they move forward.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setScannerOpen((c) => !c)}>
            <Plus size={13} /> Add invoice
          </button>
        </div>
      </div>

      {notification && (
        <div className="toast" role="status">
          <CheckCircle size={15} /> {notification}
          <button type="button" onClick={() => setNotification("")}>Dismiss</button>
        </div>
      )}

      {scannerOpen && <BillScanner onSaved={saveBill} />}

      {flagged.length > 0 && (
        <div className="alert-banner danger" style={{ marginBottom: 20 }}>
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <div>
            <strong>{flagged.length} invoice{flagged.length > 1 ? "s" : ""} flagged by 3-Way Match Audit.</strong>
            &nbsp;Discrepancies identified between PO contract unit rates and warehouse physical receipt counts.
          </div>
        </div>
      )}

      <section className="invoice-overview"><div className="invoice-overview-main"><span><WalletCards size={14} /> Invoice value</span><strong>{formatCurrency(totalPayable)}</strong><small>Across {invoices.length} supplier invoices</small></div><div><span><Clock3 size={14} /> Needs review</span><strong>{invoices.filter((invoice) => invoice.status !== "Approved").length}</strong><small>Check the bill and receipt</small></div><div><span><CircleCheck size={14} /> Approved</span><strong>{invoices.filter((invoice) => invoice.status === "Approved").length}</strong><small>Marked ready to continue</small></div><div><span><AlertCircle size={14} /> Mismatch flags</span><strong>{flagged.length}</strong><small>Review differences before approval</small></div></section>
      <div className="invoice-section-heading"><div><h3>Invoice review</h3><p>Start with bills that need a check. Open the match details to compare quantities and prices.</p></div></div>
      <section className="invoice-toolbar"><div className="invoice-filter-tabs" role="group" aria-label="Filter invoices"><button type="button" className={invoiceFilter === "all" ? "active" : ""} onClick={() => setInvoiceFilter("all")}>All invoices <span>{invoices.length}</span></button><button type="button" className={invoiceFilter === "review" ? "active" : ""} onClick={() => setInvoiceFilter("review")}>Needs review <span>{invoices.filter((invoice) => invoice.status !== "Approved").length}</span></button><button type="button" className={invoiceFilter === "approved" ? "active" : ""} onClick={() => setInvoiceFilter("approved")}>Approved <span>{invoices.filter((invoice) => invoice.status === "Approved").length}</span></button></div><div className="search-bar invoice-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search invoice, supplier, or PO" /></div><span>{visibleInvoices.length} invoices</span></section>
      <div className="card invoice-table-card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Supplier</th>
                <th>Amount</th>
                <th>Order reference</th>
                <th>Status</th>
                <th>Attention</th>
                <th>Next step</th>
              </tr>
            </thead>
            <tbody>
              {visibleInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 600 }}>{inv.id}</td>
                  <td><div className="invoice-supplier-cell"><strong>{inv.supplier}</strong><small>{formatDateTime(inv.createdAt)}</small></div></td>
                  <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{formatCurrency(inv.amount)}</td>
                  <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--color-accent)" }}>
                    {inv.poRef}
                  </td>
                  <td>
                    <span className={`badge ${STATUS_CLASS[inv.status] ?? "badge-muted"}`}>{inv.status}</span>
                  </td>
                  <td><span className={`badge ${RISK_CLASS[inv.riskLevel] ?? "badge-muted"}`}>{inv.riskLevel === "Low" ? "No flag" : `${inv.riskLevel} flag`}</span></td>
                  <td><div className="invoice-row-actions"><button type="button" className="btn btn-primary btn-sm" disabled={!inv.poRef || inv.poRef === "Pending match"} title={!inv.poRef || inv.poRef === "Pending match" ? "Add a purchase order reference before reviewing a match" : "Open an illustrative comparison; records are not connected"} onClick={() => open3WayMatch(inv)}><Split size={12} /> {inv.poRef === "Pending match" ? "Add PO reference" : "Review example match"}</button><button type="button" className="btn btn-ghost btn-sm" title="Open illustrative accounting preview" onClick={() => previewGL(inv)}><BookOpen size={13} /><span className="invoice-detail-action">Accounting</span></button></div></td>
                </tr>
              ))}
              {visibleInvoices.length === 0 && <tr><td colSpan={7}><div className="invoice-empty"><Search size={18} /><strong>No matching invoices</strong><span>Change your search or filter.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-Way Match Reconciliation Drawer */}
      {matchRecord && (
        <ThreeWayMatchDrawer
          record={matchRecord}
          onClose={() => setMatchRecord(null)}
          onResolve={handleResolve3Way}
        />
      )}

      {/* General Ledger Impact Modal */}
      {journalModal && (
        <JournalEntryModal
          reference={journalModal.reference}
          entityType="Supplier Invoice"
          description={journalModal.description}
          lines={journalModal.lines}
          onClose={() => setJournalModal(null)}
          onPost={() => {
            setNotification(`Illustrative accounting preview confirmed for ${journalModal.reference}; no ledger was changed.`);
          }}
        />
      )}
    </div>
  );
}
