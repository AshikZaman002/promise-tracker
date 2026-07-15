"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface PromiseRecord {
  id: string;
  politician: string;
  title: string;
  description: string;
  status: "kept" | "in_progress" | "broken";
  category: "Healthcare" | "Economy" | "Governance" | "Infrastructure";
  evidence_urls: string[];
  date_made: string | null;
  date_by: string | null;
  created_at: string;
  updated_at: string;
}

type Status = PromiseRecord["status"];
type Category = PromiseRecord["category"];

const STATUSES: Status[] = ["kept", "in_progress", "broken"];
const CATEGORIES: Category[] = ["Healthcare", "Economy", "Governance", "Infrastructure"];

interface FormData {
  politician: string;
  title: string;
  description: string;
  status: Status;
  category: Category;
  evidence_urls: string;
  date_made: string;
  date_by: string;
}

const EMPTY_FORM: FormData = {
  politician: "",
  title: "",
  description: "",
  status: "in_progress",
  category: "Healthcare",
  evidence_urls: "",
  date_made: "",
  date_by: "",
};

function PromiseForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: PromiseRecord;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<FormData>(() => {
    if (initial) {
      return {
        politician: initial.politician,
        title: initial.title,
        description: initial.description,
        status: initial.status,
        category: initial.category,
        evidence_urls: initial.evidence_urls.join("\n"),
        date_made: initial.date_made ?? "",
        date_by: initial.date_by ?? "",
      };
    }
    return EMPTY_FORM;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const body = {
      ...form,
      evidence_urls: form.evidence_urls
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      date_made: form.date_made || null,
      date_by: form.date_by || null,
    };

    try {
      const url = initial
        ? `/api/promises/${initial.id}`
        : "/api/promises";
      const method = initial ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Save failed");
        return;
      }

      onSaved();
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
        {initial ? "Edit Promise" : "Add New Promise"}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Politician</label>
          <input
            type="text"
            value={form.politician}
            onChange={(e) => setForm({ ...form, politician: e.target.value })}
            required
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Title</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Description</label>
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          required
          rows={3}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as Status })}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Category</label>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Date Made</label>
          <input
            type="date"
            value={form.date_made}
            onChange={(e) => setForm({ ...form, date_made: e.target.value })}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Date By (deadline)</label>
          <input
            type="date"
            value={form.date_by}
            onChange={(e) => setForm({ ...form, date_by: e.target.value })}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          Evidence URLs <span className="text-slate-400">(one per line)</span>
        </label>
        <textarea
          value={form.evidence_urls}
          onChange={(e) => setForm({ ...form, evidence_urls: e.target.value })}
          rows={3}
          placeholder="https://..."
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>

      {error && (
        <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : initial ? "Update Promise" : "Add Promise"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [promises, setPromises] = useState<PromiseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/check", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) router.replace("/admin/login");
        else setAuthChecked(true);
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  async function loadPromises() {
    setLoading(true);
    const { data } = await supabase
      .from("promises")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setPromises(data);
    setLoading(false);
  }

  useEffect(() => {
    if (authChecked) loadPromises();
  }, [authChecked]);

  async function handleDelete(id: string) {
    if (!confirm("Delete this promise? This cannot be undone.")) return;
    setDeleting(id);
    await fetch(`/api/promises/${id}`, { method: "DELETE" });
    setDeleting(null);
    loadPromises();
  }

  function handleLogout() {
    fetch("/api/admin/logout", { method: "POST" }).then(() => {
      router.push("/admin/login");
    });
  }

  if (!authChecked) return null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage tracked promises
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="text-sm text-blue-600 underline transition-colors hover:text-blue-700 dark:text-blue-400"
          >
            View public dashboard
          </a>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            Logout
          </button>
        </div>
      </div>

      {!showAddForm && (
        <button
          onClick={() => setShowAddForm(true)}
          className="mb-6 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
        >
          + Add New Promise
        </button>
      )}

      {showAddForm && (
        <div className="mb-8">
          <PromiseForm
            onSaved={() => {
              setShowAddForm(false);
              loadPromises();
            }}
            onCancel={() => setShowAddForm(false)}
          />
        </div>
      )}

      {editingId && (
        <div className="mb-8">
          <PromiseForm
            initial={promises.find((p) => p.id === editingId)}
            onSaved={() => {
              setEditingId(null);
              loadPromises();
            }}
            onCancel={() => setEditingId(null)}
          />
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading promises...</p>
      ) : promises.length === 0 ? (
        <p className="text-sm text-slate-400">
          No promises yet. Click &ldquo;+ Add New Promise&rdquo; to get started.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-900">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Title</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Politician</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Status</th>
                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Category</th>
                <th className="px-4 py-3 text-right font-medium text-slate-500 dark:text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {promises.map((p) => (
                <tr
                  key={p.id}
                  className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/50"
                >
                  <td className="max-w-[200px] truncate px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                    {p.title}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {p.politician}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        p.status === "kept"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                          : p.status === "broken"
                          ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
                          : "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400"
                      }`}
                    >
                      {p.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {p.category}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setEditingId(p.id)}
                        className="rounded px-2 py-1 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        disabled={deleting === p.id}
                        className="rounded px-2 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950"
                      >
                        {deleting === p.id ? "..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
