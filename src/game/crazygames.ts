import type { CrazyGamesSDK } from '../types/crazygames';

class CrazyGamesWrapper {
  private sdk: CrazyGamesSDK | null = null;
  private initialized = false;
  private gameplayActive = false;
  private adblockDetected = false;
  private onPauseHook: (() => void) | null = null;
  private onResumeHook: (() => void) | null = null;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const candidate = window.CrazyGames?.SDK;
    if (!candidate) {
      this.sdk = null;
      return;
    }

    try {
      await candidate.init();
      this.sdk = candidate;
      try {
        this.adblockDetected = await candidate.ad.hasAdblock();
      } catch {
        this.adblockDetected = false;
      }
    } catch {
      this.sdk = null;
    }
  }

  bindAdLifecycle(onPause: () => void, onResume: () => void): void {
    this.onPauseHook = onPause;
    this.onResumeHook = onResume;
  }

  isAvailable(): boolean {
    return this.sdk !== null;
  }

  canShowRewarded(): boolean {
    // On CrazyGames portal or local SDK sandbox, show button when no adblock or locally for testing
    if (!this.sdk) return false;
    return !this.adblockDetected || this.sdk.environment === 'local';
  }

  loadingStart(): void {
    try {
      this.sdk?.game.loadingStart();
    } catch {
      // safe no-op
    }
  }

  loadingStop(): void {
    try {
      this.sdk?.game.loadingStop();
    } catch {
      // safe no-op
    }
  }

  gameplayStart(): void {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    try {
      this.sdk?.game.gameplayStart();
    } catch {
      // safe no-op
    }
  }

  gameplayStop(): void {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    try {
      this.sdk?.game.gameplayStop();
    } catch {
      // safe no-op
    }
  }

  happytime(): void {
    try {
      this.sdk?.game.happytime();
    } catch {
      // safe no-op
    }
  }

  requestMidgameAd(onComplete: () => void): void {
    if (!this.sdk || this.adblockDetected) {
      onComplete();
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      this.onResumeHook?.();
      onComplete();
    };

    try {
      this.onPauseHook?.();
      this.sdk.ad.requestAd('midgame', {
        adStarted: () => {
          this.onPauseHook?.();
        },
        adFinished: finish,
        adError: finish,
      });
      // Safety fallback timeout so a stalled ad callback never freezes the game
      window.setTimeout(finish, 4000);
    } catch {
      finish();
    }
  }

  requestRewardedAd(onReward: () => void, onSkip: () => void): void {
    if (!this.sdk) {
      onSkip();
      return;
    }
    let settled = false;
    const complete = (rewarded: boolean) => {
      if (settled) return;
      settled = true;
      this.onResumeHook?.();
      if (rewarded) onReward();
      else onSkip();
    };

    try {
      this.onPauseHook?.();
      this.sdk.ad.requestAd('rewarded', {
        adStarted: () => {
          this.onPauseHook?.();
        },
        adFinished: () => complete(true),
        adError: () => complete(false),
      });
    } catch {
      complete(false);
    }
  }

  getData(key: string): string | null {
    try {
      return this.sdk?.data.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  setData(key: string, value: string): void {
    try {
      this.sdk?.data.setItem(key, value);
    } catch {
      // safe no-op
    }
  }
}

export const crazyGames = new CrazyGamesWrapper();
