import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ChatAmigoApp from "./App.jsx";
import { registerChatAmigoServiceWorker } from "./pwa/register.js";

registerChatAmigoServiceWorker();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ChatAmigoApp />
  </StrictMode>,
);
