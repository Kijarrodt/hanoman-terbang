# Hanoman Terbang: Mencari Sanjivani

Game 3D playable di browser untuk kampanye **Meshy Earn "Game On"**
(4 Des 2026 – 3 Jan 2027 UTC). Dibuat sebagai file statis — tanpa build step,
siap di-host di GitHub Pages / itch.io.

## Cara main

- **Tujuan:** Laksmana terluka — Hanoman terbang ke Gunung Dronagiri mencari
  daun Sanjivani. Kumpulkan **8 daun Sanjivani bercahaya** atau capai
  **gerbang gunung** di ujung lembah (1.200 m) untuk menang.
- **Hindari panah raksasa** — 3 kali kena, permainan berakhir.
- **Keyboard:** tombol panah / WASD untuk terbang, **P** jeda, Enter mulai.
- **HP / layar sentuh:** seret jari untuk mengarahkan Hanoman.
- Satu run ±60–90 detik. HUD menampilkan daun (x/8), hati (3), jarak, skor,
  dan waktu. Layar menang/kalah menampilkan statistik + tombol main lagi.

## File

| File | Keterangan |
| --- | --- |
| `index.html` | Halaman game + HUD + layar menu/menang/kalah |
| `game.js` | Semua logika game (Three.js) |
| `../hanoman.glb` | Model hero Hanoman dari Meshy (19 MB, 261.372 faces) |
| `../hanoman-concept.png` | Gambar konsep model |

## Model hero (MODEL_SWAP)

Model dimuat lewat blok `MODEL_SWAP` di atas `game.js`:

- Jalur: `../hanoman.glb` (cadangan `./hanoman.glb`).
- **Orientasi terverifikasi** dari render ortho (4 Des 2026): model Meshy sudah
  berpose terbang horizontal, wajah menghadap +Z, kepala ke +Y. Jadi
  `rotation.y = Math.PI` supaya wajah menghadap −Z (arah terbang) dan kamera
  di belakang melihat punggungnya. Skala 1.2 (≈2,3 unit di game).
- Kalau GLB gagal dimuat, game otomatis memakai placeholder prosedural
  (Hanoman dari primitif) — tidak pernah layar kosong. Placeholder juga
  tampil sesaat selagi GLB 19 MB diunduh.

## Tampilan portrait (YouTube Short)

Game responsif penuh:

- Kamera menyesuaikan aspek: di portrait (aspek < 0,9) FOV 78° dan jarak
  13,5 (landscape 62° / 9,5) supaya koridor terbang (x ±6) tetap terlihat
  penuh di layar tegak 720×1280.
- HUD membungkus (wrap) dan mengecil di portrait; panel menu/menang/kalah
  menyesuaikan lebar layar; tombol jeda di kanan bawah (tidak menutupi HUD).
- Kontrol sentuh drag memakai seluruh layar — enak di HP sempit.

## Teknologi

- Three.js **0.160.0** via CDN (import map, jsdelivr) + GLTFLoader.
- Tanpa aset eksternal lain — gunung, pohon, awan, daun, panah, gerbang
  dibuat prosedural di kode. Semua path relatif (aman di GitHub Pages).

## Menjalankan lokal

```bash
cd ~/workspace/meshy-game-on
python3 -m http.server 8471
# buka http://127.0.0.1:8471/hanoman-terbang/
```

## Catatan kampanye (untuk video submit)

- Video submit: YouTube (Short vertikal 720×1280, ≥30 dtk) — **bukan Reels**.
- Video wajib berisi: sumber yang di-remix (Ramayana) + Meshy membuat aset +
  ≥3 klip gameplay berbeda + narasi/caption; tag `#MeshyCreator` + `@MeshyAI` +
  `#ad`; shoutout Meshy; link main di deskripsi.
- Maksimal 3 video per kreator. Video disetujui = 200 kredit (tanpa uang tunai);
  uang hanya dari views (5 rb = $10 … 1 jt = $400/video).
