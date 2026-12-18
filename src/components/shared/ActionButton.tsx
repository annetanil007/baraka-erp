"use client";

import { useState } from "react";

type ActionButtonProps = { label: string; className?: string; children?: React.ReactNode };

export default function ActionButton({ label, className = "btn btn-secondary btn-sm", children }: ActionButtonProps) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={className} onClick={() => setOpen(true)}>{children || label}</button>
    {open && <div className="dialog-backdrop" role="presentation" onClick={() => setOpen(false)}><div className="dialog action-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}><div className="dialog-header"><div><div className="card-title">{label}</div><div className="card-subtitle">No change is saved</div></div><button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Close</button></div><div className="dialog-body"><p className="text-secondary">This control is a preview only. No record was changed. Connect it to an approved workflow before using it to update business data.</p><div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={() => setOpen(false)}>Close</button></div></div></div></div>}
  </>;
}
