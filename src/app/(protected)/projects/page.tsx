"use client";

import { useState, useRef, useEffect } from "react";
import {
  useProjects,
  useCreateProject,
  useUpdateProject,
  useDeleteProject,
  type Project,
  type ProjectPayload,
} from "@/hooks/useProjects";
import { useAssistants } from "@/hooks/useAssistants";
import { usePhoneNumbers } from "@/hooks/usePhoneNumbers";

// ─── Local types ──────────────────────────────────────────────────────────────

interface Agent {
  id: string;
  agent_name: string;
  agent_status: string;
  agent_welcome_message?: string;
}

interface ProjectFormData {
  name: string;
  phoneNumber: string;
  agentId: string;
  agentName: string;
  agentStatus: string;
  agentWelcomeMessage: string;
  description: string;
}

// ─── Modal ────────────────────────────────────────────────────────────────────

function ProjectModal({
  open,
  onClose,
  onSave,
  agents,
  agentsLoading,
  initial,
  saving,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: ProjectFormData) => void;
  agents: Agent[];
  agentsLoading: boolean;
  initial?: Project | null;
  saving: boolean;
}) {
  if (!open) return null;
  return (
    <ProjectModalInner
      key={(initial?._id ?? "new")}
      onClose={onClose}
      onSave={onSave}
      agents={agents}
      agentsLoading={agentsLoading}
      initial={initial}
      saving={saving}
    />
  );
}

function ProjectModalInner({
  onClose,
  onSave,
  agents,
  agentsLoading,
  initial,
  saving,
}: {
  onClose: () => void;
  onSave: (data: ProjectFormData) => void;
  agents: Agent[];
  agentsLoading: boolean;
  initial?: Project | null;
  saving: boolean;
}) {
  const isEdit = !!initial;
  const [form, setForm] = useState<ProjectFormData>({
    name: initial?.name ?? "",
    phoneNumber: initial?.phoneNumber ?? "",
    agentId: initial?.agentId ?? "",
    agentName: initial?.agentName ?? "",
    agentStatus: initial?.agentStatus ?? "",
    agentWelcomeMessage: initial?.agentWelcomeMessage ?? "",
    description: initial?.description ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const { data: phoneNumbers = [], isLoading: phoneLoading } = usePhoneNumbers();

  useEffect(() => {
    setTimeout(() => nameRef.current?.focus(), 80);
  }, []);

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  function handleAgentChange(agentId: string) {
    const agent = agents.find((a) => a.id === agentId);
    setForm((f) => ({
      ...f,
      agentId: agentId,
      agentName: agent?.agent_name ?? "",
      agentStatus: agent?.agent_status ?? "",
      agentWelcomeMessage: agent?.agent_welcome_message ?? "",
    }));
  }

  function handlePhoneChange(phoneNumber: string) {
    const selected = phoneNumbers.find((p) => p.phone_number === phoneNumber);
    setForm((f) => ({ ...f, phoneNumber }));
    // Auto-fill the linked agent if Bolna has one attached to this number
    if (selected?.agent_id) {
      handleAgentChange(selected.agent_id);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Project name is required");
      nameRef.current?.focus();
      return;
    }
    setError(null);
    onSave(form);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => { if (!saving) onClose(); }}
      />

      {/* Panel */}
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h2 className="text-lg font-bold text-slate-900">
            {isEdit ? "Edit Project" : "New Project"}
          </h2>
          <button
            onClick={() => { if (!saving) onClose(); }}
            disabled={saving}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-40"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
          <div className="px-6 py-5 space-y-4">
            {/* Project name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Project name <span className="text-red-500">*</span>
              </label>
              <input
                ref={nameRef}
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Customer Support Campaign"
                maxLength={100}
                className={[
                  "w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder-slate-400",
                  "focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition",
                  error ? "border-red-400" : "border-slate-200",
                ].join(" ")}
              />
              {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
            </div>

            {/* Phone number — Bolna API dropdown only */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Phone number
              </label>
              {phoneLoading ? (
                <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              ) : phoneNumbers.length > 0 ? (
                <>
                  <select
                    value={form.phoneNumber}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                  >
                    <option value="">— Select a phone number —</option>
                    {phoneNumbers.map((p) => (
                      <option key={p.id} value={p.phone_number}>
                        {p.phone_number}
                        {p.country ? ` (${p.country})` : ""}
                        {p.agent_name ? ` → ${p.agent_name}` : ""}
                      </option>
                    ))}
                  </select>
                  {form.phoneNumber && (() => {
                    const sel = phoneNumbers.find((p) => p.phone_number === form.phoneNumber);
                    return sel?.agent_name ? (
                      <p className="mt-1 text-xs text-indigo-600">
                        → Agent <span className="font-semibold">{sel.agent_name}</span> will be auto-linked
                      </p>
                    ) : null;
                  })()}
                </>
              ) : (
                <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200">
                  <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                  </svg>
                  <p className="text-xs text-slate-500">
                    No phone numbers found in your Bolna account. Assign a number to an agent in Bolna dashboard to see it here.
                  </p>
                </div>
              )}
            </div>

            {/* Assistant selector */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Linked assistant
              </label>
              {agentsLoading ? (
                <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              ) : (
                <select
                  value={form.agentId}
                  onChange={(e) => handleAgentChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                >
                  <option value="">— No assistant linked —</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.agent_name} {a.agent_status === "processed" ? "✓" : "(processing)"}
                    </option>
                  ))}
                </select>
              )}
              {form.agentId && (
                <div className="mt-2 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-100">
                  <p className="text-xs font-medium text-indigo-700">ID: <span className="font-mono">{form.agentId}</span></p>
                  {form.agentWelcomeMessage && (
                    <p className="text-xs text-indigo-500 mt-0.5 truncate">
                      Welcome: &quot;{form.agentWelcomeMessage}&quot;
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Brief notes about this project…"
                rows={3}
                maxLength={500}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition resize-none"
              />
            </div>
          </div>

          {/* Footer buttons */}
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2.5 shrink-0 bg-slate-50">
            <button
              type="button"
              onClick={() => { if (!saving) onClose(); }}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 active:bg-indigo-800 transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {saving && (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
                </svg>
              )}
              {isEdit ? "Save changes" : "Create project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete confirm ───────────────────────────────────────────────────────────

function DeleteConfirm({
  project,
  onClose,
  onConfirm,
  deleting,
}: {
  project: Project;
  onClose: () => void;
  onConfirm: () => void;
  deleting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { if (!deleting) onClose(); }} />
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl p-6">
        <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>
        <h3 className="text-center text-lg font-bold text-slate-900 mb-1">Delete project?</h3>
        <p className="text-center text-sm text-slate-500 mb-6">
          &quot;{project.name}&quot; will be permanently deleted. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => { if (!deleting) onClose(); }}
            disabled={deleting}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {deleting && (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
              </svg>
            )}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Table Skeleton ──────────────────────────────────────────────────────────

function ProjectTableSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl shadow border border-gray-200">
      <div className="h-12 bg-gray-50 border-b-2 border-indigo-500" />
      <div className="divide-y divide-slate-100">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4 animate-pulse">
            <div className="w-6 h-3 bg-slate-100 rounded" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 bg-slate-100 rounded w-1/3" />
              <div className="h-3 bg-slate-100 rounded w-1/5" />
            </div>
            <div className="w-24 h-3 bg-slate-100 rounded hidden md:block" />
            <div className="w-32 h-3 bg-slate-100 rounded hidden md:block" />
            <div className="w-16 h-5 bg-slate-100 rounded hidden lg:block" />
            <div className="w-20 h-3 bg-slate-100 rounded hidden lg:block" />
            <div className="w-16 h-3 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProjectsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading: loading, isError, error, refetch } = useProjects({ search, page, limit });
  const projects = data?.projects ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const { data: agents = [], isLoading: agentsLoading } = useAssistants();

  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  function openCreate() {
    setEditTarget(null);
    setModalOpen(true);
  }

  function openEdit(project: Project) {
    setEditTarget(project);
    setModalOpen(true);
  }

  async function handleSave(form: ProjectFormData) {
    const payload: ProjectPayload = {
      name: form.name.trim(),
      phoneNumber: form.phoneNumber.trim() || null,
      agentId: form.agentId || null,
      agentName: form.agentName || null,
      agentStatus: form.agentStatus || null,
      agentWelcomeMessage: form.agentWelcomeMessage || null,
      description: form.description.trim() || null,
    };

    if (editTarget) {
      await updateProject.mutateAsync({ id: editTarget._id, payload });
    } else {
      await createProject.mutateAsync(payload);
    }
    setModalOpen(false);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteProject.mutateAsync(deleteTarget._id);
    setDeleteTarget(null);
  }

  const saving = createProject.isPending || updateProject.isPending;
  const deleting = deleteProject.isPending;

  return (
    <>
      <div className="fade-up flex flex-col h-full">
        {/* Toolbar */}
        <div className="flex items-center gap-2 px-4 sm:px-6 lg:px-8 pt-4 pb-3 shrink-0">
          <div className="relative flex-1 min-w-0">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              placeholder="Search by name, assistant, phone…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            />
            {searchInput && (
              <button onClick={() => { setSearchInput(""); setSearch(""); }} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            )}
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold shadow-sm hover:bg-indigo-700 active:bg-indigo-800 transition-colors shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span className="hidden sm:inline">New Project</span>
          </button>
        </div>

        {/* ── Content ── */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 pb-8">
          {loading ? (
            <ProjectTableSkeleton />
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-800 mb-1">Failed to load</h3>
              <p className="text-sm text-slate-500 mb-4 max-w-xs">{(error as Error)?.message}</p>
              <button
                onClick={() => refetch()}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* ── Mobile cards (md:hidden) ── */}
              <div className="md:hidden">
                {projects.length === 0 ? (
                  <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"/></svg>
                    </div>
                    {search ? (
                      <>
                        <h3 className="text-lg font-semibold text-slate-800 mb-1">No results</h3>
                        <p className="text-sm text-slate-500 mb-4">No projects match &quot;{search}&quot;</p>
                        <button onClick={() => { setSearchInput(""); setSearch(""); }} className="text-sm text-indigo-600 hover:underline">Clear search</button>
                      </>
                    ) : (
                      <>
                        <h3 className="text-lg font-semibold text-slate-800 mb-1">No projects yet</h3>
                        <p className="text-sm text-slate-500 mb-4 max-w-xs">Create a project to organise your phone numbers and assistants together.</p>
                        <button onClick={openCreate} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors">Create first project</button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {projects.map((project, index) => (
                      <div key={project._id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                        <div className="flex items-start gap-3 mb-3">
                          <div className="w-9 h-9 rounded-xl bg-linear-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0">
                            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"/></svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{project.name}</p>
                            {project.description && <p className="text-xs text-slate-400 truncate">{project.description}</p>}
                          </div>
                          {project.agentStatus && (
                            <span className={`shrink-0 inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${project.agentStatus==="processed" ? "bg-green-50 text-green-700 border-green-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                              {project.agentStatus==="processed" ? "Ready" : "Processing"}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-3">
                          {project.phoneNumber && <div><span className="text-gray-400">Phone: </span><span className="font-mono text-gray-700">{project.phoneNumber}</span></div>}
                          {project.agentName && <div><span className="text-gray-400">Agent: </span><span className="text-indigo-700 font-medium">{project.agentName}</span></div>}
                          <div><span className="text-gray-400">Created: </span><span className="text-gray-700">{new Date(project.createdAt).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</span></div>
                        </div>
                        <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                          <button onClick={() => openEdit(project)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"/></svg>
                            Edit
                          </button>
                          <button onClick={() => setDeleteTarget(project)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-red-50 text-red-600 border border-red-200 transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {/* Mobile pagination */}
                {total > 0 && (
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 tabular-nums">{(page-1)*limit+1}–{Math.min(page*limit,total)} of {total}</span>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1}
                        className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 disabled:opacity-40 transition-colors">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
                      </button>
                      <span className="text-sm font-semibold text-slate-700 tabular-nums min-w-10 text-center">{page}/{totalPages||1}</span>
                      <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages}
                        className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 disabled:opacity-40 transition-colors">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Desktop table (hidden md:block) ── */}
              <div className="hidden md:block overflow-hidden rounded-xl shadow border border-gray-200">
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b-2 border-indigo-500">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 w-12">No.</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200">Project Name</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden lg:table-cell">Phone Number</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden lg:table-cell">Assistant</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden xl:table-cell">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap border-r border-gray-200 hidden xl:table-cell">Created</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wide whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center">
                          <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"/></svg>
                        </div>
                        {search ? (
                          <>
                            <h3 className="text-lg font-semibold text-slate-800">No results</h3>
                            <p className="text-sm text-slate-500">No projects match &quot;{search}&quot;</p>
                            <button onClick={() => { setSearchInput(""); setSearch(""); }} className="text-sm text-indigo-600 hover:underline">Clear search</button>
                          </>
                        ) : (
                          <>
                            <h3 className="text-lg font-semibold text-slate-800">No projects yet</h3>
                            <p className="text-sm text-slate-500 max-w-xs">Create a project to organise your phone numbers and assistants together.</p>
                            <button onClick={openCreate} className="mt-1 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors">Create first project</button>
                          </>
                        )}
                      </div>
                    </td></tr>
                  ) : projects.map((project, index) => (
                    <tr key={project._id} className="hover:bg-indigo-50 transition-colors group">
                      <td className="px-4 py-3 text-slate-400 text-xs border-r border-gray-200 tabular-nums">{(page-1)*limit+index+1}</td>
                      <td className="px-4 py-3 border-r border-gray-200">
                        <p className="font-semibold text-slate-900">{project.name}</p>
                        {project.description && <p className="text-xs text-slate-400 truncate max-w-48">{project.description}</p>}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-slate-600 font-mono text-xs border-r border-gray-200">{project.phoneNumber ?? <span className="text-slate-300">—</span>}</td>
                      <td className="px-4 py-3 hidden lg:table-cell border-r border-gray-200">
                        {project.agentId ? <div><p className="text-sm font-medium text-indigo-700">{project.agentName ?? "Linked"}</p><p className="text-xs text-slate-400 font-mono truncate max-w-32">{project.agentId}</p></div> : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell border-r border-gray-200">
                        {project.agentStatus ? <span className={["inline-flex px-2 py-0.5 rounded-full text-xs font-medium border",project.agentStatus==="processed" ? "bg-green-50 text-green-700 border-green-200" : "bg-amber-50 text-amber-700 border-amber-200"].join(" ")}>{project.agentStatus==="processed" ? "Ready" : "Processing"}</span> : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell text-slate-500 text-xs border-r border-gray-200">{new Date(project.createdAt).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 justify-end">
                          <button onClick={() => openEdit(project)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"/></svg>
                            Edit
                          </button>
                          <button onClick={() => setDeleteTarget(project)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {total > 0 && (
                  <tfoot>
                    <tr>
                      <td colSpan={7} className="px-4 py-2.5 bg-gray-50 border-t border-gray-200">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-slate-500 tabular-nums">{(page-1)*limit+1}–{Math.min(page*limit,total)} of {total}</span>
                          <div className="flex items-center gap-2">
                            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                              className="px-2 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition">
                              {[10,20,50,100].map(n=><option key={n} value={n}>{n}/page</option>)}
                            </select>
                            <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white disabled:opacity-40 transition-colors">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
                              Prev
                            </button>
                            <span className="text-sm font-medium text-slate-700 tabular-nums px-1">{page}/{totalPages||1}</span>
                            <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white disabled:opacity-40 transition-colors">
                              Next
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
              </div>
            </div>
            </>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      <ProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        agents={agents}
        agentsLoading={agentsLoading}
        initial={editTarget}
        saving={saving}
      />

      {deleteTarget && (
        <DeleteConfirm
          project={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          deleting={deleting}
        />
      )}
    </>
  );
}
