LUMI Player Vitals Reader

Version: 0.1.0
Phase: 15C.9A

Purpose

Menyediakan pembacaan Health dan Hunger pemain melalui komponen Minecraft.

Supported Components

Component ID| Data
"minecraft:health"| Current health
"minecraft:hunger"| Current hunger

Data Contract

"readPlayerVitals(player)" menghasilkan:

- "health": nilai Health atau "null".
- "hunger": nilai Hunger atau "null".
- "healthAvailable": apakah Health berhasil dibaca.
- "hungerAvailable": apakah Hunger berhasil dibaca.

Safety

- Memeriksa keberadaan player.
- Memeriksa keberadaan "getComponent".
- Menolak nilai non-number, negatif, dan non-finite.
- Menangani komponen yang tidak tersedia.
- Menangani error ketika komponen dibaca.
- Tidak membuat nilai pengganti untuk data yang tidak tersedia.

Current Limitations

Reader ini belum terhubung ke World screen. Integrasi UI akan dilakukan pada 15C.9B.

Data belum diverifikasi langsung di Minecraft Android.

Tests

"player-vitals-reader.test.mjs" mencakup pembacaan normal, komponen hilang, player invalid, nilai tidak valid, error komponen, dan nilai nol.
