import React from "react";
import { createRoot } from "react-dom/client";
import { ApolloProvider } from "@apollo/client";
import { client } from "./graphqlClient";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App";
import EmbedIframe from "./EmbedIframe";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <ApolloProvider client={client}>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/embed" element={<EmbedIframe />} />
      </Routes>
    </BrowserRouter>
  </ApolloProvider>
);
