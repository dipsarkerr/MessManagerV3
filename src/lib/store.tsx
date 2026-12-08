// The app's single source of truth.
//
// <AppProvider> loads settings and the current mess's data from localStorage
// (or creates the sample data on first visit), keeps them in React state and
// saves every change back. Pages read and change data through useApp().

import { format } from "date-fns";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { formatMoney, newId } from "./format";
import { translate, type TKey } from "./i18n";
import { createSeedData, DEFAULT_SETTINGS } from "./seed";
import type {
  AppData,
  AppNotification,
  Member,
  MessInfo,
  NavPath,
  NotificationType,
  Settings,
} from "./types";

const SETTINGS_KEY = "messmate:settings:v1";
const dataKey = (messId: string) => `messmate:data:v1:${messId}`;

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked: the app keeps working, changes just won't survive a refresh.
  }
}

function loadMess(messId: string): AppData {
  const saved = readJson<AppData>(dataKey(messId));
  if (!saved) return createSeedData(messId, new Date());

  // Dashboard notifications created before the public landing page route to the new dashboard URL.
  return {
    ...saved,
    notifications: saved.notifications.map((notification) => ({
      ...notification,
      link: notification.link === "/" ? "/dashboard" : notification.link,
    })),
  };
}

type Key = keyof AppData;
type Item<K extends Key> = AppData[K][number];

interface AppContextValue {
  data: AppData;
  settings: Settings;
  mess: MessInfo;
  /** The selected month, "yyyy-MM". Shared by every page with a month picker. */
  month: string;
  setMonth: (month: string) => void;
  currentUser: Member;
  /** Admins and managers see approve / manage controls. */
  isManager: boolean;
  add: <K extends Key>(key: K, item: Item<K>) => void;
  update: <K extends Key>(key: K, id: string, patch: Partial<Item<K>>) => void;
  remove: <K extends Key>(key: K, id: string) => void;
  setData: (change: (data: AppData) => AppData) => void;
  notify: (type: NotificationType, title: string, body: string, link: NavPath) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateMess: (patch: Partial<MessInfo>) => void;
  switchMess: (messId: string) => void;
  createMess: (name: string, address: string) => MessInfo;
  deleteMess: (messId: string) => boolean;
  switchUser: (memberId: string) => void;
  resetDemo: () => void;
  t: (key: TKey) => string;
  money: (amount: number) => string;
  memberName: (memberId: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside <AppProvider>");
  return value;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [data, setDataState] = useState<AppData | null>(null);
  const [month, setMonth] = useState("");

  // First load, in the browser only (localStorage does not exist on the server).
  useEffect(() => {
    const saved = readJson<Partial<Settings>>(SETTINGS_KEY);
    const merged: Settings = { ...DEFAULT_SETTINGS, ...saved };
    setSettings(merged);
    setDataState(loadMess(merged.currentMessId));
    setMonth(format(new Date(), "yyyy-MM"));
  }, []);

  // Save every change.
  useEffect(() => {
    if (data) writeJson(dataKey(settings.currentMessId), data);
  }, [data, settings.currentMessId]);
  useEffect(() => {
    if (data) writeJson(SETTINGS_KEY, settings);
  }, [settings, data]);

  // Apply theme and language to the page.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", settings.theme === "dark");
    document.documentElement.lang = settings.language;
  }, [settings.theme, settings.language]);

  const setData = useCallback((change: (data: AppData) => AppData) => {
    setDataState((current) => (current ? change(current) : current));
  }, []);

  const value = useMemo<AppContextValue | null>(() => {
    if (!data) return null;
    const messId = settings.currentMessId;
    const mess = settings.messes.find((m) => m.id === messId) ?? settings.messes[0]!;
    const currentUser =
      data.members.find((m) => m.id === settings.viewAs[messId]) ?? data.members[0]!;

    return {
      data,
      settings,
      mess,
      month,
      setMonth,
      currentUser,
      isManager: currentUser.role !== "Member",
      setData,
      add: (key, item) => setData((d) => ({ ...d, [key]: [item, ...d[key]] }) as AppData),
      update: (key, id, patch) =>
        setData(
          (d) =>
            ({
              ...d,
              [key]: (d[key] as { id: string }[]).map((row) =>
                row.id === id ? { ...row, ...patch } : row,
              ),
            }) as AppData,
        ),
      remove: (key, id) =>
        setData(
          (d) =>
            ({ ...d, [key]: (d[key] as { id: string }[]).filter((row) => row.id !== id) }) as AppData,
        ),
      notify: (type, title, body, link) => {
        const notification: AppNotification = {
          id: newId("ntf"),
          type,
          title,
          body,
          time: new Date().toISOString(),
          read: false,
          link,
        };
        setData((d) => ({ ...d, notifications: [notification, ...d.notifications] }));
      },
      updateSettings: (patch) => setSettings((s) => ({ ...s, ...patch })),
      updateMess: (patch) =>
        setSettings((s) => ({
          ...s,
          messes: s.messes.map((m) => (m.id === messId ? { ...m, ...patch } : m)),
        })),
      switchMess: (id) => {
        setSettings((s) => ({ ...s, currentMessId: id }));
        setDataState(loadMess(id));
      },
      createMess: (name, address) => {
        const newMess: MessInfo = { id: newId("mess"), name, address };
        const owner: Member = {
          ...currentUser,
          id: newId("mem"),
          joinDate: format(new Date(), "yyyy-MM-dd"),
          roomId: null,
          role: "Admin",
          mealOn: true,
        };
        const newData: AppData = {
          members: [owner],
          meals: [],
          expenses: [],
          deposits: [],
          rooms: [],
          schedule: [],
          notifications: [],
          messages: [],
          polls: [],
          maintenance: [],
          tolet: [],
          products: [],
          announcements: [],
        };

        writeJson(dataKey(newMess.id), newData);
        setSettings((settings) => ({
          ...settings,
          messes: [...settings.messes, newMess],
          currentMessId: newMess.id,
          viewAs: { ...settings.viewAs, [newMess.id]: owner.id },
        }));
        setDataState(newData);
        setMonth(format(new Date(), "yyyy-MM"));
        return newMess;
      },
      deleteMess: (id) => {
        const remaining = settings.messes.filter((mess) => mess.id !== id);
        if (remaining.length === settings.messes.length || remaining.length === 0) return false;

        try {
          localStorage.removeItem(dataKey(id));
        } catch {
          // The mess is still removed from settings if browser storage is unavailable.
        }

        const wasCurrentMess = settings.currentMessId === id;
        const nextMess = remaining[0]!;
        setSettings((current) => {
          const viewAs = { ...current.viewAs };
          delete viewAs[id];
          return {
            ...current,
            messes: current.messes.filter((mess) => mess.id !== id),
            currentMessId: current.currentMessId === id ? nextMess.id : current.currentMessId,
            viewAs,
          };
        });
        if (wasCurrentMess) setDataState(loadMess(nextMess.id));
        return true;
      },
      switchUser: (memberId) =>
        setSettings((s) => ({ ...s, viewAs: { ...s.viewAs, [messId]: memberId } })),
      resetDemo: () => {
        setSettings((s) => ({ ...s, viewAs: { ...s.viewAs, [messId]: "" } }));
        setDataState(createSeedData(messId, new Date()));
      },
      t: (key) => translate(settings.language, key),
      money: (amount) => formatMoney(amount, settings.currency),
      memberName: (id) => data.members.find((m) => m.id === id)?.name ?? "Former member",
    };
  }, [data, settings, month, setData]);

  if (!value) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading MessMate…</p>
      </div>
    );
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
