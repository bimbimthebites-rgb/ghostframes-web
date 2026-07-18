from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, HttpUrl
from typing import List, Optional
import base64
import io
import json
from PIL import Image, ImageDraw, ImageFilter
import imageio
import numpy as np

app = FastAPI(title="GhostFrames Pro API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Frame(BaseModel):
    x: float
    y: float
    width: float
    height: float
    radius: float = 0
    color: str = "#667eea"
    opacity: float = 0.5


class ExportRequest(BaseModel):
    image_data: str
    frames: List[Frame]


def hex_to_rgba(hex_color: str, alpha: int = 255) -> tuple:
    """Convert hex color to RGBA tuple"""
    hex_color = hex_color.lstrip('#')
    r = int(hex_color[0:2], 16)
    g = int(hex_color[2:4], 16)
    b = int(hex_color[4:6], 16)
    return (r, g, b, alpha)


def create_frame_overlay(image: Image.Image, frame: Frame, scale_factor: float = 1.0) -> Image.Image:
    """Create a single frame overlay on the image"""
    overlay = image.copy()
    draw = ImageDraw.Draw(overlay)
    
    x = int(frame.x * scale_factor)
    y = int(frame.y * scale_factor)
    w = int(frame.width * scale_factor)
    h = int(frame.height * scale_factor)
    
    alpha = int(frame.opacity * 255)
    color = hex_to_rgba(frame.color, alpha)
    
    if frame.radius > 0:
        # Draw rounded rectangle
        radius = int(frame.radius * scale_factor)
        draw.rounded_rectangle([x, y, x + w, y + h], radius=radius, fill=color)
    else:
        # Draw regular rectangle
        draw.rectangle([x, y, x + w, y + h], fill=color)
    
    return overlay


def create_ghost_animation(base_image: Image.Image, frames: List[Frame], num_frames: int = 8) -> io.BytesIO:
    """Create an animated GIF with ghosting effect"""
    output = io.BytesIO()
    
    # Calculate scale factor based on image size
    max_size = 800
    if max(base_image.size) > max_size:
        scale_factor = max_size / max(base_image.size)
    else:
        scale_factor = 1.0
    
    # Resize image if needed
    if scale_factor < 1.0:
        base_image = base_image.resize(
            (int(base_image.width * scale_factor), int(base_image.height * scale_factor)),
            Image.LANCZOS
        )
    
    animation_frames = []
    
    # Create first frame (base image only)
    animation_frames.append(base_image.copy())
    
    # Create intermediate frames with increasing number of frames visible
    for i in range(1, num_frames):
        composite = base_image.copy()
        ratio = i / num_frames
        
        # Add frames progressively
        for j, frame in enumerate(frames):
            if j < int(len(frames) * ratio) + 1:
                frame_overlay = create_frame_overlay(composite, frame, scale_factor)
                composite = Image.alpha_composite(composite.convert('RGBA'), frame_overlay.convert('RGBA'))
        
        animation_frames.append(composite)
    
    # Create final frame with all frames
    final_composite = base_image.copy()
    for frame in frames:
        frame_overlay = create_frame_overlay(final_composite, frame, scale_factor)
        final_composite = Image.alpha_composite(final_composite.convert('RGBA'), frame_overlay.convert('RGBA'))
    
    animation_frames.append(final_composite)
    
    # Save as GIF
    animation_frames[0].save(
        output,
        format='GIF',
        save_all=True,
        append_images=animation_frames[1:],
        duration=200,
        loop=0,
        optimize=True
    )
    
    output.seek(0)
    return output


@app.post("/api/export/png")
async def export_png(request: ExportRequest):
    """Export composition as PNG"""
    try:
        # Decode base64 image
        image_data = request.image_data.split(',')[1] if ',' in request.image_data else request.image_data
        image_bytes = base64.b64decode(image_data)
        base_image = Image.open(io.BytesIO(image_bytes)).convert('RGBA')
        
        # Calculate scale factor
        max_size = 800
        if max(base_image.size) > max_size:
            scale_factor = max_size / max(base_image.size)
        else:
            scale_factor = 1.0
        
        # Resize if needed
        if scale_factor < 1.0:
            base_image = base_image.resize(
                (int(base_image.width * scale_factor), int(base_image.height * scale_factor)),
                Image.LANCZOS
            )
        
        # Apply all frames
        composite = base_image.copy()
        for frame in request.frames:
            frame_overlay = create_frame_overlay(composite, frame, scale_factor)
            composite = Image.alpha_composite(composite.convert('RGBA'), frame_overlay.convert('RGBA'))
        
        # Save as PNG
        output = io.BytesIO()
        composite.save(output, format='PNG')
        output.seek(0)
        
        return StreamingResponse(
            output,
            media_type="image/png",
            headers={"Content-Disposition": "attachment; filename=ghostframes-export.png"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")


@app.post("/api/export/gif")
async def export_gif(request: ExportRequest):
    """Export composition as animated GIF with ghosting effect"""
    try:
        # Decode base64 image
        image_data = request.image_data.split(',')[1] if ',' in request.image_data else request.image_data
        image_bytes = base64.b64decode(image_data)
        base_image = Image.open(io.BytesIO(image_bytes)).convert('RGBA')
        
        # Create animation
        output = create_ghost_animation(base_image, request.frames)
        
        return StreamingResponse(
            output,
            media_type="image/gif",
            headers={"Content-Disposition": "attachment; filename=ghostframes-animation.gif"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "ghostframes-pro-api"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
