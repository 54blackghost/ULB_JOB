import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Absent des tests exécutés hors navigateur (Edge Function).
if (globalThis.window) window.scrollTo = () => {};
afterEach(cleanup);
