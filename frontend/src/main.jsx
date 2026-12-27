import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { installErrorReporting } from "./api.js";
import "./styles.css";
import "./admin.css";

installErrorReporting();
createRoot(document.getElementById("root")).render(<App />);

import "./glass.css";
import "./mobile.css";
import "./final.css";

import "./v10.css";

import "./academy.css";
