import Link from "next/link";
import {
  ArrowUpRight, CheckCircle2, ClipboardList, Clock3, PackageCheck,
  Plus, ShieldAlert, ShoppingCart,
} from "lucide-react";
import { mockApprovals, mockExceptions, mockInventory } from "@/lib/mock-data";

const employeeTasks = [
  { title: "Complete receiving check", detail: "Verify 24 units against GRN-2026-00112", href: "/procurement/receiving", icon: PackageCheck, tone: "warning" },
  { title: "Prepare purchase request", detail: "Industrial Filter Type A needs replenishment", href: "/procurement/requests", icon: ShoppingCart, tone: "info" },
  { title: "Review assigned exception", detail: "Invoice mismatch requires supporting documents", href: "/control/exceptions/EX-2026-00184", icon: ShieldAlert, tone: "danger" },
];

export default function EmployeeWorkspacePage() {
  const pendingApprovals = mockApprovals.filter((approval) => approval.status === "Pending");
  const assignedExceptions = mockExceptions.filter((exception) => exception.assignedTo === "Accounts Team" || exception.assignedTo === "Procurement");
  const lowStock = mockInventory.filter((item) => item.status !== "OK").slice(0, 3);

  return (
    <div className="employee-workspace">
      <section className="employee-hero">
        <div>
          <div className="eyebrow"><ClipboardList size={13} /> YOUR SHIFT · HEAD OFFICE</div>
          <h1 className="page-title">Good evening, Ahmed</h1>
          <p className="page-description">Start with the next task below. If you’re blocked, open the task and add an update.</p>
        </div>
        <Link className="btn btn-primary btn-sm" href="/procurement/requests"><Plus size={14} /> Request stock</Link>
      </section>

      <section className="employee-shift-strip">
        <div className="employee-shift-welcome"><span>YOUR DAY AT A GLANCE</span><strong>3 tasks to move forward</strong><small>Two tasks are operational; one needs a document check.</small></div>
        <div><span>Waiting on others</span><strong>{pendingApprovals.length}</strong><small>Manager review</small></div>
        <div><span>Issues assigned</span><strong>{assignedExceptions.length}</strong><small>Need an update</small></div>
      </section>

      <div className="employee-main-grid">
        <section className="card">
          <div className="card-header">
            <div><div className="card-title">Your next tasks</div><div className="card-subtitle">Open a task for details and instructions</div></div>
            <span className="badge badge-warning">3 to do</span>
          </div>
          <div className="employee-task-list">
            {employeeTasks.map((task) => (
              <Link className="employee-task" href={task.href} key={task.title}>
                <span className={`employee-task-icon ${task.tone}`}><task.icon size={16} /></span>
                <span><strong>{task.title}</strong><small>{task.detail}</small></span>
                <ArrowUpRight size={14} />
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div><div className="card-title">Do something else</div><div className="card-subtitle">Shortcuts for common work</div></div>
          </div>
          <div className="employee-quick-actions">
            <Link href="/operations/sales"><Plus size={15} /> Create sales order</Link>
            <Link href="/procurement/requests"><ShoppingCart size={15} /> Request stock</Link>
            <Link href="/procurement/receiving"><PackageCheck size={15} /> Record receiving</Link>
            <Link href="/control/exceptions"><ShieldAlert size={15} /> Report an issue</Link>
          </div>
        </section>
      </div>

      <div className="employee-secondary-grid">
        <section className="card">
          <div className="card-header"><div><div className="card-title">Stock to watch</div><div className="card-subtitle">Items close to their minimum level</div></div><Link href="/operations/inventory" className="text-link">View inventory <ArrowUpRight size={12} /></Link></div>
          <div className="employee-list">{lowStock.map((item) => <div className="employee-list-row" key={item.id}><PackageCheck size={15} /><span><strong>{item.name}</strong><small>{item.stock} {item.unit} remaining · {item.branch}</small></span><span className="badge badge-warning">{item.status}</span></div>)}</div>
        </section>
        <section className="card">
          <div className="card-header"><div><div className="card-title">Shift checklist</div><div className="card-subtitle">A simple handover reminder</div></div></div>
          <div className="employee-list">
            <div className="employee-list-row"><Clock3 size={15} /><span><strong>Morning handover</strong><small>Completed · 08:15</small></span><CheckCircle2 size={15} className="employee-complete" /></div>
            <div className="employee-list-row"><Clock3 size={15} /><span><strong>Check today’s receiving</strong><small>Confirm quantities against the delivery note</small></span><span className="badge badge-warning">Due soon</span></div>
            <div className="employee-list-row"><Clock3 size={15} /><span><strong>Handover notes</strong><small>Leave a short update for the next shift</small></span><span className="badge badge-neutral">Pending</span></div>
          </div>
        </section>
      </div>
    </div>
  );
}
