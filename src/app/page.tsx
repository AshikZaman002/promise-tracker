"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";

// ─── Type Definitions ───────────────────────────────────────────────────────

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

interface MetricCard {
  label: string;
  value: number;
  color: string;
}

interface FilterState {
  status: "all" | "kept" | "in_progress" | "broken";
  category: "all" | "Healthcare" | "Economy" | "Governance" | "Infrastructure";
}

const STATUS_OPTIONS: { value: FilterState["status"]; label: string }[] = [
  { value: "all", label: "All Statuses" },
  { value: "kept", label: "Kept" },
  { value: "in_progress", label: "In Progress" },
  { value: "broken", label: "Broken" },
];

const CATEGORY_OPTIONS: { value: FilterState["category"]; label: string }[] = [
  { value: "all", label: "All Categories" },
  { value: "Healthcare", label: "Healthcare" },
  { value: "Economy", label: "Economy" },
  { value: "Governance", label: "Governance" },
  { value: "Infrastructure", label: "Infrastructure" },
];

// ─── Status Badge Styling ───────────────────────────────────────────────────

const STATUS_BADGE: Record<
  string,
  { bg: string; text: string; dot: string }
> = {
  kept: {
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    text: "text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  in_progress: {
    bg: "bg-sky-50 dark:bg-sky-950/40",
    text: "text-sky-700 dark:text-sky-400",
    dot: "bg-sky-500",
  },
  broken: {
    bg: "bg-red-50 dark:bg-red-950/40",
    text: "text-red-700 dark:text-red-400",
    dot: "bg-red-500",
  },
};

// ─── Helper ─────────────────────────────────────────────────────────────────

function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : plural ?? `${singular}s`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "No date set";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// ─── Loading Skeleton ───────────────────────────────────────────────────────

function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center gap-2">
        <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-5 w-28 rounded-full bg-slate-200 dark:bg-slate-700" />
      </div>
      <div className="mb-2 h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mb-1 h-4 w-full rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mb-4 h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function MetricHeader({ metrics }: { metrics: MetricCard[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {metrics.map((m) => (
        <div
          key={m.label}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900"
        >
          <p className="text-xs font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
            {m.label}
          </p>
          <p
            className="mt-1 text-3xl font-bold tabular-nums"
            style={{ color: m.color }}
          >
            {m.value}
          </p>
        </div>
      ))}
    </div>
  );
}

function FilterPanel({
  filters,
  onChange,
}: {
  filters: FilterState;
  onChange: (f: FilterState) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <label
          htmlFor="status-filter"
          className="text-xs font-medium text-slate-500 dark:text-slate-400"
        >
          Status
        </label>
        <select
          id="status-filter"
          value={filters.status}
          onChange={(e) =>
            onChange({ ...filters, status: e.target.value as FilterState["status"] })
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <label
          htmlFor="category-filter"
          className="text-xs font-medium text-slate-500 dark:text-slate-400"
        >
          Category
        </label>
        <select
          id="category-filter"
          value={filters.category}
          onChange={(e) =>
            onChange({
              ...filters,
              category: e.target.value as FilterState["category"],
            })
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {(filters.status !== "all" || filters.category !== "all") && (
        <button
          onClick={() => onChange({ status: "all", category: "all" })}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

function PromiseCard({ promise }: { promise: PromiseRecord }) {
  const badge = STATUS_BADGE[promise.status];

  return (
    <article className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.bg} ${badge.text}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
          {promise.status.replace("_", " ")}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
          {promise.category}
        </span>
      </div>

      <h3 className="mb-1 text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
        {promise.title}
      </h3>

      <p className="mb-1 text-xs text-slate-500 dark:text-slate-400">
        {promise.politician}
      </p>

      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {promise.description}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800">
        <span>
          Made: {formatDate(promise.date_made)}
          {promise.date_by ? ` · By: ${formatDate(promise.date_by)}` : ""}
        </span>
      </div>

      {promise.evidence_urls.length > 0 && (
        <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            Evidence ({promise.evidence_urls.length} {pluralize(promise.evidence_urls.length, "source")})
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {promise.evidence_urls.map((url, idx) => (
              <li key={idx}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block max-w-[200px] truncate rounded-md bg-slate-100 px-2 py-1 text-xs text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700 dark:hover:text-blue-300"
                  title={url}
                >
                  {getDomain(url)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

function EmptyState({ filters }: { filters: FilterState }) {
  const hasFilters = filters.status !== "all" || filters.category !== "all";
  return (
    <div className="col-span-full flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 p-12 dark:border-slate-800">
      <p className="text-lg font-medium text-slate-500 dark:text-slate-400">
        No promises found
      </p>
      <p className="mt-1 text-sm text-slate-400 dark:text-slate-500">
        {hasFilters
          ? "Try adjusting your filters to see more results."
          : "The database is currently empty."}
      </p>
    </div>
  );
}

function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/50">
      <p className="text-sm font-medium text-red-700 dark:text-red-400">
        Failed to load promises
      </p>
      <p className="mt-1 text-xs text-red-500 dark:text-red-400">{message}</p>
      <button
        onClick={onRetry}
        className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-red-700"
      >
        Retry
      </button>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [promises, setPromises] = useState<PromiseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    status: "all",
    category: "all",
  });

  async function fetchPromises() {
    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from("promises")
      .select("*")
      .order("created_at", { ascending: false });

    if (err) {
      setError(err.message);
      setPromises([]);
    } else {
      setPromises(data ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchPromises();
  }, []);

  const filtered = useMemo(() => {
    let result = promises;

    if (filters.status !== "all") {
      result = result.filter((p) => p.status === filters.status);
    }

    if (filters.category !== "all") {
      result = result.filter((p) => p.category === filters.category);
    }

    return result;
  }, [promises, filters]);

  const counts = useMemo(() => {
    const total = promises.length;
    const kept = promises.filter((p) => p.status === "kept").length;
    const inProgress = promises.filter((p) => p.status === "in_progress").length;
    const broken = promises.filter((p) => p.status === "broken").length;
    return { total, kept, inProgress, broken };
  }, [promises]);

  const metrics: MetricCard[] = [
    { label: "Total Tracked", value: counts.total, color: "inherit" },
    { label: "Kept", value: counts.kept, color: "#10b981" },
    { label: "In Progress", value: counts.inProgress, color: "#0ea5e9" },
    { label: "Broken", value: counts.broken, color: "#ef4444" },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          Promise Tracker
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          A data-driven, nonpartisan accountability dashboard monitoring political
          promises with verifiable evidence sourcing.
        </p>
      </div>

      {/* Metrics */}
      <section className="mb-8">
        <MetricHeader metrics={metrics} />
      </section>

      {/* Filters */}
      <section className="mb-6">
        <FilterPanel filters={filters} onChange={setFilters} />
      </section>

      {/* Results */}
      <section>
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <ErrorBanner message={error} onRetry={fetchPromises} />
        ) : filtered.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <EmptyState filters={filters} />
          </div>
        ) : (
          <>
            <p className="mb-4 text-xs text-slate-400 dark:text-slate-500">
              Showing {filtered.length} of {promises.length}{" "}
              {pluralize(promises.length, "promise")}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((promise) => (
                <PromiseCard key={promise.id} promise={promise} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 pt-6 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
        <p>
          Promise Tracker &mdash; Data sourced from publicly available records.
          All evidence links point to verified third-party sources.
        </p>
        <p className="mt-1">
          This is a nonpartisan transparency tool. No endorsements implied.
        </p>
      </footer>
    </main>
  );
}
