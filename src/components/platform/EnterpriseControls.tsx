"use client";

import { ChangeEvent, useRef, useState } from "react";
import { Download, FileJson, LockKeyhole, ShieldCheck, Upload } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";

type SettingsBackup = { exportedAt: string; retentionDays: number; mfaRequired: boolean; apiAccess: boolean };

export default function EnterpriseControls() {
  const [retentionDays, setRetentionDays] = useLocalStorage("baraka:retention-days", 365);
  const [mfaRequired, setMfaRequired] = useLocalStorage("baraka:mfa-required", false);
  const [apiAccess, setApiAccess] = useLocalStorage("baraka:api-access", false);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const notify = (text: string) => { setMessage(text); window.setTimeout(() => setMessage(""), 3000); };
  const exportSettings = () => {
    const backup: SettingsBackup = { exportedAt: new Date().toISOString(), retentionDays, mfaRequired, apiAccess };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    link.download = "baraka-settings-backup.json";
    link.click();
    URL.revokeObjectURL(link.href);
    notify("Browser policy preferences exported.");
  };
  const importSettings = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 32 * 1024) {
      notify("Settings file must be 32 KB or smaller.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as Partial<SettingsBackup>;
        if (typeof data.retentionDays !== "number" || !Number.isInteger(data.retentionDays) || data.retentionDays < 30 || data.retentionDays > 3650 || typeof data.mfaRequired !== "boolean" || typeof data.apiAccess !== "boolean") throw new Error("The settings file contains invalid values.");
        setRetentionDays(data.retentionDays);
        setMfaRequired(data.mfaRequired);
        setApiAccess(data.apiAccess);
        notify("Browser policy preferences imported.");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Unable to import settings backup.");
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  return <section className="enterprise-controls">
    <div className="section-heading">Enterprise controls <span className="section-heading-note">Local policy workspace · connect Supabase policies before production rollout</span></div>
    <div className="enterprise-control-grid">
      <div className="card enterprise-control-card"><div className="enterprise-control-heading"><ShieldCheck size={17} /><div><strong>Authentication posture</strong><span>Sign-in and multifactor enforcement are not connected in this open workspace.</span></div></div><label className="setting-toggle"><input type="checkbox" checked={mfaRequired} onChange={(event) => setMfaRequired(event.target.checked)} /><span>Require MFA policy</span></label><div className="setting-status">Preference saved in this browser; it does not change sign-in security.</div></div>
      <div className="card enterprise-control-card"><div className="enterprise-control-heading"><LockKeyhole size={17} /><div><strong>Data governance</strong><span>Define how long operational records remain available.</span></div></div><label className="form-label" htmlFor="retention-days">Retention period</label><div className="retention-input"><input id="retention-days" className="form-input" type="number" min={30} max={3650} value={retentionDays} onChange={(event) => setRetentionDays(Number(event.target.value))} /><span>days</span></div><div className="setting-status">Local target: {retentionDays} days. Automatic deletion is not configured.</div></div>
      <div className="card enterprise-control-card"><div className="enterprise-control-heading"><FileJson size={17} /><div><strong>Integration access</strong><span>This preference does not enable or disable an API connection.</span></div></div><label className="setting-toggle"><input type="checkbox" checked={apiAccess} onChange={(event) => setApiAccess(event.target.checked)} /><span>Enable API integration policy</span></label><div className="setting-status">{apiAccess ? "Local preference enabled; no API integration is connected." : "No API integration is connected."}</div></div>
    </div>
    <div className="enterprise-backup-bar"><div><strong>Preference export</strong><span>Export or restore these browser-only settings. This is not a data backup.</span></div><div className="enterprise-backup-actions"><button className="btn btn-secondary btn-sm" onClick={exportSettings}><Download size={13} /> Export settings</button><button className="btn btn-secondary btn-sm" onClick={() => fileInput.current?.click()}><Upload size={13} /> Import settings</button><input ref={fileInput} type="file" accept="application/json" onChange={importSettings} hidden /></div></div>
    {message && <div className="toast" role="status">{message}</div>}
  </section>;
}
