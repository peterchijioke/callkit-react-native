import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CallClient,
  WebSocketSignalingAdapter,
  type IceServerConfig,
  type MediaTransport,
  type SignalingAdapter,
} from '@peterchijioke/callkit-core';
import type { MobileAudioRouteAdapter } from './AudioRouteController';
import {
  ReactNativeMediaAdapter,
  type ReactNativeWebRTCModule,
} from './ReactNativeMediaAdapter';

export interface NativeCallContextValue {
  client: CallClient;
  mediaAdapter: ReactNativeMediaAdapter | null;
  audioRoute?: MobileAudioRouteAdapter;
}

export interface NativeCallProviderProps {
  /** Pass a pre-configured `CallClient` instance. */
  client?: CallClient;
  /** Pass `import * as webrtc from 'react-native-webrtc'` when letting Provider create the client. */
  webrtc?: ReactNativeWebRTCModule;
  /** WebSocket signaling URL when not passing `client`. */
  signalingUrl?: string;
  /** Custom SignalingAdapter when not passing `client`. */
  signaling?: SignalingAdapter;
  /** Optional SFU or custom MediaTransport. */
  transport?: MediaTransport;
  /** Optional ICE servers. */
  iceServers?: IceServerConfig[];
  /** Optional speakerphone/earpiece audio route adapter (e.g. `react-native-incall-manager`). */
  audioRoute?: MobileAudioRouteAdapter;
  children: React.ReactNode;
}

const NativeCallContext = createContext<NativeCallContextValue | null>(null);

export function CallProvider({
  client: externalClient,
  webrtc,
  signalingUrl,
  signaling,
  transport,
  iceServers,
  audioRoute,
  children,
}: NativeCallProviderProps): React.ReactElement | null {
  const mediaAdapter = useMemo(
    () => (webrtc ? new ReactNativeMediaAdapter(webrtc) : null),
    [webrtc]
  );
  const [managedClient, setManagedClient] = useState<CallClient | null>(null);
  const iceServersRef = useRef(iceServers);
  iceServersRef.current = iceServers;
  // Stabilize inline `iceServers={[...]}` literals so parent re-renders don't tear down active calls.
  const iceServersKey = iceServers ? JSON.stringify(iceServers) : '';

  useEffect(() => {
    if (externalClient) {
      setManagedClient(null);
      return;
    }

    if (!mediaAdapter) {
      throw new Error(
        'Native CallProvider requires `webrtc` (import * as webrtc from "react-native-webrtc") when `client` is not provided.'
      );
    }

    const adapter =
      signaling ??
      (signalingUrl ? new WebSocketSignalingAdapter({ url: signalingUrl }) : null);
    if (!adapter) {
      throw new Error(
        'Native CallProvider requires either `client`, `signaling`, or `signalingUrl`.'
      );
    }

    const created = new CallClient({
      signaling: adapter,
      mediaAdapter,
      transport,
      iceServers: iceServersRef.current,
    });
    setManagedClient(created);

    return () => {
      void created.destroy();
    };
  }, [externalClient, mediaAdapter, signalingUrl, signaling, transport, iceServersKey]);

  const activeClient = externalClient ?? managedClient;
  const value = useMemo<NativeCallContextValue | null>(
    () => (activeClient ? { client: activeClient, mediaAdapter, audioRoute } : null),
    [activeClient, mediaAdapter, audioRoute]
  );

  if (!value) {
    return null;
  }

  return (
    <NativeCallContext.Provider value={value}>{children}</NativeCallContext.Provider>
  );
}

export function useNativeCallContext(): NativeCallContextValue {
  const ctx = useContext(NativeCallContext);
  if (!ctx) {
    throw new Error('CallKit React Native hooks must be used inside <CallProvider>.');
  }
  return ctx;
}
