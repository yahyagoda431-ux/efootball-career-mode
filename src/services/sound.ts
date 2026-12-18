/**
 * Background Music Service for eFootball Career Mode
 * Plays the official looping game soundtrack cleanly without overlapping synthesized FX.
 */

const BGM_PRIMARY_URL = '/assets/audio/arhbo_bgm.mp3';
const BGM_FALLBACK_URL = '/assets/aistudio/Arhbo_continues________________________________e7f1bea1.mp3';
const BGM_DEFAULT_VOLUME = 0.68;

class SoundService {
  private isMuted: boolean = false;
  private isMusicMuted: boolean = false;
  private bgmAudio: HTMLAudioElement | null = null;
  private bgmStarted: boolean = false;
  private isPlayPending: boolean = false;
  private unlockBound: boolean = false;
  private usedFallback: boolean = false;
  private unlockHandler: (() => void) | null = null;

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedMute = window.localStorage.getItem('efootball_muted');
        this.isMuted = savedMute === 'true';
        const savedMusicMute = window.localStorage.getItem('efootball_music_muted');
        this.isMusicMuted = savedMusicMute === 'true';
      }
    } catch {
      this.isMuted = false;
      this.isMusicMuted = false;
    }

    if (typeof window !== 'undefined') {
      this.initBgm();
    }
  }

  private initBgm() {
    if (typeof window === 'undefined' || this.bgmAudio) return;

    const audio = new Audio(BGM_PRIMARY_URL);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = BGM_DEFAULT_VOLUME;
    audio.muted = this.isMuted || this.isMusicMuted;

    audio.addEventListener('error', () => {
      if (!this.usedFallback) {
        this.usedFallback = true;
        audio.src = BGM_FALLBACK_URL;
        audio.load();
        if (!this.isMuted && !this.isMusicMuted) {
          this.tryStartBgm();
        }
      }
    });

    // Explicit fallback to restart immediately whenever the track finishes
    audio.addEventListener('ended', () => {
      audio.currentTime = 0;
      if (!this.isMuted && !this.isMusicMuted) {
        this.tryStartBgm();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'visible' &&
        !this.isMuted &&
        !this.isMusicMuted &&
        this.bgmStarted &&
        audio.paused
      ) {
        this.tryStartBgm();
      }
    });

    this.bgmAudio = audio;
    this.bindGestureUnlock();
  }

  private unbindGestureUnlock() {
    if (typeof window === 'undefined' || !this.unlockBound || !this.unlockHandler) return;
    window.removeEventListener('pointerdown', this.unlockHandler, true);
    window.removeEventListener('click', this.unlockHandler, true);
    window.removeEventListener('keydown', this.unlockHandler, true);
    window.removeEventListener('touchend', this.unlockHandler, true);
    this.unlockBound = false;
  }

  private bindGestureUnlock() {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;

    const handleFirstInteraction = () => {
      if (!this.isMuted && !this.isMusicMuted) {
        this.tryStartBgm();
      }
    };

    this.unlockHandler = handleFirstInteraction;
    window.addEventListener('pointerdown', handleFirstInteraction, true);
    window.addEventListener('click', handleFirstInteraction, true);
    window.addEventListener('keydown', handleFirstInteraction, true);
    window.addEventListener('touchend', handleFirstInteraction, true);
  }

  public tryStartBgm() {
    if (typeof window === 'undefined') return;
    if (!this.bgmAudio) {
      this.initBgm();
    }
    if (!this.bgmAudio || this.isMuted || this.isMusicMuted) return;

    this.bgmAudio.muted = false;
    this.bgmAudio.loop = true;
    this.bgmAudio.volume = BGM_DEFAULT_VOLUME;

    if (!this.bgmAudio.paused) {
      this.bgmStarted = true;
      this.unbindGestureUnlock();
      return;
    }

    if (this.isPlayPending) return;
    this.isPlayPending = true;

    const playPromise = this.bgmAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.isPlayPending = false;
          this.bgmStarted = true;
          this.unbindGestureUnlock();
        })
        .catch(() => {
          this.isPlayPending = false;
          this.bindGestureUnlock();
        });
    } else {
      this.isPlayPending = false;
      this.bgmStarted = true;
      this.unbindGestureUnlock();
    }
  }

  // Keep steady balanced music volume across all screens
  public setMatchDuck(_ducked: boolean) {
    if (this.bgmAudio) {
      this.bgmAudio.volume = BGM_DEFAULT_VOLUME;
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('efootball_muted', String(this.isMuted));
      }
    } catch {
      // ignore storage errors
    }
    if (this.bgmAudio) {
      this.bgmAudio.muted = this.isMuted || this.isMusicMuted;
      if (this.isMuted) {
        this.bgmAudio.pause();
      } else if (!this.isMusicMuted) {
        this.tryStartBgm();
      }
    } else if (!this.isMuted && !this.isMusicMuted) {
      this.tryStartBgm();
    }
    return this.isMuted;
  }

  public toggleMusicMute(): boolean {
    this.isMusicMuted = !this.isMusicMuted;
    if (!this.isMusicMuted && this.isMuted) {
      this.isMuted = false;
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem('efootball_muted', 'false');
        }
      } catch {
        // ignore
      }
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('efootball_music_muted', String(this.isMusicMuted));
      }
    } catch {
      // ignore storage errors
    }
    if (this.bgmAudio) {
      this.bgmAudio.muted = this.isMuted || this.isMusicMuted;
      if (this.isMusicMuted) {
        this.bgmAudio.pause();
      } else if (!this.isMuted) {
        this.tryStartBgm();
      }
    } else if (!this.isMusicMuted && !this.isMuted) {
      this.tryStartBgm();
    }
    return this.isMusicMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getMusicMuted(): boolean {
    return this.isMuted || this.isMusicMuted;
  }

  // All secondary synthesized SFX are muted so only clean background music plays
  public playClick() {
    if (!this.isMuted && !this.isMusicMuted) {
      this.tryStartBgm();
    }
  }

  public playKick(_power: number = 1.0) {}

  public playWhistle(_long: boolean = false) {}

  public playDoubleWhistle() {}

  public playGoalCelebration() {}

  public playWoodwork() {}

  public playSuccess() {
    if (!this.isMuted && !this.isMusicMuted) {
      this.tryStartBgm();
    }
  }

  public playTackle() {}
}

export const soundService = new SoundService();
