import { useState, useRef, useCallback, useEffect } from 'react';

function getSpeechRecognition(): (new () => any) | null {
  if (typeof window === 'undefined') return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

/** How many times in a row to reopen the microphone without hearing anything
 *  before giving up, so a browser that ends recognition instantly (a dropped
 *  network, a muted device) cannot spin forever. */
const MAX_SILENT_RESTARTS = 20;

/**
 * Browser speech recognition, built for talking at length.
 *
 * Chrome ends a "continuous" session after a stretch of silence. The previous
 * version took that as the end, so anyone pausing to think mid brain dump
 * found the microphone had quietly switched off and they had been talking
 * to nothing. It now reopens the session until you press stop.
 *
 * Firefox has no speech recognition at all, so `isSupported` is false there.
 * System dictation (Wispr Flow, the iOS keyboard microphone) still works in
 * any text field, which is why callers keep a plain textarea either way.
 */
export function useVoiceDictation(
  onTranscript: (text: string) => void,
  opts?: { onInterim?: (text: string) => void }
) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported] = useState(() => !!getSpeechRecognition());
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  // Whether the user still wants to be listening. Separate from isListening,
  // because the browser can end a session the user never asked to end.
  const wantRef = useRef(false);
  const silentRestarts = useRef(0);

  // Read through refs so a session started on one render still reaches the
  // latest callbacks rather than the ones it captured.
  const transcriptRef = useRef(onTranscript);
  const interimRef = useRef(opts?.onInterim);
  useEffect(() => {
    transcriptRef.current = onTranscript;
    interimRef.current = opts?.onInterim;
  });

  // onend reopens the session, so the opener reaches itself through a ref
  // rather than by name — a callback cannot safely refer to its own binding.
  const openRef = useRef<() => void>(() => {});

  const open = useCallback(() => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let finalText = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      if (finalText) transcriptRef.current(finalText);
      interimRef.current?.(interim);
      silentRestarts.current = 0;
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      const code = event?.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        wantRef.current = false;
        setError('Microphone access is blocked for this site. Allow it in the address bar, or use your keyboard\'s mic.');
      } else if (code === 'audio-capture') {
        wantRef.current = false;
        setError('No microphone was found.');
      }
      // 'no-speech', 'aborted' and 'network' fall through to onend, which
      // reopens the session if the user has not pressed stop.
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      interimRef.current?.('');
      if (wantRef.current && silentRestarts.current < MAX_SILENT_RESTARTS) {
        silentRestarts.current += 1;
        try {
          openRef.current();
          return;
        } catch {
          // fall through to stopping
        }
      }
      wantRef.current = false;
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, []);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const start = useCallback(() => {
    if (!getSpeechRecognition()) return;
    setError(null);
    wantRef.current = true;
    silentRestarts.current = 0;
    try {
      open();
      setIsListening(true);
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      wantRef.current = false;
      setIsListening(false);
    }
  }, [open]);

  const stop = useCallback(() => {
    wantRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    interimRef.current?.('');
    setIsListening(false);
  }, []);

  // Do not leave a microphone open behind a closed view.
  useEffect(() => () => {
    wantRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
  }, []);

  const toggle = useCallback(() => {
    if (wantRef.current) stop();
    else start();
  }, [start, stop]);

  return { isListening, isSupported, error, start, stop, toggle };
}
