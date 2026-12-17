"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthProvider";
import {
  loadLiveProgress,
  mergeStars,
  readLocalProgress,
  saveLiveProgress,
  writeLocalProgress,
  type LiveProfile,
} from "@/lib/progress";
import type { CloudStatus, ProgressSnapshot, Stars } from "@/lib/types";

interface ProgressContextValue {
  ready: boolean;
  profileLoading: boolean;
  stars: Stars;
  learnerLine: string;
  createdAt: number;
  cloudStatus: CloudStatus;
  cloudError: string | null;
  profile: LiveProfile | null;
  best: (id: string) => number;
  totalStars: number;
  completedCount: number;
  record: (id: string, stars: number) => boolean;
  reset: () => void;
  setLearnerLine: (value: string) => void;
  exportJSON: () => string;
  retryCloud: () => void;
  refreshProfile: () => Promise<void>;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Live progress is unavailable.";
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const [ready, setReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [stars, setStars] = useState<Stars>({});
  const [learnerLine, setLearnerLineState] = useState("");
  const [createdAt, setCreatedAt] = useState(() => Date.now());
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>("guest");
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [profile, setProfile] = useState<LiveProfile | null>(null);

  const starsRef = useRef<Stars>({});
  const learnerLineRef = useRef("");
  const createdAtRef = useRef(Date.now());
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userIdRef = useRef<string | null>(null);
  const profileRef = useRef<LiveProfile | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const applyLocal = useCallback(
    (
      nextStars: Stars,
      nextLine: string,
      nextCreatedAt: number,
      id: string | null
    ) => {
      starsRef.current = nextStars;
      learnerLineRef.current = nextLine;
      createdAtRef.current = nextCreatedAt;
      setStars(nextStars);
      setLearnerLineState(nextLine);
      setCreatedAt(nextCreatedAt);
      if (id) writeLocalProgress(id, nextStars, nextLine, nextCreatedAt);
    },
    []
  );

  const syncToCloud = useCallback(
    async (nextStars: Stars, nextLine: string) => {
      const syncingUserId = userIdRef.current;
      if (!syncingUserId) return;
      if (profileRef.current?.role !== "learner") return;
      setCloudStatus("loading");
      try {
        await saveLiveProgress(nextStars, nextLine);
        if (userIdRef.current !== syncingUserId) return;
        setCloudStatus("synced");
        setCloudError(null);
      } catch (error) {
        if (userIdRef.current !== syncingUserId) return;
        setCloudStatus("error");
        setCloudError(errorMessage(error));
      }
    },
    []
  );

  const scheduleSync = useCallback(
    (nextStars: Stars, nextLine: string) => {
      if (!userIdRef.current) return;
      if (profileRef.current?.role !== "learner") return;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        void syncToCloud(nextStars, nextLine);
      }, 600);
    },
    [syncToCloud]
  );

  const refreshProfile = useCallback(async () => {
    if (!userIdRef.current) return;
    setCloudStatus("loading");
    try {
      const live = await loadLiveProgress();
      if (userIdRef.current !== live.profile.userId) return;
      setProfile(live.profile);
      profileRef.current = live.profile;
      setCloudStatus("synced");
      setCloudError(null);
    } catch (error) {
      setCloudStatus("error");
      setCloudError(errorMessage(error));
    }
  }, []);

  /* Load the profile and, for learners, live progress when the user changes. */
  useEffect(() => {
    if (authLoading) return;

    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    userIdRef.current = userId;

    if (!userId) {
      profileRef.current = null;
      applyLocal({}, "", Date.now(), null);
      setProfile(null);
      setProfileLoading(false);
      setCloudStatus("guest");
      setCloudError(null);
      setReady(true);
      return;
    }

    const local = readLocalProgress(userId);
    applyLocal(local.stars, local.learnerLine, local.createdAt, userId);
    setReady(true);
    setProfileLoading(true);
    setCloudStatus("loading");
    setCloudError(null);

    let cancelled = false;
    (async () => {
      try {
        const live = await loadLiveProgress();
        if (cancelled) return;

        setProfile(live.profile);
        profileRef.current = live.profile;
        setProfileLoading(false);

        if (live.profile.role === "learner") {
          // Keep anything earned while the request was in flight.
          const merged = mergeStars(starsRef.current, live.stars);
          const nextLine = learnerLineRef.current || live.learnerLine || "";
          applyLocal(merged, nextLine, createdAtRef.current, userId);
          setCloudStatus("synced");

          // Ensure the merged snapshot exists in Postgres.
          await saveLiveProgress(merged, nextLine);
          if (!cancelled) setCloudStatus("synced");
        } else {
          // Parents, facilitators and admins do not have their own lesson
          // progress. Keep the local cache empty and avoid a POST.
          applyLocal({}, "", Date.now(), userId);
          setCloudStatus("synced");
        }
      } catch (error) {
        if (cancelled) return;
        setProfileLoading(false);
        setCloudStatus("error");
        setCloudError(errorMessage(error));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, authLoading, applyLocal]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  const record = useCallback(
    (id: string, value: number) => {
      if (profileRef.current?.role !== "learner") return false;
      const current = starsRef.current[id] || 0;
      if (value <= current) {
        if (userIdRef.current) {
          writeLocalProgress(
            userIdRef.current,
            starsRef.current,
            learnerLineRef.current,
            createdAtRef.current
          );
        }
        return false;
      }

      const next = { ...starsRef.current, [id]: value };
      applyLocal(
        next,
        learnerLineRef.current,
        createdAtRef.current,
        userIdRef.current
      );
      if (userIdRef.current) {
        scheduleSync(next, learnerLineRef.current);
      }
      return true;
    },
    [applyLocal, scheduleSync]
  );

  const reset = useCallback(() => {
    if (profileRef.current?.role !== "learner") return;
    const nextCreatedAt = Date.now();
    applyLocal({}, learnerLineRef.current, nextCreatedAt, userIdRef.current);
    if (userIdRef.current) {
      scheduleSync({}, learnerLineRef.current);
    }
  }, [applyLocal, scheduleSync]);

  const setLearnerLine = useCallback(
    (value: string) => {
      if (profileRef.current?.role !== "learner") return;
      const trimmed = value.slice(0, 60);
      applyLocal(
        starsRef.current,
        trimmed,
        createdAtRef.current,
        userIdRef.current
      );
      if (userIdRef.current) {
        scheduleSync(starsRef.current, trimmed);
      }
    },
    [applyLocal, scheduleSync]
  );

  const exportJSON = useCallback(() => {
    const snapshot: ProgressSnapshot = {
      version: 1,
      stars: starsRef.current,
      learnerLine: learnerLineRef.current,
      createdAt: createdAtRef.current,
      updatedAt: Date.now(),
    };
    return JSON.stringify(snapshot, null, 2);
  }, []);

  const retryCloud = useCallback(() => {
    if (!userIdRef.current) return;
    if (profileRef.current && profileRef.current.role !== "learner") {
      void refreshProfile();
      return;
    }
    void syncToCloud(starsRef.current, learnerLineRef.current);
  }, [refreshProfile, syncToCloud]);

  const best = useCallback((id: string) => starsRef.current[id] || 0, []);
  const totalStars = useMemo(
    () => Object.values(stars).reduce((sum, value) => sum + value, 0),
    [stars]
  );
  const completedCount = useMemo(() => Object.keys(stars).length, [stars]);

  const value = useMemo(
    () => ({
      ready,
      profileLoading,
      stars,
      learnerLine,
      createdAt,
      cloudStatus,
      cloudError,
      profile,
      best,
      totalStars,
      completedCount,
      record,
      reset,
      setLearnerLine,
      exportJSON,
      retryCloud,
      refreshProfile,
    }),
    [
      ready,
      profileLoading,
      stars,
      learnerLine,
      createdAt,
      cloudStatus,
      cloudError,
      profile,
      best,
      totalStars,
      completedCount,
      record,
      reset,
      setLearnerLine,
      exportJSON,
      retryCloud,
      refreshProfile,
    ]
  );

  return (
    <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside <ProgressProvider>");
  return ctx;
}
