import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { PLATFORM_EVENTS } from '../data/platformContent';
import {
  APP_CONFIG_VERSION,
  SITE_ID,
  loadSiteSettings,
  recordVisitorVisit,
  saveSiteSettings,
  testFirestoreConnection,
  uploadSiteAsset,
} from '../lib/firebase';
import type { EventItem, SiteSettingsData } from '../types/market';

interface CmsContextValue {
  isAdmin: boolean;
  adminToken: string | null;
  settings: SiteSettingsData;
  dailyVisitors: number;
  totalVisitors: number;
  dirty: boolean;
  saving: boolean;
  saveStatusText: string;
  loginAdmin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;
  updateTextOverride: (id: string, html: string) => void;
  updateImageOverride: (slotId: string, url: string) => void;
  uploadAndSetImage: (slotId: string, file: File, folder?: 'images' | 'events') => Promise<string>;
  uploadAndSetLogo: (file: File) => Promise<string>;
  updateEvents: (events: EventItem[]) => void;
  updateDownloadConfig: (htsDownloadPath: string, joinCode: string) => void;
  saveAllChanges: () => Promise<boolean>;
  setDailyVisitorsCount: (count: number) => void;
}

const DEFAULT_SETTINGS: SiteSettingsData = {
  siteId: SITE_ID,
  version: APP_CONFIG_VERSION,
  logoUrl: '',
  faviconUrl: '',
  htsDownloadPath: '/api/download-hts?code=dia7',
  joinCode: 'dia7',
  textOverrides: {},
  imageOverrides: {},
  events: PLATFORM_EVENTS,
  updatedAt: new Date().toISOString(),
};

const CmsContext = createContext<CmsContextValue | null>(null);

function applyFavicon(url: string) {
  if (!url || typeof document === 'undefined') return;
  let link = document.querySelector("link[rel*='icon']") as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = url;
}

export const CmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [settings, setSettings] = useState<SiteSettingsData>(DEFAULT_SETTINGS);
  const [dailyVisitors, setDailyVisitors] = useState(0);
  const [totalVisitors, setTotalVisitors] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatusText, setSaveStatusText] = useState('');

  useEffect(() => {
    let active = true;

    async function initFirebaseData() {
      await testFirestoreConnection();

      try {
        const loaded = await loadSiteSettings();
        if (active && loaded) {
          const legacyIds = new Set([
            'welcome-deposit-reward',
            'global-fee-discount',
            'vip-cashback-league',
          ]);
          const hasValidCustomEvents =
            Array.isArray(loaded.events) &&
            loaded.events.length > 0 &&
            !loaded.events.some((evt) => legacyIds.has(evt.id));

          setSettings({
            ...DEFAULT_SETTINGS,
            ...loaded,
            events: hasValidCustomEvents ? loaded.events : PLATFORM_EVENTS,
          });
          if (loaded.faviconUrl || loaded.logoUrl) {
            applyFavicon(loaded.faviconUrl || loaded.logoUrl || '');
          }
        }
      } catch (err) {
        console.error('Failed to load site settings:', err);
      }

      try {
        const stats = await recordVisitorVisit();
        if (active) {
          setDailyVisitors(stats.dailyCount);
          setTotalVisitors(stats.totalCount);
        }
      } catch (err) {
        console.error('Failed to record visitor stats:', err);
      }
    }

    initFirebaseData();
    return () => {
      active = false;
    };
  }, []);

  const loginAdmin = useCallback(async (username: string, password: string) => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        return { ok: false, error: json.error || '로그인에 실패했습니다.' };
      }
      setAdminToken(json.token);
      setIsAdmin(true);
      return { ok: true };
    } catch {
      return { ok: false, error: '서버 인증 요청 중 오류가 발생했습니다.' };
    }
  }, []);

  const logoutAdmin = useCallback(() => {
    setIsAdmin(false);
    setAdminToken(null);
    setSaveStatusText('');
  }, []);

  const updateTextOverride = useCallback((id: string, html: string) => {
    setSettings((prev) => {
      if (prev.textOverrides[id] === html) return prev;
      return {
        ...prev,
        textOverrides: { ...prev.textOverrides, [id]: html },
      };
    });
    setDirty(true);
    setSaveStatusText('');
  }, []);

  const updateImageOverride = useCallback((slotId: string, url: string) => {
    setSettings((prev) => ({
      ...prev,
      imageOverrides: { ...prev.imageOverrides, [slotId]: url },
    }));
    setDirty(true);
    setSaveStatusText('');
  }, []);

  const uploadAndSetImage = useCallback(
    async (slotId: string, file: File, folder: 'images' | 'events' = 'images') => {
      const url = await uploadSiteAsset(folder, file);
      updateImageOverride(slotId, url);
      return url;
    },
    [updateImageOverride],
  );

  const uploadAndSetLogo = useCallback(async (file: File) => {
    const url = await uploadSiteAsset('logo', file);
    applyFavicon(url);
    setSettings((prev) => ({
      ...prev,
      logoUrl: url,
      faviconUrl: url,
    }));
    setDirty(true);
    setSaveStatusText('');
    return url;
  }, []);

  const updateEvents = useCallback((events: EventItem[]) => {
    setSettings((prev) => ({ ...prev, events }));
    setDirty(true);
    setSaveStatusText('');
  }, []);

  const updateDownloadConfig = useCallback((htsDownloadPath: string, joinCode: string) => {
    setSettings((prev) => ({
      ...prev,
      htsDownloadPath: htsDownloadPath.trim() || '/api/download-hts?code=dia7',
      joinCode: joinCode.trim() || 'dia7',
    }));
    setDirty(true);
    setSaveStatusText('');
  }, []);

  const saveAllChanges = useCallback(async () => {
    setSaving(true);
    setSaveStatusText('Firestore 저장 중...');
    try {
      await saveSiteSettings({
        logoUrl: settings.logoUrl,
        faviconUrl: settings.faviconUrl,
        htsDownloadPath: settings.htsDownloadPath,
        joinCode: settings.joinCode,
        textOverrides: settings.textOverrides,
        imageOverrides: settings.imageOverrides,
        events: settings.events,
      });
      setDirty(false);
      setSaveStatusText('Firestore 저장 완료');
      return true;
    } catch (err) {
      console.error('CMS save failed:', err);
      setSaveStatusText('저장 실패 (권한/네트워크 확인)');
      return false;
    } finally {
      setSaving(false);
    }
  }, [settings]);

  return (
    <CmsContext.Provider
      value={{
        isAdmin,
        adminToken,
        settings,
        dailyVisitors,
        totalVisitors,
        dirty,
        saving,
        saveStatusText,
        loginAdmin,
        logoutAdmin,
        updateTextOverride,
        updateImageOverride,
        uploadAndSetImage,
        uploadAndSetLogo,
        updateEvents,
        updateDownloadConfig,
        saveAllChanges,
        setDailyVisitorsCount: setDailyVisitors,
      }}
    >
      {children}
    </CmsContext.Provider>
  );
};

export function useCms(): CmsContextValue {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    throw new Error('useCms must be used within CmsProvider');
  }
  return ctx;
}
