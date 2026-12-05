'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  createCropFromWizard,
  DEFAULT_FARMER_PROFILE,
  getLocalTodayIso,
  INITIAL_CHAT_MESSAGES,
  INITIAL_CROPS,
  type NewCropInput,
} from '@/data/mock-data';
import { getCopy } from '@/data/translations';
import {
  buildCropAlertsSignature,
  computeAlertCounts,
  CROP_ALERTS_CACHE_TTL_MS,
  generateCropAndWeatherAlerts,
  sortAlertsByPriority,
} from '@/lib/crop-alerts';
import { getFirebaseAuth, signOutFirebase } from '@/lib/firebase';
import type { UserFarmBundle } from '@/lib/mongodb-service';
import { createId, mergeChatMessageLists } from '@/lib/utils';
import type {
  ChatMessage,
  Crop,
  CropActivity,
  CropAlertsSummaryCounts,
  DiagnosisReport,
  FarmerProfile,
  Language,
  WeatherAlert,
  WeatherData,
} from '@/types/krishi';

const STORAGE_KEYS = {
  auth: 'krishi_iq_auth_v1',
  uid: 'krishi_iq_uid_v1',
  profile: 'krishi_iq_profile_v1',
  crops: 'krishi_iq_crops_v1',
  diagnoses: 'krishi_iq_diagnoses_v1',
  chats: 'krishi_iq_chats_v1',
  weatherLoc: 'krishi_iq_weather_loc_v1',
  alertsCache: 'krishi_iq_crop_alerts_cache_v1',
  alertReads: 'krishi_iq_alert_reads_v1',
};

export interface CachedCropAlertsState {
  signature: string;
  generatedAt: number;
  expiresAt: number;
  alerts: WeatherAlert[];
  source: 'server-cache' | 'client-cache' | 'live';
}

export interface WeatherLocationOverride {
  latitude?: number;
  longitude?: number;
  village?: string;
  block?: string;
  district?: string;
  state?: string;
  label?: string;
}

export function buildWeatherLocationKey(loc: {
  village?: string;
  block?: string;
  district?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
}): string {
  const base = [loc.village ?? '', loc.block ?? '', loc.district ?? '', loc.state ?? 'Bihar']
    .map((s) => s.trim().toLowerCase())
    .join('|');
  if (
    typeof loc.latitude === 'number' &&
    typeof loc.longitude === 'number' &&
    Number.isFinite(loc.latitude) &&
    Number.isFinite(loc.longitude)
  ) {
    return `coord:${loc.latitude.toFixed(4)},${loc.longitude.toFixed(4)}|${base}`;
  }
  return base;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'warning';
}

interface KrishiContextValue {
  hydrated: boolean;
  isAuthenticated: boolean;
  uid: string | null;
  dbSyncing: boolean;
  cropsLoading: boolean;
  dbStatus: 'synced' | 'syncing' | 'local-fallback';
  todayIso: string;
  language: Language;
  copy: ReturnType<typeof getCopy>;
  profile: FarmerProfile;
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  weatherLocationOverride: WeatherLocationOverride | null;
  cropWeatherMap: Record<string, WeatherData>;
  getWeatherForCrop: (crop: Crop) => WeatherData | null;
  refreshWeather: (force?: boolean) => Promise<void>;
  setWeatherLocation: (override: WeatherLocationOverride | null) => void;
  crops: Crop[];
  activeCrops: Crop[];
  archivedCrops: Crop[];
  diagnoses: DiagnosisReport[];
  alerts: WeatherAlert[];
  alertsLoading: boolean;
  alertsMeta: {
    generatedAt: number;
    expiresAt: number;
    source: 'server-cache' | 'client-cache' | 'live';
  } | null;
  alertCounts: CropAlertsSummaryCounts;
  chats: Record<string, ChatMessage[]>;
  unreadAlertsCount: number;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  showToast: (title: string, description?: string, variant?: ToastItem['variant']) => void;
  loginWithFirebaseUser: (user: User) => Promise<void>;
  refreshProfileFromDb: () => Promise<void>;
  refreshCropsFromDb: () => Promise<void>;
  logout: () => void;
  setLanguage: (lang: Language) => Promise<void>;
  updateProfile: (patch: Partial<FarmerProfile>) => Promise<boolean>;
  addCrop: (input: NewCropInput) => Promise<Crop>;
  updateCrop: (cropId: string, patch: Partial<Crop>) => void;
  archiveCrop: (cropId: string, archived: boolean) => void;
  deleteCrop: (cropId: string) => void;
  restoreSampleCrops: () => void;
  toggleRecommendation: (cropId: string, recId: string) => void;
  toggleHarvestChecklist: (cropId: string, itemId: string) => void;
  addCropActivity: (
    cropId: string,
    activity: Omit<CropActivity, 'id' | 'cropId'>
  ) => void;
  addDiagnosis: (report: DiagnosisReport) => void;
  saveDiagnosisToCrop: (diagnosisId: string, cropId: string, reportOverride?: DiagnosisReport) => void;
  deleteDiagnosis: (diagnosisId: string) => void;
  refreshCropAlerts: (force?: boolean) => Promise<void>;
  markAlertRead: (alertId: string) => void;
  markAllAlertsRead: () => void;
  appendChatMessage: (cropId: string, message: ChatMessage) => void;
  upsertChatMessage: (cropId: string, message: ChatMessage) => void;
  refreshChatForCrop: (cropId: string) => Promise<void>;
  markChatActionApplied: (cropId: string, messageId: string, actionId: string) => void;
  clearChat: (cropId: string) => void;
  resetDemoData: () => void;
}

const KrishiContext = createContext<KrishiContextValue | null>(null);

function safeReadStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

function writeAllLocalStorage(bundle: UserFarmBundle) {
  safeWriteStorage(STORAGE_KEYS.profile, bundle.profile);
  safeWriteStorage(STORAGE_KEYS.crops, bundle.crops);
  safeWriteStorage(STORAGE_KEYS.diagnoses, bundle.diagnoses);
  safeWriteStorage(STORAGE_KEYS.chats, bundle.chats);
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export function KrishiProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [dbSyncing, setDbSyncing] = useState(false);
  const [cropsLoading, setCropsLoading] = useState(false);
  const [dbStatus, setDbStatus] = useState<'synced' | 'syncing' | 'local-fallback'>('synced');
  const [todayIso, setTodayIso] = useState('');

  const [profile, setProfile] = useState<FarmerProfile>(DEFAULT_FARMER_PROFILE);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherLocationOverride, setWeatherLocationOverride] =
    useState<WeatherLocationOverride | null>(null);
  const [cropWeatherMap, setCropWeatherMap] = useState<Record<string, WeatherData>>({});

  const [crops, setCrops] = useState<Crop[]>([]);
  const [diagnoses, setDiagnoses] = useState<DiagnosisReport[]>([]);
  const [alertsCache, setAlertsCache] = useState<CachedCropAlertsState | null>(null);
  const [alertsLoading, setAlertsLoading] = useState<boolean>(false);
  const [readAlertIds, setReadAlertIds] = useState<string[]>([]);
  const [chats, setChats] = useState<Record<string, ChatMessage[]>>({});
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const syncedUidRef = useRef<string | null>(null);
  const fallbackWarnedRef = useRef(false);
  const fetchedCropLocKeysRef = useRef<Set<string>>(new Set());
  const chatsRef = useRef<Record<string, ChatMessage[]>>({});
  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, description?: string, variant: ToastItem['variant'] = 'success') => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const applyBundle = useCallback((bundle: UserFarmBundle) => {
    const cleanDiagnoses = bundle.diagnoses.filter((d) => !d.id.startsWith('diag-demo-'));
    chatsRef.current = bundle.chats;
    setProfile(bundle.profile);
    setCrops(bundle.crops);
    setDiagnoses(cleanDiagnoses);
    setChats(bundle.chats);
    writeAllLocalStorage({
      ...bundle,
      diagnoses: cleanDiagnoses,
    });
  }, []);

  const syncUserFromDb = useCallback(
    async (firebaseUser: User) => {
      setUid(firebaseUser.uid);
      setIsAuthenticated(true);
      safeWriteStorage(STORAGE_KEYS.auth, true);
      safeWriteStorage(STORAGE_KEYS.uid, firebaseUser.uid);
      setDbSyncing(true);
      setDbStatus('syncing');

      try {
        const bundle = await apiRequest<UserFarmBundle>('/api/farm', {
          method: 'POST',
          body: JSON.stringify({
            uid: firebaseUser.uid,
            name: firebaseUser.displayName ?? undefined,
            email: firebaseUser.email ?? undefined,
            photoUrl: firebaseUser.photoURL ?? undefined,
          }),
        });
        applyBundle(bundle);
        syncedUidRef.current = firebaseUser.uid;
        setDbStatus('synced');
      } catch (err) {
        setProfile((prev) => {
          const displayName = firebaseUser.displayName?.trim() || prev.name;
          const initials =
            displayName
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() ?? '')
              .join('') || prev.avatarInitials;
          const next: FarmerProfile = {
            ...prev,
            name: displayName,
            email: firebaseUser.email ?? prev.email,
            photoUrl: firebaseUser.photoURL ?? prev.photoUrl,
            avatarInitials: initials,
          };
          safeWriteStorage(STORAGE_KEYS.profile, next);
          return next;
        });
        setDbStatus('local-fallback');
        if (!fallbackWarnedRef.current) {
          fallbackWarnedRef.current = true;
          const reason =
            err instanceof Error ? err.message : 'Database temporarily unreachable; using local cache.';
          showToast('Database sync fallback', reason, 'warning');
        }
      } finally {
        setDbSyncing(false);
        setHydrated(true);
      }
    },
    [applyBundle, showToast]
  );

  const refreshProfileFromDb = useCallback(async () => {
    if (!uid) return;
    try {
      const res = await apiRequest<{ profile: FarmerProfile | null }>(
        `/api/profile?uid=${encodeURIComponent(uid)}`
      );
      if (res.profile) {
        setProfile(res.profile);
        safeWriteStorage(STORAGE_KEYS.profile, res.profile);
        setDbStatus('synced');
      }
    } catch {
      setDbStatus('local-fallback');
    }
  }, [uid]);

  const refreshCropsFromDb = useCallback(async () => {
    if (!uid) return;
    setCropsLoading(true);
    try {
      const res = await apiRequest<{ crops: Crop[] }>(
        `/api/crops?uid=${encodeURIComponent(uid)}`
      );
      if (Array.isArray(res.crops)) {
        setCrops(res.crops);
        safeWriteStorage(STORAGE_KEYS.crops, res.crops);
        setDbStatus('synced');
      }
    } catch {
      setDbStatus('local-fallback');
    } finally {
      setCropsLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    const hydrateFromLocal = () => {
      const storedProfile = safeReadStorage<FarmerProfile>(
        STORAGE_KEYS.profile,
        DEFAULT_FARMER_PROFILE
      );
      const storedCrops = safeReadStorage<Crop[]>(STORAGE_KEYS.crops, []);
      const storedDiagnoses = safeReadStorage<DiagnosisReport[]>(
        STORAGE_KEYS.diagnoses,
        []
      ).filter((d) => !d.id.startsWith('diag-demo-'));
      const storedChats = safeReadStorage<Record<string, ChatMessage[]>>(STORAGE_KEYS.chats, {});
      const storedWeatherLoc = safeReadStorage<WeatherLocationOverride | null>(
        STORAGE_KEYS.weatherLoc,
        null
      );
      const storedAlertsCache = safeReadStorage<CachedCropAlertsState | null>(
        STORAGE_KEYS.alertsCache,
        null
      );
      const storedAlertReads = safeReadStorage<string[]>(STORAGE_KEYS.alertReads, []);

      setProfile(storedProfile);
      setCrops(storedCrops);
      setDiagnoses(storedDiagnoses);
      setChats(storedChats);
      setWeatherLocationOverride(storedWeatherLoc);
      setAlertsCache(storedAlertsCache);
      setReadAlertIds(Array.isArray(storedAlertReads) ? storedAlertReads : []);
      setTodayIso(getLocalTodayIso());

      const auth = getFirebaseAuth();
      if (!auth) {
        const storedAuth = safeReadStorage<boolean>(STORAGE_KEYS.auth, false);
        const storedUid = safeReadStorage<string | null>(STORAGE_KEYS.uid, null);
        const validStoredSession = Boolean(storedAuth && storedUid);
        setIsAuthenticated(validStoredSession);
        setUid(validStoredSession ? storedUid : null);
        setHydrated(true);
      }
    };

    const timer = window.setTimeout(hydrateFromLocal, 0);

    const auth = getFirebaseAuth();
    const unsubscribeAuth = auth
      ? onAuthStateChanged(auth, (firebaseUser) => {
          if (firebaseUser) {
            if (syncedUidRef.current !== firebaseUser.uid) {
              void syncUserFromDb(firebaseUser);
            } else {
              setUid(firebaseUser.uid);
              setIsAuthenticated(true);
              setHydrated(true);
            }
          } else {
            syncedUidRef.current = null;
            setUid(null);
            setIsAuthenticated(false);
            safeWriteStorage(STORAGE_KEYS.auth, false);
            safeWriteStorage(STORAGE_KEYS.uid, null);
            setHydrated(true);
          }
        })
      : undefined;

    return () => {
      window.clearTimeout(timer);
      unsubscribeAuth?.();
    };
  }, [syncUserFromDb]);

  const loginWithFirebaseUser = useCallback(
    async (user: User) => {
      await syncUserFromDb(user);
    },
    [syncUserFromDb]
  );

  const logout = useCallback(() => {
    syncedUidRef.current = null;
    setUid(null);
    setIsAuthenticated(false);
    setCrops([]);
    setDiagnoses([]);
    setAlertsCache(null);
    setReadAlertIds([]);
    chatsRef.current = {};
    setChats({});
    safeWriteStorage(STORAGE_KEYS.auth, false);
    safeWriteStorage(STORAGE_KEYS.uid, null);
    void signOutFirebase();
  }, []);

  const runDbSync = useCallback(
    (url: string, method: 'PUT' | 'PATCH' | 'POST' | 'DELETE', body?: unknown) => {
      if (!uid) return;
      const bodyStr = body !== undefined ? JSON.stringify(body) : undefined;
      void apiRequest(url, {
        method,
        body: bodyStr,
        ...(bodyStr && bodyStr.length < 60000 ? { keepalive: true } : {}),
      })
        .then(() => {
          setDbStatus('synced');
        })
        .catch(() => {
          setDbStatus('local-fallback');
        });
    },
    [uid]
  );

  const updateProfile = useCallback(
    async (patch: Partial<FarmerProfile>): Promise<boolean> => {
      let computedNext: FarmerProfile | null = null;
      setProfile((prev) => {
        const nameStr = patch.name ?? prev.name;
        const initials =
          nameStr
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || prev.avatarInitials;
        computedNext = {
          ...prev,
          ...patch,
          avatarInitials: initials,
          notifications: {
            ...prev.notifications,
            ...(patch.notifications ?? {}),
          },
        };
        safeWriteStorage(STORAGE_KEYS.profile, computedNext);
        return computedNext;
      });

      if (!uid) return true;
      try {
        const res = await apiRequest<{ profile: FarmerProfile }>('/api/profile', {
          method: 'PATCH',
          body: JSON.stringify({ uid, patch: computedNext ?? patch }),
        });
        setProfile(res.profile);
        safeWriteStorage(STORAGE_KEYS.profile, res.profile);
        setDbStatus('synced');
        return true;
      } catch {
        setDbStatus('local-fallback');
        return false;
      }
    },
    [uid]
  );

  const setLanguage = useCallback(
    async (lang: Language) => {
      await updateProfile({ preferredLanguage: lang });
    },
    [updateProfile]
  );

  const addCrop = useCallback(
    async (input: NewCropInput): Promise<Crop> => {
      const activeWeather =
        cropWeatherMap[
          buildWeatherLocationKey({
            village: input.village,
            block: input.block,
            district: input.district,
            state: input.state,
            latitude: input.latitude,
            longitude: input.longitude,
          })
        ] ?? weather;
      const newCrop = createCropFromWizard(input, todayIso, activeWeather);
      setCrops((prev) => {
        const next = [newCrop, ...prev];
        safeWriteStorage(STORAGE_KEYS.crops, next);
        return next;
      });

      const welcomeMsg: ChatMessage = {
        id: `msg-${newCrop.id}-init`,
        role: 'assistant',
        timestamp: 'Just now',
        content: `Namaste! I have set up your personalized plan for **${newCrop.name} (${newCrop.variety})** in **${newCrop.fieldName}** (${newCrop.location.village}, ${newCrop.location.district}).\n\nI can advise you based on your **${newCrop.location.soilType}**, **${newCrop.conditions.irrigationSource}**, and current **${newCrop.currentStageName}** stage.`,
        followUps: [
          'Should I irrigate my crop today?',
          'When should I apply fertilizer?',
          'How will rainfall affect my crop?',
        ],
      };

      const welcomeList = [welcomeMsg];
      setChats((prev) => {
        const next = { ...prev, [newCrop.id]: welcomeList };
        safeWriteStorage(STORAGE_KEYS.chats, next);
        return next;
      });

      if (uid) {
        try {
          await apiRequest('/api/crops', {
            method: 'PUT',
            body: JSON.stringify({ uid, crop: newCrop }),
          });
          await apiRequest('/api/chats', {
            method: 'PUT',
            body: JSON.stringify({ uid, cropId: newCrop.id, messages: welcomeList }),
          });
          setDbStatus('synced');
        } catch {
          setDbStatus('local-fallback');
        }
      }

      return newCrop;
    },
    [cropWeatherMap, todayIso, uid, weather]
  );

  const updateCrop = useCallback(
    (cropId: string, patch: Partial<Crop>) => {
      let updatedCrop: Crop | undefined;
      setCrops((prev) => {
        const next = prev.map((c) => {
          if (c.id !== cropId) return c;
          updatedCrop = { ...c, ...patch };
          return updatedCrop;
        });
        safeWriteStorage(STORAGE_KEYS.crops, next);
        return next;
      });
      if (updatedCrop) {
        runDbSync('/api/crops', 'PUT', { uid, crop: updatedCrop });
      }
    },
    [runDbSync, uid]
  );

  const archiveCrop = useCallback(
    (cropId: string, archived: boolean) => {
      updateCrop(cropId, { archived });
    },
    [updateCrop]
  );

  const deleteCrop = useCallback(
    (cropId: string) => {
      setCrops((prev) => {
        const next = prev.filter((c) => c.id !== cropId);
        safeWriteStorage(STORAGE_KEYS.crops, next);
        return next;
      });
      if (uid) {
        runDbSync(
          `/api/crops?uid=${encodeURIComponent(uid)}&cropId=${encodeURIComponent(cropId)}`,
          'DELETE'
        );
      }
    },
    [runDbSync, uid]
  );

  const restoreSampleCrops = useCallback(() => {
    setCrops(INITIAL_CROPS);
    safeWriteStorage(STORAGE_KEYS.crops, INITIAL_CROPS);
    runDbSync('/api/farm', 'POST', { uid, action: 'restore-samples' });
  }, [runDbSync, uid]);

  const toggleRecommendation = useCallback(
    (cropId: string, recId: string) => {
      let updatedCrop: Crop | undefined;
      setCrops((prev) => {
        const next = prev.map((crop) => {
          if (crop.id !== cropId) return crop;
          const targetRec = crop.recommendations.find((r) => r.id === recId);
          const becomingDone = targetRec ? !targetRec.completed : false;
          const nextRecs = crop.recommendations.map((r) =>
            r.id === recId ? { ...r, completed: !r.completed } : r
          );
          const nextActivities =
            becomingDone && targetRec
              ? [
                  {
                    id: createId('act'),
                    cropId,
                    type: 'task' as const,
                    title: `Completed: ${targetRec.title}`,
                    description: targetRec.reason,
                    date: todayIso,
                    time: new Date().toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                  },
                  ...crop.activities,
                ]
              : crop.activities;

          updatedCrop = {
            ...crop,
            recommendations: nextRecs,
            activities: nextActivities,
          };
          return updatedCrop;
        });
        safeWriteStorage(STORAGE_KEYS.crops, next);
        return next;
      });
      if (updatedCrop) {
        runDbSync('/api/crops', 'PUT', { uid, crop: updatedCrop });
      }
    },
    [runDbSync, todayIso, uid]
  );

  const toggleHarvestChecklist = useCallback(
    (cropId: string, itemId: string) => {
      let updatedCrop: Crop | undefined;
      setCrops((prev) => {
        const next = prev.map((crop) => {
          if (crop.id !== cropId) return crop;
          updatedCrop = {
            ...crop,
            management: {
              ...crop.management,
              harvestPrep: {
                ...crop.management.harvestPrep,
                checklist: crop.management.harvestPrep.checklist.map((item) =>
                  item.id === itemId ? { ...item, done: !item.done } : item
                ),
              },
            },
          };
          return updatedCrop;
        });
        safeWriteStorage(STORAGE_KEYS.crops, next);
        return next;
      });
      if (updatedCrop) {
        runDbSync('/api/crops', 'PUT', { uid, crop: updatedCrop });
      }
    },
    [runDbSync, uid]
  );

  const addCropActivity = useCallback(
    (cropId: string, activity: Omit<CropActivity, 'id' | 'cropId'>) => {
      const entry: CropActivity = {
        ...activity,
        id: createId('act'),
        cropId,
      };
      let updatedCrop: Crop | undefined;
      setCrops((prev) => {
        const next = prev.map((c) => {
          if (c.id !== cropId) return c;
          const updatedManagement = { ...c.management };
          if (activity.type === 'irrigation') {
            updatedManagement.irrigation = {
              ...updatedManagement.irrigation,
              lastIrrigation: `${activity.date} (${activity.title})`,
            };
          } else if (activity.type === 'fertilizer') {
            updatedManagement.fertilizer = {
              ...updatedManagement.fertilizer,
              history: `${activity.title} · ${activity.date}`,
            };
          }
          updatedCrop = {
            ...c,
            management: updatedManagement,
            activities: [entry, ...c.activities],
          };
          return updatedCrop;
        });
        safeWriteStorage(STORAGE_KEYS.crops, next);
        return next;
      });
      if (updatedCrop) {
        runDbSync('/api/crops', 'PUT', { uid, crop: updatedCrop });
      }
    },
    [runDbSync, uid]
  );

  const addDiagnosis = useCallback(
    (report: DiagnosisReport) => {
      setDiagnoses((prev) => {
        const next = [report, ...prev.filter((d) => d.id !== report.id)];
        safeWriteStorage(STORAGE_KEYS.diagnoses, next);
        return next;
      });
      runDbSync('/api/diagnoses', 'PUT', { uid, report });
    },
    [runDbSync, uid]
  );

  const deleteDiagnosis = useCallback(
    (diagnosisId: string) => {
      setDiagnoses((prev) => {
        const next = prev.filter((d) => d.id !== diagnosisId);
        safeWriteStorage(STORAGE_KEYS.diagnoses, next);
        return next;
      });
      if (uid) {
        runDbSync(
          `/api/diagnoses?uid=${encodeURIComponent(uid)}&reportId=${encodeURIComponent(diagnosisId)}`,
          'DELETE'
        );
      }
    },
    [runDbSync, uid]
  );

  const saveDiagnosisToCrop = useCallback(
    (diagnosisId: string, cropId: string, reportOverride?: DiagnosisReport) => {
      const target = reportOverride ?? diagnoses.find((d) => d.id === diagnosisId);
      if (!target) return;

      const targetCrop = crops.find((c) => c.id === cropId);
      const updatedDiag: DiagnosisReport = {
        ...target,
        cropId,
        cropName: targetCrop ? `${targetCrop.name} (${targetCrop.variety})` : target.cropName,
        fieldName: targetCrop?.fieldName ?? target.fieldName,
        savedToCrop: true,
      };
      setDiagnoses((prev) => {
        const exists = prev.some((d) => d.id === diagnosisId);
        const next = exists
          ? prev.map((d) => (d.id === diagnosisId ? updatedDiag : d))
          : [updatedDiag, ...prev];
        safeWriteStorage(STORAGE_KEYS.diagnoses, next);
        return next;
      });
      runDbSync('/api/diagnoses', 'PUT', { uid, report: updatedDiag });

      let updatedCrop: Crop | undefined;
      setCrops((prev) => {
        const next = prev.map((c) => {
          if (c.id !== cropId) return c;
          const entry: CropActivity = {
            id: createId('act-diag'),
            cropId,
            type: 'diagnosis',
            title: `Diagnosis Saved: ${target.suspectedDisease}`,
            description: `${target.severity} severity (${target.confidencePercent}% AI confidence). ${target.immediateActions[0] ?? ''}`,
            date: target.createdAt,
            time: new Date().toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          };
          updatedCrop = {
            ...c,
            healthStatus:
              target.severity === 'High'
                ? 'risk'
                : target.severity === 'Moderate'
                  ? 'attention'
                  : c.healthStatus,
            activities: [entry, ...c.activities],
          };
          return updatedCrop;
        });
        safeWriteStorage(STORAGE_KEYS.crops, next);
        return next;
      });
      if (updatedCrop) {
        runDbSync('/api/crops', 'PUT', { uid, crop: updatedCrop });
      }
    },
    [crops, diagnoses, runDbSync, uid]
  );

  const buildWeatherQueryUrl = useCallback(
    (
      loc: WeatherLocationOverride | null,
      fallbackProfile: FarmerProfile,
      forceRefresh = false
    ) => {
      const sp = new URLSearchParams();
      if (
        loc &&
        typeof loc.latitude === 'number' &&
        typeof loc.longitude === 'number'
      ) {
        sp.set('lat', String(loc.latitude));
        sp.set('lon', String(loc.longitude));
        if (loc.label) sp.set('label', loc.label);
      } else {
        const village = loc?.village ?? fallbackProfile.village;
        const block = loc?.block ?? fallbackProfile.block;
        const district = loc?.district ?? fallbackProfile.district;
        const state = loc?.state ?? fallbackProfile.state;
        if (village) sp.set('village', village);
        if (block) sp.set('block', block);
        if (district) sp.set('district', district);
        if (state) sp.set('state', state);
        if (loc?.label) sp.set('label', loc.label);
      }
      if (forceRefresh) sp.set('refresh', '1');
      return `/api/weather?${sp.toString()}`;
    },
    []
  );

  const refreshWeather = useCallback(
    async (force = false) => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const url = buildWeatherQueryUrl(weatherLocationOverride, profile, force);
        const res = await apiRequest<{ weather: WeatherData }>(url);
        setWeather(res.weather);
      } catch (err) {
        setWeatherError(
          err instanceof Error ? err.message : 'Unable to fetch Open-Meteo weather.'
        );
      } finally {
        setWeatherLoading(false);
      }
    },
    [buildWeatherQueryUrl, profile, weatherLocationOverride]
  );

  const setWeatherLocation = useCallback((override: WeatherLocationOverride | null) => {
    setWeatherLocationOverride(override);
    safeWriteStorage(STORAGE_KEYS.weatherLoc, override);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    const url = buildWeatherQueryUrl(
      weatherLocationOverride,
      {
        ...DEFAULT_FARMER_PROFILE,
        village: profile.village,
        block: profile.block,
        district: profile.district,
        state: profile.state,
      },
      false
    );

    const loadWeather = async () => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errPayload.error || `Weather API failed (${res.status})`);
        }
        const data = (await res.json()) as { weather: WeatherData };
        if (!controller.signal.aborted) {
          setWeather(data.weather);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setWeatherError(
            err instanceof Error ? err.message : 'Unable to fetch Open-Meteo weather.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setWeatherLoading(false);
        }
      }
    };

    void loadWeather();
    return () => controller.abort();
  }, [
    buildWeatherQueryUrl,
    hydrated,
    profile.block,
    profile.district,
    profile.state,
    profile.village,
    weatherLocationOverride,
  ]);

  const activeCrops = useMemo(() => crops.filter((c) => !c.archived), [crops]);
  const archivedCrops = useMemo(() => crops.filter((c) => Boolean(c.archived)), [crops]);

  useEffect(() => {
    if (!hydrated || activeCrops.length === 0) return;
    const profileKey = buildWeatherLocationKey({
      village: profile.village,
      block: profile.block,
      district: profile.district,
      state: profile.state,
    });

    const missingLocations = new Map<
      string,
      {
        village: string;
        block: string;
        district: string;
        state: string;
        latitude?: number;
        longitude?: number;
        pinnedLabel?: string;
      }
    >();

    for (const crop of activeCrops) {
      const hasPinnedCoords =
        typeof crop.location.latitude === 'number' &&
        typeof crop.location.longitude === 'number';
      const key = buildWeatherLocationKey(crop.location);
      if (!key) continue;
      if (!hasPinnedCoords && key === profileKey) continue;
      if (fetchedCropLocKeysRef.current.has(key)) continue;
      missingLocations.set(key, {
        village: crop.location.village,
        block: crop.location.block,
        district: crop.location.district,
        state: crop.location.state,
        latitude: crop.location.latitude,
        longitude: crop.location.longitude,
        pinnedLabel: crop.location.pinnedLabel,
      });
    }

    if (missingLocations.size === 0) return;

    let cancelled = false;
    for (const [key, loc] of missingLocations.entries()) {
      fetchedCropLocKeysRef.current.add(key);
      const sp = new URLSearchParams({
        village: loc.village,
        block: loc.block,
        district: loc.district,
        state: loc.state,
      });
      if (typeof loc.latitude === 'number' && typeof loc.longitude === 'number') {
        sp.set('lat', String(loc.latitude));
        sp.set('lon', String(loc.longitude));
        if (loc.pinnedLabel) {
          sp.set('label', loc.pinnedLabel);
        }
      }
      void fetch(`/api/weather?${sp.toString()}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { weather?: WeatherData } | null) => {
          if (!cancelled && data?.weather) {
            setCropWeatherMap((prev) => ({ ...prev, [key]: data.weather! }));
          }
        })
        .catch(() => {
          fetchedCropLocKeysRef.current.delete(key);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [activeCrops, hydrated, profile.block, profile.district, profile.state, profile.village]);

  const getWeatherForCrop = useCallback(
    (crop: Crop): WeatherData | null => {
      const cropKey = buildWeatherLocationKey(crop.location);
      if (cropWeatherMap[cropKey]) return cropWeatherMap[cropKey];
      return weather;
    },
    [cropWeatherMap, weather]
  );

  const alertsSignature = useMemo(() => {
    if (!hydrated || !todayIso) return '';
    return buildCropAlertsSignature({
      village: weatherLocationOverride?.village ?? profile.village,
      block: weatherLocationOverride?.block ?? profile.block,
      district: weatherLocationOverride?.district ?? profile.district,
      state: weatherLocationOverride?.state ?? profile.state,
      latitude: weatherLocationOverride?.latitude,
      longitude: weatherLocationOverride?.longitude,
      crops: activeCrops,
      diagnoses,
      todayIso,
    });
  }, [
    activeCrops,
    diagnoses,
    hydrated,
    profile.block,
    profile.district,
    profile.state,
    profile.village,
    todayIso,
    weatherLocationOverride,
  ]);

  const fetchCropAlerts = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      if (!hydrated || !todayIso || !alertsSignature) return;
      setAlertsLoading(true);
      try {
        const res = await fetch('/api/crop-alerts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            location: {
              village: weatherLocationOverride?.village ?? profile.village,
              block: weatherLocationOverride?.block ?? profile.block,
              district: weatherLocationOverride?.district ?? profile.district,
              state: weatherLocationOverride?.state ?? profile.state,
              latitude: weatherLocationOverride?.latitude,
              longitude: weatherLocationOverride?.longitude,
              label: weatherLocationOverride?.label ?? '',
            },
            crops: activeCrops,
            diagnoses,
            todayIso,
            forceRefresh,
          }),
        });
        if (!res.ok) {
          throw new Error(`Crop alerts API failed (${res.status})`);
        }
        const data = (await res.json()) as {
          alerts: WeatherAlert[];
          weather?: WeatherData;
          generatedAt: number;
          expiresAt: number;
          cacheSource?: 'server-cache' | 'live';
        };
        if (signal?.aborted) return;

        const nextCache: CachedCropAlertsState = {
          signature: alertsSignature,
          generatedAt: data.generatedAt ?? Date.now(),
          expiresAt: data.expiresAt ?? Date.now() + CROP_ALERTS_CACHE_TTL_MS,
          alerts: Array.isArray(data.alerts) ? data.alerts : [],
          source: data.cacheSource ?? 'server-cache',
        };
        setAlertsCache(nextCache);
        safeWriteStorage(STORAGE_KEYS.alertsCache, nextCache);
        if (data.weather) {
          setWeather((prev) => prev ?? data.weather!);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      } finally {
        if (!signal?.aborted) {
          setAlertsLoading(false);
        }
      }
    },
    [
      activeCrops,
      alertsSignature,
      diagnoses,
      hydrated,
      profile.block,
      profile.district,
      profile.state,
      profile.village,
      todayIso,
      weatherLocationOverride,
    ]
  );

  const refreshCropAlerts = useCallback(
    async (force = true) => {
      await fetchCropAlerts(force);
    },
    [fetchCropAlerts]
  );

  const lastAlertsAttemptSigRef = useRef<string>('');

  useEffect(() => {
    if (!hydrated || !todayIso || !alertsSignature) return;
    const now = Date.now();
    if (
      alertsCache &&
      alertsCache.signature === alertsSignature &&
      alertsCache.expiresAt > now
    ) {
      return;
    }
    if (lastAlertsAttemptSigRef.current === alertsSignature) {
      return;
    }
    lastAlertsAttemptSigRef.current = alertsSignature;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchCropAlerts(false, controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [alertsCache, alertsSignature, fetchCropAlerts, hydrated, todayIso]);

  const alerts: WeatherAlert[] = useMemo(() => {
    const readSet = new Set(readAlertIds);
    const rawList =
      alertsCache && alertsCache.signature === alertsSignature
        ? alertsCache.alerts
        : todayIso
          ? generateCropAndWeatherAlerts({
              weather,
              crops: activeCrops,
              diagnoses,
              todayIso,
            })
          : [];

    const withReads = rawList.map((a) => ({
      ...a,
      read: readSet.has(a.id),
    }));

    return sortAlertsByPriority(withReads);
  }, [activeCrops, alertsCache, alertsSignature, diagnoses, readAlertIds, todayIso, weather]);

  const alertsMeta = useMemo(() => {
    if (!alertsCache || alertsCache.signature !== alertsSignature) return null;
    return {
      generatedAt: alertsCache.generatedAt,
      expiresAt: alertsCache.expiresAt,
      source: alertsCache.source,
    };
  }, [alertsCache, alertsSignature]);

  const alertCounts = useMemo(() => computeAlertCounts(alerts), [alerts]);

  const markAlertRead = useCallback((alertId: string) => {
    setReadAlertIds((prev) => {
      if (prev.includes(alertId)) return prev;
      const next = [...prev, alertId].slice(-120);
      safeWriteStorage(STORAGE_KEYS.alertReads, next);
      return next;
    });
  }, []);

  const markAllAlertsRead = useCallback(() => {
    const allIds = alerts.map((a) => a.id);
    setReadAlertIds((prev) => {
      const merged = Array.from(new Set([...prev, ...allIds])).slice(-150);
      safeWriteStorage(STORAGE_KEYS.alertReads, merged);
      return merged;
    });
  }, [alerts]);

  const upsertChatMessage = useCallback(
    (cropId: string, message: ChatMessage) => {
      const existing = chatsRef.current[cropId] ?? [];
      const updatedList = mergeChatMessageLists(existing, [message]);
      const next = { ...chatsRef.current, [cropId]: updatedList };
      chatsRef.current = next;
      setChats(next);
      safeWriteStorage(STORAGE_KEYS.chats, next);
      runDbSync('/api/chats', 'PUT', { uid, cropId, messages: [message] });
    },
    [runDbSync, uid]
  );

  const appendChatMessage = useCallback(
    (cropId: string, message: ChatMessage) => {
      upsertChatMessage(cropId, message);
    },
    [upsertChatMessage]
  );

  const refreshChatForCrop = useCallback(
    async (cropId: string) => {
      if (!uid || !cropId) return;
      try {
        const res = await apiRequest<{ messages?: ChatMessage[] }>(
          `/api/chats?uid=${encodeURIComponent(uid)}&cropId=${encodeURIComponent(cropId)}`
        );
        if (Array.isArray(res.messages)) {
          const existing = chatsRef.current[cropId] ?? [];
          const merged =
            res.messages.length === 0 && existing.length === 0
              ? []
              : mergeChatMessageLists(res.messages, existing);
          const next = { ...chatsRef.current, [cropId]: merged };
          chatsRef.current = next;
          setChats(next);
          safeWriteStorage(STORAGE_KEYS.chats, next);
        }
      } catch {
        // Keep cached messages cleanly on transient network error
      }
    },
    [uid]
  );

  const markChatActionApplied = useCallback(
    (cropId: string, messageId: string, actionId: string) => {
      const existing = chatsRef.current[cropId] ?? [];
      const updatedList = existing.map((msg) => {
        if (msg.id !== messageId || !msg.suggestedActions?.length) return msg;
        return {
          ...msg,
          suggestedActions: msg.suggestedActions.map((act) =>
            act.id === actionId ? { ...act, applied: true } : act
          ),
        };
      });
      const next = { ...chatsRef.current, [cropId]: updatedList };
      chatsRef.current = next;
      setChats(next);
      safeWriteStorage(STORAGE_KEYS.chats, next);
      const updatedMsg = updatedList.find((m) => m.id === messageId);
      runDbSync('/api/chats', 'PUT', {
        uid,
        cropId,
        messages: updatedMsg ? [updatedMsg] : updatedList,
      });
    },
    [runDbSync, uid]
  );

  const clearChat = useCallback(
    (cropId: string) => {
      const defaultMsgs = INITIAL_CHAT_MESSAGES[cropId] ?? [];
      const next = { ...chatsRef.current, [cropId]: defaultMsgs };
      chatsRef.current = next;
      setChats(next);
      safeWriteStorage(STORAGE_KEYS.chats, next);
      runDbSync('/api/chats', 'PUT', { uid, cropId, messages: defaultMsgs, replace: true });
    },
    [runDbSync, uid]
  );

  const resetDemoData = useCallback(() => {
    const nextProfile: FarmerProfile = {
      ...DEFAULT_FARMER_PROFILE,
      name: profile.name,
      email: profile.email,
      photoUrl: profile.photoUrl,
      avatarInitials: profile.avatarInitials,
    };
    setWeatherLocationOverride(null);
    setAlertsCache(null);
    setReadAlertIds([]);
    safeWriteStorage(STORAGE_KEYS.weatherLoc, null);
    safeWriteStorage(STORAGE_KEYS.alertsCache, null);
    safeWriteStorage(STORAGE_KEYS.alertReads, []);
    applyBundle({
      profile: nextProfile,
      crops: [],
      diagnoses: [],
      chats: {},
    });
    runDbSync('/api/farm', 'POST', { uid, action: 'reset', profile: nextProfile });
  }, [
    applyBundle,
    profile.avatarInitials,
    profile.email,
    profile.name,
    profile.photoUrl,
    runDbSync,
    uid,
  ]);

  const unreadAlertsCount = alertCounts.unread;
  const copy = useMemo(() => getCopy(profile.preferredLanguage), [profile.preferredLanguage]);

  const value: KrishiContextValue = {
    hydrated,
    isAuthenticated,
    uid,
    dbSyncing,
    cropsLoading,
    dbStatus,
    todayIso,
    language: profile.preferredLanguage,
    copy,
    profile,
    weather,
    weatherLoading,
    weatherError,
    weatherLocationOverride,
    cropWeatherMap,
    getWeatherForCrop,
    refreshWeather,
    setWeatherLocation,
    crops,
    activeCrops,
    archivedCrops,
    diagnoses,
    alerts,
    alertsLoading,
    alertsMeta,
    alertCounts,
    chats,
    unreadAlertsCount,
    toasts,
    dismissToast,
    showToast,
    loginWithFirebaseUser,
    refreshProfileFromDb,
    refreshCropsFromDb,
    logout,
    setLanguage,
    updateProfile,
    addCrop,
    updateCrop,
    archiveCrop,
    deleteCrop,
    restoreSampleCrops,
    toggleRecommendation,
    toggleHarvestChecklist,
    addCropActivity,
    addDiagnosis,
    saveDiagnosisToCrop,
    deleteDiagnosis,
    refreshCropAlerts,
    markAlertRead,
    markAllAlertsRead,
    appendChatMessage,
    upsertChatMessage,
    refreshChatForCrop,
    markChatActionApplied,
    clearChat,
    resetDemoData,
  };

  return <KrishiContext.Provider value={value}>{children}</KrishiContext.Provider>;
}

export function useKrishi() {
  const ctx = useContext(KrishiContext);
  if (!ctx) {
    throw new Error('useKrishi must be used inside KrishiProvider');
  }
  return ctx;
}
