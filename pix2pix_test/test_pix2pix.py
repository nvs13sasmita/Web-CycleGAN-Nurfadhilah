import os
import torch
import numpy as np
from PIL import Image

from model import Generator

# ============================
# CONFIG
# ============================

INPUT_FOLDER = "input"
OUTPUT_FOLDER = "output"
MODEL_PATH = "latest_net_G.pth"

IMG_SIZE = 512

device = torch.device("cpu")

# ============================
# LOAD MODEL
# ============================

print("Loading model...")

model = Generator()
model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
model.eval()

print("Model loaded.")

# ============================
# CREATE OUTPUT FOLDER
# ============================

os.makedirs(OUTPUT_FOLDER, exist_ok=True)

# ============================
# PROCESS ALL IMAGES
# ============================

valid_ext = (".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff")

files = [f for f in os.listdir(INPUT_FOLDER) if f.lower().endswith(valid_ext)]

print(f"Found {len(files)} image(s).")

for file in files:

    print(f"Processing {file}")

    image = Image.open(os.path.join(INPUT_FOLDER, file)).convert("RGB")

    image = image.resize((IMG_SIZE, IMG_SIZE))

    image = np.array(image).astype(np.float32) / 255.0

    image = torch.from_numpy(image).permute(2, 0, 1)

    image = (image - 0.5) / 0.5

    image = image.unsqueeze(0)

    with torch.no_grad():
        output = model(image)

    output = output.squeeze(0)

    output = (output * 0.5 + 0.5) * 255

    output = output.permute(1, 2, 0).numpy()

    output = np.clip(output, 0, 255).astype(np.uint8)

    output_image = Image.fromarray(output)

    save_path = os.path.join(OUTPUT_FOLDER, file)

    output_image.save(save_path)

    print("Saved:", save_path)

print("===================================")
print("DONE")
print("===================================")