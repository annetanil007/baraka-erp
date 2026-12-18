"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, Building2, Clock3, PackageCheck, Search, ShieldCheck, Star, WalletCards } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useLocalStorage } from "@/lib/useLocalStorage";

const initialSuppliers = [
  { id: "SUP-00041", name: "Gulf Trading Co.", category: "Industrial", orders: 3, rating: 4.6, status: "Active", leadTime: 4, spend: 284000, initials: "GT" },
  { id: "SUP-00040", name: "Emirates Supply LLC", category: "Components", orders: 2, rating: 4.8, status: "Active", leadTime: 3, spend: 196500, initials: "ES" },
  { id: "SUP-00039", name: "Al Noor Industrial", category: "Machinery", orders: 1, rating: 4.2, status: "Under Review", leadTime: 9, spend: 158000, initials: "AN" },
  { id: "SUP-00038", name: "Tech Solutions FZE", category: "Technology", orders: 0, rating: 4.9, status: "Active", leadTime: 2, spend: 92000, initials: "TS" },
];

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useLocalStorage("baraka:suppliers", initialSuppliers);
  const [query, setQuery] = useState("");
  const [addDialog, setAddDialog] = useState(false);
  const [toast, setToast] = useState("");
  const [category, setCategory] = useState("All categories");
  const [status, setStatus] = useState("All suppliers");
  const filtered = useMemo(() => suppliers.filter((supplier) => {
    const matchesQuery = `${supplier.name} ${supplier.id} ${supplier.category}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "All categories" || supplier.category === category) && (status === "All suppliers" || supplier.status === status);
  }), [query, category, status, suppliers]);

  const addSupplier = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const categoryName = String(form.get("category") || "").trim();
    const leadTime = Number(form.get("leadTime"));
    if (!name || !categoryName || !Number.isInteger(leadTime) || leadTime < 1) {
      setToast("Enter a supplier name, category, and lead time of at least one day.");
      return;
    }
    const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || "").join("");
    const supplier: (typeof initialSuppliers)[number] = {
      id: "SUP-" + String(Date.now()).slice(-5),
      name,
      category: categoryName,
      orders: 0,
      rating: 0,
      status: "Under Review",
      leadTime,
      spend: 0,
      initials,
    };
    setSuppliers((current) => [supplier, ...current]);
    setAddDialog(false);
    setToast("Supplier added to this browser workspace for review.");
  };

  return <div className="supplier-workspace">
    <header className="supplier-page-heading"><div><span className="supplier-eyebrow"><Building2 size={13} /> PROCUREMENT NETWORK</span><h1>Suppliers</h1><p>Supplier performance, open commitments, and delivery reliability in one view.</p></div><button type="button" className="btn btn-primary" onClick={() => setAddDialog(true)}><span>＋</span> Add supplier</button></header>

    <section className="supplier-overview" aria-label="Supplier performance summary">
      <div className="supplier-overview-copy"><span>Supplier network</span><strong>{suppliers.length} <small>suppliers shown</small></strong><p>{new Set(suppliers.map((supplier) => supplier.category)).size} categories in this view</p><div className="supplier-network-avatars">{suppliers.slice(0, 4).map((supplier) => <i key={supplier.id}>{supplier.initials}</i>)}<b>+{Math.max(0, suppliers.length - 4)}</b></div></div>
      <div className="supplier-overview-stat"><span><WalletCards size={14} /> Spend this month</span><strong>{formatCurrency(suppliers.reduce((sum, supplier) => sum + supplier.spend, 0))}</strong><small className="supplier-positive">Totals for suppliers shown</small></div>
      <div className="supplier-overview-stat"><span><PackageCheck size={14} /> On-time delivery</span><strong>—</strong><small className="supplier-positive">Delivery history not connected</small></div>
      <div className="supplier-overview-stat supplier-review-stat"><span><ShieldCheck size={14} /> Needs review</span><strong>{suppliers.filter((supplier) => supplier.status === "Under Review").length} <small>suppliers</small></strong><small className="supplier-warning"><Clock3 size={12} /> Pending review</small></div>
    </section>

    <div className="supplier-section-heading"><div><span>DIRECTORY</span><h2>Supplier performance</h2></div><span className="supplier-updated">Supplier directory</span></div>
    <section className="supplier-toolbar"><div className="search-bar supplier-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search suppliers, IDs, categories…" /></div><select className="form-input" aria-label="Filter category" value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{Array.from(new Set(suppliers.map((supplier) => supplier.category))).map((item) => <option key={item}>{item}</option>)}</select><select className="form-input" aria-label="Filter supplier status" value={status} onChange={(event) => setStatus(event.target.value)}><option>All suppliers</option><option>Active</option><option>Under Review</option></select><span>{filtered.length} suppliers</span></section>

    <section className="card supplier-directory"><div className="table-container"><table className="data-table"><thead><tr><th>Supplier</th><th>Category</th><th>Open orders</th><th>Lead time</th><th>Monthly spend</th><th>Performance</th><th>Status</th></tr></thead><tbody>{filtered.map((supplier) => <tr key={supplier.id}><td><div className="supplier-name-cell"><span>{supplier.initials}</span><div><strong>{supplier.name}</strong><small>{supplier.id}</small></div></div></td><td><span className="supplier-category">{supplier.category}</span></td><td><strong>{supplier.orders}</strong> <small>orders</small></td><td><div className="supplier-lead"><Clock3 size={13} /> {supplier.leadTime} days</div></td><td className="supplier-spend">{formatCurrency(supplier.spend)}</td><td><div className="supplier-rating"><Star size={13} fill="currentColor" /> <strong>{supplier.rating > 0 ? supplier.rating.toFixed(1) : "Not rated"}</strong><span>/ 5</span></div></td><td><span className={`badge ${supplier.status === "Active" ? "badge-success" : "badge-warning"}`}><i className="supplier-status-dot" />{supplier.status}</span></td></tr>)}</tbody></table>{filtered.length === 0 && <div className="supplier-empty"><Search size={18} /><strong>No suppliers found</strong><span>Adjust the search or filters and try again.</span></div>}</div></section>
    <div className="supplier-footnote"><ArrowDownRight size={13} /> Ratings and spend shown here are workspace examples.</div>
    {toast && <div className="toast" role="status">{toast}<button type="button" onClick={() => setToast("")}>Dismiss</button></div>}
    {addDialog && (
      <div className="dialog-backdrop" role="presentation" onClick={() => setAddDialog(false)}>
        <form className="dialog" role="dialog" aria-modal="true" aria-label="Add supplier" onSubmit={addSupplier} onClick={(event) => event.stopPropagation()}>
          <div className="dialog-header">
            <div><div className="card-title">Add supplier</div><div className="card-subtitle">Create a local supplier record for review.</div></div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAddDialog(false)} aria-label="Close">Close</button>
          </div>
          <div className="dialog-body">
            <div className="form-group"><label className="form-label" htmlFor="supplier-name">Supplier name</label><input id="supplier-name" name="name" className="form-input" required maxLength={120} autoFocus /></div>
            <div className="grid-2">
              <div className="form-group"><label className="form-label" htmlFor="supplier-category">Category</label><input id="supplier-category" name="category" className="form-input" required maxLength={80} /></div>
              <div className="form-group"><label className="form-label" htmlFor="supplier-lead">Expected lead time (days)</label><input id="supplier-lead" name="leadTime" className="form-input" type="number" min="1" step="1" required /></div>
            </div>
            <p className="form-help">The supplier starts under review. This record is saved in this browser only.</p>
            <div className="dialog-actions"><button type="button" className="btn btn-secondary" onClick={() => setAddDialog(false)}>Cancel</button><button type="submit" className="btn btn-primary">Save supplier</button></div>
          </div>
        </form>
      </div>
    )}
  </div>;
}
