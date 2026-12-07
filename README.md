<h1 align="center">⚖️ Tramita MCP</h1>

<p align="center">
  <strong>Servidor MCP que conecta assistentes de IA aos processos judiciais brasileiros via DataJud CNJ: consulta por número CNJ, andamentos, monitoramento e cálculo de prazos conforme o CPC.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/python-3.10%2B-1a7a4a?logo=python&logoColor=white" alt="Python 3.10+">
  <a href="https://github.com/marcusguarani/tramita-mcp/actions/workflows/ci.yml"><img src="https://github.com/marcusguarani/tramita-mcp/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licença-MIT-4fc3f7?labelColor=001f5b" alt="Licença MIT"></a>
  <a href="https://modelcontextprotocol.io"><img src="https://img.shields.io/badge/MCP-compatível-7c3aed" alt="MCP compatível"></a>
  <img src="https://img.shields.io/badge/testes-246%20passando-2ea44f" alt="246 testes passando">
</p>

<p align="center">
  <a href="#-o-que-é">O que é</a> ·
  <a href="#-ferramentas">Ferramentas</a> ·
  <a href="#-rodando-localmente">Rodando localmente</a> ·
  <a href="#-conectando-a-um-cliente-mcp">Configuração</a> ·
  <a href="#-arquitetura">Arquitetura</a> ·
  <a href="#-créditos">Créditos</a>
</p>

---

## 📌 O que é

O nome vem do verbo **tramitar**: o caminho que um processo percorre na Justiça.

O **Tramita MCP** é um servidor [Model Context Protocol](https://modelcontextprotocol.io) que permite ao **Claude Desktop, Claude Code, Cursor, VS Code** e outros clientes MCP consultarem processos judiciais em linguagem natural:

> *"Busque o processo 0001234-56.2024.8.26.0100 e me diga qual foi o último andamento."*
>
> *"Fui intimado em 10/03/2026 com prazo de 15 dias úteis em SP. Quando vence?"*

Os dados vêm do **DataJud**, a base pública e unificada do Conselho Nacional de Justiça. São **92 siglas de tribunais** cadastradas, cobrindo a Justiça Federal, a Estadual, a do Trabalho, a Militar, a Eleitoral e os Tribunais Superiores. A chave pública do DataJud é gratuita, então você roda tudo sem gastar nada.

> ⚠️ O volume de dados de cada tribunal depende do que ele envia ao CNJ. Processos em segredo de justiça não são retornados.

### Destaques

- 🔎 Consulta completa de processos pelo número CNJ (`NNNNNNN-DD.AAAA.J.TT.OOOO`)
- 📜 Histórico de movimentações com filtro por data
- 🗓️ Cálculo de prazos em **dias úteis** (CPC arts. 219, 220 e 224), considerando recesso forense e feriados nacionais e estaduais
- 🔔 Verificação de atualizações desde uma data
- 📬 Integração opcional com o **Domicílio Judicial Eletrônico (DJe)**
- ✅ 246 testes automatizados, tipagem estrita com mypy e lint com ruff

---

## 🧰 Ferramentas

O servidor registra **9 tools** e **1 resource**.

### Processos

| Tool | O que faz |
|------|-----------|
| `buscar_processo_por_numero` | Consulta completa de um processo pelo número CNJ |
| `listar_movimentacoes` | Lista os andamentos processuais, com filtro por data |
| `resumir_andamento` | Devolve os dados do processo prontos para o modelo resumir |
| `monitorar_processo` | Informa se houve atualização desde uma data |
| `listar_processos_monitorados` | Lista processos com snapshot gravado na sessão |

### Prazos e referência

| Tool | O que faz |
|------|-----------|
| `calcular_proximo_prazo` | Calcula o vencimento em dias úteis. Funciona offline se você informar a data da intimação e usa feriados estaduais quando você informa a `uf` |
| `listar_tribunais` | Lista as 92 siglas de tribunais suportadas (Portaria CNJ 160/2020) |

### Domicílio Judicial Eletrônico (opcional)

Essas tools exigem credenciais próprias do DJe (`DJE_CLIENT_ID`, `DJE_CLIENT_SECRET`, `DJE_BEHALF_OF_CPF`).

| Tool | O que faz |
|------|-----------|
| `listar_intimacoes` | Lista as comunicações recebidas, somente leitura. O conteúdo de intimações sigilosas é suprimido |
| `confirmar_leitura_intimacao` | Confirma a leitura de uma intimação. **Tem efeito jurídico real e inicia o prazo.** Roda em modo *dry-run* por padrão |

### Resource

| Resource | O que faz |
|----------|-----------|
| `processo://{numero}/snapshot` | Lê o snapshot gravado de um processo, se existir |

---

## 🚀 Rodando localmente

### Pré-requisitos

- [Python 3.10+](https://www.python.org/downloads/)
- Git

### Windows (PowerShell)

```powershell
git clone https://github.com/marcusguarani/tramita-mcp.git
cd tramita-mcp

python -m venv .venv
.venv\Scripts\activate

pip install -e ".[dev]"
copy .env.example .env
```

### Linux / macOS

```bash
git clone https://github.com/marcusguarani/tramita-mcp.git
cd tramita-mcp

python3 -m venv .venv
source .venv/bin/activate

pip install -e ".[dev]"
cp .env.example .env
```

### Testando

```bash
pytest              # roda os 246 testes
tramita version     # mostra a versão
tramita tribunais   # lista os tribunais suportados
tramita-mcp         # sobe o servidor MCP (stdio)
```

### Com Docker

```bash
docker build -t tramita-mcp .
docker run --rm -i tramita-mcp
```

---

## 🔌 Conectando a um cliente MCP

A variável `DATAJUD_API_KEY` é opcional. Por padrão o servidor usa a chave pública vigente divulgada pelo CNJ em [datajud-wiki.cnj.jus.br](https://datajud-wiki.cnj.jus.br/api-publica/acesso/). Se o CNJ trocar a chave, é só informar a nova por essa variável.

### Claude Desktop

Edite `%APPDATA%\Claude\claude_desktop_config.json` no Windows ou `~/Library/Application Support/Claude/claude_desktop_config.json` no macOS. Aponte para o Python do seu ambiente virtual:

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

No Linux e no macOS use `/caminho/para/tramita-mcp/.venv/bin/python`. Depois reinicie o Claude Desktop e as ferramentas aparecem automaticamente.

### Claude Code (CLI)

```bash
claude mcp add tramita -- /caminho/para/tramita-mcp/.venv/bin/tramita-mcp
```

### Cursor / `.mcp.json`

```json
{
  "mcpServers": {
    "tramita": {
      "command": "/caminho/para/tramita-mcp/.venv/bin/tramita-mcp"
    }
  }
}
```

---

## ⚙️ Variáveis de ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `DATAJUD_API_KEY` | Substitui a chave pública do DataJud | chave pública vigente do CNJ |
| `JURIDICO_LOG_LEVEL` | Nível de log: `DEBUG`, `INFO` ou `WARNING` | `INFO` |
| `JURIDICO_SNAPSHOT_DIR` | Diretório para persistir snapshots em arquivo | memória |
| `JURIDICO_HTTP_TIMEOUT` | Timeout, em segundos, das chamadas ao DataJud | `30` |

---

## 🏗️ Arquitetura

```
Claude / Cursor / VS Code / qualquer cliente MCP
                    |
                    |  Model Context Protocol (stdio)
                    v
              Tramita MCP
                    |
   +---------+------+-----+-----------+----------+
   |         |            |           |          |
Processos  Movimentações  Resumo  Monitoramento  Prazos
   |         |            |           |          |
   v         v            v           v          v
 DataJud   DataJud     DataJud     DataJud    Calendário
   CNJ       CNJ         CNJ         CNJ       forense
                                               (offline)
```

### Stack

- **Python 3.10+** com **FastMCP**
- **httpx**, com retry (*tenacity*), rate limit (*aiolimiter*) e cache (*cachetools*)
- **Pydantic v2** para schemas e configuração
- **workalendar** para os feriados usados no cálculo de prazos
- **structlog** para logs estruturados
- **pytest**, **respx**, **ruff** e **mypy** (strict) para qualidade

### Estrutura

```
src/mcp_juridico_brasil/
├── _core/          # configuração, erros, cliente HTTP
├── datajud/        # cliente da API DataJud
├── processo/       # busca de processo
├── movimentacoes/  # andamentos
├── resumo/         # resumo de andamento
├── monitoramento/  # monitoramento e snapshots
├── prazo/          # cálculo de prazos (CPC)
├── dje/            # Domicílio Judicial Eletrônico
├── comercial/      # providers comerciais (opcional)
├── server.py       # registro das tools MCP
└── cli.py          # CLI (tramita)
```

Cada módulo segue o padrão `client.py` + `schemas.py` + `tools.py`, então adicionar um módulo novo é simples.

---

## 🛠️ Desenvolvimento

```bash
pytest --cov=src     # testes com cobertura
ruff check src tests # lint
mypy src             # checagem de tipos
```

---

## 🔒 Privacidade e LGPD

As tools de consulta acessam **apenas dados públicos** do DataJud (Resolução CNJ 331/2020). As tools opcionais do DJe usam credenciais do próprio advogado e suprimem o conteúdo de intimações sigilosas. Nenhum dado processual é armazenado fora do ambiente local.

O uso é de responsabilidade do profissional habilitado, em conformidade com a LGPD (Lei 13.709/2018). **Esta ferramenta não constitui consultoria jurídica.**

---

## 🙏 Créditos

Este projeto é baseado no **[mcp-juridico-brasil](https://github.com/DeHor-Labs/mcp-juridico-brasil)**, criado por **Nikolas de Hor (DeHor-Labs)** e distribuído sob a licença MIT. O nome interno do pacote Python (`mcp_juridico_brasil`) foi mantido para preservar a compatibilidade com o código original.

---

## 📄 Licença

MIT. Veja o arquivo [LICENSE](LICENSE).

---

<p align="center">
  Mantido por <a href="https://github.com/marcusguarani"><strong>Marcus Guarani</strong></a> ·
  <a href="https://marcusguarani.com.br">marcusguarani.com.br</a> ·
  <a href="https://linkedin.com/in/marcusguarani">LinkedIn</a>
</p>
