import { createRoot } from "react-dom/client";
import {Festival} from "./Festival"
import App from "./App.jsx";
import { installErrorReporting } from "./api.js";
import "./styles.css";
import "./admin.css";

installErrorReporting();
createRoot(document.getElementById("root")).render(<Festival><App /></Festival>);

import "./glass.css";
import "./mobile.css";
import "./final.css";

import "./v10.css";

import "./academy.css";
import "./festival.css";
if ("serviceWorker" in navigator && import.meta.env.PROD) window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}))
