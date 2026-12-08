"""Processo de exemplo, totalmente fictício, para demonstrar a interface web.

Os dados abaixo não correspondem a nenhum processo real: nomes, número e
andamentos foram inventados. A interface sempre exibe o aviso de exemplo
quando estes dados são usados.
"""

from __future__ import annotations

from typing import Any

NUMERO_EXEMPLO = "1000001-85.2025.8.26.0100"


def processo_exemplo() -> dict[str, Any]:
    """Retorna um processo fictício no mesmo formato da consulta real."""
    movimentacoes = [
        ("2026-11-24T14:32:00", 11010, "Conclusos para despacho"),
        ("2026-11-18T10:05:00", 85, "Petição juntada"),
        ("2026-10-30T16:47:00", 92, "Publicado no DJe"),
        ("2026-10-29T09:12:00", 11009, "Despacho proferido"),
        ("2026-10-14T13:20:00", 970, "Audiência de conciliação realizada"),
        ("2026-09-02T11:40:00", 123, "Remetidos os autos para o CEJUSC"),
        ("2026-08-21T15:03:00", 60, "Expedição de mandado de citação"),
        ("2026-08-19T17:26:00", 11383, "Recebida a petição inicial"),
        ("2026-08-18T09:58:00", 26, "Distribuído por sorteio"),
    ]
    return {
        "processo": {
            "numero_processo": "10000018520258260100",
            "tribunal": "TJSP",
            "grau": "G1",
            "data_ajuizamento": "2026-08-18T09:58:00",
            "data_ultima_atualizacao": "2026-11-24T14:32:00",
            "nivel_sigilo": 0,
            "classe_codigo": 7,
            "classe_nome": "Procedimento Comum Cível",
            "assuntos": [
                {"codigo": 7779, "nome": "Indenização por Dano Moral", "principal": True},
                {"codigo": 7780, "nome": "Indenização por Dano Material", "principal": False},
            ],
            "orgao_julgador": {
                "codigo": 1234,
                "nome": "12ª Vara Cível do Foro Central (exemplo)",
                "codigo_municipio_ibge": 3550308,
            },
            "partes": [],
            "movimentacoes": [
                {"codigo": codigo, "nome": nome, "data_hora": data, "complementos": []}
                for data, codigo, nome in movimentacoes
            ],
            "formato": "Eletrônico",
            "sistema": "eSAJ",
        },
        "exemplo": True,
        "aviso": (
            "Processo fictício, criado apenas para demonstrar a interface. "
            "Nenhum dado corresponde a um processo real."
        ),
        "fonte": "Dados de demonstração do Tramita",
        "nota_defasagem": "",
    }


__all__ = ["NUMERO_EXEMPLO", "processo_exemplo"]
