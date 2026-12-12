import { describe, expect, it, vi } from 'vitest';
import {
  CallClient,
  type SignalingAdapter,
  type SignalingState,
  type SignalMessage,
} from '@peterchijioke/callkit-core';
import {
  ReactNativeMediaAdapter,
  type ReactNativeVideoTrack,
  type ReactNativeWebRTCModule,
} from '../src';

class FakeSignaling implements SignalingAdapter {
  state: SignalingState = 'disconnected';
  private handlers = new Set<(m: SignalMessage) => void>();
  async connect() {
    this.state = 'connected';
  }
  async disconnect() {
    this.state = 'disconnected';
  }
  send(msg: SignalMessage) {
    if (msg.type === 'join') {
      queueMicrotask(() => {
        this.handlers.forEach((h) =>
          h({
            type: 'joined',
            roomId: msg.roomId,
            peerId: msg.peerId,
            participants: [],
          })
        );
      });
    }
  }
  onMessage(h: (m: SignalMessage) => void) {
    this.handlers.add(h);
    return () => this.handlers.delete(h);
  }
  onStateChange() {
    return () => {};
  }
}

describe('@peterchijioke/callkit-react-native', () => {
  it('bridges react-native-webrtc into CallClient and supports camera flip', async () => {
    const switchCameraSpy = vi.fn();

    const videoTrack = {
      id: 'rn-video-1',
      kind: 'video',
      enabled: true,
      stop: vi.fn(),
      getSettings: () => ({ deviceId: 'front' }),
      _switchCamera: switchCameraSpy,
    } as unknown as ReactNativeVideoTrack;

    const audioTrack = {
      id: 'rn-audio-1',
      kind: 'audio',
      enabled: true,
      stop: vi.fn(),
      getSettings: () => ({ deviceId: 'mic' }),
    } as unknown as MediaStreamTrack;

    class MockRNStream {
      tracks: MediaStreamTrack[];
      constructor(tracks: MediaStreamTrack[] = []) {
        this.tracks = tracks;
      }
      getTracks() {
        return this.tracks;
      }
      getAudioTracks() {
        return this.tracks.filter((t) => t.kind === 'audio');
      }
      getVideoTracks() {
        return this.tracks.filter((t) => t.kind === 'video');
      }
      toURL() {
        return 'rn-stream://local';
      }
    }

    const mockWebRTC: ReactNativeWebRTCModule = {
      mediaDevices: {
        getUserMedia: vi.fn(async () => new MockRNStream([audioTrack, videoTrack]) as unknown as MediaStream),
        enumerateDevices: vi.fn(async () => [
          { deviceId: 'front', kind: 'videoinput', facing: 'front' },
          { deviceId: 'back', kind: 'videoinput', facing: 'environment' },
        ]),
      },
      RTCPeerConnection: vi.fn(() => ({})) as unknown as ReactNativeWebRTCModule['RTCPeerConnection'],
      MediaStream: MockRNStream as unknown as ReactNativeWebRTCModule['MediaStream'],
    };

    const adapter = new ReactNativeMediaAdapter(mockWebRTC);
    const client = new CallClient({
      signaling: new FakeSignaling(),
      mediaAdapter: adapter,
    });

    await client.join({ roomId: 'mobile-room', peerId: 'ios-1' });
    expect(client.state).toBe('connected');

    const devices = await client.getDevices();
    expect(devices[0].label).toBe('front camera');

    expect(adapter.flipCamera(client.media.currentVideoTrack)).toBe(true);
    expect(switchCameraSpy).toHaveBeenCalledTimes(1);

    await client.leave();
  });
});
