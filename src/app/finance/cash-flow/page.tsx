"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarClock, CircleDollarSign, Download, ShieldCheck, WalletCards } from "lucide-react";
import Link from "next/link";
import SafeToPayOptimizer from "@/components/finance/SafeToPayOptimizer";

const forecast = [
  { week: "Week 1", opening: 842, inflow: 286, outflow: 198, closing: 930 },
  { week: "Week 2", opening: 930, inflow: 342, outflow: 284, closing: 988 },
  { week: "Week 3", opening: 988, inflow: 216, outflow: 331, closing: 873 },
  { week: "Week 4", opening: 873, inflow: 390, outflow: 244, closing: 1019 },
];

const commitments = [
  { label: "Supplier payments", detail: "5 invoices · due within 7 days", amount: "AED 198,400", tone: "warning" },
  { label: "Payroll & benefits", detail: "Example · next 7 days", amount: "AED 146,000", tone: "neutral" },
  { label: "Customer collections", detail: "14 accounts · expected within 14 days", amount: "AED 286,000", tone: "success" },
];

export default function CashFlowPage() {
  const [activeTab, setActiveTab] = useState<"safe_to_pay" | "forecast">("safe_to_pay");
  const downloadForecast = () => {
    const rows = [
      ["Week", "Opening balance (AED 000)", "Inflow (AED 000)", "Outflow (AED 000)", "Closing balance (AED 000)"],
      ...forecast.map((item) => [item.week, item.opening, item.inflow, item.outflow, item.closing]),
    ];
    const csv = rows.map((row) => row.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "baraka-cash-flow-forecast.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="cash-flow-page">
      <div className="page-header module-header">
        <div>
          <div className="eyebrow"><WalletCards size={13} /> Finance intelligence</div>
          <h2 className="page-title">Cash flow and payment review</h2>
          <p className="page-description">Review an example cash outlook and payment checklist. No balances or payments are connected.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={downloadForecast}><Download size={13} /> Export forecast CSV</button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, borderBottom: "1px solid var(--color-border)", marginBottom: 20 }}>
        <button
          type="button"
          className={`sidebar-item ${activeTab === "safe_to_pay" ? "active" : ""}`}
          style={{ width: "auto", borderRadius: "var(--radius-md) var(--radius-md) 0 0", padding: "8px 16px", color: activeTab === "safe_to_pay" ? "#fff" : "var(--color-text-secondary)" }}
          onClick={() => setActiveTab("safe_to_pay")}
        >
          <ShieldCheck size={14} style={{ display: "inline", marginRight: 6 }} />
          Safe-to-Pay Optimizer (Disbursement Simulator)
        </button>
        <button
          type="button"
          className={`sidebar-item ${activeTab === "forecast" ? "active" : ""}`}
          style={{ width: "auto", borderRadius: "var(--radius-md) var(--radius-md) 0 0", padding: "8px 16px", color: activeTab === "forecast" ? "#fff" : "var(--color-text-secondary)" }}
          onClick={() => setActiveTab("forecast")}
        >
          Four-week cash flow forecast
        </button>
      </div>

      {activeTab === "safe_to_pay" && <SafeToPayOptimizer />}

      {activeTab === "forecast" && (
        <div>
          <div className="cash-summary-grid">
            <div className="cash-summary-featured"><span>Available cash</span><strong>AED 842,000</strong><small><ArrowUpRight size={13} /> AED 68K vs. last week</small><div className="cash-spark"><i /><i /><i /><i /><i /><i /><i /></div></div>
            <div className="cash-summary-card"><span>Expected collections</span><strong>AED 286K</strong><small className="cash-positive">Due within 14 days</small></div>
            <div className="cash-summary-card"><span>Committed payments</span><strong>AED 198K</strong><small className="cash-warning">Due within 7 days</small></div>
            <div className="cash-summary-card"><span>Safety buffer</span><strong>21 days</strong><small className="cash-positive"><ShieldCheck size={12} /> Comfortable coverage</small></div>
          </div>

          <div className="cash-flow-main-grid">
            <div className="card">
              <div className="card-header"><div><div className="card-title">Four-week liquidity outlook</div><div className="card-subtitle">Projected closing cash · AED thousands</div></div><span className="badge badge-success">Above buffer</span></div>
              <div className="forecast-chart">
                {forecast.map((item) => <div className="forecast-column" key={item.week}><div className="forecast-value">{item.closing}</div><div className="forecast-bar-wrap"><div className="forecast-bar" style={{ height: `${Math.max(28, item.closing / 10)}%` }} /></div><strong>{item.week}</strong><span>Opening {item.opening} · +{item.inflow} / -{item.outflow}</span></div>)}
              </div>
              <div className="cash-legend"><span><i className="legend-inflow" /> Expected inflows</span><span><i className="legend-outflow" /> Committed outflows</span><span><i className="legend-buffer" /> Minimum buffer AED 600K</span></div>
            </div>
            <div className="card">
              <div className="card-header"><div><div className="card-title">Liquidity confidence</div><div className="card-subtitle">Based on current commitments</div></div></div>
              <div className="confidence-body"><div className="confidence-ring"><strong>82</strong><span>/100</span></div><div><strong className="confidence-title">Example outlook</strong><p>Collections are expected to cover upcoming commitments without using the reserve.</p><Link href="/finance/invoices" className="text-link">Review collections <ArrowUpRight size={12} /></Link></div></div>
              <div className="confidence-foot"><CircleDollarSign size={14} /> Biggest variable: 3 overdue customer balances</div>
            </div>
          </div>

          <div className="cash-section-heading"><div><div className="section-kicker">Money movement</div><h3>What changes your balance next</h3></div><span className="cash-updated"><CalendarClock size={12} /> Example forecast</span></div>
          <div className="commitment-grid">{commitments.map((item) => <div className="commitment-card" key={item.label}><div className={`commitment-icon ${item.tone}`}>{item.tone === "success" ? <ArrowDownRight size={16} /> : <ArrowUpRight size={16} />}</div><div><strong>{item.label}</strong><span>{item.detail}</span></div><b>{item.amount}</b></div>)}</div>
        </div>
      )}
    </div>
  );
}
