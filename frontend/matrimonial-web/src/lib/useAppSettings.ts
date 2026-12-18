"use client";

import { useCallback, useEffect, useState } from "react";
import {
  APP_SETTINGS_CACHE_KEY,
  APP_SETTINGS_CHANGED_EVENT,
  DEFAULT_APP_SETTINGS,
  fetchAppSettings,
  type AppSettings,
} from "@/lib/api";

function readCachedSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_APP_SETTINGS;
  try {
    const raw = localStorage.getItem(APP_SETTINGS_CACHE_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_APP_SETTINGS,
      ...parsed,
      aboutSections: Array.isArray(parsed.aboutSections)
        ? parsed.aboutSections
        : DEFAULT_APP_SETTINGS.aboutSections,
      enableDeleteButtons:
        typeof parsed.enableDeleteButtons === "boolean"
          ? parsed.enableDeleteButtons
          : DEFAULT_APP_SETTINGS.enableDeleteButtons,
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const latest = await fetchAppSettings();
      setSettings(latest);
      try {
        localStorage.setItem(APP_SETTINGS_CACHE_KEY, JSON.stringify(latest));
      } catch {
        // ignore storage errors
      }
    } catch {
      setSettings(readCachedSettings());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSettings(readCachedSettings());
    void refreshSettings();

    const handleCustomChange = (event: Event) => {
      const customEvent = event as CustomEvent<AppSettings | undefined>;
      if (customEvent.detail) {
        setSettings(customEvent.detail);
      } else {
        void refreshSettings();
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === APP_SETTINGS_CACHE_KEY) {
        setSettings(readCachedSettings());
      }
    };

    window.addEventListener(APP_SETTINGS_CHANGED_EVENT, handleCustomChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(
        APP_SETTINGS_CHANGED_EVENT,
        handleCustomChange
      );
      window.removeEventListener("storage", handleStorage);
    };
  }, [refreshSettings]);

  return { settings, loading, refreshSettings };
}
