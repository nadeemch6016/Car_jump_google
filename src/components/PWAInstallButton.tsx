import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'title' | 'modal';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'title',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isEmbedded, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Only hide when the app is genuinely running in installed standalone mode
  if (isInstalled) {
    return null;
  }

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    const cleanUrl = (() => {
      try {
        const u = new URL(window.location.href);
        u.searchParams.delete('autostart');
        return u.toString();
      } catch {
        return window.location.href;
      }
    })();

    try {
      await navigator.clipboard.writeText(cleanUrl);
      setCopied(true);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = cleanUrl;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
      } catch {
        // Ignore clipboard denial
      }
    }
    window.setTimeout(() => setCopied(false), 2000);
  };

  const btnClass =
    variant === 'modal'
      ? 'font-display text-sm font-semibold tracking-wider py-2.5 rounded-lg bg-[#00e5ff]/18 hover:bg-[#00e5ff]/28 text-[#7ef3ff] border border-[#00e5ff]/45 flex items-center justify-center gap-2 transition-colors cursor-pointer'
      : 'font-display text-base font-bold tracking-wider px-5 py-3 rounded-lg bg-[#0e2d3a]/90 hover:bg-[#133d4f] active:scale-[0.98] text-[#7ef3ff] border-2 border-[#00e5ff]/65 shadow-[0_4px_18px_rgba(0,229,255,0.22)] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        data-testid={`install-app-btn-${variant}`}
        className={btnClass}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>INSTALL APP</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-auto"
          style={{ backgroundColor: 'rgba(10, 14, 20, 0.72)' }}
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install StuntRacer"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-xl border border-white/20 p-6 shadow-[0_14px_40px_rgba(0,0,0,0.6)]"
            style={{ backgroundColor: 'rgba(22, 28, 36, 0.97)' }}
          >
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install instructions"
              className="absolute top-3 right-3 w-8 h-8 rounded-lg flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <img
                src="/pwa-192x192.png"
                alt="StuntRacer icon"
                className="w-12 h-12 rounded-xl border border-white/15 shrink-0"
              />
              <div>
                <h3 className="font-display text-xl font-bold tracking-wider text-white leading-tight">
                  Install StuntRacer
                </h3>
                <p className="text-xs text-white/65 mt-0.5">
                  Play fullscreen from your home screen
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-lg bg-black/30 border border-white/10 p-3.5 text-sm leading-relaxed text-white/90">
              {isEmbedded && (
                <p className="mb-2.5 text-[#ffd873] text-xs font-medium">
                  Copy the link below and open it directly in your browser (outside the preview frame) to install.
                </p>
              )}

              {isIOS ? (
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>
                    Tap the <strong className="text-white">Share</strong> button in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong className="text-white">Add</strong> to finish installing.
                  </li>
                </ol>
              ) : isAndroid ? (
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>
                    Tap the <strong className="text-white">⋮</strong> menu in the top-right corner of Chrome.
                  </li>
                  <li>
                    Tap <strong className="text-white">Install app</strong> (or <strong className="text-white">Add to Home screen</strong>).
                  </li>
                  <li>
                    Confirm <strong className="text-white">Install</strong> to add the icon.
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>
                    Click the <strong className="text-white">Install</strong> icon in your browser&apos;s address bar (or open the browser menu).
                  </li>
                  <li>
                    Choose <strong className="text-white">Install StuntRacer</strong>.
                  </li>
                </ol>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="w-full font-display text-sm font-semibold tracking-wider py-2.5 rounded-lg bg-white/10 hover:bg-white/18 text-white border border-white/15 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#4bf0ff]" />
                    <span>LINK COPIED</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>COPY APP LINK</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full font-display text-sm font-bold tracking-wider py-2.5 rounded-lg bg-[#f5b82e] hover:bg-[#ffc648] text-[#15181e] transition-colors cursor-pointer"
              >
                GOT IT
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
