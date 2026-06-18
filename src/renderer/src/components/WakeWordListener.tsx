import { useEffect, useRef } from 'react';
import { useIrisStore } from '../stores/iris.store';

export function WakeWordListener() {
  const setInterimTranscript = useIrisStore((s) => s.setInterimTranscript);
  const setListening = useIrisStore((s) => s.setListening);
  const isListening = useIrisStore((s) => s.isListening);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const handleToggle = async () => {
      const state = useIrisStore.getState();
      
      if (state.isListening) {
        // Stop recording
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
        setListening(false);
      } else {
        // Start recording
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
          mediaRecorderRef.current = mediaRecorder;
          audioChunksRef.current = [];

          mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
              audioChunksRef.current.push(e.data);
            }
          };

          mediaRecorder.onstart = () => {
            setListening(true);
            setInterimTranscript('Listening (Gemini STT)...');
          };

          mediaRecorder.onstop = async () => {
            setInterimTranscript('Transcribing...');
            const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            stream.getTracks().forEach(track => track.stop()); // release mic

            try {
              const arrayBuffer = await blob.arrayBuffer();
              const base64 = btoa(
                new Uint8Array(arrayBuffer)
                  .reduce((data, byte) => data + String.fromCharCode(byte), '')
              );

              const result = await window.electron.invoke('transcribe-audio', {
                base64,
                mimeType: 'audio/webm'
              });

              setInterimTranscript('');
              if (result.error) {
                useIrisStore.getState().addNotification(`Transcription Error: ${result.error}`, 'error');
              } else if (result.text) {
                const text = result.text.trim();
                if (text) {
                  window.dispatchEvent(new CustomEvent('execute-voice-command', { detail: text }));
                }
              }
            } catch (err) {
              setInterimTranscript('');
              useIrisStore.getState().addNotification(`Transcription Failed: ${(err as Error).message}`, 'error');
            }
          };

          mediaRecorder.start();

          // Auto stop after 15 seconds if not stopped manually
          setTimeout(() => {
            if (mediaRecorder.state === 'recording') {
              mediaRecorder.stop();
              setListening(false);
            }
          }, 15000);

        } catch (err) {
          console.error(err);
          useIrisStore.getState().addNotification('Mic access denied or unavailable.', 'error');
          setListening(false);
        }
      }
    };

    window.addEventListener('toggle-mic', handleToggle);
    return () => {
      window.removeEventListener('toggle-mic', handleToggle);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, [setListening, setInterimTranscript]);

  return null;
}
