import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import "./index.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Не найден элемент #root");
const root = ReactDOM.createRoot(rootElement);

root.render(
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <React.StrictMode>
      <App />
    </React.StrictMode>
  </BrowserRouter>,
);
