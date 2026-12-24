"""Utilidades para busquedas de texto libre."""

CARACTER_ESCAPE = "\\"


def patron_contiene(texto: str) -> str:
    """Patron LIKE que busca `texto` literal, escapando los comodines.

    Se usa junto con `escape=CARACTER_ESCAPE`. Sin esto, buscar "_" o "%"
    devolveria todas las filas.
    """
    literal = texto.strip()
    for especial in (CARACTER_ESCAPE, "%", "_"):
        literal = literal.replace(especial, CARACTER_ESCAPE + especial)
    return f"%{literal}%"
