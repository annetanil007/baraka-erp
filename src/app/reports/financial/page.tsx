"use client";

import { useState } from "react";
import ReportCharts from "@/components/intelligence/ReportCharts";
import WorkingCapitalAnalytics from "@/components/finance/WorkingCapitalAnalytics";
import VatAuditSummary from "@/components/finance/VatAuditSummary";
import { Download, ShieldCheck } from "lucide-react";

const workingCapitalRows = [
  ["Month", "Days sales outstanding", "Days inventory outstanding", "Days payable outstanding", "Cash conversion cycle"],
  ["May 2026", 52, 68, 38, 82], ["Jun 2026", 50, 65, 36, 79],
  ["Jul 2026", 49, 64, 39, 74], ["Aug 2026", 46, 62, 41, 67],
  ["Sep 2026", 44, 59, 40, 63], ["Oct 2026", 42, 56, 42, 56],
] as const;
const financialRows = [
  ["Month", "Revenue (AED millions)", "Operating expenses (AED millions)"],
  ["Apr 2026", 1.18, 0.72], ["May 2026", 1.34, 0.81], ["Jun 2026", 1.27, 0.77],
  ["Jul 2026", 1.52, 0.92], ["Aug 2026", 1.68, 0.98], ["Sep 2026", 1.84, 1.06],
] as const;
const vatRows = [
  ["VAT summary", "Net amount (AED)", "Rate", "VAT amount (AED)", "Status"],
  ["Standard rated supplies", 4850000, "5%", 242500, "Example; not validated"],
  ["Standard rated expenses", 2960000, "5%", 148000, "Example; not validated"],
  ["Net VAT due", 1890000, "", 94500, "Not for filing"],
];

export default function FinancialReportsPage() {
  const [activeTab, setActiveTab] = useState<"working_capital" | "overview" | "vat">("working_capital");

  const exportReport = () => {
    const rows = activeTab === "working_capital" ? workingCapitalRows : activeTab === "vat" ? vatRows : financialRows;
    const csv = rows.map((row) => row.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "baraka-financial-" + activeTab + "-example.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div>
      <div className="page-header module-header">
        <div>
          <div className="eyebrow" style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--color-primary)" }}>
            <ShieldCheck size={13} /> Financial review
          </div>
          <h2 className="page-title">Financial Intelligence & Compliance</h2>
          <p className="page-description">
            Review example working-capital, VAT, and monthly performance figures. These reports are not connected to accounting records.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportReport}>
            <Download size={13} /> Export selected report CSV
          </button>
        </div>
      </div>

      {/* Report navigation tabs */}
      <div style={{ display: "flex", gap: 6, borderBottom: "1px solid var(--color-border)", marginBottom: 20 }}>
        <button
          type="button"
          className={`sidebar-item ${activeTab === "working_capital" ? "active" : ""}`}
          style={{ width: "auto", borderRadius: "var(--radius-md) var(--radius-md) 0 0", padding: "8px 16px", color: activeTab === "working_capital" ? "#fff" : "var(--color-text-secondary)" }}
          onClick={() => setActiveTab("working_capital")}
        >
          Working Capital & Cash Conversion Cycle (CCC)
        </button>
        <button
          type="button"
          className={`sidebar-item ${activeTab === "vat" ? "active" : ""}`}
          style={{ width: "auto", borderRadius: "var(--radius-md) var(--radius-md) 0 0", padding: "8px 16px", color: activeTab === "vat" ? "#fff" : "var(--color-text-secondary)" }}
          onClick={() => setActiveTab("vat")}
        >
          VAT Return & Tax Audit (Form 201)
        </button>
        <button
          type="button"
          className={`sidebar-item ${activeTab === "overview" ? "active" : ""}`}
          style={{ width: "auto", borderRadius: "var(--radius-md) var(--radius-md) 0 0", padding: "8px 16px", color: activeTab === "overview" ? "#fff" : "var(--color-text-secondary)" }}
          onClick={() => setActiveTab("overview")}
        >
          P&L / Operating Performance
        </button>
      </div>

      {/* Tab 1: Working Capital & CCC Engine */}
      {activeTab === "working_capital" && (
        <div>
          <WorkingCapitalAnalytics />
        </div>
      )}

      {/* Tab 2: VAT Form 201 Engine */}
      {activeTab === "vat" && (
        <div>
          <VatAuditSummary />
        </div>
      )}

      {/* Tab 3: Overview Charts */}
      {activeTab === "overview" && (
        <div>
          <ReportCharts variant="financial" />
        </div>
      )}
    </div>
  );
}
