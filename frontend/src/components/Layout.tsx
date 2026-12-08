import { ArrowUp, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";

const LINKS = [
  { para: "/", rotulo: "Consultar processo", fim: true },
  { para: "/prazos", rotulo: "Calcular prazo", fim: false },
  { para: "/tribunais", rotulo: "Tribunais", fim: false },
];

const REPOSITORIO = "https://github.com/marcusguarani/tramita-mcp";

function IconeGithub({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.7 5.39-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

export function Marca({ clara = false }: { clara?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill={clara ? "#F2C14E" : "#1D3557"} />
        <path d="M9 10h14M16 10v13" stroke={clara ? "#1D3557" : "#F2C14E"} strokeWidth="3" strokeLinecap="round" />
        <circle cx="16" cy="23" r="2.2" fill={clara ? "#1D3557" : "#F2C14E"} />
      </svg>
      <span className={`font-serif text-xl font-semibold tracking-tight ${clara ? "text-white" : "text-toga"}`}>
        Tramita
      </span>
    </span>
  );
}

/** Volta ao topo sempre que a página muda. */
function RolarParaOTopo() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

/** Botão flutuante que aparece depois de rolar a página. */
function BotaoTopo() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const aoRolar = () => setVisivel(window.scrollY > 400);
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  function subir() {
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduzir ? "auto" : "smooth" });
  }

  return (
    <button
      type="button"
      onClick={subir}
      aria-label="Voltar ao topo da página"
      title="Voltar ao topo"
      tabIndex={visivel ? 0 : -1}
      className={`fixed bottom-6 right-6 z-40 flex size-11 items-center justify-center rounded-full bg-toga text-white shadow-lg shadow-toga/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-toga-escuro ${
        visivel ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <ArrowUp className="size-5" aria-hidden="true" />
    </button>
  );
}

function Cabecalho() {
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setAberto(false), [pathname]);

  const estiloLink = ({ isActive }: { isActive: boolean }) =>
    `block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? "bg-toga-claro text-toga" : "text-tinta-suave hover:bg-papel hover:text-tinta"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-linha bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link to="/" aria-label="Tramita, página inicial">
          <Marca />
        </Link>

        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((link) => (
              <li key={link.para}>
                <NavLink to={link.para} end={link.fim} className={estiloLink}>
                  {link.rotulo}
                </NavLink>
              </li>
            ))}
            <li className="ml-2 border-l border-linha pl-3">
              <a
                href={REPOSITORIO}
                target="_blank"
                rel="noreferrer"
                aria-label="Código no GitHub"
                title="Código no GitHub"
                className="flex size-9 items-center justify-center rounded-md text-tinta-suave transition-colors hover:bg-papel hover:text-tinta"
              >
                <IconeGithub className="size-5" />
              </a>
            </li>
          </ul>
        </nav>

        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls="menu-movel"
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          className="flex size-10 items-center justify-center rounded-md text-tinta hover:bg-papel md:hidden"
        >
          {aberto ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        </button>
      </div>

      {aberto && (
        <nav id="menu-movel" aria-label="Principal" className="border-t border-linha bg-white px-5 py-3 md:hidden">
          <ul className="space-y-1">
            {LINKS.map((link) => (
              <li key={link.para}>
                <NavLink to={link.para} end={link.fim} className={estiloLink}>
                  {link.rotulo}
                </NavLink>
              </li>
            ))}
            <li>
              <a href={REPOSITORIO} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-tinta-suave hover:bg-papel">
                <IconeGithub className="size-4" />
                Código no GitHub
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

function Rodape() {
  const ano = new Date().getFullYear();
  const linkRodape = "text-sm text-white/70 transition-colors hover:text-white";

  return (
    <footer>
      {/* Parte principal, em azul */}
      <div className="bg-toga text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-10 pt-12 sm:px-8 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Marca clara />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
              Consulta de processos judiciais pelo número CNJ e cálculo de prazos processuais em dias úteis,
              com dados públicos do DataJud.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Navegação</h2>
            <ul className="mt-4 space-y-2.5">
              {LINKS.map((link) => (
                <li key={link.para}>
                  <Link to={link.para} className={linkRodape}>
                    {link.rotulo}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Projeto</h2>
            <ul className="mt-4">
              <li>
                <a href={REPOSITORIO} target="_blank" rel="noreferrer" className={`${linkRodape} inline-flex items-center gap-2`}>
                  <IconeGithub className="size-4" />
                  Código no GitHub
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Linha final, em branco */}
      <div className="border-t border-linha bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-5 py-5 text-xs text-tinta-suave sm:px-8">
          <span>© {ano} Tramita. Código aberto sob licença MIT.</span>
          <span>
            Desenvolvido por{" "}
            <a href="https://marcusguarani.com.br" target="_blank" rel="noreferrer" className="font-semibold text-toga hover:underline">
              Marcus Guarani
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2"
      >
        Pular para o conteúdo
      </a>
      <RolarParaOTopo />
      <Cabecalho />
      <main id="conteudo" className="flex-1">
        <Outlet />
      </main>
      <Rodape />
      <BotaoTopo />
    </div>
  );
}
