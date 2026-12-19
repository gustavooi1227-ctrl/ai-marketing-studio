import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import "./index.css";
import { LayoutSite } from "./components/LayoutSite";
import { LayoutApp } from "./components/LayoutApp";
import Inicio from "./pages/site/Inicio";

const p = (f: () => Promise<{ default: React.ComponentType }>) => {
  const C = lazy(f);
  return <Suspense fallback={<p className="p-8 text-sm text-suave">Carregando…</p>}><C /></Suspense>;
};

const router = createBrowserRouter([
  {
    element: <LayoutSite />,
    children: [
      { path: "/", element: <Inicio /> },
      { path: "/estilos", element: p(() => import("./pages/site/EstilosPublico")) },
      { path: "/precos", element: p(() => import("./pages/site/Precos")) },
      { path: "/ajuda", element: p(() => import("./pages/site/Ajuda")) },
      { path: "/termos", element: p(() => import("./pages/site/Termos")) },
      { path: "/privacidade", element: p(() => import("./pages/site/Privacidade")) },
      { path: "*", element: p(() => import("./pages/site/NaoEncontrada")) },
    ],
  },
  {
    path: "/app",
    element: <LayoutApp />,
    children: [
      { index: true, element: p(() => import("./pages/app/Painel")) },
      { path: "estilos", element: p(() => import("./pages/app/Estilos")) },
      { path: "produtos", element: p(() => import("./pages/app/Produtos")) },
      { path: "personagens", element: p(() => import("./pages/app/Personagens")) },
      { path: "roteiro", element: p(() => import("./pages/app/Roteiro")) },
      { path: "biblioteca", element: p(() => import("./pages/app/Biblioteca")) },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode><RouterProvider router={router} /></StrictMode>,
);
