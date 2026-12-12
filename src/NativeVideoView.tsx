import React from 'react';
import type { Participant } from '@peterchijioke/callkit-core';

export interface ReactNativeStreamLike extends MediaStream {
  toURL?: () => string;
}

export interface RTCViewLikeProps {
  streamURL: string;
  mirror?: boolean;
  objectFit?: 'contain' | 'cover';
  zOrder?: number;
  style?: unknown;
}

export interface NativeVideoViewProps {
  /** Pass `RTCView` from `react-native-webrtc`. */
  RTCView: React.ComponentType<RTCViewLikeProps>;
  participant?: Participant | null;
  stream?: ReactNativeStreamLike | null;
  mirror?: boolean;
  objectFit?: 'contain' | 'cover';
  zOrder?: number;
  style?: unknown;
}

/**
 * Renders a participant or MediaStream using `react-native-webrtc`'s `RTCView`.
 */
export function NativeVideoView({
  RTCView,
  participant,
  stream: streamProp,
  mirror,
  objectFit = 'cover',
  zOrder,
  style,
}: NativeVideoViewProps): React.ReactElement | null {
  const resolvedStream = (streamProp ?? participant?.stream ?? null) as ReactNativeStreamLike | null;
  if (!resolvedStream || typeof resolvedStream.toURL !== 'function') {
    return null;
  }

  const streamURL = resolvedStream.toURL();
  if (!streamURL) {
    return null;
  }

  const shouldMirror = mirror ?? Boolean(participant?.isLocal);

  return (
    <RTCView
      streamURL={streamURL}
      mirror={shouldMirror}
      objectFit={objectFit}
      zOrder={zOrder}
      style={style}
    />
  );
}
