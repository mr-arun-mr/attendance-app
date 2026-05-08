import { useEffect, useState } from "react";

export default function UpdateBanner() {
  const [update, setUpdate] = useState<{ version: string; url: string } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!window.electronAPI) return;
    if (sessionStorage.getItem("update-dismissed")) return;

    window.electronAPI.checkForUpdates().then((result) => {
      if (result.hasUpdate && result.version && result.url) {
        setUpdate({ version: result.version, url: result.url });
      }
    }).catch(() => {/* ignore network errors */});
  }, []);

  if (!update || dismissed) return null;

  const handleDownload = () => {
    window.electronAPI?.openExternal(update.url);
  };

  const handleDismiss = () => {
    sessionStorage.setItem("update-dismissed", "1");
    setDismissed(true);
  };

  return (
    <div className="bg-blue-600 text-white text-sm px-4 py-2 flex items-center justify-between gap-4">
      <span>
        Version <strong>{update.version}</strong> is available.
      </span>
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={handleDownload}
          className="underline font-medium hover:text-blue-200"
        >
          Download
        </button>
        <button
          onClick={handleDismiss}
          className="text-blue-200 hover:text-white"
          aria-label="Dismiss"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
