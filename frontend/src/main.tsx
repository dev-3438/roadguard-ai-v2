import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ReportsProvider } from "./hooks/useReports";
import { ConnectionProvider } from "./hooks/useConnection";
import "./index.css";
import "./styles/workspace.css";
import "./styles/admin.css";
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ConnectionProvider>
        <ReportsProvider>
          <App />
        </ReportsProvider>
      </ConnectionProvider>
    </BrowserRouter>
  </StrictMode>,
);
