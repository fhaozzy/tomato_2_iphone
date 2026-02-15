import "./styles.css";
import { initApp } from "./app";
import { runSelfChecks } from "./utils/asserts";
import { registerServiceWorker } from "./sw-register";

runSelfChecks();

const root = document.querySelector("#app");
if (!root) throw new Error("app root not found");

initApp(root as HTMLElement);
registerServiceWorker();
