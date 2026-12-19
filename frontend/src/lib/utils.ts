import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// twMerge laisse la dernière classe l'emporter en cas de conflit (« hidden » sur « inline-flex »).
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
