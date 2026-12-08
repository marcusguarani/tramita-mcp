<h1 align="center">⚖️ Tramita</h1>

<p align="center">
  <strong>Consulta de processos judiciais pelo número CNJ e cálculo de prazos processuais em dias úteis, com dados públicos do DataJud.</strong><br>
  Interface web em português e servidor MCP para assistentes de IA (Claude, Cursor, VS Code).
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10_ou_superior-3776AB?logo=python&logoColor=white" alt="Python 3.10 ou superior">
  <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi&logoColor=white" alt="FastAPI">
  <a href="https://github.com/marcusguarani/tramita-mcp/actions/workflows/ci.yml"><img src="https://github.com/marcusguarani/tramita-mcp/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/testes-272_passando-2ea44f?logo=pytest&logoColor=white" alt="272 testes passando">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licença-MIT-4fc3f7?labelColor=001f5b" alt="Licença MIT"></a>
</p>

<p align="center">
  <img src="assets/tela-consulta.png" alt="Tela inicial do Tramita: campo do número CNJ com a leitura de cada parte do número" width="900">
</p>

<p align="center">
  <a href="#-o-que-é">O que é</a> ·
  <a href="#️-telas">Telas</a> ·
  <a href="#-como-rodar">Como rodar</a> ·
  <a href="#-servidor-mcp">Servidor MCP</a> ·
  <a href="#️-arquitetura">Arquitetura</a> ·
  <a href="#-créditos">Créditos</a>
</p>

---

## 📌 O que é

O nome vem do verbo **tramitar**: o caminho que um processo percorre na Justiça.

O **Tramita** consulta processos judiciais na base pública do **DataJud**, do Conselho Nacional de Justiça, e calcula prazos processuais conforme o CPC. São **92 tribunais**: Superiores, Federais, Estaduais, do Trabalho, Eleitorais e Militares.

Ele pode ser usado de dois jeitos:

- 🖥️ **Interface web**, em React, toda em português, para consultar direto no navegador;
- 🤖 **Servidor MCP**, para que assistentes de IA consultem processos em linguagem natural:

  > *"Busque o processo 0001234-56.2024.8.26.0100 e me diga qual foi o último andamento."*

A chave pública do DataJud é gratuita. Dá para rodar tudo sem custo.

### Destaques

- 🔎 **Consulta pelo número CNJ:** cada parte do número é explicada enquanto você digita, o dígito verificador é conferido e o tribunal é identificado automaticamente
- 📜 **Linha do tempo das movimentações**, agrupada por mês
- 🗓️ **Calculadora de prazos** em dias úteis (CPC arts. 219, 220 e 224), com feriados nacionais e estaduais, recesso forense e um calendário que mostra cada dia contado
- 🏛️ **Lista dos 92 tribunais**, com busca e filtro por ramo da Justiça
- 📱 **Responsivo**, com menu próprio para celular
- ✅ **272 testes automatizados**, tipagem estrita (mypy e TypeScript) e CI no GitHub Actions

---

## 🖼️ Telas

### Consulta do processo

Dados principais, órgão julgador e a linha do tempo das movimentações. O atalho ao lado calcula o prazo a partir da última movimentação.

<p align="center">
  <img src="assets/tela-processo.png" alt="Tela do processo com dados principais e linha do tempo das movimentações" width="900">
</p>

### Calculadora de prazos

A data de vencimento aparece em destaque, com a situação do prazo e um calendário com cada dia útil contado, os feriados e o recesso forense.

<p align="center">
  <img src="assets/tela-prazos.png" alt="Calculadora de prazos com vencimento em destaque e calendário da contagem" width="900">
</p>

### Tribunais atendidos

<p align="center">
  <img src="assets/tela-tribunais.png" alt="Lista dos tribunais atendidos com busca e filtros" width="900">
</p>

### No celular

<p align="center">
  <img src="assets/tela-celular.png" alt="Telas de consulta, processo e prazo no celular" width="780">
</p>

> 💡 O botão **Ver processo de exemplo** abre um processo **fictício** para demonstração, sem acessar o DataJud. A tela sempre avisa que é um exemplo.

---

## 🚀 Como rodar

### Pré-requisitos

- [Python 3.10+](https://www.python.org/downloads/)
- [Node.js 20+](https://nodejs.org/)
- Git

### 1. Clonar e instalar

**Windows (PowerShell ou CMD)**

```powershell
git clone https://github.com/marcusguarani/tramita-mcp.git
cd tramita-mcp

python -m venv .venv
.venv\Scripts\activate

pip install -e ".[dev,web]"
copy .env.example .env
```

**Linux / macOS**

```bash
git clone https://github.com/marcusguarani/tramita-mcp.git
cd tramita-mcp

python3 -m venv .venv
source .venv/bin/activate

pip install -e ".[dev,web]"
cp .env.example .env
```

### 2. Rodar a interface web (desenvolvimento)

São dois terminais, ambos com o ambiente virtual ativo.

**Terminal 1: API**

```bash
tramita-web
```

A API sobe em `http://localhost:8000`, com a documentação em `http://localhost:8000/api/docs`.

**Terminal 2: frontend**

```bash
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173**.

### 3. Versão de produção (um comando só)

```bash
cd frontend
npm run build
cd ..
tramita-web
```

A API passa a servir a interface pronta em **http://localhost:8000**.

### Rodando os testes

```bash
pytest                # 272 testes
ruff check src tests  # lint
mypy src              # tipagem
```

---

## 🔗 API web

| Método | Rota | O que faz |
|--------|------|-----------|
| `GET` | `/api/saude` | Verifica se a API está no ar |
| `GET` | `/api/tribunais` | Tribunais agrupados por ramo da Justiça |
| `GET` | `/api/processos/identificar?numero=` | Identifica o tribunal pelo número CNJ |
| `GET` | `/api/processos/{numero}` | Consulta o processo no DataJud |
| `GET` | `/api/prazos/opcoes` | Tipos de ato e UFs aceitos |
| `POST` | `/api/prazos` | Calcula o vencimento do prazo |

Os erros voltam em português, com o código HTTP adequado: `422` para número inválido, `404` para processo não encontrado, `403` para segredo de justiça e `502` quando o DataJud não responde.

---

## 🤖 Servidor MCP

O Tramita também é um servidor [Model Context Protocol](https://modelcontextprotocol.io), com **9 tools** e **1 resource**.

### Ferramentas

| Tool | O que faz |
|------|-----------|
| `buscar_processo_por_numero` | Consulta completa de um processo pelo número CNJ |
| `listar_movimentacoes` | Lista os andamentos, com filtro por data |
| `resumir_andamento` | Devolve os dados do processo prontos para o modelo resumir |
| `monitorar_processo` | Informa se houve atualização desde uma data |
| `listar_processos_monitorados` | Lista processos com snapshot gravado na sessão |
| `calcular_proximo_prazo` | Calcula o vencimento em dias úteis (CPC arts. 219, 220 e 224) |
| `listar_tribunais` | Lista as 92 siglas de tribunais suportadas |
| `listar_intimacoes` | Lista as comunicações do Domicílio Judicial Eletrônico (opcional, somente leitura) |
| `confirmar_leitura_intimacao` | Confirma a leitura de uma intimação no DJe (opcional, **tem efeito jurídico**, roda em *dry-run* por padrão) |

As duas ferramentas do DJe exigem credenciais próprias (`DJE_CLIENT_ID`, `DJE_CLIENT_SECRET`, `DJE_BEHALF_OF_CPF`).

### Claude Desktop

Edite `%APPDATA%\Claude\claude_desktop_config.json` no Windows ou `~/Library/Application Support/Claude/claude_desktop_config.json` no macOS:

```json
{
  "mcpServers": {
    "tramita": {
      "command": "C:\\caminho\\para\\tramita-mcp\\.venv\\Scripts\\python.exe",
      "args": ["-m", "mcp_juridico_brasil.server"]
    }
  }
}
```

No Linux e no macOS use `/caminho/para/tramita-mcp/.venv/bin/python`. Depois reinicie o Claude Desktop.

### Claude Code

```bash
claude mcp add tramita -- /caminho/para/tramita-mcp/.venv/bin/tramita-mcp
```

### Testando sem um cliente de IA

O [MCP Inspector](https://github.com/modelcontextprotocol/inspector) abre no navegador e permite chamar cada ferramenta manualmente:

```bash
npx @modelcontextprotocol/inspector python -m mcp_juridico_brasil.server
```

### CLI

```bash
tramita version     # mostra a versão
tramita tribunais   # lista os tribunais suportados
tramita-mcp         # sobe o servidor MCP (stdio)
```

---

## ⚙️ Variáveis de ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `DATAJUD_API_KEY` | Substitui a chave pública do DataJud | chave pública vigente do CNJ |
| `JURIDICO_LOG_LEVEL` | Nível de log: `DEBUG`, `INFO` ou `WARNING` | `INFO` |
| `JURIDICO_HTTP_TIMEOUT` | Timeout, em segundos, das chamadas ao DataJud | `30` |
| `JURIDICO_SNAPSHOT_DIR` | Diretório para persistir snapshots em arquivo | memória |
| `PORT` / `HOST` | Porta e endereço da API web | `8000` / `127.0.0.1` |
| `TRAMITA_CORS_ORIGINS` | Origens liberadas no CORS da API web | `http://localhost:5173` |

---

## 🏗️ Arquitetura

```
        Navegador                      Claude / Cursor / VS Code
   (React + Vite + Tailwind)               (cliente MCP)
            |                                    |
            | HTTP /api                          | MCP (stdio)
            v                                    v
     API web (FastAPI)                  Servidor MCP (FastMCP)
            \                                    /
             +---------- mesmas funções --------+
                              |
        +---------+-----------+-----------+----------+
        |         |           |           |          |
    Processos  Movimentações  Resumo  Monitoramento  Prazos
        |         |           |           |          |
        v         v           v           v          v
     DataJud   DataJud     DataJud     DataJud    Calendário
       CNJ       CNJ         CNJ         CNJ       forense
```

A API web e o servidor MCP usam **as mesmas funções**: nenhuma regra de negócio é duplicada.

### Stack

**Backend**
- **Python 3.10+**, **FastMCP** e **FastAPI**
- **httpx**, com retry (*tenacity*), rate limit (*aiolimiter*) e cache (*cachetools*)
- **Pydantic v2** para schemas e configuração
- **workalendar** para os feriados usados no cálculo de prazos
- **pytest**, **respx**, **ruff** e **mypy** (strict)

**Frontend**
- **React 19** com **TypeScript**
- **Vite** e **Tailwind CSS 4**
- **React Router** e **Lucide** (ícones)
- Fontes **Source Serif 4** e **Public Sans**

### Estrutura

```
src/mcp_juridico_brasil/
├── _core/          # configuração, erros, cliente HTTP
├── datajud/        # cliente da API DataJud e tribunais
├── processo/       # busca de processo
├── movimentacoes/  # andamentos
├── resumo/         # resumo de andamento
├── monitoramento/  # monitoramento e snapshots
├── prazo/          # cálculo de prazos (CPC)
├── dje/            # Domicílio Judicial Eletrônico
├── comercial/      # providers comerciais (opcional)
├── web/            # API web (FastAPI) usada pela interface
├── server.py       # registro das tools MCP
└── cli.py          # CLI (tramita)

frontend/
├── src/pages/      # consulta, processo, prazos, tribunais
├── src/components/ # layout, campo CNJ, calendário do prazo
└── src/lib/        # cliente da API, máscara CNJ, datas

tests/              # 272 testes (pytest)
```

---

## 🔒 Privacidade e LGPD

As consultas usam **apenas dados públicos** do DataJud (Resolução CNJ 331/2020). Processos em **segredo de justiça** não são retornados. Nenhum dado processual é armazenado fora do ambiente local.

Os dados do DataJud podem levar alguns dias para refletir o andamento no tribunal. O cálculo de prazos não considera feriados municipais, pontos facultativos nem suspensões extraordinárias. **O Tramita é uma ferramenta de apoio e não substitui a conferência no portal do tribunal nem a análise de um advogado.**

---

## 🙏 Créditos

O servidor MCP é baseado no **[mcp-juridico-brasil](https://github.com/DeHor-Labs/mcp-juridico-brasil)**, criado por **Nikolas de Hor (DeHor-Labs)** e distribuído sob a licença MIT. O nome interno do pacote Python (`mcp_juridico_brasil`) foi mantido para preservar a compatibilidade com o código original.

A interface web, a API web e a identidade visual do Tramita foram desenvolvidas por Marcus Guarani.

---

## 📄 Licença

MIT. Veja o arquivo [LICENSE](LICENSE).

---

<p align="center">
  Desenvolvido por <a href="https://github.com/marcusguarani"><strong>Marcus Guarani</strong></a><br>
  <a href="https://marcusguarani.com.br">marcusguarani.com.br</a> ·
  <a href="https://linkedin.com/in/marcusguarani">LinkedIn</a>
</p>
