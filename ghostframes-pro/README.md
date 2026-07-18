# GhostFrames Pro

Aplikasi web untuk membuat efek ghost frames pada gambar dengan dukungan export PNG dan GIF animasi.

## Fitur

- **Upload Gambar**: Upload gambar dari lokal
- **Canvas Interaktif**: Drag & resize frame dengan mudah menggunakan Konva.js
- **Multiple Frames**: Tambahkan banyak frame dengan posisi, ukuran, warna, dan opacity berbeda
- **Export PNG**: Download hasil komposisi sebagai PNG
- **Export GIF**: Buat animasi ghosting effect dengan backend Python
- **Properties Panel**: Edit properti frame yang dipilih secara real-time

## Tech Stack

### Frontend
- React 18 + TypeScript
- Vite (build tool)
- React-Konva (canvas manipulation)
- Axios (HTTP client)

### Backend
- FastAPI (Python)
- Pillow (image processing)
- ImageIO (GIF encoding)

## Cara Menjalankan

### Prerequisites
- Node.js 18+ 
- Python 3.9+

### Install Dependencies

**Frontend:**
```bash
cd frontend
npm install
```

**Backend:**
```bash
cd backend
pip install -r requirements.txt
```

### Run Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
python main.py
# atau
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend akan berjalan di `http://localhost:8000`

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Frontend akan berjalan di `http://localhost:3000`

## API Endpoints

- `POST /api/export/png` - Export composition sebagai PNG
- `POST /api/export/gif` - Export composition sebagai GIF animasi
- `GET /api/health` - Health check endpoint

## Struktur Proyek

```
ghostframes-pro/
├── frontend/
│   ├── src/
│   │   ├── App.tsx          # Main component
│   │   ├── main.tsx         # Entry point
│   │   └── index.css        # Styles
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── backend/
│   ├── main.py              # FastAPI application
│   └── requirements.txt     # Python dependencies
└── README.md
```

## Cara Penggunaan

1. Klik "Upload Image" untuk memilih gambar
2. Klik "Add Frame" untuk menambahkan frame baru
3. Drag frame untuk memindahkan posisi
4. Gunakan handle di sudut frame untuk resize
5. Edit properti frame di panel kanan (posisi, ukuran, warna, opacity, corner radius)
6. Klik "Export PNG" untuk download hasil statis
7. Klik "Export GIF" untuk membuat animasi ghosting

## Fitur Lanjutan (Roadmap)

- [ ] Save/load presets (JSON)
- [ ] User accounts & storage
- [ ] Multiple shape types (ellipse, polygon)
- [ ] Snapping & alignment guides
- [ ] Export SVG & MP4
- [ ] Redis queue untuk background processing
- [ ] Docker containerization
- [ ] Deployment ke cloud

## License

MIT
