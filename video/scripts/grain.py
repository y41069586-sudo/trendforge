"""film grain as a small tile: python3 scripts/grain.py <out.png>"""
import sys
import numpy as np
from PIL import Image
Image.fromarray(np.random.default_rng(1).normal(128, 60, (512, 512)).clip(0, 255).astype(np.uint8)).save(sys.argv[1])
