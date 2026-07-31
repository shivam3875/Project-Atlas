import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  GitCommit, Clock, ArrowRight, Zap,
  Route, Database, GitBranch, AlertTriangle,
  ChevronDown, ChevronUp, RefreshCw,
} from "lucide-react";
import { listSnapshots, compareSnapshots } from "../services/api";
import { LoadingSkeleton } from "../components/shared/LoadingSkeleton";
import type { Snapshot } from "../types";

interface SnapshotDiff {
  from: { commitHash: string; version: number; generatedAt: string };
  to: { commitHash: string; version: number; generatedAt: string };
  newFeatures: string[];
  removedFeatures: string[];
  modifiedFeatures: string[];
  newRoutes: string[];
  removedRoutes: string[];
  newCollections: string[];
  removedCollections: string[];
  newServices: string[];
  removedServices: string[];
  summary: { totalChanges: number; breakingChanges: number; isBreaking: boolean };
}

const CHANGE_TYPES = [
  { key: "newFeatures",      label: "New Features",       color: "#a6e3a1", sign: "+" },
  { key: "removedFeatures",  label: "Removed Features",   color: "#f38ba8", sign: "−" },
  { key: "modifiedFeatures", label: "Modified Features",  color: "#f9e2af", sign: "~" },
  { key: "newRoutes",        label: "New Routes",         color: "#89dceb", sign: "+" },
  { key: "removedRoutes",    label: "Removed Routes",     color: "#f38ba8", sign: "−" },
  { key: "newCollections",   label: "New Collections",    color: "#a6e3a1", sign: "+" },
  { key: "removedCollections",label:"Removed Collections",color: "#f38ba8", sign: "−" },
];

export const VersionsPage = () => {
  const { id } = useParams();
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [diff, setDiff] = useState<SnapshotDiff | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const [compareFrom, setCompareFrom] = useState<string | null>(null);
  const [compareTo, setCompareTo] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState(false);

  useEffect(() => {
    if (!id) return;
    listSnapshots(id).then(setSnapshots).finally(() => setLoading(false));
  }, [id]);

  const handleCompare = async (from?: string, to?: string) => {
    if (!id) return;
    setDiffLoading(true);
    setDiff(null);
    try {
      const result = await compareSnapshots(id, from, to);
      setDiff(result);
      setShowCompare(true);
    } finally {
      setDiffLoading(false);
    }
  };

  const handleQuickCompare = () => {
    handleCompare();
  };

  const handleCustomCompare = () => {
    if (!compareFrom || !compareTo) return;
    handleCompare(compareFrom, compareTo);
  };

  if (loading) return <div className="p-8"><LoadingSkeleton rows={5} /></div>;

  return (
    <div className="flex flex-col h-full overflow-hidden p-8 gap-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-2xl font-semibold">Versions</h1>
          <p className="text-neutral-500 text-sm mt-1">
            Documentation snapshots created after each generation
          </p>
        </div>
        {snapshots.length >= 2 && (
          <button
            onClick={handleQuickCompare}
            disabled={diffLoading}
            className="flex items-center gap-2 bg-neutral-900 hover:border-white/20 border border-white/[0.06] text-white text-sm px-4 py-2 rounded-xl transition-colors"
          >
            {diffLoading
              ? <RefreshCw size={13} className="animate-spin" />
              : <GitBranch size={13} />}
            Compare Latest Two
          </button>
        )}
      </div>

      <div className="flex gap-6 flex-1 min-h-0 overflow-hidden">

        {/* ── Timeline ── */}
        <div className="flex flex-col gap-0 flex-shrink-0 w-80 overflow-auto">
          {snapshots.length === 0 ? (
            <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-10 text-center">
              <Clock className="size-8 text-neutral-700 mx-auto mb-3" />
              <p className="text-neutral-400 text-sm font-medium">No snapshots yet</p>
              <p className="text-neutral-600 text-xs mt-1">
                Generate documentation to create the first version snapshot
              </p>
            </div>
          ) : (
            snapshots.map((snap, i) => {
              const isCurrent = i === 0;
              const isFrom = compareFrom === snap.commitHash;
              const isTo = compareTo === snap.commitHash;

              return (
                <div key={snap._id} className="flex gap-3">
                  {/* Timeline indicator */}
                  <div className="flex flex-col items-center flex-shrink-0">
                    <div
                      className="size-8 rounded-xl flex items-center justify-center border"
                      style={{
                        background: isCurrent ? "#cba6f722" : "#1e1e2e",
                        borderColor: isCurrent ? "#cba6f755" : "#313244",
                      }}
                    >
                      <GitCommit
                        size={14}
                        style={{ color: isCurrent ? "#cba6f7" : "#6c7086" }}
                      />
                    </div>
                    {i < snapshots.length - 1 && (
                      <div className="w-px flex-1 bg-neutral-800 my-1 min-h-[20px]" />
                    )}
                  </div>

                  {/* Snapshot card */}
                  <div
                    className="flex-1 bg-neutral-900 border border-white/[0.06] rounded-2xl p-4 mb-3 cursor-pointer hover:border-white/20 transition-colors"
                    onClick={() => {
                      if (!compareFrom) {
                        setCompareFrom(snap.commitHash);
                      } else if (!compareTo && snap.commitHash !== compareFrom) {
                        setCompareTo(snap.commitHash);
                      } else {
                        setCompareFrom(snap.commitHash);
                        setCompareTo(null);
                      }
                    }}
                    style={{
                      borderColor: isFrom || isTo ? "#cba6f755" : undefined,
                      background: isFrom || isTo ? "#cba6f711" : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-white text-sm font-semibold">
                          v{snap.documentationVersion}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 font-medium">
                            Current
                          </span>
                        )}
                        {isFrom && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300">
                            From
                          </span>
                        )}
                        {isTo && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300">
                            To
                          </span>
                        )}
                      </div>
                      <span className="text-neutral-600 text-xs font-mono">
                        {snap.commitHash.slice(0, 7)}
                      </span>
                    </div>

                    <p className="text-neutral-500 text-xs mb-3">
                      {new Date(snap.generatedAt).toLocaleString()} · {snap.branch}
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      <SnapStat
                        icon={<Zap size={10} />}
                        value={snap.featureCount}
                        label="features"
                        color="#cba6f7"
                      />
                      <SnapStat
                        icon={<Route size={10} />}
                        value={snap.routeCount}
                        label="routes"
                        color="#89dceb"
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Custom compare CTA */}
          {compareFrom && compareTo && (
            <button
              onClick={handleCustomCompare}
              disabled={diffLoading}
              className="mt-2 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm py-2.5 rounded-xl transition-colors"
            >
              <ArrowRight size={14} />
              Compare Selected Versions
            </button>
          )}
          {compareFrom && !compareTo && (
            <p className="text-neutral-600 text-xs text-center mt-2">
              Click another version to compare
            </p>
          )}
        </div>

        {/* ── Diff Panel ── */}
        <div className="flex-1 overflow-auto min-w-0">
          {diffLoading && <LoadingSkeleton rows={6} />}

          {!diffLoading && !diff && (
            <div className="flex flex-col items-center justify-center h-full text-center gap-4">
              <GitBranch size={32} className="text-neutral-700" />
              <div>
                <p className="text-neutral-400 text-sm font-medium">No comparison selected</p>
                <p className="text-neutral-600 text-xs mt-1">
                  Click two snapshots from the timeline, or use "Compare Latest Two"
                </p>
              </div>
            </div>
          )}

          {!diffLoading && diff && (
            <div className="flex flex-col gap-5">

              {/* Diff header */}
              <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-5">
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex flex-col">
                    <span className="text-neutral-500 text-[11px] uppercase tracking-widest mb-1">From</span>
                    <span className="text-white text-sm font-semibold">v{diff.from.version}</span>
                    <span className="text-neutral-600 text-xs font-mono">{diff.from.commitHash.slice(0, 7)}</span>
                  </div>
                  <ArrowRight size={16} className="text-neutral-600" />
                  <div className="flex flex-col">
                    <span className="text-neutral-500 text-[11px] uppercase tracking-widest mb-1">To</span>
                    <span className="text-white text-sm font-semibold">v{diff.to.version}</span>
                    <span className="text-neutral-600 text-xs font-mono">{diff.to.commitHash.slice(0, 7)}</span>
                  </div>
                  <div className="ml-auto flex items-center gap-3">
                    <div
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium"
                      style={{
                        background: diff.summary.isBreaking ? "#f38ba811" : "#a6e3a111",
                        color: diff.summary.isBreaking ? "#f38ba8" : "#a6e3a1",
                      }}
                    >
                      {diff.summary.isBreaking
                        ? <AlertTriangle size={13} />
                        : <Zap size={13} />}
                      {diff.summary.isBreaking ? "Breaking Changes" : "Non-breaking"}
                    </div>
                    <span className="text-neutral-500 text-sm">
                      {diff.summary.totalChanges} total changes
                    </span>
                  </div>
                </div>

                {diff.summary.isBreaking && (
                  <div className="mt-4 border border-red-500/20 bg-red-500/10 rounded-xl px-4 py-3">
                    <p className="text-red-400 text-sm flex items-center gap-2">
                      <AlertTriangle size={14} />
                      {diff.summary.breakingChanges} breaking change
                      {diff.summary.breakingChanges !== 1 ? "s" : ""} detected —
                      removed APIs or collections may break existing clients
                    </p>
                  </div>
                )}
              </div>

              {/* Change sections */}
              <div className="grid grid-cols-2 gap-4">
                {CHANGE_TYPES.map(({ key, label, color, sign }) => {
                  const items = (diff as any)[key] as string[];
                  if (items.length === 0) return null;
                  return (
                    <DiffSection
                      key={key}
                      title={label}
                      items={items}
                      color={color}
                      sign={sign}
                    />
                  );
                })}

                {diff.summary.totalChanges === 0 && (
                  <div className="col-span-2 bg-neutral-900 border border-white/[0.06] rounded-2xl p-8 text-center">
                    <p className="text-neutral-400 text-sm">No changes detected between these versions</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const SnapStat = ({
  icon, value, label, color,
}: { icon: React.ReactNode; value: number; label: string; color: string }) => (
  <div className="flex items-center gap-1.5">
    <span style={{ color }}>{icon}</span>
    <span className="text-white text-xs font-medium">{value}</span>
    <span className="text-neutral-600 text-[10px]">{label}</span>
  </div>
);

const DiffSection = ({
  title, items, color, sign,
}: { title: string; items: string[]; color: string; sign: string }) => {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-4">
      <button
        onClick={() => setExpanded((e) => !e)}
        className="flex items-center justify-between w-full mb-3"
      >
        <div className="flex items-center gap-2">
          <span
            className="size-5 rounded-md flex items-center justify-center text-[11px] font-bold flex-shrink-0"
            style={{ background: `${color}22`, color }}
          >
            {sign}
          </span>
          <span className="text-white text-sm font-medium">{title}</span>
          <span
            className="text-[11px] px-2 py-0.5 rounded-full font-medium"
            style={{ background: `${color}18`, color }}
          >
            {items.length}
          </span>
        </div>
        {expanded
          ? <ChevronUp size={13} className="text-neutral-600" />
          : <ChevronDown size={13} className="text-neutral-600" />}
      </button>

      {expanded && (
        <div className="flex flex-col gap-1.5">
          {items.map((item, i) => (
            <div key={i} className="flex items-start gap-2">
              <div
                className="size-1.5 rounded-full flex-shrink-0 mt-1.5"
                style={{ background: color }}
              />
              <span className="text-neutral-300 text-[13px] truncate">{item}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};