import { useRef, useState } from "react";

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export function speak(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "hi-IN";
  window.speechSynthesis.speak(utterance);
}

export function useSpeech(onText, onError) {
  const [listening, setListening] = useState(false);
  const active = useRef(null);

  function toggle() {
    if (active.current) return active.current.stop();
    window.speechSynthesis?.cancel(); // do not record our own voice
    const rec = new Recognition();
    rec.lang = "hi-IN";
    rec.onresult = (e) => onText(e.results[0][0].transcript);
    rec.onerror = (e) => onError(e.error);
    rec.onend = () => { active.current = null; setListening(false); };
    active.current = rec;
    setListening(true);
    rec.start();
  }

  return { supported: Boolean(Recognition), listening, toggle };
}
