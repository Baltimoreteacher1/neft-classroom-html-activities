// One shared read-aloud voice for WorldQuest: starting a new line always stops the last one.
import { useEffect, useState } from 'react';

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function stopSpeech() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

export function useSpeech(rate: number) {
  const [speaking, setSpeaking] = useState<string | null>(null);
  useEffect(() => stopSpeech, []);
  return {
    speaking,
    stop: () => {
      stopSpeech();
      setSpeaking(null);
    },
    speak: (text: string) => {
      if (!canSpeak()) return;
      window.speechSynthesis.cancel();
      const line = new SpeechSynthesisUtterance(text);
      line.rate = rate;
      line.lang = 'en-US';
      line.onstart = () => setSpeaking(text);
      line.onend = line.onerror = () => setSpeaking((now) => (now === text ? null : now));
      window.speechSynthesis.speak(line);
    },
  };
}
