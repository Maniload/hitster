import { shallowRef } from "vue";

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (iframeApi: SpotifyIframeApi) => void;
  }
}

export interface SpotifyIframeApi {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: number; height?: number },
    callback: (controller: EmbedController) => void,
  ) => void;
}

export interface EmbedController {
  addListener: {
    (event: "ready", callback: () => void): void;
    (event: "playback_update", callback: (event: { data: { isPaused: boolean } }) => void): void;
  };
  loadUri: (uri: string) => void;
  play: () => void;
  pause: () => void;
  resume: () => void;
  togglePlay: () => void;
  restart: () => void;
  seek: (seconds: number) => void;
  destroy: () => void;
}

const spotifyIframeApi = shallowRef<SpotifyIframeApi | null>(null);

export function useSpotifyIframeApi() {
  if (window.onSpotifyIframeApiReady === undefined) {
    window.onSpotifyIframeApiReady = (iframeApi) => {
      spotifyIframeApi.value = iframeApi;
    };

    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    document.head.append(script);
  }

  return spotifyIframeApi;
}
