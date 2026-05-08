export {};

declare global {
  interface Window {
    electronAPI?: {
      getBackendUrl: () => Promise<string>;
      backupDatabase: () => Promise<{ success: boolean; path?: string; error?: string }>;
      restoreDatabase: () => Promise<{ success: boolean; error?: string }>;
      checkForUpdates: () => Promise<{ hasUpdate: boolean; version?: string | null; url?: string | null }>;
      openExternal: (url: string) => Promise<void>;
    };
  }
}
