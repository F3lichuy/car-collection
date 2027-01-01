"""Pinta una panorámica como fondo de caricatura:  python modelos/pintar_fondos.py plaza liguria …   (escenarios/X.jpg → escenarios/caricatura/X.jpg)
Filtro de Kuwahara (manchas planas con orilla definida), colores más vivos y pocos tonos. Pide opencv-python-headless."""
import sys, os, cv2, numpy as np
A = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "escenarios"); os.makedirs(A + "/caricatura", exist_ok=True)
def kuwahara(x, r):
    f = x.astype(np.float32); g = cv2.cvtColor(x, cv2.COLOR_BGR2GRAY).astype(np.float32); k = (r + 1, r + 1); mejor = None
    for ax in (0, r):
        for ay in (0, r):
            m = cv2.boxFilter(g, -1, k, anchor=(ax, ay), borderType=cv2.BORDER_REFLECT); v = cv2.boxFilter(g * g, -1, k, anchor=(ax, ay), borderType=cv2.BORDER_REFLECT) - m * m
            c = cv2.boxFilter(f, -1, k, anchor=(ax, ay), borderType=cv2.BORDER_REFLECT)
            if mejor is None: mejor, sal = v, c
            else: q = v < mejor; sal[q] = c[q]; mejor = np.minimum(mejor, v)
    return np.clip(sal, 0, 255).astype(np.uint8)
for n in sys.argv[1:]:
    x = cv2.imread(f"{A}/{n}.jpg"); b = 64; x = cv2.copyMakeBorder(x, 0, 0, b, b, cv2.BORDER_WRAP)  # la vuelta completa cierra sin costura
    for r in (8, 6, 4): x = kuwahara(x, r)
    h = cv2.cvtColor(x, cv2.COLOR_BGR2HSV).astype(np.float32); v = h[..., 2] / 255; v = np.clip(v * 1.06 + 0.03, 0, 1); q = np.round(v * 11) / 11; h[..., 2] = 255 * (0.35 * v + 0.65 * q); h[..., 1] = np.clip(h[..., 1] * 1.3, 0, 235)
    x = cv2.medianBlur(cv2.cvtColor(np.clip(h, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR), 5); cv2.imwrite(f"{A}/caricatura/{n}.jpg", x[:, b:-b], [cv2.IMWRITE_JPEG_QUALITY, 92]); print(n, "listo")
