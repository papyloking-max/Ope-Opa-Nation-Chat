type MessageHandler = (msg: any) => void;

export default class AISocket {
  private ws: WebSocket | null = null;
  private onTranscript: (text: string) => void;
  private onTTS: (audioBase64: string) => void;
  private onOpenCallback?: () => void;
  constructor(opts: {
    url: string;
    onTranscript?: (text: string) => void;
    onTTS?: (audioBase64: string) => void;
    onOpen?: () => void;
  }) {
    const { url, onTranscript, onTTS, onOpen } = opts;
    this.onTranscript = onTranscript || (() => {});
    this.onTTS = onTTS || (() => {});
    this.onOpenCallback = onOpen;
    this.ws = new WebSocket(url);
    this.ws.binaryType = "arraybuffer";
    this.ws.onopen = () => {
      this.onOpenCallback?.();
    };
    this.ws.onmessage = (ev) => {
      this.handleMessage(ev);
    };
    this.ws.onclose = () => {
      // closed
    };
    this.ws.onerror = (e) => {
      console.error("AISocket error", e);
    };
  }

  private handleMessage(ev: MessageEvent) {
    // Expect JSON messages with type fields
    try {
      const txt = typeof ev.data === "string" ? ev.data : null;
      if (txt) {
        const data = JSON.parse(txt);
        if (data.type === "transcript") {
          this.onTranscript(data.text);
        } else if (data.type === "tts") {
          // audio base64
          this.onTTS(data.audio);
          this.playBase64Audio(data.audio);
        }
      } else if (ev.data instanceof ArrayBuffer) {
        // If server sends raw audio bytes, create blob and play
        const blob = new Blob([ev.data], { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const a = new Audio(url);
        a.play().catch(() => {});
      }
    } catch (err) {
      console.error("Failed to parse AISocket message", err);
    }
  }

  sendAudioChunkBase64(base64: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const payload = { type: "audio-chunk", chunk: base64 };
    this.ws.send(JSON.stringify(payload));
  }

  sendJSON(obj: any) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(obj));
  }

  close() {
    this.ws?.close();
  }

  private playBase64Audio(b64: string) {
    try {
      const binary = atob(b64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes.buffer], { type: "audio/webm" });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.play().catch(() => {});
    } catch (err) {
      console.warn("playBase64Audio failed", err);
    }
  }
}