"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, GitFork, Maximize2, Minimize2 } from "lucide-react";
import type { CopyBundle } from "@/lib/i18n";
import type { StudyPackRecord } from "@/types/mindsnap";

interface MindMapTabProps {
  pack: StudyPackRecord;
  copy: CopyBundle;
}

interface ConnectorPath {
  id: string;
  d: string;
  stroke: string;
  width: number;
  opacity: number;
}

const BRANCH_PALETTE = [
  {
    stroke: "#4f46e5",
    badge: "bg-indigo-100 text-indigo-800 border-indigo-200",
    dot: "bg-indigo-500",
    card: "border-indigo-200/90 bg-indigo-50/70 hover:border-indigo-300",
    childBorder: "border-indigo-200/70",
  },
  {
    stroke: "#10b981",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
    card: "border-emerald-200/90 bg-emerald-50/70 hover:border-emerald-300",
    childBorder: "border-emerald-200/70",
  },
  {
    stroke: "#7c3aed",
    badge: "bg-violet-100 text-violet-800 border-violet-200",
    dot: "bg-violet-500",
    card: "border-violet-200/90 bg-violet-50/70 hover:border-violet-300",
    childBorder: "border-violet-200/70",
  },
  {
    stroke: "#0ea5e9",
    badge: "bg-sky-100 text-sky-800 border-sky-200",
    dot: "bg-sky-500",
    card: "border-sky-200/90 bg-sky-50/70 hover:border-sky-300",
    childBorder: "border-sky-200/70",
  },
  {
    stroke: "#f59e0b",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    card: "border-amber-200/90 bg-amber-50/70 hover:border-amber-300",
    childBorder: "border-amber-200/70",
  },
  {
    stroke: "#ec4899",
    badge: "bg-pink-100 text-pink-800 border-pink-200",
    dot: "bg-pink-500",
    card: "border-pink-200/90 bg-pink-50/70 hover:border-pink-300",
    childBorder: "border-pink-200/70",
  },
];

export function MindMapTab({ pack, copy }: MindMapTabProps) {
  const { mindMap } = pack;
  const isRtlMap = pack.detectedLanguage === "ar";
  const [collapsedBranchIds, setCollapsedBranchIds] = useState<string[]>([]);
  const [connectors, setConnectors] = useState<ConnectorPath[]>([]);
  const [svgSize, setSvgSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const setNodeRef = useCallback(
    (key: string) => (el: HTMLDivElement | null) => {
      nodeRefs.current[key] = el;
    },
    []
  );

  const toggleBranch = (branchId: string) => {
    setCollapsedBranchIds((prev) =>
      prev.includes(branchId)
        ? prev.filter((id) => id !== branchId)
        : [...prev, branchId]
    );
  };

  const expandAll = () => setCollapsedBranchIds([]);
  const collapseAll = () =>
    setCollapsedBranchIds(mindMap.branches.map((b) => b.id));

  const recomputeConnectors = useCallback(() => {
    const container = canvasRef.current;
    const rootEl = nodeRefs.current["root"];
    if (!container || !rootEl) return;

    const cRect = container.getBoundingClientRect();
    if (cRect.width === 0 || cRect.height === 0) return;

    const rootRect = rootEl.getBoundingClientRect();
    const rootCenterX = rootRect.left - cRect.left + rootRect.width / 2;
    const rootCenterY = rootRect.top - cRect.top + rootRect.height / 2;

    const nextPaths: ConnectorPath[] = [];

    mindMap.branches.forEach((branch, bIdx) => {
      const branchEl = nodeRefs.current[`branch-${branch.id}`];
      if (!branchEl) return;

      const palette = BRANCH_PALETTE[bIdx % BRANCH_PALETTE.length];
      const bRect = branchEl.getBoundingClientRect();
      const bCenterX = bRect.left - cRect.left + bRect.width / 2;
      const bCenterY = bRect.top - cRect.top + bRect.height / 2;

      const flowsLtr = rootCenterX < bCenterX;
      const startX = flowsLtr
        ? rootRect.right - cRect.left
        : rootRect.left - cRect.left;
      const endX = flowsLtr
        ? bRect.left - cRect.left
        : bRect.right - cRect.left;
      const midX = (startX + endX) / 2;

      nextPaths.push({
        id: `root-to-${branch.id}`,
        d: `M ${startX} ${rootCenterY} C ${midX} ${rootCenterY}, ${midX} ${bCenterY}, ${endX} ${bCenterY}`,
        stroke: palette.stroke,
        width: 2.5,
        opacity: 0.78,
      });

      if (!collapsedBranchIds.includes(branch.id)) {
        branch.children.forEach((child) => {
          const childEl = nodeRefs.current[`child-${child.id}`];
          if (!childEl) return;
          const chRect = childEl.getBoundingClientRect();
          const chCenterX = chRect.left - cRect.left + chRect.width / 2;
          const chCenterY = chRect.top - cRect.top + chRect.height / 2;

          const childFlowsLtr = bCenterX < chCenterX;
          const bStartX = childFlowsLtr
            ? bRect.right - cRect.left
            : bRect.left - cRect.left;
          const chEndX = childFlowsLtr
            ? chRect.left - cRect.left
            : chRect.right - cRect.left;
          const cMidX = (bStartX + chEndX) / 2;

          nextPaths.push({
            id: `${branch.id}-to-${child.id}`,
            d: `M ${bStartX} ${bCenterY} C ${cMidX} ${bCenterY}, ${cMidX} ${chCenterY}, ${chEndX} ${chCenterY}`,
            stroke: palette.stroke,
            width: 1.75,
            opacity: 0.55,
          });
        });
      }
    });

    setSvgSize({ width: cRect.width, height: cRect.height });
    setConnectors(nextPaths);
  }, [collapsedBranchIds, mindMap.branches]);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(recomputeConnectors);
    const container = canvasRef.current;
    const observer =
      container && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            window.requestAnimationFrame(recomputeConnectors);
          })
        : null;

    if (container && observer) {
      observer.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [recomputeConnectors]);

  const ClosedChevron = isRtlMap ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900 sm:text-lg">
            {copy.mindMapTitle}
          </h3>
          <p className="text-xs text-slate-500 sm:text-sm">
            {copy.mindMapSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Maximize2 className="h-3.5 w-3.5 text-indigo-600" />
            <span>{copy.expandAll}</span>
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Minimize2 className="h-3.5 w-3.5 text-slate-500" />
            <span>{copy.collapseAll}</span>
          </button>
        </div>
      </div>

      {/* Desktop / Tablet Panoramic React + SVG Tree (full RTL & LTR) */}
      <div
        dir={isRtlMap ? "rtl" : "ltr"}
        className="mindmap-grid-bg hidden overflow-x-auto rounded-3xl border border-slate-200/90 bg-slate-50/70 p-6 sm:block"
      >
        <div
          ref={canvasRef}
          className="relative flex min-w-[680px] items-center justify-between gap-12 py-2"
        >
          {/* Dynamic SVG Bezier Connectors */}
          {svgSize.width > 0 && svgSize.height > 0 && (
            <svg
              width={svgSize.width}
              height={svgSize.height}
              viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
              className="pointer-events-none absolute inset-0 z-0 overflow-visible"
              aria-hidden="true"
            >
              {connectors.map((c) => (
                <path
                  key={c.id}
                  d={c.d}
                  fill="none"
                  stroke={c.stroke}
                  strokeWidth={c.width}
                  strokeOpacity={c.opacity}
                  strokeLinecap="round"
                />
              ))}
            </svg>
          )}

          {/* Root Column */}
          <div className="relative z-10 flex shrink-0 items-center">
            <div
              ref={setNodeRef("root")}
              className="max-w-[210px] rounded-2xl bg-linear-to-br from-indigo-600 to-emerald-500 px-5 py-4 text-center text-white shadow-lg shadow-indigo-500/20"
            >
              <div className="mb-1 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-indigo-100">
                <GitFork className="h-3.5 w-3.5" />
                <span>MindSnap</span>
              </div>
              <p className="text-sm font-extrabold leading-snug">
                {mindMap.root}
              </p>
            </div>
          </div>

          {/* Branches + Sub-nodes Columns */}
          <div className="relative z-10 flex flex-1 flex-col gap-5">
            {mindMap.branches.map((branch, bIdx) => {
              const palette = BRANCH_PALETTE[bIdx % BRANCH_PALETTE.length];
              const isCollapsed = collapsedBranchIds.includes(branch.id);
              const hasChildren = branch.children.length > 0;

              return (
                <div
                  key={branch.id}
                  className="flex items-center gap-10"
                >
                  {/* Branch Node */}
                  <div
                    ref={setNodeRef(`branch-${branch.id}`)}
                    className="w-[215px] shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => hasChildren && toggleBranch(branch.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-start shadow-xs transition ${palette.card}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${palette.dot}`}
                        />
                        <span className="text-xs font-bold leading-snug text-slate-900 sm:text-sm">
                          {branch.label}
                        </span>
                      </div>
                      {hasChildren && (
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold ${palette.badge}`}
                        >
                          {isCollapsed ? (
                            <ClosedChevron className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Children Column */}
                  <div className="flex flex-1 flex-col gap-2">
                    {!isCollapsed &&
                      branch.children.map((child) => (
                        <div
                          key={child.id}
                          ref={setNodeRef(`child-${child.id}`)}
                          className={`rounded-xl border bg-white px-3.5 py-2.5 shadow-2xs ${palette.childBorder}`}
                        >
                          <p className="text-xs font-semibold leading-snug text-slate-800 sm:text-[13px]">
                            {child.label}
                          </p>
                          {child.note && (
                            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                              {child.note}
                            </p>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Compact Interactive Tree (< 640px) with SVG branch markers */}
      <div
        dir={isRtlMap ? "rtl" : "ltr"}
        className="mindmap-grid-bg rounded-3xl border border-slate-200/90 bg-slate-50/70 p-4 sm:hidden"
      >
        <div className="mb-4 rounded-2xl bg-linear-to-r from-indigo-600 to-emerald-500 px-4 py-3.5 text-white shadow-md">
          <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-indigo-100">
            <GitFork className="h-3.5 w-3.5" />
            <span>MindSnap</span>
          </div>
          <p className="text-sm font-extrabold leading-snug">{mindMap.root}</p>
        </div>

        <div className="space-y-3">
          {mindMap.branches.map((branch, bIdx) => {
            const palette = BRANCH_PALETTE[bIdx % BRANCH_PALETTE.length];
            const isCollapsed = collapsedBranchIds.includes(branch.id);
            const hasChildren = branch.children.length > 0;

            return (
              <div key={branch.id} className="space-y-2">
                <button
                  type="button"
                  onClick={() => hasChildren && toggleBranch(branch.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-start shadow-2xs transition ${palette.card}`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${palette.dot}`}
                    />
                    <span className="text-sm font-bold text-slate-900">
                      {branch.label}
                    </span>
                  </div>
                  {hasChildren && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${palette.badge}`}
                    >
                      <span>{branch.children.length}</span>
                      {isCollapsed ? (
                        <ClosedChevron className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </span>
                  )}
                </button>

                {!isCollapsed && hasChildren && (
                  <div
                    className={`space-y-2 ${
                      isRtlMap
                        ? "mr-4 border-r-2 pr-3"
                        : "ml-4 border-l-2 pl-3"
                    } border-slate-300/80`}
                  >
                    {branch.children.map((child) => (
                      <div
                        key={child.id}
                        className={`relative rounded-xl border bg-white p-3 shadow-2xs ${palette.childBorder}`}
                      >
                        <p className="text-xs font-semibold leading-snug text-slate-800">
                          {child.label}
                        </p>
                        {child.note && (
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                            {child.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
