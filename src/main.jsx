import React from "react";
import ReactDOM from "react-dom/client";
import { MotionConfig } from "motion/react";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./tailwind.css";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <MotionConfig reducedMotion="user">
            <BrowserRouter>
                <App />
            </BrowserRouter>
        </MotionConfig>
    </React.StrictMode>,
);
