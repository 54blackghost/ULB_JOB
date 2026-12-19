import { useEffect, useState } from "react";

/** Renvoie la valeur une fois qu'elle n'a plus changé pendant le délai. */
export const useDebounced = (value, delay = 300) => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
};
