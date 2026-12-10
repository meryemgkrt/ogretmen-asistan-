// main.jsx — Başlangıç noktası: React'e "App bileşenini #root kutusuna çiz" deriz.
// StrictMode: geliştirme sırasında olası hataları erken gösteren bir yardımcı.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
