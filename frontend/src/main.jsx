import { createRoot, hydrateRoot } from "react-dom/client";
import {Festival} from "./Festival"
import StartupBoundary from './StartupBoundary'
import App from "./App.jsx";
import { installErrorReporting } from "./api.js";
import "./styles.css";
import "./admin.css";

installErrorReporting();
try{if(localStorage.getItem("edu-display")==="light")document.documentElement.dataset.mode="light"}catch{}
const root=document.getElementById('root')
const initialPublic=root.dataset.public==='1' && ['','/index.html','/landing.html'].includes(location.pathname.replace(/\/$/,''))
const tree=<StartupBoundary><Festival initialPublic={initialPublic}><App /></Festival></StartupBoundary>
if(initialPublic) hydrateRoot(root,tree)
else createRoot(root).render(tree)

import "./glass.css";
import "./mobile.css";
import "./final.css";

import "./v10.css";

import "./academy.css";
import "./connect.css";
import "./festival.css";
if ("serviceWorker" in navigator && import.meta.env.PROD) window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}))
