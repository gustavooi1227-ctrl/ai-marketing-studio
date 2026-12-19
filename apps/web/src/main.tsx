import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, createMemoryRouter, RouterProvider, type RouteObject } from "react-router";
import "./index.css";
import { LayoutSite } from "./components/LayoutSite";
import { LayoutApp } from "./components/LayoutApp";
import Inicio from "./pages/site/Inicio";
import { ProvedorConfirmar } from "./components/Confirmar";
import { nuvemAtiva } from "./lib/nuvem";

const p = (f: () => Promise<{ default: React.ComponentType }>) => {
  const C = lazy(f);
  return <Suspense fallback={<p className="p-8 text-sm text-suave">Carregando…</p>}><C /></Suspense>;
};

const rotas: RouteObject[] = [
  {
    element: <LayoutSite />,
    children: [
      { path: "/", element: <Inicio /> },
      { path: "/estilos", element: p(() => import("./pages/site/EstilosPublico")) },
      { path: "/precos", element: p(() => import("./pages/site/Precos")) },
      { path: "/ajuda", element: p(() => import("./pages/site/Ajuda")) },
      { path: "/termos", element: p(() => import("./pages/site/Termos")) },
      { path: "/privacidade", element: p(() => import("./pages/site/Privacidade")) },
      ...(nuvemAtiva ? [
        { path: "/entrar", element: p(() => import("./pages/site/Entrar")) },
        { path: "/redefinir-senha", element: p(() => import("./pages/site/RedefinirSenha")) },
      ] : []),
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
      ...(nuvemAtiva ? [{ path: "conta", element: p(() => import("./pages/app/Conta")) }] : []),
    ],
  },
];

// No link de teste (página do Claude) o endereço não muda: as rotas ficam na memória.
const router = import.meta.env.MODE === "artifact" ? createMemoryRouter(rotas) : createBrowserRouter(rotas);

createRoot(document.getElementById("root")!).render(
  <StrictMode><ProvedorConfirmar><RouterProvider router={router} /></ProvedorConfirmar></StrictMode>,
);
