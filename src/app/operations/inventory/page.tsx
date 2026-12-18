"use client";

import { useMemo, useState } from "react";
import { mockInventory } from "@/lib/mock-data";
import { AlertTriangle, TrendingDown, ArrowRightLeft, Plus, Search, Boxes, PackageCheck, Clock3 } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import ActionButton from "@/components/shared/ActionButton";

const STATUS_CLASS: Record<string, string> = {
  OK: "badge-success",
  "Low Stock": "badge-warning",
  Critical: "badge-danger",
  "Transfer Opportunity": "badge-info",
};

export default function InventoryPage() {
  const [products, setProducts] = useLocalStorage("baraka:inventory", mockInventory);
  const [dialog, setDialog] = useState(false);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "attention" | "transfer">("all");
  const filteredProducts = useMemo(() => products.filter((product) => { const matchesSearch = [product.name, product.sku, product.oemNumber, product.barcode, product.fitment, product.category, product.branch].some((value) => String(value || "").toLowerCase().includes(search.toLowerCase())); const matchesFilter = stockFilter === "all" || (stockFilter === "transfer" ? product.status === "Transfer Opportunity" : product.status === "Critical" || product.status === "Low Stock"); return matchesSearch && matchesFilter; }), [products, search, stockFilter]);
  const critical = products.filter((p) => p.status === "Critical");
  const lowStock = products.filter((p) => p.status === "Low Stock");
  const addProduct = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "New product");
    const sku = String(form.get("sku") || "NEW-SKU");
    const category = String(form.get("category") || "General");
    const stock = Number(form.get("stock") || 0);
    const minStock = Number(form.get("minStock") || 0);
    const oemNumber = String(form.get("oemNumber") || "Review OEM");
    const barcode = String(form.get("barcode") || "Review barcode");
    const fitment = String(form.get("fitment") || "Universal");
    setProducts((current) => [{ id: `PROD-${String(500 + current.length).padStart(4, "0")}`, name, category, sku, oemNumber, barcode, fitment, stock, minStock, unit: "Units", branch: "Main Warehouse", avgDailyDemand: 0, supplierLeadDays: 0, status: stock <= minStock ? "Low Stock" : "OK", daysUntilShortfall: null }, ...current]);
    setDialog(false);
  };

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <span className="inventory-eyebrow">OPERATIONS · STOCK CONTROL</span><h2 className="page-title">Inventory</h2><p className="page-description">Find stock by item or branch, see what needs attention, and choose the next step.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setDialog(true)}><Plus size={13} /> Add item</button>
      </div>

      {/* Demand Projection Alerts */}
      {(critical.length > 0 || lowStock.length > 0) && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
          {critical.map((p) => (
            <div key={p.id} className="alert-banner danger">
              <AlertTriangle size={15} style={{ flexShrink: 0 }} />
              <div>
                <strong>{p.name} may run out before replenishment arrives.</strong> Only {p.daysUntilShortfall} day{p.daysUntilShortfall !== 1 ? "s" : ""} of stock cover · supplier lead time {p.supplierLeadDays} days.
              </div>
            </div>
          ))}
          {lowStock.map((p) => (
            <div key={p.id} className="alert-banner warning">
              <TrendingDown size={15} style={{ flexShrink: 0 }} />
              <div>
                <strong>{p.name} is running low.</strong> {p.daysUntilShortfall} days of stock cover · supplier lead time {p.supplierLeadDays} days.
              </div>
            </div>
          ))}
        </div>
      )}

      <section className="inventory-summary-row">
        <div className="inventory-summary-feature"><span><Boxes size={14} /> Items tracked</span><strong>{products.length}</strong><small>Across {new Set(products.map((product) => product.branch)).size} stock locations</small></div>
        <div className="inventory-summary-stat"><span>Low or critical</span><strong>{critical.length + lowStock.length}</strong><small>Items at or below reorder point</small></div>
        <div className="inventory-summary-stat"><span>Transfer opportunities</span><strong>{products.filter((product) => product.status === "Transfer Opportunity").length}</strong><small>Stock may be available elsewhere</small></div>
        <div className="inventory-summary-stat"><span><PackageCheck size={13} /> Healthy stock</span><strong>{products.filter((product) => product.status === "OK").length}</strong><small>Above minimum level</small></div>
      </section>
      <div className="inventory-section-heading"><div><h3>Stock by item</h3><p>Available quantity compared with the minimum level for each location.</p></div><span>{filteredProducts.length} items</span></div>
      <section className="inventory-control-bar">
        <div className="inventory-filter-tabs" role="group" aria-label="Filter inventory"><button type="button" className={stockFilter === "all" ? "active" : ""} onClick={() => setStockFilter("all")}>All items <span>{products.length}</span></button><button type="button" className={stockFilter === "attention" ? "active" : ""} onClick={() => setStockFilter("attention")}>Needs reorder <span>{critical.length + lowStock.length}</span></button><button type="button" className={stockFilter === "transfer" ? "active" : ""} onClick={() => setStockFilter("transfer")}>Transfer options <span>{products.filter((product) => product.status === "Transfer Opportunity").length}</span></button></div>
        <div className="search-bar inventory-search"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search item, SKU, OEM, barcode, branch…" /></div>
      </section>
      <div className="card inventory-table-card"><div className="table-container"><table className="data-table"><thead><tr><th>Item</th><th>Category</th><th>Location</th><th>Available stock</th><th>Stock cover</th><th>Supplier lead time</th><th>Status & next step</th></tr></thead><tbody>
        {filteredProducts.map((item) => { const stockPercent = Math.min(100, item.minStock > 0 ? (item.stock / item.minStock) * 100 : 100); const attention = item.status === "Critical" || item.status === "Low Stock"; return <tr key={item.id}>
          <td><div className="inventory-product-cell"><span className="inventory-product-icon"><Boxes size={15} /></span><div><strong>{item.name}</strong><small>{item.sku} · {item.oemNumber}</small></div></div></td>
          <td><span className="tag">{item.category}</span></td><td>{item.branch}</td>
          <td><div className="inventory-quantity"><strong className={attention ? "attention" : ""}>{item.stock} {item.unit}</strong><small>minimum {item.minStock}</small><div className="inventory-stock-meter"><i className={attention ? "attention" : ""} style={{ width: `${stockPercent}%` }} /></div></div></td>
          <td><span className={`inventory-cover ${item.daysUntilShortfall !== null && item.daysUntilShortfall <= 2 ? "urgent" : ""}`}><Clock3 size={12} />{item.daysUntilShortfall === null ? "No immediate risk" : `${item.daysUntilShortfall} day${item.daysUntilShortfall === 1 ? "" : "s"}`}</span></td>
          <td>{item.supplierLeadDays ? `${item.supplierLeadDays} days` : "Not set"}</td>
          <td><div className="inventory-next-step"><span className={`badge ${STATUS_CLASS[item.status] ?? "badge-muted"}`}>{item.status}</span>{attention && <button type="button" onClick={() => setDialog(true)}>Plan reorder <Plus size={11} /></button>}{item.status === "Transfer Opportunity" && <ActionButton label={`Transfer ${item.name}`} className="btn btn-accent btn-sm"><ArrowRightLeft size={11} /> Plan transfer</ActionButton>}</div></td>
        </tr>; })}
        {filteredProducts.length === 0 && <tr><td colSpan={7}><div className="inventory-empty"><Search size={18} /><strong>No items found</strong><span>Change your search or filter to see more stock.</span></div></td></tr>}
      </tbody></table></div></div>
      {dialog && <div className="dialog-backdrop" role="presentation" onClick={() => setDialog(false)}><form className="dialog" role="dialog" aria-modal="true" onSubmit={addProduct} onClick={(event) => event.stopPropagation()}>
        <div className="dialog-header"><div><div className="card-title">Add product</div><div className="card-subtitle">Create a stock item for the main warehouse.</div></div><button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog(false)}>Close</button></div>
        <div className="dialog-body"><div className="form-group"><label className="form-label" htmlFor="product-name">Product name</label><input id="product-name" name="name" className="form-input" placeholder="e.g. Brake pad set" required autoFocus /></div><div className="grid-2"><div className="form-group"><label className="form-label" htmlFor="product-sku">Internal SKU</label><input id="product-sku" name="sku" className="form-input" placeholder="SKU-001" required /></div><div className="form-group"><label className="form-label" htmlFor="product-category">Category</label><input id="product-category" name="category" className="form-input" placeholder="Brakes, filters..." required /></div></div><div className="grid-2"><div className="form-group"><label className="form-label" htmlFor="product-oem">OEM / part number</label><input id="product-oem" name="oemNumber" className="form-input" placeholder="e.g. 04465-0K240" required /></div><div className="form-group"><label className="form-label" htmlFor="product-barcode">Barcode</label><input id="product-barcode" name="barcode" className="form-input" inputMode="numeric" placeholder="Scan or enter barcode" required /></div></div><div className="form-group"><label className="form-label" htmlFor="product-fitment">Vehicle fitment</label><input id="product-fitment" name="fitment" className="form-input" placeholder="Make, model, year range, engine" required /></div><div className="grid-2"><div className="form-group"><label className="form-label" htmlFor="product-stock">Opening stock</label><input id="product-stock" name="stock" className="form-input" type="number" min="0" required /></div><div className="form-group"><label className="form-label" htmlFor="product-min-stock">Minimum stock</label><input id="product-min-stock" name="minStock" className="form-input" type="number" min="0" required /></div></div><div className="dialog-actions"><button type="button" className="btn btn-secondary" onClick={() => setDialog(false)}>Cancel</button><button className="btn btn-primary" type="submit">Save product</button></div></div>
      </form></div>}
    </div>
  );
}
