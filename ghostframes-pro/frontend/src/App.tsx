import { useState, useRef, useCallback } from 'react';
import { Stage, Layer, Image as KonvaImage, Rect, Transformer } from 'react-konva';
import useImage from 'use-image';
import axios from 'axios';

interface Frame {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  color: string;
  opacity: number;
}

const URLImage = ({ image, ...props }: any) => {
  const [img] = useImage(image);
  return <Image image={img} {...props} />;
};

function App() {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const stageRef = useRef<any>(null);
  const transformerRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setImage(img);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const addFrame = () => {
    const newFrame: Frame = {
      id: `frame-${Date.now()}`,
      x: 100 + frames.length * 20,
      y: 100 + frames.length * 20,
      width: 200,
      height: 150,
      radius: 0,
      color: '#667eea',
      opacity: 0.5,
    };
    setFrames([...frames, newFrame]);
    setSelectedId(newFrame.id);
  };

  const updateFrame = (id: string, updates: Partial<Frame>) => {
    setFrames(frames.map(f => f.id === id ? { ...f, ...updates } : f));
  };

  const deleteFrame = (id: string) => {
    setFrames(frames.filter(f => f.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
    }
  };

  const exportPNG = async () => {
    if (!stageRef.current || !image) return;
    
    setLoading(true);
    try {
      const uri = stageRef.current.toDataURL({ mimeType: 'image/png' });
      const link = document.createElement('a');
      link.download = 'ghostframes-export.png';
      link.href = uri;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setLoading(false);
    }
  };

  const exportGIF = async () => {
    if (!image || frames.length === 0) return;
    
    setLoading(true);
    try {
      const canvas = stageRef.current;
      const imageData = canvas.toDataURL({ mimeType: 'image/png' });
      
      const response = await axios.post('/api/export/gif', {
        image_data: imageData,
        frames: frames.map(f => ({
          x: f.x,
          y: f.y,
          width: f.width,
          height: f.height,
          radius: f.radius,
          color: f.color,
          opacity: f.opacity,
        })),
      }, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'ghostframes-animation.gif');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectFrame = (id: string) => {
    setSelectedId(id);
  };

  const selectedFrame = frames.find(f => f.id === selectedId);

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-left">
          <h1 style={{ fontSize: '18px', fontWeight: '600' }}>GhostFrames Pro</h1>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="file-input-hidden"
          />
          <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
            📁 Upload Image
          </button>
          <button className="btn btn-secondary" onClick={addFrame}>
            ➕ Add Frame
          </button>
        </div>
        <div className="toolbar-right">
          <button 
            className="btn btn-secondary" 
            onClick={exportPNG}
            disabled={!image}
          >
            📷 Export PNG
          </button>
          <button 
            className="btn btn-primary" 
            onClick={exportGIF}
            disabled={!image || frames.length === 0}
          >
            🎬 Export GIF
          </button>
        </div>
      </div>

      <div className="canvas-container">
        {image ? (
          <Stage
            ref={stageRef}
            width={Math.min(window.innerWidth - 300, image.width)}
            height={Math.min(window.innerHeight - 80, image.height)}
            scaleX={(Math.min(window.innerWidth - 300, image.width)) / image.width}
            scaleY={(Math.min(window.innerHeight - 80, image.height)) / image.height}
          >
            <Layer>
              <URLImage image={image.src} x={0} y={0} width={image.width} height={image.height} />
              {frames.map((frame) => (
                <Rect
                  key={frame.id}
                  id={frame.id}
                  x={frame.x}
                  y={frame.y}
                  width={frame.width}
                  height={frame.height}
                  cornerRadius={frame.radius}
                  fill={frame.color}
                  opacity={frame.opacity}
                  draggable
                  onClick={() => handleSelectFrame(frame.id)}
                  onTap={() => handleSelectFrame(frame.id)}
                  onDragEnd={(e) => {
                    updateFrame(frame.id, {
                      x: e.target.x(),
                      y: e.target.y(),
                    });
                  }}
                  onTransformEnd={(e) => {
                    const node = e.target;
                    updateFrame(frame.id, {
                      x: node.x(),
                      y: node.y(),
                      width: node.width() * node.scaleX(),
                      height: node.height() * node.scaleY(),
                    });
                    node.scaleX(1);
                    node.scaleY(1);
                  }}
                />
              ))}
              {selectedId && (
                <Transformer
                  ref={transformerRef}
                  boundBoxFunc={(oldBox, newBox) => {
                    if (newBox.width < 5 || newBox.height < 5) {
                      return oldBox;
                    }
                    return newBox;
                  }}
                />
              )}
            </Layer>
          </Stage>
        ) : (
          <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)' }}>
            <p style={{ fontSize: '24px', marginBottom: '20px' }}>👻 GhostFrames Pro</p>
            <p>Upload an image to get started</p>
            <button 
              className="btn btn-primary" 
              style={{ marginTop: '20px' }}
              onClick={() => fileInputRef.current?.click()}
            >
              📁 Choose Image
            </button>
          </div>
        )}
      </div>

      {selectedFrame && (
        <div className="properties-panel">
          <h3 style={{ marginBottom: '20px', fontSize: '16px' }}>Frame Properties</h3>
          
          <div className="property-group">
            <label>Position X</label>
            <input
              type="number"
              value={Math.round(selectedFrame.x)}
              onChange={(e) => updateFrame(selectedFrame.id, { x: Number(e.target.value) })}
            />
          </div>

          <div className="property-group">
            <label>Position Y</label>
            <input
              type="number"
              value={Math.round(selectedFrame.y)}
              onChange={(e) => updateFrame(selectedFrame.id, { y: Number(e.target.value) })}
            />
          </div>

          <div className="property-group">
            <label>Width</label>
            <input
              type="number"
              value={Math.round(selectedFrame.width)}
              onChange={(e) => updateFrame(selectedFrame.id, { width: Number(e.target.value) })}
            />
          </div>

          <div className="property-group">
            <label>Height</label>
            <input
              type="number"
              value={Math.round(selectedFrame.height)}
              onChange={(e) => updateFrame(selectedFrame.id, { height: Number(e.target.value) })}
            />
          </div>

          <div className="property-group">
            <label>Corner Radius</label>
            <input
              type="range"
              min="0"
              max="100"
              value={selectedFrame.radius}
              onChange={(e) => updateFrame(selectedFrame.id, { radius: Number(e.target.value) })}
            />
          </div>

          <div className="property-group">
            <label>Color</label>
            <input
              type="color"
              value={selectedFrame.color}
              onChange={(e) => updateFrame(selectedFrame.id, { color: e.target.value })}
            />
          </div>

          <div className="property-group">
            <label>Opacity: {Math.round(selectedFrame.opacity * 100)}%</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={selectedFrame.opacity}
              onChange={(e) => updateFrame(selectedFrame.id, { opacity: Number(e.target.value) })}
            />
          </div>

          <button 
            className="btn btn-danger" 
            style={{ width: '100%', marginTop: '20px' }}
            onClick={() => deleteFrame(selectedFrame.id)}
          >
            🗑️ Delete Frame
          </button>

          <div className="frames-list">
            <h4 style={{ marginBottom: '10px', fontSize: '14px', color: 'rgba(255,255,255,0.6)' }}>All Frames</h4>
            {frames.map((frame) => (
              <div
                key={frame.id}
                className={`frame-item ${selectedId === frame.id ? 'selected' : ''}`}
                onClick={() => handleSelectFrame(frame.id)}
              >
                <span className="frame-item-name">Frame {frames.indexOf(frame) + 1}</span>
                <button 
                  className="frame-item-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteFrame(frame.id);
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="loading-overlay">
          <div className="spinner"></div>
          <p>Processing...</p>
        </div>
      )}
    </>
  );
}

export default App;
