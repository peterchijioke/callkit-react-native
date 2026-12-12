# `@peterchijioke/callkit-react-native`

React Native adapter, hooks, front/back camera flipping, speakerphone routing, and `<NativeVideoView>` wrapper for `@peterchijioke/callkit-core`.

> **Live Demo:** Try CallKit's web playground (compatible with the same signaling server & rooms) at **[packages-site.vercel.app/demo/callkit](https://packages-site.vercel.app/demo/callkit)**.

## Companion Packages

| Package | Purpose |
| --- | --- |
| `@peterchijioke/callkit-react-native` | React Native adapter, hooks & view (this package) |
| `@peterchijioke/callkit-core` | Shared WebRTC call engine (peer dependency) |
| `@peterchijioke/callkit-server` | Node.js signaling & room server |
| `@peterchijioke/callkit-react` | React & Next.js web package |

## Installation

```bash
npm install @peterchijioke/callkit-core @peterchijioke/callkit-react-native react-native-webrtc
```

Optional (for speakerphone / earpiece audio routing):

```bash
npm install react-native-incall-manager
```

## Quick Start (React Native / Expo Dev Client)

```tsx
import React from 'react';
import { Button, View } from 'react-native';
import * as webrtc from 'react-native-webrtc';
import { RTCView } from 'react-native-webrtc';
import InCallManager from 'react-native-incall-manager';
import {
  CallProvider,
  NativeVideoView,
  useCall,
  useLocalMedia,
  useMobileAudioRoute,
  useParticipants,
} from '@peterchijioke/callkit-react-native';

function MobileCallScreen() {
  const { state, join, leave } = useCall();
  const { audioEnabled, videoEnabled, toggleAudio, toggleVideo, flipCamera } = useLocalMedia();
  const { speakerOn, toggleSpeakerphone } = useMobileAudioRoute();
  const { localParticipant, remoteParticipants } = useParticipants();

  return (
    <View style={{ flex: 1 }}>
      {localParticipant && (
        <NativeVideoView
          RTCView={RTCView}
          participant={localParticipant}
          style={{ width: 120, height: 180 }}
        />
      )}

      {remoteParticipants.map((p) => (
        <NativeVideoView
          key={p.id}
          RTCView={RTCView}
          participant={p}
          style={{ flex: 1 }}
        />
      ))}

      <Button title="Join" onPress={() => join({ roomId: 'demo', peerId: 'mobile-1' })} />
      <Button title={audioEnabled ? 'Mute' : 'Unmute'} onPress={toggleAudio} />
      <Button title={videoEnabled ? 'Cam Off' : 'Cam On'} onPress={toggleVideo} />
      <Button title="Flip Camera" onPress={flipCamera} />
      <Button title={speakerOn ? 'Earpiece' : 'Speaker'} onPress={toggleSpeakerphone} />
      <Button title="Leave" onPress={leave} />
    </View>
  );
}

export default function App() {
  return (
    <CallProvider
      webrtc={webrtc}
      signalingUrl="wss://signal.example.com/ws"
      audioRoute={InCallManager}
    >
      <MobileCallScreen />
    </CallProvider>
  );
}
```

---

## API Reference

### `ReactNativeMediaAdapter`

Implements `@peterchijioke/callkit-core`'s `MediaAdapter` by bridging `react-native-webrtc`.

- `new ReactNativeMediaAdapter(webrtc)` — Pass `import * as webrtc from 'react-native-webrtc'`.
- `getUserMedia(constraints)` — Calls `webrtc.mediaDevices.getUserMedia`.
- `enumerateDevices()` — Maps native device metadata (including `facing` labels) to `CallDeviceInfo[]`.
- `createPeerConnection(config)` — Creates a native `RTCPeerConnection`.
- `createMediaStream(tracks)` — Creates a native `MediaStream`.
- `flipCamera(videoTrack)` — Invokes `_switchCamera()` on the active `react-native-webrtc` video track and returns `true` if supported.

### `<CallProvider>`

Provides a React Native `CallClient` + `ReactNativeMediaAdapter` + optional `MobileAudioRouteAdapter`.

| Prop | Type | Description |
| --- | --- | --- |
| `webrtc` | `ReactNativeWebRTCModule` | Pass `import * as webrtc from 'react-native-webrtc'` (required unless passing `client`). |
| `client` | `CallClient` | Optional pre-configured `CallClient`. |
| `signalingUrl` | `string` | WebSocket URL for signaling. |
| `signaling` | `SignalingAdapter` | Custom signaling adapter. |
| `transport` | `MediaTransport` | Optional transport (e.g. `new SfuTransport(driver)`). |
| `iceServers` | `IceServerConfig[]` | Default STUN/TURN servers (stabilized by value so inline array literals will not recreate the client on re-render). |
| `audioRoute` | `MobileAudioRouteAdapter` | Optional speakerphone/earpiece controller (compatible with `react-native-incall-manager`). |

### Hooks

- **`useCall()`** — Returns `{ state, roomId, localPeerId, error, join(options), leave() }`. Automatically starts/stops `audioRoute` on join/leave (including cleanup if `join()` fails).
- **`useLocalMedia()`** — Returns `{ stream, audioEnabled, videoEnabled, toggleAudio(), toggleVideo(), setAudioEnabled(bool), setVideoEnabled(bool), flipCamera() }`. Syncs mute state both in pre-call preview and during calls.
- **`useParticipants()`** — Returns `{ participants, localParticipant, remoteParticipants }`.
- **`useParticipant(peerId)`** — Returns `Participant | null`.
- **`useMobileAudioRoute()`** — Returns `{ speakerOn, supported, setSpeakerphoneOn(bool), toggleSpeakerphone() }`.

### `<NativeVideoView>`

Wraps `react-native-webrtc`'s `RTCView` and converts `stream.toURL()` automatically.

| Prop | Type | Description |
| --- | --- | --- |
| `RTCView` | `ComponentType<RTCViewLikeProps>` | `RTCView` imported from `react-native-webrtc`. |
| `participant` | `Participant \| null` | Participant whose stream should be rendered. |
| `stream` | `ReactNativeStreamLike \| null` | Direct stream override. |
| `mirror` | `boolean` | Mirrors video horizontally (defaults to `true` for local participant). |
| `objectFit` | `'contain' \| 'cover'` | Video scaling mode (defaults to `'cover'`). |
| `zOrder` | `number` | Z-order for overlapping native video surfaces (e.g. PiP local preview). |
| `style` | `ViewStyle` | React Native style object. |

---

## License

MIT — see the [LICENSE](./LICENSE) file for details.
