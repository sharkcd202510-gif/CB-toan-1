import { useCallback, useEffect, useRef, useState } from 'react';

const BGM_STORAGE_KEY = 'toan_lop1_bgm_v1';
const BGM_SRC = '/assets/aistudio/Hoc_Toan_1e63f7b1.mp3';

function loadBgmPreference(): boolean {
  try {
    const raw = localStorage.getItem(BGM_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function useBackgroundMusic() {
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(() =>
    loadBgmPreference()
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasUnlockedRef = useRef<boolean>(false);

  // Initialize single Audio instance
  useEffect(() => {
    const audio = new Audio(BGM_SRC);
    audio.loop = true;
    audio.volume = 0.14;
    audio.preload = 'auto';
    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  // Persist preference
  useEffect(() => {
    try {
      localStorage.setItem(BGM_STORAGE_KEY, String(bgmEnabled));
    } catch {
      // Ignore storage quota errors
    }
  }, [bgmEnabled]);

  // Sync play/pause with bgmEnabled & browser autoplay unlock
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!bgmEnabled) {
      audio.pause();
      return;
    }

    const tryPlay = () => {
      audio
        .play()
        .then(() => {
          hasUnlockedRef.current = true;
        })
        .catch(() => {
          // Waiting for user gesture
        });
    };

    tryPlay();

    const onFirstInteraction = () => {
      if (!bgmEnabled) return;
      tryPlay();
    };

    window.addEventListener('pointerdown', onFirstInteraction, { once: true });
    window.addEventListener('keydown', onFirstInteraction, { once: true });

    return () => {
      window.removeEventListener('pointerdown', onFirstInteraction);
      window.removeEventListener('keydown', onFirstInteraction);
    };
  }, [bgmEnabled]);

  // Pause gently when tab/app goes into background
  useEffect(() => {
    const onVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.hidden) {
        audio.pause();
      } else if (bgmEnabled && hasUnlockedRef.current) {
        audio.play().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [bgmEnabled]);

  const toggleBgm = useCallback(() => {
    setBgmEnabled((prev) => {
      const next = !prev;
      const audio = audioRef.current;
      if (audio) {
        if (next) {
          audio
            .play()
            .then(() => {
              hasUnlockedRef.current = true;
            })
            .catch(() => {});
        } else {
          audio.pause();
        }
      }
      return next;
    });
  }, []);

  return { bgmEnabled, toggleBgm };
}
