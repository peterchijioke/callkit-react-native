/**
 * Pluggable native audio-routing interface for React Native (speakerphone vs earpiece).
 * Compatible with `react-native-incall-manager` or any custom native audio module.
 */
export interface MobileAudioRouteAdapter {
  start?(options?: { media?: 'audio' | 'video' }): void;
  stop?(): void;
  setSpeakerphoneOn(enabled: boolean): void;
  setForceSpeakerphoneOn?(enabled: boolean | null): void;
}
