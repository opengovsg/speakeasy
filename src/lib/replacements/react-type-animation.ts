import { useEffect, useState } from "react";

export function useTypedText(text: string, msPerChar: number) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    let index = 0;

    const intervalId = window.setInterval(() => {
      index += 1;
      setTyped(text.slice(0, index));

      if (index >= text.length) {
        window.clearInterval(intervalId);
      }
    }, msPerChar);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [msPerChar, text]);

  return typed;
}
