"""Nomes por extenso e agrupamento dos tribunais, para exibição na interface web."""

from __future__ import annotations

from mcp_juridico_brasil.datajud.tribunais import TRIBUNAIS

_ESTADOS: dict[str, str] = {
    "AC": "do Acre",
    "AL": "de Alagoas",
    "AM": "do Amazonas",
    "AP": "do Amapá",
    "BA": "da Bahia",
    "CE": "do Ceará",
    "DF": "do Distrito Federal",
    "DFT": "do Distrito Federal e dos Territórios",
    "ES": "do Espírito Santo",
    "GO": "de Goiás",
    "MA": "do Maranhão",
    "MG": "de Minas Gerais",
    "MS": "de Mato Grosso do Sul",
    "MT": "de Mato Grosso",
    "PA": "do Pará",
    "PB": "da Paraíba",
    "PE": "de Pernambuco",
    "PI": "do Piauí",
    "PR": "do Paraná",
    "RJ": "do Rio de Janeiro",
    "RN": "do Rio Grande do Norte",
    "RO": "de Rondônia",
    "RR": "de Roraima",
    "RS": "do Rio Grande do Sul",
    "SC": "de Santa Catarina",
    "SE": "de Sergipe",
    "SP": "de São Paulo",
    "TO": "do Tocantins",
}

_SUPERIORES: dict[str, str] = {
    "STF": "Supremo Tribunal Federal",
    "STJ": "Superior Tribunal de Justiça",
    "TST": "Tribunal Superior do Trabalho",
    "TSE": "Tribunal Superior Eleitoral",
    "STM": "Superior Tribunal Militar",
}

GRUPOS: list[tuple[str, str]] = [
    ("superiores", "Tribunais Superiores"),
    ("federal", "Justiça Federal"),
    ("estadual", "Justiça Estadual"),
    ("trabalho", "Justiça do Trabalho"),
    ("eleitoral", "Justiça Eleitoral"),
    ("militar", "Justiça Militar Estadual"),
]


def _ordinal(numero: int) -> str:
    return f"{numero}ª"


def descrever_tribunal(sigla: str) -> tuple[str, str]:
    """Retorna (grupo, nome por extenso) para uma sigla cadastrada."""
    if sigla in _SUPERIORES:
        return "superiores", _SUPERIORES[sigla]
    if sigla.startswith("TRF"):
        return "federal", f"Tribunal Regional Federal da {_ordinal(int(sigla[3:]))} Região"
    if sigla.startswith("TRT"):
        return "trabalho", f"Tribunal Regional do Trabalho da {_ordinal(int(sigla[3:]))} Região"
    if sigla.startswith("TJM") and sigla[3:] in _ESTADOS and len(sigla) == 5:
        return "militar", f"Tribunal de Justiça Militar {_ESTADOS[sigla[3:]]}"
    if sigla.startswith("TRE"):
        return "eleitoral", f"Tribunal Regional Eleitoral {_ESTADOS.get(sigla[3:], sigla[3:])}"
    if sigla.startswith("TJ"):
        return "estadual", f"Tribunal de Justiça {_ESTADOS.get(sigla[2:], sigla[2:])}"
    return "outros", sigla


def _chave_ordenacao(sigla: str) -> tuple[str, int]:
    """Ordena TRT2 antes de TRT10 e mantém a ordem alfabética nos demais."""
    prefixo = sigla.rstrip("0123456789")
    sufixo = sigla[len(prefixo) :]
    return prefixo, int(sufixo) if sufixo else 0


def tribunais_agrupados() -> list[dict[str, object]]:
    """Lista os tribunais cadastrados agrupados por ramo da Justiça."""
    por_grupo: dict[str, list[dict[str, str]]] = {chave: [] for chave, _ in GRUPOS}
    for sigla in sorted(TRIBUNAIS, key=_chave_ordenacao):
        grupo, nome = descrever_tribunal(sigla)
        por_grupo.setdefault(grupo, []).append({"sigla": sigla, "nome": nome})

    return [
        {"chave": chave, "nome": nome, "tribunais": por_grupo[chave]}
        for chave, nome in GRUPOS
        if por_grupo.get(chave)
    ]


__all__ = ["GRUPOS", "descrever_tribunal", "tribunais_agrupados"]
