#!/usr/bin/env python3
from PIL import Image, ImageDraw, ImageFont
import os

# Create 128x128 image with transparent background
img = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# Background circle (light blue)
draw.ellipse([4, 4, 124, 124], fill=(0, 102, 204, 25))

# Main circle (blue outline)
draw.ellipse([14, 14, 114, 114], outline=(0, 102, 204, 255), width=4)

# Inner circles (ripple effect)
draw.ellipse([29, 29, 99, 99], outline=(139, 92, 246, 180), width=3)
draw.ellipse([44, 44, 84, 84], outline=(16, 185, 129, 128), width=2)

# Center text (code brackets)
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 36)
except:
    font = ImageFont.load_default()

text = "</>"
# Get text size
bbox = draw.textbbox((0, 0), text, font=font)
text_width = bbox[2] - bbox[0]
text_height = bbox[3] - bbox[1]

# Center the text
x = (128 - text_width) // 2
y = (128 - text_height) // 2 - 5

draw.text((x, y), text, fill=(0, 102, 204, 255), font=font)

# Connection lines
draw.line([(64, 14), (64, 30)], fill=(0, 102, 204, 128), width=2)
draw.line([(64, 98), (64, 114)], fill=(0, 102, 204, 128), width=2)
draw.line([(14, 64), (30, 64)], fill=(139, 92, 246, 128), width=2)
draw.line([(98, 64), (114, 64)], fill=(16, 185, 129, 128), width=2)

# Save
output_path = os.path.join(os.path.dirname(__file__), 'icon.png')
img.save(output_path, 'PNG')
print(f"Logo created: {output_path}")
