# Cómo escribir nombres y siglas para que las voces sintéticas los digan bien.
import re

PRONUNCIA = {
    r"\bGTA\b": "ge te a", r"\bGTV\b": "ge te ve", r"\bGT\b": "ge te", r"\bGTAm\b": "ge te a eme",
    r"\bGiulia\b": "Yulia", r"\bGiulietta\b": "Yulieta", r"\bGiorgetto\b": "Yoryeto", r"\bGiugiaro\b": "Yuyaro",
    r"\bAlleggerita\b": "Aleyerita", r"\bChiti\b": "Kiti", r"\bscalino\b": "escalino", r"\bcoupé\b": "cupé", r"\bMilano\b": "Milano", r"\bAutodelta\b": "Auto delta",
    r"\bTrans-Am\b": "Trans Am", r"\bSprint\b": "Esprint", r"\bZagato\b": "Tsagato", r"\bQuadrifoglio\b": "Cuadrifolio",
    r"\bBreadvan\b": "Bred van", r"\bUhlenhaut\b": "Ulenhaut", r"\bPorsche\b": "Porshe",
}


def preparar(texto, extra):
    for patron, dice in {**PRONUNCIA, **extra}.items():
        texto = re.sub(patron, dice, texto)
    return texto


