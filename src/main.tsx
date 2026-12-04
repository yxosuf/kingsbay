import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyPalette, getStoredPalette } from "./lib/palettes";

applyPalette(getStoredPalette());

createRoot(document.getElementById("root")!).render(<App />);
