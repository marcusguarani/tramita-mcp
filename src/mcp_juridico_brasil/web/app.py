"""API web do Tramita.

Expõe as mesmas funções do servidor MCP como uma API HTTP simples, usada pela
interface web (pasta ``frontend/``). Nenhuma regra de negócio é duplicada aqui:
a API apenas chama as tools existentes e traduz os erros para respostas HTTP.

Rodar localmente:
    tramita-web            # http://localhost:8000
"""

from __future__ import annotations

import datetime
import os
from pathlib import Path
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from mcp_juridico_brasil import __version__
from mcp_juridico_brasil._core.errors import (
    JuridicoAPIError,
    JuridicoError,
    JuridicoNotFoundError,
    JuridicoSigiloError,
    JuridicoValidationError,
)
from mcp_juridico_brasil.datajud.tribunais import TRIBUNAIS, sigla_por_numero_cnj
from mcp_juridico_brasil.prazo.calendario import UF_PARA_ISO, calcular_prazo
from mcp_juridico_brasil.prazo.tools import _PRAZO_PADRAO_DIAS, _PRAZOS_CPC, calcular_proximo_prazo
from mcp_juridico_brasil.processo.tools import buscar_processo_por_numero
from mcp_juridico_brasil.shared.validators import validar_numero_cnj
from mcp_juridico_brasil.web.exemplo import NUMERO_EXEMPLO, processo_exemplo
from mcp_juridico_brasil.web.tribunais_info import descrever_tribunal, tribunais_agrupados

# Nomes com acentuação para exibir na interface (as chaves seguem as da tool).
_NOMES_ATOS: dict[str, str] = {
    "Contestacao": "Contestação",
    "Recurso de Apelacao": "Recurso de apelação",
    "Agravo Regimental": "Agravo regimental",
    "Agravo Interno": "Agravo interno",
    "Embargos de Declaracao": "Embargos de declaração",
    "Recurso Especial": "Recurso especial",
    "Recurso Extraordinario": "Recurso extraordinário",
    "Contrarrazoes": "Contrarrazões",
    "Manifestacao": "Manifestação",
    "Impugnacao": "Impugnação",
    "Embargos de Divergencia": "Embargos de divergência",
    "Agravo em Recurso Especial": "Agravo em recurso especial",
    "Agravo em Recurso Extraordinario": "Agravo em recurso extraordinário",
    "Reclamacao": "Reclamação",
    "Resposta": "Resposta",
}

_FRONTEND_DIST = Path(
    os.environ.get(
        "TRAMITA_FRONTEND_DIST",
        Path(__file__).resolve().parents[3] / "frontend" / "dist",
    )
)

app = FastAPI(
    title="Tramita API",
    version=__version__,
    description="API web do Tramita: consulta de processos via DataJud CNJ e cálculo de prazos.",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

_origens = os.environ.get("TRAMITA_CORS_ORIGINS", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _origens.split(",") if o.strip()],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Erros: cada erro do domínio vira uma resposta HTTP com mensagem em português
# ---------------------------------------------------------------------------

_STATUS_POR_ERRO: list[tuple[type[JuridicoError], int, str]] = [
    (JuridicoValidationError, 422, "dados_invalidos"),
    (JuridicoNotFoundError, 404, "nao_encontrado"),
    (JuridicoSigiloError, 403, "segredo_de_justica"),
    (JuridicoAPIError, 502, "fonte_indisponivel"),
]


@app.exception_handler(JuridicoError)
async def _tratar_erro_juridico(_: Request, exc: JuridicoError) -> JSONResponse:
    for tipo, status, codigo in _STATUS_POR_ERRO:
        if isinstance(exc, tipo):
            return JSONResponse(status_code=status, content={"codigo": codigo, "erro": exc.message})
    return JSONResponse(status_code=500, content={"codigo": "erro", "erro": exc.message})


@app.exception_handler(httpx.HTTPError)
async def _tratar_falha_de_rede(_: Request, exc: httpx.HTTPError) -> JSONResponse:
    """Falhas de rede ao falar com o DataJud (sem conexão, timeout, proxy)."""
    return JSONResponse(
        status_code=502,
        content={
            "codigo": "fonte_indisponivel",
            "erro": (
                "Não foi possível acessar o DataJud agora. Verifique sua conexão com a "
                "internet e tente de novo em alguns minutos."
            ),
        },
    )


# ---------------------------------------------------------------------------
# Rotas
# ---------------------------------------------------------------------------


@app.get("/api/saude")
async def saude() -> dict[str, str]:
    """Verifica se a API está no ar."""
    return {"status": "ok", "versao": __version__}


@app.get("/api/tribunais")
async def tribunais() -> dict[str, object]:
    """Tribunais cadastrados, agrupados por ramo da Justiça."""
    return {"total": len(TRIBUNAIS), "grupos": tribunais_agrupados()}


@app.get("/api/processos/identificar")
async def identificar_tribunal(numero: str = Query(..., min_length=1)) -> dict[str, object]:
    """Deduz o tribunal a partir do número CNJ, sem consultar o DataJud."""
    valido = validar_numero_cnj(numero)
    sigla = sigla_por_numero_cnj(numero) if valido else None
    return {
        "numero_valido": valido,
        "tribunal": sigla,
        "nome_tribunal": descrever_tribunal(sigla)[1] if sigla else None,
    }


@app.get("/api/processos/exemplo")
async def processo_de_exemplo() -> dict[str, Any]:
    """Processo fictício para demonstrar a interface sem acessar o DataJud."""
    return processo_exemplo()


@app.get("/api/processos/{numero}")
async def consultar_processo(numero: str, tribunal: str | None = None) -> dict[str, Any]:
    """Consulta um processo no DataJud pelo número CNJ."""
    if numero.replace("-", "").replace(".", "") == NUMERO_EXEMPLO.replace("-", "").replace(".", ""):
        return processo_exemplo()

    sigla = (tribunal or "").strip().upper() or sigla_por_numero_cnj(numero)
    resultado = await buscar_processo_por_numero(numero, sigla)
    resultado["exemplo"] = False
    return resultado


@app.get("/api/prazos/opcoes")
async def opcoes_de_prazo() -> dict[str, object]:
    """Tipos de ato e UFs aceitos pela calculadora de prazos."""
    return {
        "prazo_padrao_dias": _PRAZO_PADRAO_DIAS,
        "tipos_ato": [
            {"valor": chave, "nome": _NOMES_ATOS.get(chave, chave), "dias_uteis": dias}
            for chave, dias in sorted(_PRAZOS_CPC.items(), key=lambda item: _NOMES_ATOS[item[0]])
        ],
        "ufs": sorted(UF_PARA_ISO),
    }


class PedidoPrazo(BaseModel):
    """Dados para o cálculo do prazo."""

    data_intimacao: datetime.date | None = Field(
        default=None, description="Data da intimação ou publicação (AAAA-MM-DD)."
    )
    tipo_ato: str | None = Field(default=None, description="Chave do tipo de ato.")
    uf: str | None = Field(default=None, description="UF para incluir feriados estaduais.")
    numero_processo: str | None = Field(
        default=None,
        description="Opcional. Sem data informada, usa a última movimentação do processo.",
    )
    tribunal: str | None = None


@app.post("/api/prazos")
async def calcular(pedido: PedidoPrazo) -> dict[str, Any]:
    """Calcula o vencimento de um prazo processual em dias úteis."""
    uf = (pedido.uf or "").strip().upper() or None
    tipo_ato = (pedido.tipo_ato or "").strip() or None
    numero = (pedido.numero_processo or "").strip() or None

    if numero:
        tribunal = (pedido.tribunal or "").strip().upper() or sigla_por_numero_cnj(numero) or ""
        resposta = await calcular_proximo_prazo(
            numero_processo=numero,
            tribunal=tribunal,
            tipo_ato=tipo_ato,
            uf=uf,
            data_intimacao_iso=pedido.data_intimacao.isoformat() if pedido.data_intimacao else None,
        )
    else:
        if pedido.data_intimacao is None:
            raise JuridicoValidationError(
                field="data_intimacao",
                value="",
                reason="Informe a data da intimação ou o número do processo.",
            )
        if uf is not None and uf not in UF_PARA_ISO:
            raise JuridicoValidationError(
                field="uf", value=uf, reason="Use a sigla de uma UF brasileira, como SP ou RJ."
            )
        resposta = _calcular_sem_processo(pedido.data_intimacao, tipo_ato, uf)

    return _enriquecer_prazo(resposta, tipo_ato)


def _calcular_sem_processo(
    data_intimacao: datetime.date, tipo_ato: str | None, uf: str | None
) -> dict[str, Any]:
    dias = _PRAZOS_CPC.get(tipo_ato or "", _PRAZO_PADRAO_DIAS)
    resultado = calcular_prazo(data_intimacao=data_intimacao, dias_uteis=dias, uf=uf)
    feriados = [
        {"data": d.isoformat(), "descricao": nome} for d, nome in resultado.feriados_no_periodo
    ]
    return {
        "numero_processo": None,
        "tribunal": None,
        "dias_uteis_prazo": dias,
        "uf_considerada": uf,
        "fonte_data_intimacao": "fornecida pelo usuario",
        "data_intimacao_iso": data_intimacao.isoformat(),
        "termo_inicial_iso": resultado.termo_inicial.isoformat(),
        "data_final_iso": resultado.data_final.isoformat(),
        "feriados_e_recessos_no_periodo": feriados,
        "dias_recesso_forense": resultado.dias_recesso,
        "aviso": resultado.aviso,
        "base_legal": "Art. 219, 220 e 224 do CPC/2015",
    }


def _enriquecer_prazo(resposta: dict[str, Any], tipo_ato: str | None) -> dict[str, Any]:
    """Acrescenta campos prontos para exibição (nome do ato, dias restantes, status)."""
    if not resposta.get("data_final_iso"):
        return resposta

    hoje = datetime.date.today()
    data_final = datetime.date.fromisoformat(str(resposta["data_final_iso"]))
    dias_corridos_restantes = (data_final - hoje).days

    resposta["tipo_ato_nome"] = (
        _NOMES_ATOS.get(tipo_ato, tipo_ato)
        if tipo_ato
        else f"Prazo padrão ({_PRAZO_PADRAO_DIAS} dias úteis)"
    )
    resposta["dias_corridos_restantes"] = dias_corridos_restantes
    if dias_corridos_restantes < 0:
        resposta["situacao"] = "vencido"
    elif dias_corridos_restantes == 0:
        resposta["situacao"] = "vence_hoje"
    else:
        resposta["situacao"] = "em_aberto"
    if resposta.get("uf_considerada") and len(str(resposta["uf_considerada"])) != 2:
        resposta["uf_considerada"] = None
    return resposta


# ---------------------------------------------------------------------------
# Interface web (build do React), servida pela própria API quando existir
# ---------------------------------------------------------------------------

if (_FRONTEND_DIST / "index.html").is_file():
    app.mount("/assets", StaticFiles(directory=_FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{caminho:path}", include_in_schema=False)
    async def interface(caminho: str) -> FileResponse:
        if caminho.startswith("api/"):
            raise HTTPException(status_code=404, detail="Rota da API não encontrada.")
        arquivo = (_FRONTEND_DIST / caminho).resolve()
        if caminho and arquivo.is_file() and _FRONTEND_DIST.resolve() in arquivo.parents:
            return FileResponse(arquivo)
        return FileResponse(_FRONTEND_DIST / "index.html")


def main() -> None:
    """Sobe a API web com uvicorn."""
    import uvicorn

    porta = int(os.environ.get("PORT", "8000"))
    uvicorn.run(app, host=os.environ.get("HOST", "127.0.0.1"), port=porta)


__all__ = ["app", "main"]
