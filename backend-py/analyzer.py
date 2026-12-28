import uuid
import cv2
import numpy as np


def variance(a):
    return float(cv2.Laplacian(a, cv2.CV_64F).var())


def motion(g):
    n = min(g.shape)
    y, x = (g.shape[0] - n) // 2, (g.shape[1] - n) // 2
    f = g[y:y + n, x:x + n].astype(np.float32)
    f *= cv2.createHanningWindow((n, n), cv2.CV_32F)
    spec = np.log1p(np.abs(np.fft.fft2(f)))
    cep = np.fft.ifft2(spec).real
    r_max = min(60, n // 2 - 1)
    dy, dx = np.mgrid[0:r_max + 1, -r_max:r_max + 1]
    r = np.hypot(dx, dy)
    keep = (r >= 5) & (r <= r_max) & ~((dy == 0) & (dx < 0))
    dx, dy = dx[keep], dy[keep]
    v = cep[dy, dx % n]
    i = int(v.argmin())
    z = (v.mean() - v[i]) / max(v.std(), 1e-6)
    angle = (180 - np.degrees(np.arctan2(dy[i], dx[i]))) % 180
    conf = float(np.clip((z - 5) / 25, 0, 1))
    return float(angle), float(np.hypot(dx[i], dy[i])), conf


def analyze(data: bytes):
    full = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_GRAYSCALE)
    if full is None or min(full.shape) < 128:
        raise ValueError("Image is unreadable or smaller than 128px")
    scale = min(1.0, 1024 / max(full.shape))
    g = cv2.resize(full, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    sharp = variance(g)
    blurred = sharp < 100
    angle, length, conf = motion(g) if blurred else (0, 0, 0)
    h, w = g.shape
    heat = [max(0.0, 1 - variance(g[r * h // 6:(r + 1) * h // 6,
                                    c * w // 8:(c + 1) * w // 8]) / 500)
            for r in range(6) for c in range(8)]
    return {
        "id": str(uuid.uuid4()),
        "status": "blurred" if blurred else "sharp",
        "score": round(100 * max(0.0, 1 - sharp / 500)),
        "angle": round(angle), "lengthPx": round(length / scale),
        "confidence": conf, "blurType": "linear",
        "heatmap": {"cols": 8, "rows": 6, "values": heat},
        "vectors": [], "restoredUrl": None,
        "verdict": "This photo looks blurred." if blurred else "This photo looks sharp.",
        "isDemo": True,
    }
