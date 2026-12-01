"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import type { CopyBundle } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaInstallButtonProps {
  copy: CopyBundle;
}

const emptySubscribe = () => () => {};

export function PwaInstallButton({ copy }: PwaInstallButtonProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedNow, setInstalledNow] = useState(false);
  const [showIosModal, setShowIosModal] = useState(false);

  const isStandalone =
    installedNow ||
    (isClient &&
      (window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone)));

  const isIos =
    isClient &&
    !isStandalone &&
    (/iPad|iPhone|iPod/.test(window.navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => undefined);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalledNow(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (!isClient || isStandalone) return null;
  if (!deferredPrompt && !isIos) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }

    if (isIos) {
      setShowIosModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] sm:text-sm"
      >
        {isIos && !deferredPrompt ? (
          <Smartphone className="h-4 w-4 shrink-0" />
        ) : (
          <Download className="h-4 w-4 shrink-0" />
        )}
        <span>{isIos && !deferredPrompt ? copy.installIosBtn : copy.installBtn}</span>
      </button>

      {showIosModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 backdrop-blur-xs sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Smartphone className="h-5 w-5" />
                </div>
                <h3
                  id="ios-install-title"
                  className="text-base font-bold text-slate-900"
                >
                  {copy.installModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label={copy.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mb-4 text-sm leading-relaxed text-slate-600">
              {copy.installModalDesc}
            </p>

            <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <Share className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>{copy.installIosStep1}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <PlusSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{copy.installIosStep2}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Download className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>{copy.installIosStep3}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIosModal(false)}
              className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              {copy.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
