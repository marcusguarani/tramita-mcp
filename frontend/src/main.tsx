import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import "./index.css";
import { Inicio } from "./pages/Inicio";
import { Prazos } from "./pages/Prazos";
import { Processo } from "./pages/Processo";
import { Tribunais } from "./pages/Tribunais";

function PaginaNaoEncontrada() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
      <h1 className="font-serif text-3xl font-semibold text-toga">Página não encontrada</h1>
      <p className="mt-3 text-base text-tinta-suave">
        O endereço não existe no Tramita.{" "}
        <Link to="/" className="font-medium text-toga underline underline-offset-4">
          Voltar para a consulta de processos
        </Link>
        .
      </p>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="processo/:numero" element={<Processo />} />
          <Route path="prazos" element={<Prazos />} />
          <Route path="tribunais" element={<Tribunais />} />
          <Route path="*" element={<PaginaNaoEncontrada />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
