import type {
  CallDeviceInfo,
  CallMediaDeviceKind,
  MediaAdapter,
  MediaConstraintsOptions,
} from '@peterchijioke/callkit-core';

export interface ReactNativeWebRTCModule {
  mediaDevices: {
    getUserMedia(constraints: MediaConstraintsOptions): Promise<MediaStream>;
    enumerateDevices(): Promise<
      Array<{ deviceId: string; kind: string; label?: string; groupId?: string; facing?: string }>
    >;
  };
  RTCPeerConnection: new (config?: RTCConfiguration) => RTCPeerConnection;
  MediaStream: new (tracks?: MediaStreamTrack[]) => MediaStream;
  RTCView?: unknown;
}

export interface ReactNativeVideoTrack extends MediaStreamTrack {
  _switchCamera?: () => void;
}

const VALID_KINDS = new Set<CallMediaDeviceKind>(['audioinput', 'videoinput', 'audiooutput']);

/**
 * Bridges `react-native-webrtc` into `@peterchijioke/callkit-core`'s `MediaAdapter` interface.
 *
 * Pass the `react-native-webrtc` module explicitly:
 * ```ts
 * import * as webrtc from 'react-native-webrtc';
 * const mediaAdapter = new ReactNativeMediaAdapter(webrtc);
 * ```
 */
export class ReactNativeMediaAdapter implements MediaAdapter {
  constructor(private readonly webrtc: ReactNativeWebRTCModule) {}

  async getUserMedia(constraints: MediaConstraintsOptions): Promise<MediaStream> {
    return this.webrtc.mediaDevices.getUserMedia(constraints);
  }

  async enumerateDevices(): Promise<CallDeviceInfo[]> {
    const raw = await this.webrtc.mediaDevices.enumerateDevices();
    return raw
      .filter((d) => VALID_KINDS.has(d.kind as CallMediaDeviceKind))
      .map((d, idx) => ({
        deviceId: d.deviceId,
        kind: d.kind as CallMediaDeviceKind,
        label: d.label || (d.facing ? `${d.facing} camera` : `${d.kind} ${idx + 1}`),
        groupId: d.groupId,
      }));
  }

  createPeerConnection(config?: RTCConfiguration): RTCPeerConnection {
    return new this.webrtc.RTCPeerConnection(config);
  }

  createMediaStream(tracks?: MediaStreamTrack[]): MediaStream {
    return new this.webrtc.MediaStream(tracks);
  }

  /**
   * Flips between front and rear camera on mobile using `react-native-webrtc`'s `_switchCamera()`.
   */
  flipCamera(videoTrack: MediaStreamTrack | null): boolean {
    const rnTrack = videoTrack as ReactNativeVideoTrack | null;
    if (rnTrack && typeof rnTrack._switchCamera === 'function') {
      rnTrack._switchCamera();
      return true;
    }
    return false;
  }
}
