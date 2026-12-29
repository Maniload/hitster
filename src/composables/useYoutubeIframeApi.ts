import { shallowRef } from "vue";

declare global {
  interface Window {
    YT?: YoutubeIframeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YoutubeIframeApi {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onError: () => void;
      };
    },
  ) => YoutubePlayer;
}

export interface YoutubePlayer {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}

const youtubeIframeApi = shallowRef<YoutubeIframeApi | null>(null);

export function useYoutubeIframeApi() {
  if (window.onYouTubeIframeAPIReady === undefined) {
    window.onYouTubeIframeAPIReady = () => {
      youtubeIframeApi.value = window.YT!;
    };

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.append(script);
  }

  return youtubeIframeApi;
}
