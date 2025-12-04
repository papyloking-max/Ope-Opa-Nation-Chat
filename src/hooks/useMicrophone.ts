import { useEffect, useRef, useState } from "react";

export type MicrophoneHook = {
  isRunning: boolean;
  analyser: AnalyserNode | null;
  start: () => Promise<void>;
  stop: () => void;
};

type UseMicrophoneOptions = {
  onChunk?: (blob: Blob) => void; // called with MediaRecorder chunks
  fftSize?: number;
  smoothingTimeConstant?: number;
};

export function useMicrophone(opts?: UseMicrophoneOptions): MicrophoneHook {
  const { onChunk, fftSize = 2048, smoothingTimeConstant = 0.8 } = opts || {};
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    return () => {
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start() {
    if (isRunning) return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioCtxRef.current = audioCtx;
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = fftSize;
    analyser.smoothingTimeConstant = smoothingTimeConstant;
    source.connect(analyser);
    analyserRef.current = analyser;

    // MediaRecorder for sending chunks to server
    let options: MediaRecorderOptions = {};
    // Try to pick a widely supported mime
    if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
      options.mimeType = "audio/webm;codecs=opus";
    } else if (MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")) {
      options.mimeType = "audio/ogg;codecs=opus";
    } else if (MediaRecorder.isTypeSupported("audio/webm")) {
      options.mimeType = "audio/webm";
    }

    const mediaRecorder = new MediaRecorder(stream, options);
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        onChunk?.(e.data);
      }
    };

    // small timeslice to get frequently available chunks (250-1000ms)
    mediaRecorder.start(500);
    setIsRunning(true);
  }

  function stop() {
    setIsRunning(false);
    try {
      mediaRecorderRef.current?.stop();
    } catch {}
    mediaRecorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    streamRef.current = null;

    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
  }

  return {
    isRunning,
    analyser: analyserRef.current,
    start,
    stop,
  };
}