import React, { useCallback, useEffect, useMemo, useState } from "react";
import VoiceSphere from "../components/VoiceSphere";
import { useMicrophone } from "../hooks/useMicrophone";
import AISocket from "../services/aiSocket";

// Helper: convert Blob to base64
async function blobToBase64(blob: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const dataUrl = reader.result as string;
      // data:[<mediatype>][;base64],<data>
      const base64 = dataUrl.split(",")[1];
      resolve(base64);
    };
    reader.readAsDataURL(blob);
  });
}

export default function VoiceChatPage() {
  const [aiSocket, setAiSocket] = useState<AISocket | null>(null);
  const [transcript, setTranscript] = useState<string>(" ");
  const [connected, setConnected] = useState(false);

  const onChunk = useCallback(
    async (blob: Blob) => {
      if (!aiSocket) return;
      try {
        const b64 = await blobToBase64(blob);
        aiSocket.sendAudioChunkBase64(b64);
      } catch (err) {
        console.error("Failed to send chunk", err);
      }
    },
    [aiSocket]
  );

  const mic = useMicrophone({ onChunk, fftSize: 2048, smoothingTimeConstant: 0.85 });

  // memoize analyser (it may be null initially)
  const analyser = useMemo(() => mic.analyser, [mic.analyser]);

  useEffect(() => {
    return () => {
      aiSocket?.close();
      mic.stop();
    };
  }, [aiSocket, mic]);

  const connectAI = () => {
    if (aiSocket) return;
    // TODO: replace with your websocket AI endpoint
    const WS_URL = "wss://your-ai-backend.example/ws";
    const socket = new AISocket({
      url: WS_URL,
      onTranscript(text) {
        setTranscript((t) => t + "\n" + text);
      },
      onTTS(base64) {
        // AISocket already plays received TTS, but we could store/play differently
      },
      onOpen() {
        setConnected(true);
      },
    });
    setAiSocket(socket);
  };

  const disconnectAI = () => {
    aiSocket?.close();
    setAiSocket(null);
    setConnected(false);
  };

  return (
    <div style={{ display: "flex", gap: 20, padding: 20 }}>
      <div style={{ flex: "1 1 60%" }}>
        <h2>Live Voice Sphere</h2>
        <VoiceSphere analyser={analyser || null} size={500} />
        <div style={{ marginTop: 12 }}>
          <button
            onClick={() => {
              if (mic.isRunning) mic.stop();
              else mic.start().catch(console.error);
            }}
          >
            {mic.isRunning ? "Stop Microphone" : "Start Microphone"}
          </button>

          <button onClick={() => (connected ? disconnectAI() : connectAI())} style={{ marginLeft: 10 }}>
            {connected ? "Disconnect AI" : "Connect AI"}
          </button>
        </div>
      </div>

      <aside style={{ width: 360 }}>
        <h3>Transcript</h3>
        <div
          style={{
            whiteSpace: "pre-wrap",
            background: "#111",
            color: "#eee",
            padding: 12,
            height: 420,
            overflow: "auto",
            borderRadius: 6,
          }}
        >
          {transcript || "No transcript yet."}
        </div>
      </aside>
    </div>
  );
}