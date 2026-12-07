import { initializeApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import type { InquiryRecord, SiteSettingsData, VisitorLogRecord } from '../types/market';

export const SITE_ID = 'green_securities';
export const APP_CONFIG_VERSION = '2026_green_v1';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const storage = getStorage(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | null;
    email: string | null;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: null,
      email: null,
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function getKstDateKey(dateObj: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dateObj);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function formatKstTime(dateObj: Date = new Date()): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(dateObj);
}

export function formatKstDateTime(dateObj: Date = new Date()): string {
  return `${getKstDateKey(dateObj)} ${formatKstTime(dateObj)}`;
}

export async function uploadSiteAsset(
  folder: 'logo' | 'images' | 'events' | 'installer',
  file: File,
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const storagePath = `uploads/${SITE_ID}/${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
  });
  return getDownloadURL(snapshot.ref);
}

export async function loadSiteSettings(): Promise<SiteSettingsData | null> {
  const path = `site_settings/${SITE_ID}`;
  try {
    const snap = await getDoc(doc(db, 'site_settings', SITE_ID));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<SiteSettingsData>;
    // Ignore old version data to prevent legacy overwrite
    if (data.version !== APP_CONFIG_VERSION) {
      return null;
    }
    return {
      siteId: SITE_ID,
      version: APP_CONFIG_VERSION,
      logoUrl: data.logoUrl || '',
      faviconUrl: data.faviconUrl || '',
      htsDownloadPath: data.htsDownloadPath || '/api/download-hts?code=dia7',
      joinCode: data.joinCode || 'dia7',
      textOverrides: data.textOverrides || {},
      imageOverrides: data.imageOverrides || {},
      events: Array.isArray(data.events) ? data.events : [],
      updatedAt: data.updatedAt || new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(
  settings: Omit<SiteSettingsData, 'siteId' | 'version' | 'updatedAt'>,
): Promise<void> {
  const path = `site_settings/${SITE_ID}`;
  const payload: SiteSettingsData = {
    siteId: SITE_ID,
    version: APP_CONFIG_VERSION,
    logoUrl: settings.logoUrl || '',
    faviconUrl: settings.faviconUrl || '',
    htsDownloadPath: settings.htsDownloadPath || '/api/download-hts?code=dia7',
    joinCode: settings.joinCode || 'dia7',
    textOverrides: settings.textOverrides || {},
    imageOverrides: settings.imageOverrides || {},
    events: settings.events || [],
    updatedAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'site_settings', SITE_ID), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function isPrivateOrFakeIp(ip: string | null | undefined): boolean {
  if (!ip) return true;
  const clean = String(ip).trim().replace(/^::ffff:/, '');
  if (!clean || clean === '::1' || clean === 'localhost' || clean.startsWith('127.')) return true;
  if (clean.startsWith('10.') || clean.startsWith('192.168.') || clean.startsWith('169.254.')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)) return true;
  return false;
}

function parseDeviceAndBrowser(ua: string): string {
  let os = 'Desktop';
  if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows PC';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Whale\//i.test(ua)) browser = 'Whale';
  else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua)) browser = 'Safari';

  return `${os} / ${browser}`;
}

async function resolvePublicIpAndGeo(): Promise<{ ip: string; country: string; city: string }> {
  let ip = '';
  let country = '';
  let city = '';

  // Step 1: Server headers via /api/visitor-info
  try {
    const serverRes = await fetch('/api/visitor-info', { cache: 'no-store' });
    if (serverRes.ok) {
      const serverJson = await serverRes.json();
      if (serverJson?.ip && !isPrivateOrFakeIp(serverJson.ip)) {
        ip = String(serverJson.ip);
      }
      if (serverJson?.country) country = String(serverJson.country);
      if (serverJson?.city) city = String(serverJson.city);
    }
  } catch {
    // proceed to client backup chain
  }

  // Step 2: Client backup tier 1 -> ipwho.is
  if (!ip || !country) {
    try {
      const target = ip ? `https://ipwho.is/${encodeURIComponent(ip)}` : 'https://ipwho.is/';
      const res = await fetch(target, { signal: AbortSignal.timeout(4500) });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success !== false) {
          if (!ip && data.ip && !isPrivateOrFakeIp(data.ip)) ip = String(data.ip);
          if (!country && data.country) country = String(data.country);
          if (!city && data.city) city = String(data.city);
        }
      }
    } catch {
      // continue to tier 2
    }
  }

  // Step 3: Client backup tier 2 -> ipify.org + ipwho.is/{ip}
  if (!ip) {
    try {
      const ipifyRes = await fetch('https://api.ipify.org?format=json', {
        signal: AbortSignal.timeout(4500),
      });
      if (ipifyRes.ok) {
        const ipifyJson = await ipifyRes.json();
        if (ipifyJson?.ip && !isPrivateOrFakeIp(ipifyJson.ip)) {
          ip = String(ipifyJson.ip);
          if (!country) {
            try {
              const geoRes = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
                signal: AbortSignal.timeout(4000),
              });
              if (geoRes.ok) {
                const geoJson = await geoRes.json();
                if (geoJson?.country) country = String(geoJson.country);
                if (geoJson?.city) city = String(geoJson.city);
              }
            } catch {
              // ignore
            }
          }
        }
      }
    } catch {
      // continue to tier 3
    }
  }

  // Step 4: Client backup tier 3 -> api64.ipify.org
  if (!ip) {
    try {
      const ip64Res = await fetch('https://api64.ipify.org?format=json', {
        signal: AbortSignal.timeout(4000),
      });
      if (ip64Res.ok) {
        const ip64Json = await ip64Res.json();
        if (ip64Json?.ip && !isPrivateOrFakeIp(ip64Json.ip)) {
          ip = String(ip64Json.ip);
        }
      }
    } catch {
      // ignore
    }
  }

  return {
    ip: ip || '외부 공인 IP 확인 불가',
    country: country || '확인 중',
    city: city || '',
  };
}

export async function fetchSiteStats(): Promise<{ dailyCount: number; totalCount: number }> {
  const todayKey = getKstDateKey();
  const path = `site_stats/${SITE_ID}`;
  try {
    const snap = await getDoc(doc(db, 'site_stats', SITE_ID));
    if (!snap.exists()) {
      return { dailyCount: 0, totalCount: 0 };
    }
    const data = snap.data();
    const isSameDay = data.dailyDate === todayKey;
    return {
      dailyCount: isSameDay ? Number(data.dailyCount || 0) : 0,
      totalCount: Number(data.totalCount || 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function isAutomatedBotVisitor(): boolean {
  if (typeof navigator === 'undefined') return true;
  if (navigator.webdriver === true) return true;
  const ua = navigator.userAgent || '';
  if (!ua) return true;
  return /bot|crawler|spider|headlesschrome|vercel|playwright|puppeteer|selenium|phantomjs|lighthouse|pingdom|uptime|curl|wget|python-requests|slurp|bingpreview|facebookexternalhit/i.test(
    ua,
  );
}

export async function recordVisitorVisit(): Promise<{ dailyCount: number; totalCount: number }> {
  if (isAutomatedBotVisitor()) {
    return fetchSiteStats().catch(() => ({ dailyCount: 0, totalCount: 0 }));
  }

  const now = new Date();
  const todayKey = getKstDateKey(now);
  const timeFormatted = formatKstTime(now);
  const statsRef = doc(db, 'site_stats', SITE_ID);
  const dailyRef = doc(db, 'visitor_logs', SITE_ID, 'daily', todayKey);

  // Deduplicate within same browser tab session for daily log spam prevention
  const sessionKey = `gs_visited_${SITE_ID}_${todayKey}`;
  const alreadyRecorded = typeof sessionStorage !== 'undefined' && sessionStorage.getItem(sessionKey) === '1';

  if (alreadyRecorded) {
    return fetchSiteStats();
  }

  const { ip, country, city } = await resolvePublicIpAndGeo();
  const locationDisplay = city && country ? `${country} / ${city}` : country || '해외/미확인';
  const deviceBrowser = parseDeviceAndBrowser(typeof navigator !== 'undefined' ? navigator.userAgent : '');
  let referrerDisplay = '직접 접속';
  if (typeof document !== 'undefined' && document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      referrerDisplay = refUrl.hostname || document.referrer.slice(0, 120);
    } catch {
      referrerDisplay = document.referrer.slice(0, 120);
    }
  }

  let updatedDailyCount = 1;
  let updatedTotalCount = 1;

  try {
    await runTransaction(db, async (tx) => {
      const statsSnap = await tx.get(statsRef);
      const dailySnap = await tx.get(dailyRef);

      if (statsSnap.exists()) {
        const s = statsSnap.data();
        const prevDaily = s.dailyDate === todayKey ? Number(s.dailyCount || 0) : 0;
        updatedDailyCount = prevDaily + 1;
        updatedTotalCount = Number(s.totalCount || 0) + 1;
      }

      const prevDailyDocCount = dailySnap.exists() ? Number(dailySnap.data().count || 0) : 0;

      tx.set(statsRef, {
        siteId: SITE_ID,
        dailyDate: todayKey,
        dailyCount: updatedDailyCount,
        totalCount: updatedTotalCount,
        updatedAt: now.toISOString(),
      });

      tx.set(dailyRef, {
        siteId: SITE_ID,
        date: todayKey,
        count: prevDailyDocCount + 1,
        updatedAt: now.toISOString(),
      });
    });

    const recordId = `v_${now.getTime()}_${Math.random().toString(36).slice(2, 8)}`;
    await setDoc(doc(db, 'visitor_logs', SITE_ID, 'daily', todayKey, 'records', recordId), {
      siteId: SITE_ID,
      date: todayKey,
      timeFormatted,
      ip,
      country,
      city,
      locationDisplay,
      deviceBrowser,
      referrer: referrerDisplay,
      createdAtMs: now.getTime(),
    });

    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(sessionKey, '1');
    }

    return { dailyCount: updatedDailyCount, totalCount: updatedTotalCount };
  } catch (error) {
    console.error('Visitor logging failed:', error);
    return fetchSiteStats().catch(() => ({ dailyCount: 0, totalCount: 0 }));
  }
}

export async function fetchTodayVisitorLogs(): Promise<VisitorLogRecord[]> {
  const todayKey = getKstDateKey();
  const path = `visitor_logs/${SITE_ID}/daily/${todayKey}/records`;
  try {
    const q = query(
      collection(db, 'visitor_logs', SITE_ID, 'daily', todayKey, 'records'),
      orderBy('createdAtMs', 'desc'),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VisitorLogRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function clearTodayVisitorLogs(): Promise<void> {
  const todayKey = getKstDateKey();
  const path = `visitor_logs/${SITE_ID}/daily/${todayKey}`;
  try {
    const snap = await getDocs(
      query(collection(db, 'visitor_logs', SITE_ID, 'daily', todayKey, 'records'), limit(500)),
    );
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));

    await setDoc(doc(db, 'visitor_logs', SITE_ID, 'daily', todayKey), {
      siteId: SITE_ID,
      date: todayKey,
      count: 0,
      updatedAt: new Date().toISOString(),
    });

    const statsSnap = await getDoc(doc(db, 'site_stats', SITE_ID));
    const totalCount = statsSnap.exists() ? Number(statsSnap.data().totalCount || 0) : 0;
    await setDoc(doc(db, 'site_stats', SITE_ID), {
      siteId: SITE_ID,
      dailyDate: todayKey,
      dailyCount: 0,
      totalCount,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitInquiry(input: {
  name: string;
  contact: string;
  category: string;
  message: string;
}): Promise<void> {
  const now = new Date();
  const inquiryId = `inq_${now.getTime()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `inquiries/${SITE_ID}/items/${inquiryId}`;
  try {
    await setDoc(doc(db, 'inquiries', SITE_ID, 'items', inquiryId), {
      siteId: SITE_ID,
      name: input.name.trim().slice(0, 80),
      contact: input.contact.trim().slice(0, 120),
      category: input.category.trim().slice(0, 80),
      message: input.message.trim().slice(0, 2000),
      status: 'pending',
      createdAtText: formatKstDateTime(now),
      createdAtMs: now.getTime(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchInquiries(): Promise<InquiryRecord[]> {
  const path = `inquiries/${SITE_ID}/items`;
  try {
    const q = query(
      collection(db, 'inquiries', SITE_ID, 'items'),
      orderBy('createdAtMs', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<InquiryRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: 'pending' | 'completed',
): Promise<void> {
  const path = `inquiries/${SITE_ID}/items/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', SITE_ID, 'items', inquiryId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiry(inquiryId: string): Promise<void> {
  const path = `inquiries/${SITE_ID}/items/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', SITE_ID, 'items', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
