import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { installErrorLog } from "./errorLog";

installErrorLog();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
