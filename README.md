<div align="center">
  <img src="frontend/public/logo.png" alt="NEXUS Logo" width="280" />
  <h1>NEXUS — AI-Powered Supply Chain Control Tower</h1>
  <p>
    <strong>Platform manajemen rantai pasok cerdas berbasis Multi-Agent AI</strong><br/>
    Visibilitas end-to-end, mitigasi insiden real-time, dan pengambilan keputusan berbasis data.
  </p>
  <p>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" />
    <img src="https://img.shields.io/badge/React_Router_v7-CA4245?logo=reactrouter&logoColor=white" />
    <img src="https://img.shields.io/badge/Express.js-000000?logo=express&logoColor=white" />
    <img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white" />
    <img src="https://img.shields.io/badge/Prisma_ORM-2D3748?logo=prisma&logoColor=white" />
    <img src="https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white" />
    <img src="https://img.shields.io/badge/OpenRouter_AI-6366F1?logo=openai&logoColor=white" />
  </p>
</div>

---

## 📑 Table of Contents

- [Deskripsi](#-deskripsi)
- [Fitur Utama](#-fitur-utama)

- [Arsitektur Multi-Agent AI](#-arsitektur-multi-agent-ai)
- [Agent Tools (Function Calling)](#-agent-tools-function-calling)
- [Halaman & Routing](#-halaman--routing)
- [Role & Akses (RBAC)](#-role--akses-rbac)
- [Tech Stack](#-tech-stack)
- [External API & Data Source](#-external-api--data-source)
- [Struktur Proyek](#-struktur-proyek)
- [Cara Menjalankan](#-cara-menjalankan)
- [Akun Demo (Seeded)](#-akun-demo-seeded)

---

## 📖 Deskripsi

**NEXUS** adalah platform **Supply Chain Control Tower** berbasis AI yang dirancang untuk memberikan visibilitas penuh terhadap seluruh jaringan logistik — mulai dari pabrik, gudang, pelabuhan, bandara, hingga titik distribusi akhir.

Platform ini memanfaatkan **sistem Multi-Agent AI (5 agen spesialis aktif)** yang bekerja secara orkestrasi untuk:
- Menganalisis insiden dan gangguan rantai pasok secara real-time.
- Memberikan rekomendasi mitigasi berbasis data (reroute, shutdown, rescheduling).
- Mengeksekusi keputusan secara otonom melalui **Function Calling / Tool Use** (dengan persetujuan user).
- Mensimulasikan dampak kegagalan node terhadap keseluruhan jaringan (*What-If Simulator*).

Seluruh alur kerja AI berjalan secara transparan dengan narasi suara (*Text-to-Speech*), sehingga operator dapat memahami proses pengambilan keputusan AI secara intuitif.

---

## ✨ Fitur Utama

| # | Fitur | Deskripsi |
|---|-------|-----------|
| 1 | **Command Center (Dashboard)** | Dashboard eksekutif dengan KPI real-time: total shipment, revenue at risk, active incidents, dan node health. |
| 2 | **Supply Chain Control Tower** | Peta geografis interaktif (Leaflet + OpenStreetMap) yang menampilkan seluruh node dan rute pengiriman secara real-time dengan filter berdasarkan tipe dan status. |
| 3 | **AI Copilot (Multi-Agent)** | Panel AI terintegrasi di peta. Operator mendeskripsikan insiden, lalu 5 agen AI bekerja bersama untuk menganalisis risiko, menyusun opsi mitigasi, dan mengeksekusi keputusan — lengkap dengan narasi suara. |
| 4 | **Agentic Action Execution** | AI mampu mengeksekusi aksi secara langsung ke database (reroute shipment, ubah status node, cascade disruption) melalui Function Calling setelah mendapat persetujuan operator. |
| 5 | **What-If Simulator** | Simulasikan skenario bencana (kebakaran gudang, penutupan pelabuhan) dan lihat dampak cascading terhadap seluruh jaringan sebelum kejadian nyata. |
| 6 | **Inventory Hub** | Manajemen inventaris lengkap (CRUD) per gudang dengan status stok, safety stock alerts, dan AI-powered restock recommendations. |
| 7 | **Incident Management** | Pencatatan dan pelacakan insiden dengan severity scoring otomatis oleh AI, termasuk histori keputusan yang telah diambil. |
| 8 | **Role-Based Access Control (RBAC)** | 4 role dengan scope akses berbeda (Admin, Ops Manager, Warehouse Supervisor, Carrier). |
| 9 | **Text-to-Speech Narration** | Narasi suara otomatis dalam Bahasa Indonesia untuk setiap analisis AI, memberikan pengalaman *hands-free briefing* kepada operator. |
| 10 | **Real-time Notification** | Sistem notifikasi untuk keputusan yang memerlukan persetujuan atau insiden baru. |

---

## 🤖 Arsitektur Multi-Agent AI

NEXUS menggunakan **5 agen AI spesialis** yang diorkestrasi dalam satu pipeline:

```
┌──────────────────────────────────────────────────────────┐
│                    ORCHESTRATOR                          │
│  Mengkoordinasikan seluruh alur kerja multi-agent        │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  Agent 1 ─► Context Retriever                            │
│             Mengumpulkan data konteks eksternal           │
│             (cuaca, gempa, traffic, berita) & internal    │
│                          │                               │
│  Agent 2 ─► Risk Analyst                                 │
│             Menganalisis tingkat risiko dan dampak        │
│             finansial dari insiden                        │
│                          │                               │
│  Agent 3 ─► Decision Maker (+ Tool Calling)              │
│             Menyusun opsi mitigasi menggunakan           │
│             tools: search_nearby_nodes, reroute, dsb     │
│                          │                               │
│  Agent 4 ─► Voice Narrator                               │
│             Membuat narasi eksekutif dalam Bahasa         │
│             Indonesia untuk Text-to-Speech                │
│                                                          │
├──────────────── AGEN PENDUKUNG ─────────────────────────┤
│                                                          │
│  Agent 5 ─► Cascade Simulator                            │
│             Mensimulasikan dampak kegagalan satu node     │
│             terhadap keseluruhan jaringan (What-If)       │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

Semua agen menggunakan LLM via **OpenRouter API** dengan model yang dapat dikonfigurasi melalui environment variable.

---

## 🔧 Agent Tools (Function Calling)

Agent 3 (Decision Maker) memiliki akses ke 4 tools yang dapat dipanggil secara otonom:

| Tool | Deskripsi |
|------|-----------|
| `search_nearby_nodes` | Mencari node supply chain terdekat berdasarkan koordinat dan tipe (menggunakan Haversine Distance). |
| `get_shipments_by_node` | Mengambil semua shipment yang terhubung ke sebuah node (inbound & outbound). |
| `reroute_shipment` | Mengusulkan pengalihan rute shipment ke node tujuan baru. |
| `update_node_status` | Mengusulkan perubahan status operasional node (ACTIVE / AT_RISK / DISRUPTED / OFFLINE). |

Semua tool call bersifat **proposal** — eksekusi aktual hanya terjadi setelah operator menekan tombol "Terima Keputusan". Saat node diset OFFLINE, sistem secara otomatis melakukan **cascading disruption** ke semua shipment terkait.

---

## 🗺️ Halaman & Routing

### Frontend Pages

| Path | Halaman | Deskripsi |
|------|---------|-----------|
| `/` | Home | Redirect ke login |
| `/login` | Login | Autentikasi pengguna dengan JWT |
| `/dashboard` | Command Center | Dashboard KPI dan ringkasan eksekutif |
| `/map` | Supply Chain Control Tower | Peta interaktif dengan semua node dan rute |
| `/map?mode=copilot` | AI Copilot | Panel analisis AI di atas peta |
| `/map?mode=simulator` | What-If Simulator | Simulasi dampak kegagalan node |
| `/inventory` | Inventory Hub | Manajemen stok dan rekomendasi AI |
| `/incidents` | Incident Management | Daftar dan detail insiden |

### Backend API Endpoints

| Endpoint | Deskripsi |
|----------|-----------|
| `POST /api/auth/login` | Autentikasi pengguna |
| `GET /api/dashboard` | Data KPI dashboard |
| `GET /api/nodes` | Daftar semua supply node |
| `GET /api/shipments` | Daftar semua shipment |
| `GET /api/incidents` | Daftar insiden |
| `GET /api/inventory` | Data inventaris |
| `POST /api/copilot/analyze` | Trigger analisis multi-agent AI |
| `POST /api/decisions/:id/accept` | Eksekusi keputusan AI (agentic action) |
| `GET /api/analytics` | Data analitik |
| `POST /api/simulator/cascade` | Jalankan simulasi cascade |
| `GET /api/notifications` | Daftar notifikasi |

---

## 🔐 Role & Akses (RBAC)

| Role | Akses Halaman | Scope |
|------|---------------|-------|
| **ADMIN** | Semua halaman | Global — akses penuh ke seluruh data |
| **OPS_MANAGER** | Semua halaman | Global — akses taktis operasional |
| **WAREHOUSE_SUPERVISOR** | Control Tower, Inventory, Incidents | Terbatas pada node gudang yang di-assign |
| **CARRIER** | Control Tower, Incidents | Terbatas pada shipment milik carrier-nya |

---

## 🛠️ Tech Stack

### Frontend
| Teknologi | Fungsi |
|-----------|--------|
| **React 19** | UI Library |
| **React Router v7** | Framework full-stack (SSR + Client) |
| **TypeScript** | Type safety |
| **Tailwind CSS v4** | Styling utility-first |
| **Leaflet + React-Leaflet** | Peta interaktif |
| **Recharts** | Grafik dan visualisasi data |
| **Framer Motion** | Animasi UI |
| **Lucide React** | Icon library |

### Backend
| Teknologi | Fungsi |
|-----------|--------|
| **Node.js + Express.js v5** | REST API Server |
| **TypeScript** | Type safety |
| **Prisma ORM v7** | Database ORM dan migration |
| **PostgreSQL 15** | Database relasional |
| **JSON Web Token (JWT)** | Autentikasi |
| **bcrypt.js** | Hashing password |
| **TSX** | TypeScript runtime (tanpa build step) |

### AI & Infrastructure
| Teknologi | Fungsi |
|-----------|--------|
| **OpenRouter API** | Gateway ke berbagai LLM (Nemotron, Gemini, GPT, dll) |
| **Multi-Agent Orchestrator** | Sistem orkestrasi 5 agen AI |
| **Function Calling / Tool Use** | Eksekusi aksi otonom oleh AI |
| **Docker + Docker Compose** | Containerisasi full-stack |

---

## 🌐 External API & Data Source

NEXUS secara aktif menarik data real-time dari 10+ API publik untuk memberikan konteks yang kaya kepada AI:

| API / Sumber Data | Fungsi | Keterangan |
|-------------------|--------|------------|
| **OpenRouter AI** | Inference LLM untuk semua agen AI | Memerlukan API Key (`OPENROUTER_API_KEY`) |
| **TomTom Routing API** | Data traffic & estimasi waktu kedatangan (ETA) | Memerlukan API Key (`TOMTOM_API_KEY`) |
| **OpenStreetMap (Overpass)** | Data 2700+ node (bandara, pelabuhan, stasiun) | Di-cache lokal ke `osm_data.json` |
| **Open-Meteo API** | Data cuaca, AQI (PM2.5/Smog), & gelombang laut | Real-time fetching oleh Agent 1 |
| **BMKG & USGS API** | Data gempa bumi lokal (BMKG) dan global (USGS) | Real-time fetching oleh Agent 1 |
| **Antara News (RSS)** | Berita lokal terkini via RSS-to-JSON | Real-time fetching oleh Agent 1 |
| **Nager.Date API** | Pengecekan hari libur nasional (Public Holidays) | Real-time fetching oleh Agent 1 |
| **Currency API** | Nilai tukar USD real-time | Real-time fetching oleh Agent 1 |
| **NOAA Space Weather** | Planetary K-Index (Gangguan cuaca antariksa) | Real-time fetching oleh Agent 1 |
| **Web Speech API** | Text-to-Speech untuk narasi AI | Built-in browser (Client-side) |

---

## 📁 Struktur Proyek

```
nexus/
├── docker-compose.yml          # Orkestrasi Docker (DB + Backend + Frontend)
├── backend/
│   ├── Dockerfile              # Container image backend
│   ├── entrypoint.sh           # Auto: db push → seed → start server
│   ├── .env                    # Environment variables (API keys)
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── seed.ts             # Data seeder (23 nodes, 20 shipments, dll)
│   ├── fetch-osm.js            # Import data OSM ke database
│   ├── osm_data.json           # Cache data OSM (bandara, pelabuhan, stasiun)
│   └── src/
│       ├── index.ts            # Express server entry point
│       ├── agents/
│       │   ├── orchestrator.ts # Multi-Agent AI Orchestrator (7 agents)
│       │   └── agent-tools.ts  # Function Calling tools untuk Agent 3
│       ├── lib/
│       │   └── openrouter.ts   # OpenRouter API client
│       ├── routes/             # 11 REST API route files
│       ├── middleware/         # Auth & error handling middleware
│       └── utils/              # Prompt templates
├── frontend/
│   ├── Dockerfile              # Container image frontend
│   ├── app/
│   │   ├── routes/             # 6 halaman (dashboard, map, inventory, dll)
│   │   ├── components/         # Komponen UI reusable
│   │   ├── hooks/              # Custom React hooks (useAuth, dll)
│   │   └── lib/
│   │       └── api.ts          # API client untuk komunikasi ke backend
│   └── public/
│       └── logo.png            # Logo NEXUS
└── README.md
```

---

## 🚀 Cara Menjalankan

### Prasyarat

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) terinstal dan berjalan
- [Git](https://git-scm.com/) terinstal

### Langkah-langkah

**1. Clone repository**
```bash
git clone https://github.com/dindinmhs/nexus.git
cd nexus
```

**2. Konfigurasi environment variables**

Buat file `.env` di dalam folder `backend/`:
```bash
cp backend/.env.example backend/.env
```

Lalu isi dengan API key Anda:
```env
DATABASE_URL="postgresql://postgres:password@db:5432/nexus?schema=public"
OPENROUTER_API_KEY="sk-or-v1-your-api-key-here"
OPENROUTER_MODEL="nvidia/nemotron-3-ultra-550b-a55b:free"
TOMTOM_API_KEY="your-tomtom-key-here"
```

> **Catatan:** Anda bisa mendapatkan API key OpenRouter secara gratis di [openrouter.ai](https://openrouter.ai/).

**3. Jalankan seluruh aplikasi dengan Docker Compose**
```bash
docker-compose --env-file ./backend/.env up -d --build
```

Perintah ini akan secara otomatis:
- ✅ Membuat dan menjalankan database PostgreSQL
- ✅ Melakukan migrasi schema database (`prisma db push`)
- ✅ Mengisi data awal / seeding (23 node, 20 shipment, 5 insiden, 4 user, dll)
- ✅ Mengimpor data geografis dari OpenStreetMap (2700+ bandara, pelabuhan, stasiun)
- ✅ Menjalankan backend API server
- ✅ Mem-build dan menjalankan frontend

**4. Akses aplikasi**

| Service | URL |
|---------|-----|
| 🌐 Frontend | [http://localhost:3000](http://localhost:3000) |
| ⚙️ Backend API | [http://localhost:8000](http://localhost:8000) |
| 🔍 Health Check | [http://localhost:8000/api/health](http://localhost:8000/api/health) |

**5. Menghentikan aplikasi**
```bash
docker-compose down
```

Untuk menghapus data dan memulai dari awal:
```bash
docker-compose down -v
```

---

## 👤 Akun Demo (Seeded)

Setelah aplikasi berjalan, Anda dapat login menggunakan akun berikut:

| Role | Email | Password | Scope Akses |
|------|-------|----------|-------------|
| **Admin** | `admin@nexus.co.id` | `admin123` | Akses penuh (God Mode) |
| **Ops Manager** | `rini@nexus.co.id` | `ops123` | Akses operasional global |
| **Warehouse Supervisor** | `agus@nexus.co.id` | `warehouse123` | Terbatas ke Gudang Jakarta |
| **Carrier** | `joko@carrier.co.id` | `carrier123` | Terbatas ke carrier-nya |

> **Rekomendasi:** Gunakan akun **Admin** (`admin@nexus.co.id`) untuk melihat seluruh fitur tanpa batasan.

---

<div align="center">
  <p><strong>NEXUS</strong> — Built with ❤️ for COMPFEST 18 AIC</p>
</div>
