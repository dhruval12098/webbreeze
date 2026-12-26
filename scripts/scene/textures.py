# Draws the repeating surfaces of the houseboat scene: colour (+ .webp) and bumps (normal map).
#   python scripts/scene/textures.py <output folder>
import sys, os
import numpy as np
from PIL import Image

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def noise(h, w, slope=1.6, stretch=(1, 1)):
    """Seamless cloud-like noise, 0 to 1. stretch > 1 makes it longer in that direction (rows, columns)."""
    fy = np.fft.fftfreq(h)[:, None] * h * stretch[0]
    fx = np.fft.rfftfreq(w)[None, :] * w * stretch[1]
    f = np.sqrt(fy ** 2 + fx ** 2)
    f[0, 0] = 1
    spectrum = np.fft.rfft2(rng.standard_normal((h, w))) / f ** slope
    spectrum[0, 0] = 0
    n = np.fft.irfft2(spectrum, s=(h, w))
    return np.clip((n - n.mean()) / (n.std() * 5) + 0.5, 0, 1)


def mix(a, b, t):
    return np.asarray(a) * (1 - t[..., None]) + np.asarray(b) * t[..., None]


def save(name, colour, height, strength, rough=None, quality=82):
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    n = np.dstack([-dx, dy, np.ones_like(dx)])
    n = n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5
    Image.fromarray((np.clip(colour, 0, 1) * 255).astype('uint8')).save(f'{OUT}/{name}.webp', quality=quality, method=6)
    Image.fromarray((n * 255).astype('uint8')).save(f'{OUT}/{name}-bumps.webp', quality=quality, method=6)


def weave(size=1024, strips=32):
    """Split-bamboo matting, twill weave, one metre across."""
    y, x = np.mgrid[0:size, 0:size] / size * strips
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - i, y - j
    over = ((i + j) % 4) < 2
    across = np.where(over, fx, fy)
    along_phase = np.where(over, (y + i) % 4, (x + j + 2) % 4) / 4
    edge = np.clip(np.minimum(across, 1 - across) / 0.13, 0, 1)
    round_ = np.sqrt(np.clip(1 - (2 * across - 1) ** 2, 0, 1))
    lift = np.sin(np.clip(along_phase * 2, 0, 1) * np.pi) ** 0.6
    tone_v, tone_h = rng.uniform(0, 1, strips), rng.uniform(0, 1, strips)
    tone = np.where(over, tone_v[i % strips], tone_h[j % strips])
    fibre = np.where(over, noise(size, size, 1.0, (14, 1)), noise(size, size, 1.0, (1, 14)))
    stain = noise(size, size, 1.9)
    height = 0.45 * round_ + 0.45 * lift + 0.12 * fibre
    colour = mix([0.47, 0.31, 0.15], [0.80, 0.62, 0.36], np.clip(0.55 * tone + 0.75 * fibre - 0.12, 0, 1))
    colour = mix(colour, [0.36, 0.29, 0.21], np.clip((stain - 0.5) * 2.6, 0, 0.65))
    colour = colour * (0.34 + 0.66 * edge * (0.45 + 0.55 * lift))[..., None]
    save('weave', colour, height, 5.0)


def planks(name, dark, light, count, stitched, size=1024, gap=0.03, worn=0.0):
    """Boards along the width of the picture. `stitched`: seams closed with coir rope, as on a kettuvallam."""
    y, x = np.mgrid[0:size, 0:size] / size
    row = np.floor(y * count).astype(int)
    fy = y * count - row
    grain = noise(size, size, 1.15, (1, 22))
    rings = noise(size, size, 1.7, (1, 7))
    lines = 0.5 + 0.5 * np.sin((rings * 34 + row * 1.7) * 2)
    tone = rng.uniform(-0.18, 0.18, count)[row % count]
    joint = rng.uniform(0, 1, count)[row % count]
    end = np.abs(((x - joint + 0.5) % 1) - 0.5) < 0.0018
    seam = np.clip(np.minimum(fy, 1 - fy) / gap, 0, 1)
    seam = np.where(end, 0.15, seam)
    t = np.clip(0.5 * grain + 0.3 * lines + 0.18 + tone, 0, 1)
    colour = mix(dark, light, t) * (0.25 + 0.75 * seam)[..., None]
    height = 0.75 * seam + 0.22 * grain + 0.06 * lines
    scuff = np.clip((noise(size, size, 1.5, (1, 3)) - 0.56) * 4, 0, 1) * worn
    colour = mix(colour, [0.42, 0.37, 0.31], scuff)
    if stitched:
        n = count * 5
        d = np.minimum(fy, 1 - fy)
        fx = (x * n + 0.5 * (row % 2)) % 1 - 0.5
        slanted = np.abs(fx + (np.where(fy < 0.5, fy, fy - 1)) * 0.55)
        rope = np.clip(1 - slanted / 0.13, 0, 1) * (d < 0.17)
        roll = np.clip(1 - np.abs(d) / 0.045, 0, 1)
        rope = np.maximum(rope, roll * 0.85)
        twist = 0.6 + 0.4 * np.sin((x * 260 + y * 190) * 2 * np.pi)
        colour = mix(colour, np.array([0.33, 0.24, 0.14]), np.clip(rope * 1.5, 0, 0.85)) * (0.8 + 0.2 * twist * (rope > 0.1) + 0.2 * (rope <= 0.1))[..., None]
        height = height + 0.9 * np.sqrt(rope) * (0.8 + 0.2 * twist)
    save(name, colour, height, 7.0)


def bark(size=512):
    y, x = np.mgrid[0:size, 0:size] / size
    wobble = noise(size, size, 1.8) * 0.9
    ring = (y * 9 + wobble) % 1
    ridge = np.clip(ring / 0.12, 0, 1) * np.clip((1 - ring) / 0.7, 0, 1)
    grain = noise(size, size, 1.0, (9, 1))
    moss = np.clip((noise(size, size, 1.7) - 0.52) * 4, 0, 1)
    colour = mix([0.22, 0.19, 0.16], [0.55, 0.50, 0.43], np.clip(0.55 * ridge + 0.6 * grain - 0.05, 0, 1))
    colour = mix(colour, [0.27, 0.30, 0.17], moss * 0.55)
    save('bark', colour, 0.7 * ridge + 0.4 * grain, 4.0)


weave()
planks('hull', [0.035, 0.026, 0.020], [0.17, 0.115, 0.075], 5, True, worn=0.35)
planks('teak', [0.21, 0.095, 0.042], [0.56, 0.31, 0.15], 8, False, gap=0.02)
bark()
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(f'{OUT}/{f}') // 1024, 'KB')
