"use client";

import { useState, useTransition } from "react";
import { MoreHorizontal, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createApplicationAction, deleteApplicationAction } from "@/app/actions";
import type { Application } from "@/lib/db/schema";

export function ApplicationsManager({ applications, compact = false }: { applications: Application[]; compact?: boolean }) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await createApplicationAction(new FormData(form));
      if (!result.ok) {
        setError(result.error ?? "Could not create application.");
        return;
      }
      form.reset();
      setIsModalOpen(false);
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    setMenuId(null);
    startTransition(async () => {
      await deleteApplicationAction(id);
      router.refresh();
    });
  }

  return (
    <>
      <div className="section-header">
        <h2>{compact ? "Your applications" : "Applications"}</h2>
        {compact ? <Link href="/admin">Manage all</Link> : <button className="button button-primary" type="button" onClick={() => setIsModalOpen(true)}><Plus size={15} /> Add application</button>}
      </div>
      <div className="apps-table">
        <div className="apps-table-head"><span>Application</span><span>Client ID</span><span>Created</span><span>Status</span><span /></div>
        {applications.length ? applications.slice(0, compact ? 4 : undefined).map((app) => (
          <div className="app-row" key={app.id}>
            <div className="app-name"><span className="app-icon">{app.name.slice(0, 1).toUpperCase()}</span><div><strong>{app.name}</strong><span>{app.description}</span></div></div>
            <span className="client-id">{app.clientId}</span>
            <span className="app-users">{app.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
            <span className={`status ${app.status === "paused" ? "paused" : ""}`}>{app.status === "paused" ? "Paused" : "Active"}</span>
            <div style={{ position: "relative" }}>
              <button className="row-action" type="button" aria-label={`Actions for ${app.name}`} onClick={() => setMenuId(menuId === app.id ? null : app.id)}><MoreHorizontal size={16} /></button>
              {menuId === app.id ? <div style={{ position: "absolute", top: 34, right: 0, zIndex: 2, width: 125, padding: 5, border: "1px solid var(--line)", borderRadius: 7, background: "#202735", boxShadow: "0 8px 25px rgba(0,0,0,.3)" }}><button className="button button-ghost" style={{ width: "100%", justifyContent: "flex-start", fontSize: 11 }} type="button" onClick={() => handleDelete(app.id)}>Remove app</button></div> : null}
            </div>
          </div>
        )) : <div className="empty-state"><p>No applications yet.</p><button className="button button-secondary" type="button" onClick={() => setIsModalOpen(true)}>Add your first app</button></div>}
      </div>
      {isModalOpen ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsModalOpen(false); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-app-title">
            <div className="modal-head"><div><h2 id="add-app-title">Add an application</h2><p>Give your app an identity and Y4 will issue its client credentials.</p></div><button className="modal-close" type="button" aria-label="Close" onClick={() => setIsModalOpen(false)}><X size={16} /></button></div>
            <form onSubmit={handleCreate}>
              <div className="form-stack">
                <div className="field"><label htmlFor="app-name">Application name</label><input id="app-name" name="name" placeholder="e.g. Y4 Studio" required /></div>
                <div className="field"><label htmlFor="app-description">Description</label><textarea id="app-description" name="description" placeholder="What is this app for?" required /></div>
                <div className="field"><label htmlFor="app-website">Website URL <span style={{ color: "var(--subtle)" }}>(optional)</span></label><input id="app-website" name="websiteUrl" type="url" placeholder="https://yourapp.com" /></div>
                {error ? <p className="form-error">{error}</p> : null}
              </div>
              <div className="modal-actions"><button className="button button-secondary" type="button" onClick={() => setIsModalOpen(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={isPending}>{isPending ? "Creating…" : "Create application"}</button></div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
