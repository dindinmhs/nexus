# Product Requirements Document (PRD)
# NEXUS — Supply Chain Intelligence Platform

---

| Field | Detail |
|-------|--------|
| **Product Name** | NEXUS |
| **Version** | 2.0 (Revised) |
| **Tanggal** | Agustus 2026 |
| **Status** | Draft — Pending Review |
| **Author** | Product Team |

---

## 1. Executive Summary

NEXUS adalah platform kecerdasan rantai pasok (Supply Chain Intelligence Platform) berbasis AI Multi-Agent yang memungkinkan perusahaan logistik dan manufaktur untuk **memonitor, memprediksi, dan mengambil keputusan** atas seluruh ekosistem supply chain mereka secara real-time.

Platform ini hadir sebagai jawaban atas masalah klasik industri: data ada di mana-mana, tetapi insight dan keputusan yang actionable hampir selalu terlambat. NEXUS mengubah paradigma dari *reactive* menjadi *proactive* supply chain management melalui pendekatan **Agentic AI Workflow** — bukan sekadar chatbot, melainkan sistem kecerdasan yang terdiri dari 8 AI Agent spesialis yang berkolaborasi.

> **Tagline**: *"See Everything. Predict Anything. Decide Faster."*

---

## 2. Problem Statement

### 2.1 Masalah yang Dihadapi Industri

| # | Masalah | Dampak |
|---|---------|--------|
| 1 | Data supply chain tersebar di banyak sistem (WMS, TMS, ERP) yang tidak terhubung | Blind spot, keputusan lambat |
| 2 | Disruption baru diketahui setelah terjadi, bukan sebelumnya | Tidak ada waktu mitigasi |
| 3 | Keputusan operasional bergantung pada intuisi, bukan data | Keputusan suboptimal, cost tinggi |
| 4 | Tidak ada tools yang menghitung **financial impact** dari sebuah gangguan secara instan | Sulit prioritisasi masalah |
| 5 | Simulasi skenario "what-if" tidak tersedia atau sangat manual | Tidak ada contingency planning yang baik |

### 2.2 Gap di Solusi yang Ada

Solusi enterprise seperti SAP, Oracle SCM, dan Blue Yonder:
- Sangat mahal dan implementasinya lama (6–18 bulan)
- Tidak AI-native; AI hanya add-on
- Antarmuka kompleks, tidak accessible untuk tim operasional
- Tidak menyediakan autonomous decision recommendation

---

## 3. Vision & Goals

### 3.1 Vision
Menjadi "otak" dari operasi supply chain — platform yang tidak hanya menampilkan data, tetapi **berpikir dan bertindak** atas nama tim.

### 3.2 Goals

| Goal | Metrik Sukses | Fase |
|------|---------------|------|
| Visualisasi supply chain terpadu | Seluruh node tampil di satu peta interaktif (Mapbox) | Penyisihan |
| AI Multi-Agent Decision Support | Min. 3 opsi solusi per disruption + estimasi cost | Penyisihan |
| AI Voice Narration (TTS Streaming) | AI membacakan rekomendasi secara lisan (chunked/streaming) | Penyisihan |
| Scenario simulation | User bisa simulasi kegagalan node + cascade effect | Final |
| Autonomous Monitoring | Sistem otomatis mendeteksi anomali tanpa input manual | Final (Future) |

---

## 4. Target Users

### 4.1 User Personas

---

#### 👔 Persona 1 — Supply Chain Director (Budi, 48 tahun)
- **Jabatan**: VP Supply Chain, perusahaan FMCG besar
- **Pain point**: Tidak bisa lihat overall health supply chain tanpa minta laporan dari banyak tim
- **Kebutuhan**: Dashboard eksekutif, KPI, financial exposure, laporan
- **Tech savvy**: Medium

---

#### 🗺️ Persona 2 — Logistics Operations Manager (Rini, 35 tahun)
- **Jabatan**: Ops Manager, perusahaan 3PL
- **Pain point**: Terlalu banyak alert tanpa prioritas, tidak tahu harus lakukan apa
- **Kebutuhan**: Alert yang actionable, decision support, live map
- **Tech savvy**: High

---

#### 🏭 Persona 3 — Warehouse Supervisor (Agus, 41 tahun)
- **Jabatan**: Kepala Gudang Regional
- **Pain point**: Tidak tahu inbound volume besok, sering kekurangan atau kelebihan stok
- **Kebutuhan**: Inventory visibility, jadwal inbound/outbound, forecast sederhana
- **Tech savvy**: Low–Medium

---

#### 🚛 Persona 4 — Carrier Partner (Joko, 30 tahun)
- **Jabatan**: Dispatcher, perusahaan trucking
- **Pain point**: Harus lapor status lewat telepon/WhatsApp, tidak ada sistem
- **Kebutuhan**: Portal sederhana untuk update status & lapor insiden
- **Tech savvy**: Low

---

## 5. Scope & Build Strategy

### 5.1 Strategi: Build Almost Complete

Seluruh fitur dibangun hampir lengkap secara bersamaan. Hanya satu komponen yang dikerjakan di fase terakhir:
1. **Auth** — hanya login (tanpa register, user di-seed via DB)

### 5.2 Fitur yang Dibangun (Near-Complete)

| Fitur | Status | Keterangan |
|-------|--------|------------|
| ✅ Command Center Dashboard | Build sekarang | KPI Cards, Alert Feed, Mini Map |
| ✅ Live Supply Chain Map (Mapbox) | Build sekarang | Node dari DB, color coding, popup detail, route line |
| ✅ AI Copilot — Decision Engine UI | Build sekarang | Form input insiden, 3 Decision Cards, TTS Audio Player |
| ✅ Agentic Workflow (6 Agent) | Build sekarang | Context Retriever, Risk Analyst, Decision Maker, Voice Narrator (TTS), Inventory Advisor, Severity Scorer |
| ✅ Inventory Intelligence Panel | Build sekarang | Tabel stok, filter, AI rekomendasi card |
| ✅ Incident Management | Build sekarang | Form lapor insiden, list insiden, detail + severity badge |
| ✅ Notification Center (in-app) | Build sekarang | Badge count, list notifikasi dari DB, mark as read |
| ✅ Scenario Simulator (What-If) | Build sekarang | Pilih node, simulasi kegagalan, cascade effect visual |
| ✅ Analytics Dashboard | Build sekarang | Charts: OTD trend, incident frequency, inventory status |
| ✅ Sidebar & Layout | Build sekarang | Navigasi antar halaman, responsive |

### 5.3 Dikerjakan Belakangan (Fase Akhir)

| Fitur | Keterangan |
|-------|------------|
| ⏳ Login (Auth) | Form login sederhana (email + password), JWT, tanpa register. User di-seed via DB seeder |

### 5.4 Future / Out of Scope

| Fitur | Keterangan |
|-------|------------|
| 🔮 Autonomous Monitor Agent (Agent 8) | Background cron job → auto-detect anomali tanpa input user. Ditandai sebagai fitur dan arsitekturnya dijelaskan, tapi TIDAK diimplementasi |
| 🔮 Cascade Simulator Agent (Agent 7) | Diarsitekturkan, implementasi opsional |
| 🔮 Integrasi ERP/WMS/TMS nyata | Butuh akses sistem perusahaan |
| 🔮 Register / User Management | Tidak perlu untuk MVP |
| 🔮 Mobile native app | iOS/Android |
| 🔮 Notifikasi WhatsApp/Telegram | Webhook integration |
| 🔮 Multi-bahasa | i18n |
| 🔮 Billing & subscription | SaaS management |

---

## 6. Feature Requirements

---

### Feature 1: Authentication

**Priority**: P0 (Must Have) | **Fase**: Penyisihan

**Deskripsi**: Login sederhana untuk mengamankan akses. Tidak perlu register, user di-seed via DB seeder.

**Spesifikasi**:
- Form login: Email + Password
- Auth method: JWT (access token + refresh token)
- Password hashing: bcrypt
- Session: access token expiry 1 jam, refresh token 7 hari
- Setelah login, redirect ke Command Center
- Tombol Logout di sidebar

**Acceptance Criteria**:
- User bisa login dengan credential yang valid
- Invalid credential → error message yang jelas
- Token tersimpan di httpOnly cookie / localStorage
- Halaman terproteksi → redirect ke login jika belum auth

---

### Feature 2: Command Center Dashboard

**Priority**: P0 (Must Have) | **Fase**: Penyisihan

**Deskripsi**: Halaman utama setelah login — menampilkan gambaran menyeluruh kondisi supply chain.

**Komponen UI**:

1. **KPI Cards** (row atas, animasi masuk dengan Framer Motion)
   - On-Time Delivery Rate: `%`
   - Active Shipments: `count`
   - Financial Exposure: `Rp` (total nilai kargo at-risk)
   - Open Incidents: `count`
   - Inventory Health Score: `%`

2. **Alert Feed** (sidebar kanan)
   - List alert aktif dengan severity badge (Critical/High/Medium/Low)
   - Sorted by priority
   - Klik → navigasi ke detail insiden / decision engine

3. **Mini Supply Chain Map** (center)
   - Mapbox embed versi mini
   - Status node dengan color coding
   - Tombol "Buka Peta Penuh" → navigasi ke halaman Map

4. **Recent Decisions** (bawah)
   - Tabel histori keputusan yang diambil dari DB
   - Kolom: Incident ID, Opsi Dipilih, Cost, Tanggal

**Acceptance Criteria**:
- Dashboard load dalam < 3 detik
- KPI data diambil dari DB via API saat halaman dimuat
- Semua angka diformat Rupiah / persentase
- Animasi Framer Motion pada card (fade-in + slide-up staggered)

---

### Feature 3: Live Supply Chain Map

**Priority**: P0 (Must Have) | **Fase**: Penyisihan (statis) → Final (animasi)

**Deskripsi**: Peta interaktif Mapbox yang menampilkan seluruh node supply chain.

**Node Types** (icon custom di Mapbox):
- 🏭 Supplier
- 🏗️ Manufacturing Plant
- 🏢 Distribution Center / Gudang
- 🚢 Port / Hub
- 🚚 Active Shipment
- 🏪 Customer / Delivery Point

**Status Color System**:
| Warna | Status |
|-------|--------|
| 🟢 Hijau | On-track |
| 🟡 Kuning | At-risk (predicted delay) |
| 🔴 Merah | Delayed / Disrupted |
| ⚫ Abu-abu | Offline / Unreachable |

**Interaksi**:
- Zoom in/out, drag peta (Mapbox native)
- Klik node → popup Mapbox (nama, tipe, status, kapasitas, last update)
- Klik shipment → popup (ID, origin → destination, ETA, carrier, cargo value)
- Route line ditarik antara origin dan destination shipment
- Tombol "Report Incident" di popup → buka AI Copilot dengan konteks node

**Fase Penyisihan**: Node & shipment posisi statis dari DB (tidak bergerak)
**Fase Final**: Shipment bergerak animasi smooth (interpolasi posisi tiap 10 detik)

**Acceptance Criteria**:
- Peta render dalam < 2 detik
- Semua node dari DB tampil dengan marker sesuai tipe
- Popup informatif dan konsisten
- Framer Motion untuk animasi panel/drawer yang muncul saat klik node

---

### Feature 4: AI Copilot — Decision Engine (Fitur Utama)

**Priority**: P0 (Must Have) | **Fase**: Penyisihan

**Deskripsi**: Fitur inti NEXUS. User melaporkan insiden → 6 AI Agent bekerja secara berurutan → menghasilkan 3 opsi keputusan + narasi suara (TTS streaming).

#### Alur Interaksi:
1. User membuka AI Copilot (dari sidebar atau tombol di peta)
2. Mengisi form: Pilih shipment/node (dropdown) + deskripsi masalah (textarea)
3. Klik "Analyze & Recommend"
4. Loading state: animasi agent bekerja (progress indicator per agent)
5. Output tampil: 3 Decision Cards + Audio Player (TTS)
6. User bisa: Accept / Reject opsi

#### Output Decision Card:
```
Setiap card memuat:
- Nama tindakan (judul)
- Deskripsi singkat
- Estimated additional cost (Rp)
- Estimated time to resolve
- Risk level badge (LOW / MEDIUM / HIGH)
- Downstream impact
- Confidence score (progress bar)
```

#### TTS Streaming/Chunking:
- AI menghasilkan teks ringkasan → dikirim ke TTS API secara **batch per kalimat/paragraf** (chunked)
- Audio di-stream ke frontend → user mendengar tanpa menunggu seluruh respons selesai
- Audio player dengan tombol Play/Pause/Replay
- Fallback: jika TTS gagal, teks tetap tampil normal

#### User Actions Post-Decision:
- `Accept` → status insiden berubah → keputusan tersimpan di DB
- `Reject` → isi alasan → tersimpan di DB
- Semua keputusan tersimpan di tabel `Decision` sebagai audit log

**Acceptance Criteria**:
- 3 opsi tampil dalam < 10 detik (termasuk AI processing)
- TTS mulai terdengar dalam < 3 detik (streaming chunk pertama)
- Setiap opsi memiliki minimal: cost (Rp), time, risk level
- Accept/Reject tersimpan ke DB

---

### Feature 5: Inventory Intelligence Panel

**Priority**: P1 (Should Have) | **Fase**: Penyisihan

**Deskripsi**: Panel monitoring stok seluruh gudang dengan rekomendasi AI.

**Komponen UI**:

1. **Stock Overview Table**
   - Kolom: SKU, Nama Produk, Gudang, Stok Saat Ini, Safety Stock, Status
   - Status badge: 🔴 Critical (< safety stock), 🟢 Normal, 🔵 Overstock
   - Filter: dropdown gudang, dropdown status
   - Sorting per kolom

2. **Inventory Health Gauge**
   - Per gudang: visual bar % utilisasi kapasitas

3. **AI Inventory Advisor** (Tombol "Ask AI")
   - Klik → AI baca data stok semua gudang
   - Output rekomendasi dalam card:
     - `REORDER`: "SKU-0291 di Gudang Jakarta tersisa 20 unit (safety stock: 50). Reorder 200 unit dari Supplier A."
     - `TRANSFER`: "Gudang Surabaya kelebihan 300 unit SKU-0112. Gudang Bali kekurangan 150. Transfer recommended."
     - `DEAD STOCK`: "SKU-0445 tidak ada pergerakan 60 hari. Review disposal."
   - TTS membacakan ringkasan rekomendasi

**Acceptance Criteria**:
- Tabel stok load dari DB dalam < 2 detik
- Filter berfungsi tanpa reload halaman
- AI rekomendasi tampil dalam < 8 detik
- Badge warna status akurat sesuai perbandingan stok vs safety stock

---

### Feature 6: Incident Management

**Priority**: P1 (Should Have) | **Fase**: Penyisihan

**Deskripsi**: Pelaporan dan tracking insiden supply chain.

**Incident Types**:
- Kecelakaan kendaraan
- Kerusakan barang
- Keterlambatan signifikan
- Pencurian / kehilangan
- Bencana alam
- Kegagalan sistem

**Komponen**:

1. **Incident List Page**
   - Tabel: ID, Deskripsi, Shipment terkait, Severity Badge, Status, Tanggal
   - Filter: severity, status
   - Klik row → detail insiden

2. **Create Incident Form**
   - Dropdown: tipe insiden, shipment/node terkait
   - Textarea: deskripsi detail
   - Submit → AI Severity Scorer otomatis menilai severity
   - Severity tampil setelah submit beserta penjelasan AI

3. **Incident Detail Page**
   - Info insiden lengkap
   - Severity + penjelasan AI
   - Link ke Decision Engine jika severity >= MEDIUM
   - Histori keputusan terkait

**Severity Matrix (Auto-Scored by AI)**:
| Level | Kriteria | Warna |
|-------|----------|-------|
| 🔴 Critical | Financial impact > Rp 500jt atau safety hazard | Merah |
| 🟠 High | Financial impact Rp 100–500jt atau SLA breach | Orange |
| 🟡 Medium | Financial impact Rp 10–100jt | Kuning |
| 🟢 Low | Financial impact < Rp 10jt | Hijau |

**Acceptance Criteria**:
- Form submit dalam < 2 detik
- AI severity scoring tampil dalam < 3 detik
- Semua insiden tersimpan dengan timestamp & audit trail

---

### Feature 7: Notification Center

**Priority**: P2 (Nice to Have) | **Fase**: Penyisihan (manual) → Final (real-time)

**Deskripsi**: Panel notifikasi in-app.

**Fase Penyisihan**:
- Icon bell di header dengan badge count
- Klik → dropdown list notifikasi dari DB
- Notifikasi dibuat otomatis saat: insiden baru, keputusan diambil
- Mark as read

**Fase Final**:
- Real-time push via WebSocket (notifikasi muncul instan tanpa refresh)

**Acceptance Criteria**:
- Badge count akurat
- Mark as read → badge count berkurang
- List sorted by tanggal terbaru

---

### Feature 8: Scenario Simulator (What-If)

**Priority**: P1 (Should Have) | **Fase**: Final (3 jam)

**Deskripsi**: Mode simulasi untuk contingency planning. User memilih node, mensimulasikan kegagalan, dan AI menghitung dampak berantai.

**Alur Penggunaan**:
1. Masuk ke halaman Simulator (dari sidebar)
2. Pilih node dari peta Mapbox atau dropdown
3. Pilih tipe kegagalan: Partial (50%) / Full (0%) / Custom (%)
4. Set durasi gangguan (1 hari / 1 minggu / 1 bulan)
5. Klik "Run Simulation"
6. AI menghitung cascade impact → tampilkan hasil

**Output Simulasi**:
- Jumlah shipment terdampak
- Financial exposure total (Rp)
- Recovery time estimasi
- List node downstream yang terdampak
- Rekomendasi mitigasi (reroute, transfer stok)
- Visualisasi di peta: node terdampak berubah merah secara cascade (Framer Motion)

**Acceptance Criteria**:
- Simulasi berjalan dalam < 8 detik
- Cascade effect tervisualisasi di peta
- Tidak mempengaruhi data live (read-only simulation)

---

### Feature 9: Analytics Dashboard

**Priority**: P2 (Nice to Have) | **Fase**: Final (1.5 jam)

**Deskripsi**: Halaman analitik performa supply chain.

**Charts**:
- On-Time Delivery Trend (line chart, 30 hari)
- Incident Frequency by Type (donut chart)
- Inventory Status Distribution (bar chart)
- Carrier Performance (horizontal bar chart)

**Acceptance Criteria**:
- Chart render dalam < 2 detik
- Data konsisten dengan DB

---

### Feature 10: Carrier Portal

**Priority**: P2 (Nice to Have) | **Fase**: Final (2 jam)

**Deskripsi**: Login terpisah untuk carrier/partner eksternal.

**Komponen**:
- Login khusus carrier
- List shipment yang ditugaskan
- Tombol update status shipment
- Form lapor insiden (sederhana)

---

### Feature 11: Autonomous Monitor Agent *(Future — Tidak Diimplementasi)*

**Priority**: Future | **Fase**: Ditandai sebagai fitur, arsitektur dijelaskan, TIDAK dikode

**Deskripsi**: Background job yang berjalan periodik (setiap 5 menit), memantau data otomatis, dan memicu alert tanpa input user.

**Arsitektur yang Direncanakan**:
```
[Cron Job / Redis Bull Queue]
    ↓ Setiap 5 menit
[Rule-Based Pre-Filter]
    ├── Cek: shipment ETA terlewat?
    ├── Cek: stok < safety stock?
    └── Cek: cuaca ekstrem di rute aktif?
    ↓ Jika lolos filter
[Agent 1 → Agent 2 → Agent 3]
    ↓
[Push Alert ke UI via WebSocket]
```

**Catatan**: Fitur ini sengaja tidak diimplementasi karena:
1. Membutuhkan background job infrastructure (Redis/Bull)
2. Konsumsi token AI yang tinggi (perlu strategi cost optimization)
3. Akan menjadi highlight pengembangan post-hackathon

---

## 7. AI Multi-Agent Architecture

NEXUS menggunakan pendekatan **Multi-Agent System** di mana setiap agent memiliki spesialisasi dan tanggung jawab tunggal. Semua agent dikoordinasikan oleh **Orchestrator** di backend.

### 7.1 Daftar AI Agent

---

#### Agent 1: 🔍 Context Retriever Agent
**Fase**: Penyisihan | **Trigger**: Dipanggil oleh Orchestrator

**Tugas**: Mengumpulkan semua data relevan dari database internal DAN API publik eksternal.

**Input**: Shipment ID / Node ID / Deskripsi insiden dari user
**Proses**:
1. Query DB → data shipment (origin, destination, nilai kargo, ETA, carrier)
2. Query DB → data node terkait (kapasitas gudang, stok)
3. Panggil Weather API → kondisi cuaca di rute pengiriman
4. Panggil Port API → tingkat kepadatan pelabuhan (jika relevan)
5. Kompilasi semua data menjadi 1 JSON konteks

**Output**:
```json
{
  "shipment": { "id": "SHP-2847", "cargo_value": 340000000, "eta": "..." },
  "origin_node": { "name": "Supplier Medan", "type": "supplier" },
  "destination_node": { "name": "Gudang Cikarang", "capacity_pct": 72 },
  "weather": { "route_alert": "Tropical storm", "severity": "HIGH" },
  "port_congestion": { "tanjung_priok": "HIGH", "wait_hours": 48 },
  "related_inventory": [ ... ]
}
```

---

#### Agent 2: ⚠️ Risk Analyst Agent
**Fase**: Penyisihan | **Trigger**: Menerima output dari Agent 1

**Tugas**: Menilai severity dan dampak finansial dari insiden.

**Input**: Compiled context JSON dari Agent 1
**Proses**: LLM menganalisis konteks dan menghasilkan risk assessment
**Output**:
```json
{
  "severity": "HIGH",
  "estimated_delay_days": 4,
  "financial_exposure": 25000000,
  "confidence": 87,
  "reasoning": "Badai tropis di Selat Malaka + Port Tanjung Priok congestion HIGH. Kargo senilai Rp 340jt berisiko terlambat 4 hari. SLA breach penalty: Rp 25jt."
}
```

---

#### Agent 3: 💡 Decision Maker Agent
**Fase**: Penyisihan | **Trigger**: Menerima output dari Agent 1 + Agent 2

**Tugas**: Menghasilkan 3 opsi keputusan terstruktur.

**Input**: Context (Agent 1) + Risk Assessment (Agent 2)
**Output**:
```json
{
  "options": [
    {
      "id": "A",
      "title": "Reroute via Pelabuhan Belawan",
      "description": "Alihkan rute ke Pelabuhan Belawan yang saat ini low congestion",
      "additional_cost": 18500000,
      "delay_reduction": "4 hari → 1 hari",
      "risk_level": "LOW",
      "downstream_impact": "Minimal — hanya 1 carrier adjustment",
      "confidence": 82
    },
    { "id": "B", ... },
    { "id": "C", ... }
  ]
}
```

---

#### Agent 4: 🔊 Voice Narrator Agent (TTS Streaming)
**Fase**: Penyisihan | **Trigger**: Menerima output dari Agent 2 + Agent 3

**Tugas**: Menghasilkan narasi lisan dari ringkasan masalah & rekomendasi.

**Input**: Risk assessment + opsi terbaik
**Proses**:
1. LLM generate teks narasi (~2-3 kalimat ringkasan)
2. Teks dipecah per kalimat (chunking)
3. Setiap chunk dikirim ke TTS API → return audio segment
4. Audio segments di-stream ke frontend secara bertahap
5. Frontend memutar audio begitu chunk pertama tiba (tidak menunggu selesai semua)

**Contoh narasi yang di-generate**:
> "Perhatian. Pengiriman SHP-2847 terdeteksi berisiko delay 4 hari akibat badai di Selat Malaka. Potensi kerugian mencapai 25 juta rupiah. Rekomendasi terbaik: reroute via Pelabuhan Belawan dengan biaya tambahan 18,5 juta rupiah, mengurangi delay menjadi 1 hari."

**Mekanisme Streaming**:
```
[LLM Generate Teks] → "Kalimat 1. Kalimat 2. Kalimat 3."
        ↓ Split per kalimat
[Chunk 1: "Kalimat 1."] → TTS API → Audio Segment 1 → Stream ke FE → ▶️ Play
[Chunk 2: "Kalimat 2."] → TTS API → Audio Segment 2 → Stream ke FE → (antri)
[Chunk 3: "Kalimat 3."] → TTS API → Audio Segment 3 → Stream ke FE → (antri)
```

---

#### Agent 5: 🏭 Inventory Advisor Agent
**Fase**: Penyisihan | **Trigger**: Dipanggil dari halaman Inventory (tombol "Ask AI")

**Tugas**: Menganalisis stok semua gudang dan memberikan rekomendasi.

**Input**: Data inventory semua gudang dari DB
**Output**:
```json
{
  "recommendations": [
    {
      "type": "REORDER",
      "sku": "SKU-0291",
      "warehouse": "Gudang Jakarta",
      "current_stock": 20,
      "safety_stock": 50,
      "recommendation": "Reorder 200 unit dari Supplier A",
      "urgency": "HIGH"
    },
    {
      "type": "TRANSFER",
      "from": "Gudang Surabaya (300 unit surplus)",
      "to": "Gudang Bali (150 unit shortage)",
      "recommendation": "Transfer 150 unit",
      "urgency": "MEDIUM"
    }
  ]
}
```

---

#### Agent 6: 🔎 Severity Scorer Agent
**Fase**: Penyisihan | **Trigger**: Dipanggil saat user submit form insiden baru

**Tugas**: Auto-scoring severity level insiden berdasarkan deskripsi.

**Input**: Deskripsi insiden (teks) + data shipment/node terkait dari DB
**Output**:
```json
{
  "severity": "HIGH",
  "reasoning": "Truk mengalami kecelakaan di Tol Cipularang. Kargo elektronik senilai Rp 200jt berisiko rusak. SLA delivery deadline besok. Klasifikasi: HIGH karena financial impact Rp 100-500jt range.",
  "recommended_action": "Segera dispatch kendaraan pengganti dan inspeksi kondisi barang"
}
```

---

#### Agent 7: 🌊 Cascade Simulator Agent
**Fase**: Final | **Trigger**: Dipanggil dari halaman Scenario Simulator

**Tugas**: Menghitung efek berantai (cascade) jika satu node gagal.

**Input**: Node yang dipilih, tipe kegagalan, durasi
**Proses**: LLM menganalisis semua shipment & node yang terhubung → hitung dampak propagasi
**Output**:
```json
{
  "affected_shipments": 47,
  "affected_downstream_nodes": ["Distributor Jakarta", "Toko A", "Toko B"],
  "total_financial_exposure": 8200000000,
  "estimated_recovery_days": 9,
  "mitigation_plan": [
    "Reroute 23 shipment ke Gudang Bekasi (kapasitas 68%)",
    "Reroute 15 shipment ke Gudang Karawang (kapasitas 45%)",
    "Hold 9 shipment non-urgent, notify customer"
  ]
}
```

---

#### Agent 8: 🚨 Autonomous Monitor Agent *(Future — Tidak Diimplementasi)*
**Fase**: Future | **Implementasi**: TIDAK dikode, hanya arsitektur

**Tugas (Rencana)**: Berjalan sebagai background cron setiap 5 menit. Memeriksa anomali secara otomatis dan memicu alert tanpa input user.

**Alur yang Direncanakan**:
```
Cron (setiap 5 menit)
    ↓
Rule-Based Pre-Filter (hemat token):
    - if shipment.eta < now → flag
    - if inventory.stock < safety_stock → flag
    - if weather.severity == "HIGH" pada rute aktif → flag
    ↓ Hanya yang lolos filter
Panggil Agent 1 → Agent 2 (lightweight model: Gemini Flash)
    ↓ Jika severity >= MEDIUM
Panggil Agent 3 (full model: Gemini Pro)
    ↓
Push notifikasi ke UI via WebSocket
```

---

### 7.2 Orchestrator Flow (Penyisihan)

```
[User Input: Insiden]
        ↓
[Orchestrator / Router]
        ↓
[Agent 1: Context Retriever]
    ├── Query Database (Prisma)
    ├── Call Weather API
    └── Call Port Congestion API
        ↓
[Agent 2: Risk Analyst]
    └── LLM Call (OpenRouter)
        ↓
[Agent 3: Decision Maker]
    └── LLM Call (OpenRouter)
        ↓ (Parallel)
[Agent 4: TTS Narrator]      [Response → Frontend]
    └── TTS API (Chunked)         └── 3 Decision Cards
        ↓
[Audio Stream → Frontend]
        ↓
[User: Accept / Reject]
        ↓
[Save to DB (Prisma)]
```

---

## 8. Technical Architecture

### 8.1 Monorepo Structure

```
nexus/
├── docker-compose.yml
├── .env.example
├── README.md
│
├── frontend/                   # React + Vite
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.ts
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx             # React Router setup
│   │   ├── routes/
│   │   │   ├── login.tsx
│   │   │   ├── dashboard.tsx
│   │   │   ├── map.tsx
│   │   │   ├── copilot.tsx     # AI Decision Engine
│   │   │   ├── inventory.tsx
│   │   │   ├── incidents.tsx
│   │   │   ├── simulator.tsx   # Final
│   │   │   └── analytics.tsx   # Final
│   │   ├── components/
│   │   │   ├── ui/             # shadcn/ui components
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── Header.tsx
│   │   │   │   └── AppLayout.tsx
│   │   │   ├── map/
│   │   │   │   ├── MapView.tsx
│   │   │   │   ├── NodeMarker.tsx
│   │   │   │   └── ShipmentLine.tsx
│   │   │   ├── copilot/
│   │   │   │   ├── IncidentForm.tsx
│   │   │   │   ├── DecisionCard.tsx
│   │   │   │   └── TTSPlayer.tsx
│   │   │   ├── dashboard/
│   │   │   │   ├── KPICard.tsx
│   │   │   │   └── AlertFeed.tsx
│   │   │   └── inventory/
│   │   │       ├── StockTable.tsx
│   │   │       └── AIRecommendation.tsx
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   └── useAudioStream.ts
│   │   ├── lib/
│   │   │   ├── api.ts          # Axios / fetch wrapper
│   │   │   └── mapbox.ts       # Mapbox config
│   │   └── types/
│   │       └── index.ts
│   └── public/
│       └── assets/
│
├── backend/                    # Node.js + Express
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts            # Express server entry
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── dashboard.routes.ts
│   │   │   ├── shipment.routes.ts
│   │   │   ├── node.routes.ts
│   │   │   ├── incident.routes.ts
│   │   │   ├── inventory.routes.ts
│   │   │   ├── decision.routes.ts
│   │   │   ├── copilot.routes.ts       # AI endpoint
│   │   │   └── notification.routes.ts
│   │   ├── controllers/
│   │   │   └── (matching routes)
│   │   ├── services/
│   │   │   └── (business logic)
│   │   ├── agents/                     # AI Multi-Agent
│   │   │   ├── orchestrator.ts         # Koordinator alur agent
│   │   │   ├── contextRetriever.ts     # Agent 1
│   │   │   ├── riskAnalyst.ts          # Agent 2
│   │   │   ├── decisionMaker.ts        # Agent 3
│   │   │   ├── voiceNarrator.ts        # Agent 4
│   │   │   ├── inventoryAdvisor.ts     # Agent 5
│   │   │   ├── severityScorer.ts       # Agent 6
│   │   │   └── cascadeSimulator.ts     # Agent 7 (Final)
│   │   ├── lib/
│   │   │   ├── openrouter.ts           # OpenRouter API client
│   │   │   ├── tts.ts                  # TTS API client + chunking
│   │   │   ├── weatherApi.ts           # Weather API client
│   │   │   └── portApi.ts              # Port congestion API client
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts
│   │   │   └── errorHandler.ts
│   │   └── utils/
│   │       └── prompt-templates.ts     # Semua prompt AI tersimpan di sini
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts                     # Mock data seeder
│   └── .env
│
└── docs/
    ├── PRD.md
    ├── API.md
    └── AGENTS.md
```

### 8.2 Tech Stack (Final)

| Layer | Teknologi | Alasan |
|-------|-----------|--------|
| **Frontend Framework** | React 18 + Vite + TypeScript | Cepat, ringan, familiar |
| **Routing** | React Router v6 | SPA routing standar |
| **Styling** | Tailwind CSS + shadcn/ui | Utility-first, komponen siap pakai |
| **Animation** | Framer Motion | Animasi halus untuk card, panel, transisi halaman |
| **Map** | Mapbox GL JS | Peta interaktif kelas dunia, gratis 50K load/bulan |
| **Charts** | Recharts | React-native charting, ringan |
| **Backend Framework** | Node.js + Express + TypeScript | Monolingual (JS/TS FE & BE) |
| **ORM** | Prisma | Type-safe, auto-generate types, migration bersih |
| **Database** | PostgreSQL 15 | Relational, mature, cocok untuk data terstruktur |
| **AI Gateway** | OpenRouter API (Free Tier) | Akses banyak model gratis (Llama, Mistral, dll) |
| **TTS** | OpenAI TTS / Google Cloud TTS / Edge TTS | Streaming/chunking audio |
| **Auth** | JWT (jsonwebtoken) + bcrypt | Standar, stateless |
| **Container** | Docker + Docker Compose | FE + BE + DB dalam 1 command |

### 8.3 OpenRouter — AI Model Strategy

| Penggunaan | Model | Alasan |
|-----------|-------|--------|
| Agent 2 (Risk Analyst) | `meta-llama/llama-3.1-8b-instruct:free` | Gratis, cukup untuk risk scoring |
| Agent 3 (Decision Maker) | `mistralai/mistral-7b-instruct:free` | Gratis, reasoning cukup baik untuk generate opsi |
| Agent 5 (Inventory Advisor) | `meta-llama/llama-3.1-8b-instruct:free` | Gratis, analisis data tabular |
| Agent 6 (Severity Scorer) | `meta-llama/llama-3.1-8b-instruct:free` | Gratis, classification task |
| Agent 7 (Cascade Simulator) | `google/gemini-pro` (paid, low usage) | Reasoning kompleks, hanya dipanggil saat simulasi |
| Fallback | `nousresearch/hermes-3-llama-3.1-405b:free` | Jika model utama limit/down |

**Rate Limit Strategy**:
- OpenRouter free tier: ~200 req/hari per model
- Untuk demo: cukup, karena total flow per incident = 3–4 LLM calls
- Implementasi retry + exponential backoff

### 8.4 TTS Strategy (Streaming/Chunking)

```
Pendekatan: Batch per Kalimat

[Agent 4 Output Teks]
    "Perhatian. Pengiriman SHP-2847 terdeteksi berisiko delay 4 hari."
        ↓ Split by sentence
    Chunk 1: "Perhatian."
    Chunk 2: "Pengiriman SHP-2847 terdeteksi berisiko delay 4 hari."
    Chunk 3: "Rekomendasi terbaik: reroute via Belawan."
        ↓ Parallel TTS calls
    Audio 1 → Stream ke FE → Play segera
    Audio 2 → Stream ke FE → Queue
    Audio 3 → Stream ke FE → Queue
```

**Opsi TTS API (Pilih salah satu)**:

| API | Gratis? | Streaming? | Kualitas | Bahasa Indonesia |
|-----|---------|-----------|----------|------------------|
| Edge TTS (edge-tts npm) | ✅ Gratis | ✅ Ya | ⭐⭐⭐ Baik | ✅ Ya |
| Google Cloud TTS | ⚠️ Free tier terbatas | ✅ Ya | ⭐⭐⭐⭐ Sangat baik | ✅ Ya |
| OpenAI TTS | ❌ Berbayar | ✅ Ya | ⭐⭐⭐⭐⭐ Terbaik | ✅ Ya |
| gTTS (Python/local) | ✅ Gratis | ❌ Tidak | ⭐⭐ Cukup | ✅ Ya |

**Rekomendasi**: **Edge TTS** — gratis, support streaming, kualitas suara baik, dan mendukung Bahasa Indonesia.

---

## 9. Database Design

### 9.1 Entity Relationship Diagram (ERD)

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────┐
│    User      │     │   SupplyNode     │     │    Supplier      │
├─────────────┤     ├──────────────────┤     ├──────────────────┤
│ id           │     │ id               │     │ id               │
│ name         │     │ name             │     │ name             │
│ email        │     │ type (ENUM)      │     │ contact          │
│ password     │     │ lat              │     │ location         │
│ role (ENUM)  │     │ lng              │     │ reliability (%)  │
│ createdAt    │     │ address          │     │ supplyNodeId FK  │
└─────────────┘     │ capacity         │     └──────────────────┘
                    │ currentLoad      │
                    │ status (ENUM)    │     ┌──────────────────┐
                    │ createdAt        │     │    Carrier       │
                    └──────────────────┘     ├──────────────────┤
                            │               │ id               │
                            │               │ name             │
┌──────────────────┐        │               │ contact          │
│    Shipment      │        │               │ onTimeRate (%)   │
├──────────────────┤        │               │ vehicleCount     │
│ id               │        │               │ createdAt        │
│ code (SHP-XXXX)  │        │               └──────────────────┘
│ originNodeId FK  │────────┘                       │
│ destNodeId FK    │────────┘                       │
│ carrierId FK     │────────────────────────────────┘
│ currentLat       │
│ currentLng       │        ┌──────────────────┐
│ status (ENUM)    │        │   Inventory      │
│ cargoValue       │        ├──────────────────┤
│ commodity        │        │ id               │
│ weightKg         │        │ sku              │
│ etaOriginal      │        │ productName      │
│ etaPredicted     │        │ nodeId FK        │──── SupplyNode
│ lastUpdate       │        │ currentStock     │
│ createdAt        │        │ safetyStock      │
└──────────────────┘        │ status (ENUM)    │
        │                   │ lastMovement     │
        │                   │ updatedAt        │
        │                   └──────────────────┘
        │
┌──────────────────┐        ┌──────────────────┐
│    Incident      │        │   Decision       │
├──────────────────┤        ├──────────────────┤
│ id               │        │ id               │
│ shipmentId FK    │        │ incidentId FK    │──── Incident
│ nodeId FK (opt)  │        │ optionsJson      │
│ type (ENUM)      │        │ selectedOption   │
│ description      │        │ reason           │
│ severity (ENUM)  │        │ status (ENUM)    │
│ severityReason   │        │ decidedBy FK     │──── User
│ status (ENUM)    │        │ createdAt        │
│ reportedBy FK    │──User  └──────────────────┘
│ createdAt        │
│ updatedAt        │        ┌──────────────────┐
└──────────────────┘        │  Notification    │
                            ├──────────────────┤
                            │ id               │
                            │ userId FK        │──── User
                            │ type (ENUM)      │
                            │ title            │
                            │ message          │
                            │ isRead           │
                            │ relatedId        │
                            │ createdAt        │
                            └──────────────────┘
```

### 9.2 Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============== ENUMS ==============

enum UserRole {
  ADMIN
  OPS_MANAGER
  WAREHOUSE_SUPERVISOR
  CARRIER
}

enum NodeType {
  SUPPLIER
  MANUFACTURER
  DISTRIBUTION_CENTER
  PORT
  CUSTOMER
}

enum NodeStatus {
  ACTIVE
  AT_RISK
  DISRUPTED
  OFFLINE
}

enum ShipmentStatus {
  ON_TRACK
  AT_RISK
  DELAYED
  DISRUPTED
  DELIVERED
}

enum InventoryStatus {
  CRITICAL
  NORMAL
  OVERSTOCK
}

enum IncidentType {
  VEHICLE_ACCIDENT
  CARGO_DAMAGE
  SIGNIFICANT_DELAY
  THEFT
  NATURAL_DISASTER
  SYSTEM_FAILURE
}

enum Severity {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

enum IncidentStatus {
  REPORTED
  ACKNOWLEDGED
  IN_PROGRESS
  RESOLVED
}

enum DecisionStatus {
  PENDING
  ACCEPTED
  REJECTED
}

enum NotificationType {
  CRITICAL_ALERT
  DECISION_REQUIRED
  INVENTORY_ALERT
  INCIDENT_UPDATE
  ACTION_COMPLETED
}

// ============== MODELS ==============

model User {
  id            String         @id @default(cuid())
  name          String
  email         String         @unique
  passwordHash  String
  role          UserRole       @default(OPS_MANAGER)
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  incidents     Incident[]     @relation("ReportedBy")
  decisions     Decision[]     @relation("DecidedBy")
  notifications Notification[]
}

model SupplyNode {
  id             String       @id @default(cuid())
  name           String
  type           NodeType
  lat            Float
  lng            Float
  address        String?
  capacity       Int?         // total kapasitas (unit)
  currentLoad    Int?         // load saat ini (unit)
  status         NodeStatus   @default(ACTIVE)
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt
  // Relations
  originShipments    Shipment[]  @relation("ShipmentOrigin")
  destShipments      Shipment[]  @relation("ShipmentDest")
  inventory          Inventory[]
  incidents          Incident[]
  suppliers          Supplier[]
}

model Supplier {
  id            String     @id @default(cuid())
  name          String
  contact       String?
  location      String?
  reliabilityPct Float?    // 0-100
  nodeId        String
  node          SupplyNode @relation(fields: [nodeId], references: [id])
  createdAt     DateTime   @default(now())
}

model Carrier {
  id            String     @id @default(cuid())
  name          String
  contact       String?
  onTimeRatePct Float?     // 0-100
  vehicleCount  Int?
  shipments     Shipment[]
  createdAt     DateTime   @default(now())
}

model Shipment {
  id            String          @id @default(cuid())
  code          String          @unique // SHP-XXXX
  originNodeId  String
  originNode    SupplyNode      @relation("ShipmentOrigin", fields: [originNodeId], references: [id])
  destNodeId    String
  destNode      SupplyNode      @relation("ShipmentDest", fields: [destNodeId], references: [id])
  carrierId     String
  carrier       Carrier         @relation(fields: [carrierId], references: [id])
  currentLat    Float?
  currentLng    Float?
  status        ShipmentStatus  @default(ON_TRACK)
  cargoValue    BigInt          // dalam Rupiah
  commodity     String
  weightKg      Float?
  etaOriginal   DateTime
  etaPredicted  DateTime?
  lastUpdate    DateTime        @default(now())
  createdAt     DateTime        @default(now())
  incidents     Incident[]
}

model Inventory {
  id            String          @id @default(cuid())
  sku           String
  productName   String
  nodeId        String
  node          SupplyNode      @relation(fields: [nodeId], references: [id])
  currentStock  Int
  safetyStock   Int
  status        InventoryStatus @default(NORMAL)
  lastMovement  DateTime?
  updatedAt     DateTime        @updatedAt

  @@unique([sku, nodeId]) // 1 SKU per node
}

model Incident {
  id              String          @id @default(cuid())
  shipmentId      String?
  shipment        Shipment?       @relation(fields: [shipmentId], references: [id])
  nodeId          String?
  node            SupplyNode?     @relation(fields: [nodeId], references: [id])
  type            IncidentType
  description     String
  severity        Severity?
  severityReason  String?         // AI-generated explanation
  status          IncidentStatus  @default(REPORTED)
  reportedById    String
  reportedBy      User            @relation("ReportedBy", fields: [reportedById], references: [id])
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  decisions       Decision[]
}

model Decision {
  id              String          @id @default(cuid())
  incidentId      String
  incident        Incident        @relation(fields: [incidentId], references: [id])
  optionsJson     Json            // 3 opsi dari AI (full JSON)
  selectedOption  String?         // "A" / "B" / "C" / null
  reason          String?         // alasan reject
  status          DecisionStatus  @default(PENDING)
  decidedById     String?
  decidedBy       User?           @relation("DecidedBy", fields: [decidedById], references: [id])
  createdAt       DateTime        @default(now())
}

model Notification {
  id          String            @id @default(cuid())
  userId      String
  user        User              @relation(fields: [userId], references: [id])
  type        NotificationType
  title       String
  message     String
  isRead      Boolean           @default(false)
  relatedId   String?           // ID incident/decision terkait
  createdAt   DateTime          @default(now())
}
```

### 9.3 Seed Data Summary

| Tabel | Jumlah Seed | Contoh |
|-------|-------------|--------|
| User | 4 | Admin, Ops Manager, Warehouse, Carrier |
| SupplyNode | 15 | 8 gudang + 5 supplier + 2 port di Indonesia |
| Supplier | 5 | PT Komponen Nusantara, PT Bahan Jaya, dll |
| Carrier | 3 | PT Maju Bersama Logistics, PT Cepat Kirim, dll |
| Shipment | 20 | Berbagai status (on_track, at_risk, delayed) |
| Inventory | 40 | 5 SKU × 8 gudang (beberapa critical, beberapa overstock) |
| Incident | 5 | 2 delayed, 1 damaged, 1 accident, 1 weather |
| Notification | 10 | Alert dan update terkait insiden seed |

---

## 10. Public API Integrations

### 10.1 API yang Digunakan

| API | Provider | Kegunaan | Pricing | Dipakai di Agent |
|-----|----------|----------|---------|-----------------|
| **OpenRouter** | openrouter.ai | LLM inference (multi-model) | Gratis (free tier models) | Agent 2, 3, 5, 6, 7 |
| **Edge TTS** | Microsoft (via npm `edge-tts`) | Text-to-Speech streaming | Gratis | Agent 4 |
| **Mapbox GL JS** | mapbox.com | Peta interaktif | Gratis (50K loads/bulan) | Frontend Map |
| **OpenWeatherMap** | openweathermap.org | Data cuaca real-time | Gratis (1000 calls/hari) | Agent 1 |
| **MarineTraffic / Mock** | marinetraffic.com / mock JSON | Port congestion data | Mock (free tier sangat terbatas) | Agent 1 |

### 10.2 API Integration Detail

#### OpenRouter (AI Gateway)
```
Base URL: https://openrouter.ai/api/v1/chat/completions
Auth: Bearer Token (API Key)
Format: OpenAI-compatible

Headers:
  Authorization: Bearer ${OPENROUTER_API_KEY}
  HTTP-Referer: https://nexus-app.com
  X-Title: NEXUS Supply Chain AI
```

#### OpenWeatherMap
```
Endpoint: https://api.openweathermap.org/data/2.5/weather
Params: ?lat={lat}&lon={lon}&appid={API_KEY}&units=metric
Usage: Dipanggil oleh Agent 1 untuk setiap rute shipment yang sedang dianalisis
Rate Limit: 60 calls/menit (free tier)
```

#### Edge TTS (Library, bukan REST API)
```
Package: edge-tts (npm)
Usage: Dipanggil secara programmatic dari Node.js
Voice: id-ID-ArdiNeural (Indonesia, Male) atau id-ID-GadisNeural (Indonesia, Female)
Output: Stream audio MP3
```

#### Mapbox GL JS
```
CDN / npm: mapbox-gl
Token: MAPBOX_ACCESS_TOKEN (public token, gratis)
Style: mapbox://styles/mapbox/light-v11 (sesuai clean white UI)
```

### 10.3 Fallback Strategy

| API | Jika Down/Limit | Fallback |
|-----|-----------------|----------|
| OpenRouter | Rate limit exceeded | Retry dengan model alternatif, atau tampilkan mock response |
| OpenWeatherMap | API key limit | Gunakan mock weather data dari JSON file |
| Edge TTS | Gagal generate audio | Skip TTS, tampilkan teks ringkasan saja |
| Mapbox | Token limit (sangat unlikely) | Fallback ke Leaflet + OpenStreetMap |

---

## 11. User Stories

### Epic 1: Visibility

| ID | User Story | Priority | Fase |
|----|-----------|----------|------|
| US-01 | Sebagai Ops Manager, saya ingin melihat posisi semua node & shipment di satu peta agar saya bisa monitor tanpa cek sistem berbeda | P0 | Penyisihan |
| US-02 | Sebagai Director, saya ingin melihat KPI supply chain hari ini di satu halaman | P0 | Penyisihan |
| US-03 | Sebagai Warehouse Supervisor, saya ingin tahu stok saat ini tanpa harus cek ke gudang | P1 | Penyisihan |

### Epic 2: AI Decision Support

| ID | User Story | Priority | Fase |
|----|-----------|----------|------|
| US-04 | Sebagai Ops Manager, saya ingin mendapat rekomendasi tindakan konkret (3 opsi) dari AI saat terjadi insiden | P0 | Penyisihan |
| US-05 | Sebagai Ops Manager, saya ingin AI membacakan rekomendasi secara lisan agar saya bisa multitask | P0 | Penyisihan |
| US-06 | Sebagai Director, saya ingin tahu berapa kerugian finansial jika disruption tidak ditangani | P0 | Penyisihan |

### Epic 3: Incident Management

| ID | User Story | Priority | Fase |
|----|-----------|----------|------|
| US-07 | Sebagai Ops Manager, saya ingin melaporkan insiden dan mendapat severity scoring otomatis dari AI | P1 | Penyisihan |
| US-08 | Sebagai Ops Manager, saya ingin melihat semua insiden aktif dan statusnya | P1 | Penyisihan |

### Epic 4: Simulation & Analytics (Final)

| ID | User Story | Priority | Fase |
|----|-----------|----------|------|
| US-09 | Sebagai Director, saya ingin simulasi apa yang terjadi jika gudang utama kami tutup (cascade effect) | P1 | Final |
| US-10 | Sebagai Director, saya ingin melihat trend on-time delivery dan performa carrier | P2 | Final |

---

## 12. UX Requirements

### 12.1 Design Principles

1. **Clarity First**: Informasi kritis langsung terlihat tanpa perlu scroll
2. **Action-Oriented**: Setiap halaman memiliki clear call-to-action
3. **Clean White Background**: Tampilan bersih, profesional, dan mudah dibaca
4. **Animated Feedback**: Framer Motion untuk semua transisi, loading, dan micro-interactions
5. **Progressive Disclosure**: Detail tersedia on-click, tidak overwhelm user

### 12.2 Design System

- **Font**: Inter (headings & body) + JetBrains Mono (data/numbers/code)
- **Primary Color**: `#6366F1` (Indigo)
- **Success**: `#22C55E`
- **Warning**: `#F59E0B`
- **Danger**: `#EF4444`
- **Background**: `#FFFFFF` (putih bersih)
- **Surface / Card**: `#FFFFFF` (putih, dengan shadow `shadow-sm` atau `shadow-md`)
- **Page Background**: `#F8FAFC` (off-white / slate-50, untuk kontras card di atas background)
- **Border**: `#E2E8F0` (slate-200)
- **Text Primary**: `#0F172A` (slate-900)
- **Text Secondary**: `#64748B` (slate-500)

### 12.3 Framer Motion Usage

| Komponen | Animasi |
|----------|---------|
| KPI Cards | Fade-in + slide-up staggered (delay 0.1s per card) |
| Decision Cards | Scale-in dari 0.95 → 1.0 + fade |
| Page Transitions | Fade + slide-left/right |
| Alert Feed | Animate Presence (new alert slide-in dari kanan) |
| Map Popup | Spring scale dari 0 → 1 |
| Notification Bell | Shake animation saat ada notif baru |
| Loading States | Skeleton pulse + spinner |
| Cascade Effect (Final) | Sequential color change node di peta |

### 12.4 Responsive Breakpoints

| Breakpoint | Width | Target |
|------------|-------|--------|
| Desktop | ≥ 1280px | Primary (dashboard operasional) |
| Tablet | ≥ 768px | Secondary (monitoring) |
| Mobile | ≥ 375px | Carrier portal basic |

---

## 13. Non-Functional Requirements

| Kategori | Requirement |
|----------|-------------|
| **Security** | Password hashed (bcrypt), JWT, HTTPS ready |
| **Performance** | Page load < 3s, AI response < 10s, TTS first chunk < 3s |
| **Scalability** | Arsitektur modular — agent bisa ditambah tanpa refactor |
| **Maintainability** | TypeScript end-to-end, Prisma type-safe, README lengkap |
| **Reproducibility** | `docker-compose up` → seluruh stack berjalan |
| **Observability** | Console logging untuk semua AI calls (latency, model, token usage) |

---

## 14. Docker Compose

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: nexus_db
      POSTGRES_USER: nexus
      POSTGRES_PASSWORD: nexus_secret
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U nexus"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    depends_on:
      db:
        condition: service_healthy
    environment:
      DATABASE_URL: postgresql://nexus:nexus_secret@db:5432/nexus_db
      OPENROUTER_API_KEY: ${OPENROUTER_API_KEY}
      OPENWEATHER_API_KEY: ${OPENWEATHER_API_KEY}
      MAPBOX_TOKEN: ${MAPBOX_TOKEN}
      JWT_SECRET: ${JWT_SECRET}
      NODE_ENV: production

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend
    environment:
      VITE_API_URL: http://localhost:8000
      VITE_MAPBOX_TOKEN: ${MAPBOX_TOKEN}

volumes:
  pgdata:
```

---

## 15. Risiko & Mitigasi

| Risiko | Probabilitas | Dampak | Mitigasi |
|--------|-------------|--------|----------|
| OpenRouter free model lambat/down | Medium | High | Retry + model fallback + mock AI response |
| TTS gagal generate audio | Low | Medium | Skip TTS, tampilkan teks saja |
| Mapbox token limit | Very Low | High | Fallback Leaflet + OpenStreetMap |
| OpenWeatherMap rate limit | Low | Low | Cache response + mock JSON fallback |
| Waktu tidak cukup untuk semua fitur penyisihan | Medium | High | P0 diselesaikan dulu, P2 bisa cut |
| Browser crash saat demo | Low | Critical | Test multi-browser, siapkan video recording |

---

## 16. Appendix

### A. Referensi Kompetitor

| Platform | Kelebihan | Kekurangan vs NEXUS |
|----------|-----------|---------------------|
| SAP IBP | Mature, enterprise-grade | Mahal, tidak AI-native, UI lama |
| Blue Yonder | ML-powered | Kompleks, bukan real-time decision |
| Kinaxis | Supply chain planning | Tidak ada visual map, bukan ops tool |
| project44 | Visibility excellent | Tidak ada decision engine |

### B. Glossary

| Term | Definisi |
|------|----------|
| **Disruption** | Gangguan yang menyebabkan keterlambatan atau kegagalan dalam rantai pasok |
| **Decision Engine** | Sistem AI yang men-generate opsi keputusan beserta analisis cost-benefit |
| **Cascade Effect** | Dampak berantai ketika satu node supply chain gagal |
| **SLA** | Service Level Agreement — komitmen waktu pengiriman ke customer |
| **Safety Stock** | Stok minimum yang harus selalu tersedia sebagai buffer |
| **Lane** | Rute pengiriman tetap antara dua titik (origin → destination) |
| **3PL** | Third-Party Logistics — perusahaan outsource logistik |
| **TTS** | Text-to-Speech — teknologi mengubah teks menjadi suara |
| **OpenRouter** | AI gateway yang menyediakan akses ke berbagai LLM melalui satu API |
| **Agentic Workflow** | Arsitektur AI multi-agent di mana beberapa agent spesialis berkolaborasi |

---

*Dokumen ini merupakan PRD v2.0 yang telah direvisi. Fitur dan spesifikasi dapat berubah selama development berlangsung.*
