"use client";

import { useState, useEffect } from "react";
import { X, Download, Smartphone } from "lucide-react";

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Register Service Worker
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js")
        .then((reg) => console.log("Service Worker registered successfully with scope:", reg.scope))
        .catch((err) => console.error("Service Worker registration failed:", err));
    }

    // 1. Check if user already dismissed the prompt in this session
    const isDismissed = sessionStorage.getItem("pwa_install_dismissed");
    if (isDismissed) return;

    // 2. Listen to beforeinstallprompt event
    const handleBeforeInstallPrompt = (e) => {
      // Prevent browser's default mini-infobar
      e.preventDefault();
      // Store event to trigger later
      setDeferredPrompt(e);
      // Show the custom banner
      setIsVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // 3. Listen to appinstalled event
    const handleAppInstalled = () => {
      console.log("PWA was installed successfully");
      setIsVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    // Show native browser install prompt
    deferredPrompt.prompt();

    // Wait for user choice
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA installation outcome: ${outcome}`);

    // Clear saved prompt
    setDeferredPrompt(null);
    setIsVisible(false);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    // Dismiss for the current session to avoid annoying the user on page transitions
    sessionStorage.setItem("pwa_install_dismissed", "true");
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:max-w-md w-auto z-50 animate-in fade-in slide-in-from-bottom duration-500" dir="rtl">
      <div 
        className="bg-slate-900/95 border border-slate-800/80 backdrop-blur-md rounded-2xl shadow-2xl p-5 flex flex-col gap-4 relative overflow-hidden"
        style={{ boxShadow: "0 20px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)" }}
      >
        {/* Accent Glow */}
        <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-10 blur-2xl bg-[#0aa674]" />

        {/* Close Button */}
        <button 
          onClick={handleDismiss}
          className="absolute top-3 left-3 text-slate-500 hover:text-slate-300 transition-colors p-1 hover:bg-white/5 rounded-full"
          aria-label="إغلاق"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Content */}
        <div className="flex items-start gap-4 mt-1">
          {/* App Icon Circle */}
          <div className="w-12 h-12 rounded-xl bg-[#0aa674]/10 border border-[#0aa674]/20 flex items-center justify-center text-[#0aa674] shrink-0">
            <Smartphone className="w-6 h-6" />
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <h3 className="font-bold text-sm text-white Cairo">
              تثبيت تطبيق يلا شوت
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed font-medium">
              شاهد مباريات اليوم بث مباشر بنقرة واحدة من شاشتك مباشرة دون الحاجة لفتح المتصفح في كل مرة.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 mt-1">
          <button
            onClick={handleInstallClick}
            className="flex-1 py-2.5 px-4 bg-[#0aa674] hover:bg-[#08c285] text-white font-bold text-xs rounded-xl shadow-lg shadow-[#0aa674]/20 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 group"
          >
            <Download className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
            تثبيت التطبيق الآن
          </button>
          
          <button
            onClick={handleDismiss}
            className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700/80 text-slate-300 font-bold text-xs rounded-xl transition-all active:scale-95 border border-slate-700/50"
          >
            ليس الآن
          </button>
        </div>
      </div>
    </div>
  );
}
