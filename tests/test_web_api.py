"""Testes da API web do Tramita (usada pela interface React).

O DataJud é sempre simulado com mock: nenhum teste acessa a internet.
"""

from __future__ import annotations

from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch

import httpx
import pytest
from fastapi.testclient import TestClient

from mcp_juridico_brasil._core.errors import JuridicoNotFoundError, JuridicoSigiloError
from mcp_juridico_brasil.shared.schemas import Movimentacao, Processo
from mcp_juridico_brasil.web.app import app
from mcp_juridico_brasil.web.tribunais_info import descrever_tribunal, tribunais_agrupados

NUMERO_VALIDO = "0001234-56.2023.8.26.0100"
NUMERO_EXEMPLO = "1000001-85.2025.8.26.0100"
PROVIDER_PROCESSO = "mcp_juridico_brasil.processo.tools._provider.buscar_processo"
PROVIDER_PRAZO = "mcp_juridico_brasil.prazo.tools._provider.buscar_processo"


@pytest.fixture()
def cliente() -> TestClient:
    return TestClient(app)


def _processo() -> Processo:
    return Processo(
        numero_processo="00012345620238260100",
        tribunal="TJSP",
        classe_nome="Procedimento Comum Cível",
        movimentacoes=[
            Movimentacao(
                codigo=85,
                nome="Petição juntada",
                data_hora=datetime(2026, 12, 11, 10, 0, tzinfo=timezone.utc),
            )
        ],
    )


# ---------------------------------------------------------------------------
# Tribunais
# ---------------------------------------------------------------------------


def test_saude(cliente: TestClient) -> None:
    resposta = cliente.get("/api/saude")
    assert resposta.status_code == 200
    assert resposta.json()["status"] == "ok"


def test_tribunais_agrupados_cobrem_os_92(cliente: TestClient) -> None:
    dados = cliente.get("/api/tribunais").json()
    assert dados["total"] == 92
    siglas = [t["sigla"] for g in dados["grupos"] for t in g["tribunais"]]
    assert len(siglas) == 92
    assert next(g["chave"] for g in dados["grupos"]) == "superiores"


def test_tribunais_ordenacao_numerica() -> None:
    trabalho = next(g for g in tribunais_agrupados() if g["chave"] == "trabalho")
    siglas = [t["sigla"] for t in trabalho["tribunais"]]  # type: ignore[attr-defined]
    assert siglas[:3] == ["TRT1", "TRT2", "TRT3"]


@pytest.mark.parametrize(
    ("sigla", "grupo", "nome"),
    [
        ("STJ", "superiores", "Superior Tribunal de Justiça"),
        ("TRF3", "federal", "Tribunal Regional Federal da 3ª Região"),
        ("TJSP", "estadual", "Tribunal de Justiça de São Paulo"),
        ("TJMS", "estadual", "Tribunal de Justiça de Mato Grosso do Sul"),
        ("TJDFT", "estadual", "Tribunal de Justiça do Distrito Federal e dos Territórios"),
        ("TRT15", "trabalho", "Tribunal Regional do Trabalho da 15ª Região"),
        ("TREMG", "eleitoral", "Tribunal Regional Eleitoral de Minas Gerais"),
        ("TJMMG", "militar", "Tribunal de Justiça Militar de Minas Gerais"),
    ],
)
def test_descrever_tribunal(sigla: str, grupo: str, nome: str) -> None:
    assert descrever_tribunal(sigla) == (grupo, nome)


# ---------------------------------------------------------------------------
# Processos
# ---------------------------------------------------------------------------


def test_identificar_tribunal_pelo_numero(cliente: TestClient) -> None:
    dados = cliente.get("/api/processos/identificar", params={"numero": NUMERO_VALIDO}).json()
    assert dados == {
        "numero_valido": True,
        "tribunal": "TJSP",
        "nome_tribunal": "Tribunal de Justiça de São Paulo",
    }


def test_identificar_numero_invalido(cliente: TestClient) -> None:
    dados = cliente.get("/api/processos/identificar", params={"numero": "123"}).json()
    assert dados["numero_valido"] is False
    assert dados["tribunal"] is None


def test_processo_de_exemplo_nao_consulta_datajud(cliente: TestClient) -> None:
    with patch(PROVIDER_PROCESSO, new_callable=AsyncMock) as mock:
        dados = cliente.get(f"/api/processos/{NUMERO_EXEMPLO}").json()
    mock.assert_not_called()
    assert dados["exemplo"] is True
    assert dados["processo"]["movimentacoes"]


def test_consultar_processo_deduz_tribunal(cliente: TestClient) -> None:
    with patch(PROVIDER_PROCESSO, new_callable=AsyncMock, return_value=_processo()) as mock:
        resposta = cliente.get(f"/api/processos/{NUMERO_VALIDO}")
    assert resposta.status_code == 200
    assert resposta.json()["exemplo"] is False
    assert resposta.json()["processo"]["classe_nome"] == "Procedimento Comum Cível"
    mock.assert_awaited_once_with("00012345620238260100", "TJSP")


def test_consultar_processo_numero_invalido(cliente: TestClient) -> None:
    resposta = cliente.get("/api/processos/123")
    assert resposta.status_code == 422
    assert resposta.json()["codigo"] == "dados_invalidos"


def test_consultar_processo_nao_encontrado(cliente: TestClient) -> None:
    erro = JuridicoNotFoundError("00012345620238260100", "TJSP")
    with patch(PROVIDER_PROCESSO, new_callable=AsyncMock, side_effect=erro):
        resposta = cliente.get(f"/api/processos/{NUMERO_VALIDO}")
    assert resposta.status_code == 404
    assert "não encontrado" in resposta.json()["erro"]


def test_consultar_processo_em_sigilo(cliente: TestClient) -> None:
    erro = JuridicoSigiloError("00012345620238260100", 1)
    with patch(PROVIDER_PROCESSO, new_callable=AsyncMock, side_effect=erro):
        resposta = cliente.get(f"/api/processos/{NUMERO_VALIDO}")
    assert resposta.status_code == 403
    assert resposta.json()["codigo"] == "segredo_de_justica"


def test_consultar_processo_sem_rede(cliente: TestClient) -> None:
    erro = httpx.ConnectError("sem rede")
    with patch(PROVIDER_PROCESSO, new_callable=AsyncMock, side_effect=erro):
        resposta = cliente.get(f"/api/processos/{NUMERO_VALIDO}")
    assert resposta.status_code == 502
    assert resposta.json()["codigo"] == "fonte_indisponivel"


# ---------------------------------------------------------------------------
# Prazos
# ---------------------------------------------------------------------------


def test_opcoes_de_prazo(cliente: TestClient) -> None:
    dados = cliente.get("/api/prazos/opcoes").json()
    nomes = {t["nome"] for t in dados["tipos_ato"]}
    assert "Embargos de declaração" in nomes
    assert "SP" in dados["ufs"]
    assert dados["prazo_padrao_dias"] == 15


def test_calcular_prazo_sem_processo(cliente: TestClient) -> None:
    dados = cliente.post("/api/prazos", json={"data_intimacao": "2026-12-11", "uf": "sp"}).json()
    assert dados["termo_inicial_iso"] == "2026-12-14"
    assert dados["data_final_iso"] == "2027-02-03"
    assert dados["dias_recesso_forense"] == 23
    assert dados["uf_considerada"] == "SP"
    assert dados["tipo_ato_nome"] == "Prazo padrão (15 dias úteis)"
    assert dados["situacao"] in {"em_aberto", "vence_hoje", "vencido"}


def test_calcular_prazo_embargos(cliente: TestClient) -> None:
    dados = cliente.post(
        "/api/prazos",
        json={"data_intimacao": "2026-03-02", "tipo_ato": "Embargos de Declaracao"},
    ).json()
    assert dados["dias_uteis_prazo"] == 5
    assert dados["tipo_ato_nome"] == "Embargos de declaração"
    assert dados["uf_considerada"] is None


def test_calcular_prazo_sem_data_nem_processo(cliente: TestClient) -> None:
    resposta = cliente.post("/api/prazos", json={})
    assert resposta.status_code == 422
    assert "data da intimação" in resposta.json()["erro"]


def test_calcular_prazo_uf_invalida(cliente: TestClient) -> None:
    resposta = cliente.post("/api/prazos", json={"data_intimacao": "2026-03-02", "uf": "XX"})
    assert resposta.status_code == 422


def test_calcular_prazo_pela_ultima_movimentacao(cliente: TestClient) -> None:
    with patch(PROVIDER_PRAZO, new_callable=AsyncMock, return_value=_processo()):
        dados = cliente.post("/api/prazos", json={"numero_processo": NUMERO_VALIDO}).json()
    assert dados["fonte_data_intimacao"] == "ultima movimentacao DataJud"
    assert dados["data_intimacao_iso"] == "2026-12-11"
    assert dados["data_final_iso"] == "2027-02-03"


def test_rota_de_api_inexistente(cliente: TestClient) -> None:
    assert cliente.get("/api/nao-existe").status_code == 404
