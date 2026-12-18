"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import { Plus, Search, ShieldAlert, CheckCircle2, AlertTriangle, ArrowUpRight } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import CustomerCreditRiskDrawer, { CustomerCreditProfile } from "@/components/operations/CustomerCreditRiskDrawer";

const initialCustomers: CustomerCreditProfile[] = [
  {
    id: "CUS-00184",
    name: "Falcon Industrial LLC",
    segment: "Enterprise",
    creditLimit: 500000,
    currentBalance: 206500,
    overdueBalance: 82000,
    avgPaymentDays: 52,
    agingTier: { current: 124500, tier30to60: 54000, tier60to90: 28000, tierOver90: 0 },
    creditHoldActive: false,
  },
  {
    id: "CUS-00183",
    name: "Al Jadeed Trading",
    segment: "Commercial",
    creditLimit: 250000,
    currentBalance: 34000,
    overdueBalance: 0,
    avgPaymentDays: 28,
    agingTier: { current: 34000, tier30to60: 0, tier60to90: 0, tierOver90: 0 },
    creditHoldActive: false,
  },
  {
    id: "CUS-00182",
    name: "Emirates Contractors",
    segment: "Enterprise",
    creditLimit: 750000,
    currentBalance: 120000,
    overdueBalance: 15000,
    avgPaymentDays: 34,
    agingTier: { current: 105000, tier30to60: 15000, tier60to90: 0, tierOver90: 0 },
    creditHoldActive: false,
  },
  {
    id: "CUS-00181",
    name: "Nexus Maintenance",
    segment: "SMB",
    creditLimit: 50000,
    currentBalance: 58400,
    overdueBalance: 38400,
    avgPaymentDays: 68,
    agingTier: { current: 20000, tier30to60: 14000, tier60to90: 16000, tierOver90: 8400 },
    creditHoldActive: true,
  },
];

function finiteNumber(value: unknown, fallback: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeCustomer(customer: Partial<CustomerCreditProfile>, fallback: CustomerCreditProfile): CustomerCreditProfile {
  const agingTier = customer.agingTier ?? fallback.agingTier;
  return {
    id: typeof customer.id === "string" ? customer.id : fallback.id,
    name: typeof customer.name === "string" ? customer.name : fallback.name,
    segment: typeof customer.segment === "string" ? customer.segment : fallback.segment,
    creditLimit: finiteNumber(customer.creditLimit, fallback.creditLimit),
    currentBalance: finiteNumber(customer.currentBalance, fallback.currentBalance),
    overdueBalance: finiteNumber(customer.overdueBalance, fallback.overdueBalance),
    avgPaymentDays: finiteNumber(customer.avgPaymentDays, fallback.avgPaymentDays),
    agingTier: {
      current: finiteNumber(agingTier.current, fallback.agingTier.current),
      tier30to60: finiteNumber(agingTier.tier30to60, fallback.agingTier.tier30to60),
      tier60to90: finiteNumber(agingTier.tier60to90, fallback.agingTier.tier60to90),
      tierOver90: finiteNumber(agingTier.tierOver90, fallback.agingTier.tierOver90),
    },
    creditHoldActive: customer.creditHoldActive === true,
  };
}

export default function CustomersPage() {
  const [customers, setCustomers] = useLocalStorage("baraka:customers:v2", initialCustomers);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerCreditProfile | null>(null);
  const [query, setQuery] = useState("");
  const [accountFilter, setAccountFilter] = useState<"all" | "attention" | "held">("all");
  const [toast, setToast] = useState("");
  const [addDialog, setAddDialog] = useState(false);

  const safeCustomers = customers.map((customer, index) => normalizeCustomer(customer, initialCustomers[index] ?? initialCustomers[0]));
  const filtered = safeCustomers.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(query.toLowerCase()) || c.id.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = accountFilter === "all" || (accountFilter === "held" ? c.creditHoldActive : c.overdueBalance > 0 || c.currentBalance > c.creditLimit);
    return matchesSearch && matchesFilter;
  });
  const attentionCustomer = [...safeCustomers].sort((a, b) => (b.overdueBalance / Math.max(b.creditLimit, 1)) - (a.overdueBalance / Math.max(a.creditLimit, 1)))[0];
  const overdueAccounts = safeCustomers.filter((customer) => customer.overdueBalance > 0).length;

  const toggleHold = (customerId: string, nextStatus: boolean) => {
    setCustomers((current) =>
      current.map((c, index) => {
        const safeCustomer = normalizeCustomer(c, initialCustomers[index] ?? initialCustomers[0]);
        return safeCustomer.id === customerId ? { ...safeCustomer, creditHoldActive: nextStatus } : safeCustomer;
      })
    );
    if (selectedCustomer?.id === customerId) {
      setSelectedCustomer((c) => (c ? { ...c, creditHoldActive: nextStatus } : null));
    }
    setToast(
      nextStatus
        ? `Credit hold shown for ${customerId}. Order blocking is not connected.`
        : `Credit hold display cleared for ${customerId}. No order or dispatch rule changed.`
    );
  };

  const addCustomer = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const segment = String(form.get("segment") || "SMB");
    const creditLimit = Number(form.get("creditLimit"));
    if (!name || !Number.isFinite(creditLimit) || creditLimit < 0) {
      setToast("Enter a customer name and a valid credit limit.");
      return;
    }
    const customer: CustomerCreditProfile = {
      id: "CUS-" + String(Date.now()).slice(-5),
      name,
      segment,
      creditLimit,
      currentBalance: 0,
      overdueBalance: 0,
      avgPaymentDays: 0,
      agingTier: { current: 0, tier30to60: 0, tier60to90: 0, tierOver90: 0 },
      creditHoldActive: false,
    };
    setCustomers((current) => [customer, ...current]);
    setAddDialog(false);
    setToast("Customer added to this browser workspace.");
  };

  return (
    <div>
      <div className="page-header module-header">
        <div>
          <div className="customer-title-row"><div><span className="customer-eyebrow">CUSTOMER RELATIONSHIPS</span><h2 className="page-title">Customers</h2><p className="page-description">A clear view of account health, outstanding balances, and credit exposure.</p></div><button type="button" className="btn btn-primary btn-sm" onClick={() => setAddDialog(true)}><Plus size={13} /> Add customer</button></div>
        </div>
      </div>

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={15} /> {toast}
          <button type="button" onClick={() => setToast("")}>Dismiss</button>
        </div>
      )}

      {/* KPI Stats */}
      <div className="customer-overview">
        <div className="customer-overview-main"><span className="customer-overview-label">Portfolio receivables</span><strong>{formatCurrency(safeCustomers.reduce((acc, c) => acc + c.currentBalance, 0))}</strong><span>{overdueAccounts} accounts need follow-up · {safeCustomers.filter((c) => c.creditHoldActive).length} on credit hold</span><div className="customer-overview-meter"><i style={{ width: `${Math.min(100, (safeCustomers.reduce((sum, c) => sum + c.currentBalance, 0) / Math.max(safeCustomers.reduce((sum, c) => sum + c.creditLimit, 0), 1)) * 100)}%` }} /></div></div>
        {attentionCustomer && <div className="customer-priority-card"><span><AlertTriangle size={14} /> ACCOUNT TO REVIEW</span><strong>{attentionCustomer.name}</strong><small>{formatCurrency(attentionCustomer.overdueBalance)} overdue · {attentionCustomer.avgPaymentDays} day average payment</small><button type="button" onClick={() => setSelectedCustomer(attentionCustomer)}>Review account <ArrowUpRight size={13} /></button></div>}
      </div>

      <div className="kpi-grid customer-kpis" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <div className="kpi-label">Active Customer Ledgers</div>
          <div className="kpi-value">{customers.length} Accounts</div>
          <div className="kpi-sub">Customer records in this workspace</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Outstanding AR</div>
          <div className="kpi-value">
            {formatCurrency(safeCustomers.reduce((acc, c) => acc + c.currentBalance, 0))}
          </div>
          <div className="kpi-sub">Across all branches</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Overdue Aging Debt</div>
          <div className="kpi-value" style={{ color: "var(--color-danger)" }}>
            {formatCurrency(safeCustomers.reduce((acc, c) => acc + c.overdueBalance, 0))}
          </div>
          <div className="kpi-sub kpi-trend-down">Breaching 30-day terms</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Credit Holds Active</div>
          <div className="kpi-value" style={{ color: "var(--color-warning)" }}>
            {safeCustomers.filter((c) => c.creditHoldActive).length} Accounts
          </div>
          <div className="kpi-sub">Shipments locked</div>
        </div>
      </div>

      <div className="customer-list-toolbar">
        <div className="customer-filter-tabs" role="tablist" aria-label="Filter customer accounts">
          <button type="button" className={accountFilter === "all" ? "active" : ""} onClick={() => setAccountFilter("all")}>All accounts <span>{safeCustomers.length}</span></button>
          <button type="button" className={accountFilter === "attention" ? "active" : ""} onClick={() => setAccountFilter("attention")}>Needs attention <span>{overdueAccounts}</span></button>
          <button type="button" className={accountFilter === "held" ? "active" : ""} onClick={() => setAccountFilter("held")}>Credit hold <span>{safeCustomers.filter((c) => c.creditHoldActive).length}</span></button>
        </div>
        <div className="search-bar module-search">
          <Search size={14} style={{ color: "var(--color-text-muted)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer name or ID..."
          />
        </div>
        <span className="customer-result-count">Showing {filtered.length} of {safeCustomers.length}</span>
      </div>

      <div className="card customer-table-card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer ID</th>
                <th>Customer</th>
                <th>Segment</th>
                <th style={{ textAlign: "right" }}>Credit Limit</th>
                <th style={{ textAlign: "right" }}>Total Balance</th>
                <th style={{ textAlign: "right" }}>Overdue (30d+)</th>
                <th>Avg DSO</th>
                <th>Credit Standing</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12 }}>{c.id}</td>
                  <td><div className="customer-name-cell"><span>{c.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span><div><strong>{c.name}</strong><small>{c.segment} account</small></div></div></td>
                  <td><span className="tag">{c.segment}</span></td>
                  <td style={{ textAlign: "right", fontFamily: "monospace" }}>{formatCurrency(c.creditLimit)}<div className="customer-limit-track"><i style={{ width: `${Math.min(100, (c.currentBalance / Math.max(c.creditLimit, 1)) * 100)}%` }} /></div></td>
                  <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                    {formatCurrency(c.currentBalance)}
                  </td>
                  <td style={{ textAlign: "right", fontFamily: "monospace", color: c.overdueBalance > 0 ? "var(--color-danger)" : "inherit", fontWeight: 600 }}>
                    {c.overdueBalance > 0 ? formatCurrency(c.overdueBalance) : "—"}
                  </td>
                  <td>{c.avgPaymentDays} Days</td>
                  <td>
                    {c.creditHoldActive ? (
                      <span className="badge badge-danger">Credit Hold Active</span>
                    ) : c.overdueBalance > 0 ? (
                      <span className="badge badge-warning">Review Due</span>
                    ) : (
                      <span className="badge badge-success">Good Standing</span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedCustomer(normalizeCustomer(c, initialCustomers.find((item) => item.id === c.id) ?? initialCustomers[0]))}
                    >
                      <ShieldAlert size={12} /> Credit Risk & SOA
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={9}><div className="customer-empty-state"><Search size={18} /><strong>No matching accounts</strong><span>Try another search or switch account filter.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {addDialog && (
        <div className="dialog-backdrop" role="presentation" onClick={() => setAddDialog(false)}>
          <form className="dialog" role="dialog" aria-modal="true" aria-label="Add customer" onSubmit={addCustomer} onClick={(event) => event.stopPropagation()}>
            <div className="dialog-header">
              <div><div className="card-title">Add customer</div><div className="card-subtitle">Create a local account record.</div></div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAddDialog(false)} aria-label="Close">Close</button>
            </div>
            <div className="dialog-body">
              <div className="form-group"><label className="form-label" htmlFor="customer-name">Customer name</label><input id="customer-name" name="name" className="form-input" required maxLength={120} autoFocus /></div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label" htmlFor="customer-segment">Organization size</label><select id="customer-segment" name="segment" className="form-input"><option>SMB</option><option>Commercial</option><option>Enterprise</option></select></div>
                <div className="form-group"><label className="form-label" htmlFor="customer-credit-limit">Credit limit (AED)</label><input id="customer-credit-limit" name="creditLimit" className="form-input" type="number" min="0" step="0.01" required /></div>
              </div>
              <p className="form-help">This record is saved in this browser only.</p>
              <div className="dialog-actions"><button type="button" className="btn btn-secondary" onClick={() => setAddDialog(false)}>Cancel</button><button type="submit" className="btn btn-primary">Save customer</button></div>
            </div>
          </form>
        </div>
      )}

      {selectedCustomer && (
        <CustomerCreditRiskDrawer
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          onToggleHold={toggleHold}
        />
      )}
    </div>
  );
}
