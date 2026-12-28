import cv2
import numpy as np


def add_blur(data: bytes, angle: float, length: int) -> bytes:
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Image is unreadable")
    k = length | 1
    c = k // 2
    dx = np.cos(np.radians(angle)) * (length - 1) / 2
    dy = -np.sin(np.radians(angle)) * (length - 1) / 2
    kernel = np.zeros((k, k), np.float32)
    cv2.line(kernel, (round(c - dx), round(c - dy)),
             (round(c + dx), round(c + dy)), 1.0, 1)
    out = cv2.filter2D(img, -1, kernel / kernel.sum())
    return cv2.imencode(".png", out)[1].tobytes()
