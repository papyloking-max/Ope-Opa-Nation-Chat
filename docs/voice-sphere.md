# Voice Sphere — Integration Notes

This document explains how the frontend expects your backend AI WebSocket to behave and what to configure.

Frontend responsibilities:
- Capture microphone, create an AnalyserNode for real-time visualization.
- MediaRecorder collects short audio chunks (e.g. every 500ms) and sends them to the backend as base64.
- WebSocket messages:
  - Sent to server:
    - { type: "audio-chunk", chunk: "<base64-webm-or-ogg>" }
    - Optional control messages: { type: "start" }, { type: "stop" }, { type: "session", sessionId: "..." }
  - Received from server:
    - { type: "transcript", text: "recognized text here" }
    - { type: "tts", audio: "<base64-audio-data>" }
    - Or server can send binary audio frames directly as ArrayBuffer (client will attempt playback)
- The client plays incoming TTS audio automatically (using audio element). Make sure the format is playable by browsers (webm/ogg/mp3)

Backend responsibilities (suggested):
- Accept WebSocket connections and JSON messages.
- Accept base64-encoded chunks or raw binary frames.
- Perform Speech-to-Text on incoming chunks; stream partial transcripts back with type: "transcript".
- Optionally synthesize text replies (TTS) and send them as base64 with type: "tts" or as binary audio frames.

Configuration:
- Update the WS URL in src/pages/VoiceChat.tsx (WS_URL) to point to your AI backend.
- Ensure the server sets appropriate CORS and WebSocket policies.

Installing dependencies:
- Add the new dependencies in package.json:
  - three, @react-three/fiber, @react-three/drei
- Run:
  - npm install
  - npm run dev (or however your project runs)

Security & privacy:
- Microphone permission is requested by the browser; inform users and allow toggling mic.
- Avoid recording or storing audio without user consent.
