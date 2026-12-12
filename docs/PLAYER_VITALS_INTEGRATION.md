# 15C.9B - Player Vitals UI Integration

**Status:** Implementation Prepared  
**Phase:** 15C - LUMI Interface

---

## 1. Objective

Mengintegrasikan data Health dan Hunger pemain Minecraft ke dalam halaman World pada interface LUMI.

Data dibaca ketika halaman World ditampilkan.

## 2. File Changes

| File | Action |
|---|---|
| `addon/behavior_pack/src/interface/interface-renderer.ts` | Update |
| `addon/behavior_pack/tests/interface-world-vitals.test.mjs` | Create |
| `docs/PLAYER_VITALS_INTEGRATION.md` | Create |

## 3. Features

### 3.1 Player Vitals Reader

Menggunakan fungsi `readPlayerVitals(player)` untuk membaca:

- Health pemain.
- Hunger pemain.
- Ketersediaan komponen.
- Validitas nilai komponen.

### 3.2 World Interface

Halaman World menampilkan:

| Information | Display |
|---|---|
| Health | Current health value |
| Hunger | Current hunger value |
| Vitals Status | Available / Partially Available |
| Data Status | Player data availability |

### 3.3 Error Handling

- Komponen tidak tersedia akan ditampilkan sebagai `Unavailable`.
- Nilai tidak valid tidak akan digunakan.
- Player tidak valid akan menghasilkan data unavailable.
- Kesalahan pembacaan tidak boleh menyebabkan interface crash.

## 4. Testing

Test file:

`addon/behavior_pack/tests/interface-world-vitals.test.mjs`

Test coverage:

- [x] Health and Hunger available.
- [x] Missing components.
- [x] Partial component availability.
- [x] Player without `getComponent`.
- [x] Invalid component values.

## 5. Technical Limitations

- Data dibaca secara on-demand.
- Belum menggunakan real-time polling.
- Automated tests belum membuktikan kompatibilitas runtime Minecraft Android.
- In-game verification masih diperlukan.

## 6. Commit Message

feat(interface): display player health and hunger

## 7. Next Development

**15C.9C - Player Inventory Reader**

Target berikutnya adalah membaca informasi inventory pemain dan mempersiapkannya untuk ditampilkan melalui interface LUMI.
