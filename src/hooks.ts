import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CallState, JoinOptions, Participant } from '@peterchijioke/callkit-core';
import { useNativeCallContext } from './context';
import type { ReactNativeVideoTrack } from './ReactNativeMediaAdapter';

export function useCall() {
  const { client, audioRoute } = useNativeCallContext();
  const [state, setState] = useState<CallState>(() => client.state);
  const [roomId, setRoomId] = useState<string | null>(() => client.roomId);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setState(client.state);
    setRoomId(client.roomId);

    const unsubState = client.on('stateChange', (next) => {
      setState(next);
      setRoomId(client.roomId);
    });
    const unsubError = client.on('error', setError);
    return () => {
      unsubState();
      unsubError();
    };
  }, [client]);

  const join = useCallback(
    async (options: JoinOptions) => {
      setError(null);
      audioRoute?.start?.({
        media: options.media === false || options.media?.video === false ? 'audio' : 'video',
      });
      await client.join(options);
    },
    [client, audioRoute]
  );

  const leave = useCallback(async () => {
    await client.leave();
    audioRoute?.stop?.();
  }, [client, audioRoute]);

  return { state, roomId, error, join, leave };
}

export function useLocalMedia() {
  const { client, mediaAdapter } = useNativeCallContext();
  const [stream, setStream] = useState<MediaStream | null>(() => client.media.localStream);
  const [audioEnabled, setAudioState] = useState<boolean>(() => client.media.audioEnabled);
  const [videoEnabled, setVideoState] = useState<boolean>(() => client.media.videoEnabled);

  useEffect(() => {
    setStream(client.media.localStream);
    setAudioState(client.media.audioEnabled);
    setVideoState(client.media.videoEnabled);

    const unsubStream = client.on('localStreamUpdated', (next) => {
      setStream(next);
      setAudioState(client.media.audioEnabled);
      setVideoState(client.media.videoEnabled);
    });
    const unsubPart = client.on('participantUpdated', (p) => {
      if (p.isLocal) {
        setAudioState(p.audioEnabled);
        setVideoState(p.videoEnabled);
      }
    });
    return () => {
      unsubStream();
      unsubPart();
    };
  }, [client]);

  const toggleAudio = useCallback(() => client.toggleAudio(), [client]);
  const toggleVideo = useCallback(() => client.toggleVideo(), [client]);
  const setAudioEnabled = useCallback((v: boolean) => client.setAudioEnabled(v), [client]);
  const setVideoEnabled = useCallback((v: boolean) => client.setVideoEnabled(v), [client]);

  const flipCamera = useCallback((): boolean => {
    const track = client.media.currentVideoTrack;
    if (mediaAdapter) {
      return mediaAdapter.flipCamera(track);
    }
    const rnTrack = track as ReactNativeVideoTrack | null;
    if (rnTrack && typeof rnTrack._switchCamera === 'function') {
      rnTrack._switchCamera();
      return true;
    }
    return false;
  }, [client, mediaAdapter]);

  return {
    stream,
    audioEnabled,
    videoEnabled,
    toggleAudio,
    toggleVideo,
    setAudioEnabled,
    setVideoEnabled,
    flipCamera,
  };
}

export function useParticipants() {
  const { client } = useNativeCallContext();
  const [participants, setParticipants] = useState<Participant[]>(() =>
    client.getParticipants()
  );

  useEffect(() => {
    const sync = () => setParticipants(client.getParticipants());
    sync();
    const unsubs = [
      client.on('participantJoined', sync),
      client.on('participantUpdated', sync),
      client.on('participantLeft', sync),
      client.on('stateChange', sync),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [client]);

  const localParticipant = useMemo(
    () => participants.find((p) => p.isLocal) ?? null,
    [participants]
  );
  const remoteParticipants = useMemo(
    () => participants.filter((p) => !p.isLocal),
    [participants]
  );

  return { participants, localParticipant, remoteParticipants };
}

export function useParticipant(peerId: string): Participant | null {
  const { participants } = useParticipants();
  return useMemo(
    () => participants.find((p) => p.id === peerId) ?? null,
    [participants, peerId]
  );
}

export function useMobileAudioRoute() {
  const { audioRoute } = useNativeCallContext();
  const [speakerOn, setSpeakerOn] = useState(true);

  const setSpeakerphoneOn = useCallback(
    (enabled: boolean) => {
      setSpeakerOn(enabled);
      audioRoute?.setSpeakerphoneOn(enabled);
    },
    [audioRoute]
  );

  const toggleSpeakerphone = useCallback(() => {
    setSpeakerOn((prev) => {
      const next = !prev;
      audioRoute?.setSpeakerphoneOn(next);
      return next;
    });
  }, [audioRoute]);

  return {
    speakerOn,
    supported: Boolean(audioRoute),
    setSpeakerphoneOn,
    toggleSpeakerphone,
  };
}
