export interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: { code?: string; message?: string }) => void;
}

export interface CrazyGamesSDK {
  init: () => Promise<void>;
  environment?: 'local' | 'crazygames' | 'disabled';
  game: {
    loadingStart: () => void;
    loadingStop: () => void;
    gameplayStart: () => void;
    gameplayStop: () => void;
    happytime: () => void;
  };
  ad: {
    requestAd: (type: 'midgame' | 'rewarded', callbacks?: CrazyGamesAdCallbacks) => void;
    hasAdblock: () => Promise<boolean>;
  };
  data: {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
    removeItem: (key: string) => void;
    clear: () => void;
  };
  user: {
    isUserAccountAvailable?: boolean;
    getUser: () => Promise<{ username: string; profilePictureUrl?: string } | null>;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDK;
    };
  }
}
