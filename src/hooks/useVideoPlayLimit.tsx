import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from 'react';

interface ActiveVideoEntry {
  id: string;
  video: HTMLVideoElement;
  onForcePause?: () => void;
}

interface VideoPlayLimitContextValue {
  requestPlay: (
    id: string,
    video: HTMLVideoElement,
    onForcePause?: () => void
  ) => boolean;
  releasePlay: (id: string) => void;
}

const MAX_CONCURRENT_VIDEOS = 4;

const VideoPlayLimitContext = createContext<VideoPlayLimitContextValue | null>(
  null
);

function distanceFromViewportCenter(el: HTMLElement): number {
  const rect = el.getBoundingClientRect();
  const vx = window.innerWidth / 2;
  const vy = window.innerHeight / 2;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return Math.hypot(cx - vx, cy - vy);
}

export function VideoPlayLimitProvider({ children }: { children: ReactNode }) {
  const activeMapRef = useRef<Map<string, ActiveVideoEntry>>(new Map());

  const requestPlay = useCallback(
    (id: string, video: HTMLVideoElement, onForcePause?: () => void) => {
      const map = activeMapRef.current;

      if (map.has(id)) {
        map.set(id, { id, video, onForcePause });
        return true;
      }

      // Evict videos farthest from the viewport center while at or above the limit
      while (map.size >= MAX_CONCURRENT_VIDEOS) {
        let farthest: ActiveVideoEntry | null = null;
        let maxDist = -1;

        for (const entry of map.values()) {
          if (!entry.video.isConnected) {
            farthest = entry;
            break;
          }
          const dist = distanceFromViewportCenter(entry.video);
          if (dist > maxDist) {
            maxDist = dist;
            farthest = entry;
          }
        }

        if (!farthest) break;
        farthest.video.pause();
        farthest.onForcePause?.();
        map.delete(farthest.id);
      }

      map.set(id, { id, video, onForcePause });
      return true;
    },
    []
  );

  const releasePlay = useCallback((id: string) => {
    const map = activeMapRef.current;
    const existing = map.get(id);
    if (existing) {
      existing.video.pause();
      map.delete(id);
    }
  }, []);

  const value = useMemo(
    () => ({ requestPlay, releasePlay }),
    [requestPlay, releasePlay]
  );

  return (
    <VideoPlayLimitContext.Provider value={value}>
      {children}
    </VideoPlayLimitContext.Provider>
  );
}

export function useVideoPlayLimit() {
  const ctx = useContext(VideoPlayLimitContext);
  if (!ctx) {
    throw new Error(
      'useVideoPlayLimit must be used within a VideoPlayLimitProvider'
    );
  }
  return ctx;
}
