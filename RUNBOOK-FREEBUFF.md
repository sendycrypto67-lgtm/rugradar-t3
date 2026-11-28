# RUNBOOK Freebuff: RugRadar T3 di Terminal 3, testnet saja

Paket jalan ini untuk Freebuff. Semua langkah di bawah ini mengikuti
prompt onboarding resmi Terminal 3 dan docs di https://docs.terminal3.io,
berurutan dari awal sampai selesai. Jangan improvisasi. Kalau satu langkah
tidak berperilaku seperti yang ditulis docs, berhenti, salin error persis
apa adanya beserta URL halaman docs-nya, dan laporkan. Jangan cari jalan
pintas.

Repo: https://github.com/sendycrypto67-lgtm/rugradar-t3, branch main.
Proyek ini sudah jadi di repo, jangan bangun dari nol. Scorer Node sudah
dites 9/9, kontrak TEE Rust sudah dites 9/9 dan sudah ke-build menjadi
`tee-contract/target/wasm32-wasip2/release/rugradar_policy.wasm` 176K,
sha256 `3a4bad6f932a4ca2ad222df6041c90bc472872d532652e08aed4836569b73962`.
Dashboard, quickstart, dan client T3 juga sudah ada.

Yang masih tertahan dan hanya bisa jalan di Freebuff dengan key Sendy:
registrasi kontrak di T3N, pembuatan policy map, store dan check live di
dalam TEE, serta pembuatan organisasi, agent, dan pendanaan.

## Ground rules, dari prompt resmi Terminal 3

- API key tidak pernah masuk chat. Baca hanya dari variabel environment
  `T3N_API_KEY` atau dari `.env` di Freebuff (sudah di-gitignore).
  Jangan pernah mencetaknya, memintanya, menulisnya ke kode, git,
  atau memori. Perlakukan `AGENT_API_KEY` yang dibuat nanti dengan
  cara yang sama persis.
- Testnet saja. Jangan sentuh production.
- Simpan state di `.env` supaya sesi baru bisa lanjut dari tempat
  sesi lama berhenti. Setelah tiap langkah berhasil, tambah markernya
  dan lewati langkah yang sudah ditandai selesai. Pakai nama persis ini,
  masing-masing dengan nilai `1`: `DONE_QUICKSTART`, `DONE_DEV_ENV`,
  `DONE_CREATE_ORG`, `DONE_CREATE_AGENT`, `DONE_FUND_AGENT`,
  `DONE_BUILD`, `DONE_REGISTER`, `DONE_STORE`, `DONE_GRANT`,
  `DONE_CHECK`, `DONE_TRY_STORE`, `DONE_LOG`, `DONE_TEST`.
- Membuat organisasi, membuat agent, mendanai agent, dan mendaftarkan
  kontrak tidak boleh jalan dua kali.
- `.gitignore` harus mencantumkan `.env` dan `agent-output.tmp`.
  Keduanya sudah ada di repo ini, cek lagi sebelum commit apa pun.
- Key masuk `.env` di Freebuff saja. Jangan commit `.env`. Jangan
  kirim key ke chat Muse. Jangan commit key ke file apa pun, termasuk
  file contoh, log, dan screenshot.

## 0. Prasyarat, cek dulu sebelum apa pun

Jalankan dan catat hasilnya. Semua harus lolos sebelum lanjut.

```bash
node --version    # harus 22 atau lebih baru, di mesin referensi 24.22.1
git --version
rustc --version   # di mesin referensi 1.100.1
cargo --version   # di mesin referensi 1.100.1
rustup target list --installed  # harus ada wasm32-wasip2
```

Catatan: di beberapa mesin, Rust terpasang di `~/.cargo/bin` tapi belum
ada di `PATH`. Kalau `cargo: command not found`, jalankan dulu
`export PATH="$HOME/.cargo/bin:$PATH"`, jangan install ulang Rust.

Cek host ini bisa dijangkau. Kalau satu tidak bisa, berhenti dan beri
tahu host mana yang harus diizinkan di pengaturan jaringan:

- `cn-api.sg.testnet.t3n.terminal3.io`
- `docs.terminal3.io`
- `github.com`
- `registry.npmjs.org`

Hasil cek di mesin referensi, 28 Nov 2026: keempat host menjawab.
`cn-api.sg.testnet.t3n.terminal3.io` menjawab 404 di path root, itu
normal untuk node API, yang penting hostnya menjawab, bukan 404-nya.

Lalu siapkan repo dan environment:

```bash
git clone https://github.com/sendycrypto67-lgtm/rugradar-t3.git
cd rugradar-t3
npm install
cp .env.example .env
```

Isi `.env` dengan key Sendy di Freebuff saja. Lalu cek hanya statusnya,
jangan pernah mencetak nilainya: laporkan hanya `set` atau `not set`
untuk `T3N_API_KEY`. Kalau `not set`, berhenti dan minta Sendy
memasukkannya di pengaturan environment Freebuff, lalu mulai sesi baru.

## 1. Quickstart, konek dan autentikasi

Halaman: https://docs.terminal3.io/developers/adk/get-started/quickstart,
tab "I'll write the code myself".

```bash
npx tsx --env-file=.env src/t3/quickstart.ts
```

File `src/t3/quickstart.ts` di repo ini sudah mengikuti halaman itu.
Yang harus keluar: `Connected as: did:t3n:...`. Catat DID itu, itu
adalah tenant DID. Tambah `DONE_QUICKSTART=1` ke `.env`.

## 2. Set up dev env

Halaman: https://docs.terminal3.io/developers/adk/get-started/prerequisites/set-up-dev-env

Ikuti halaman itu apa adanya. SDK `@terminal3/t3n-sdk` sudah terpasang
di repo ini (5.44.1, tanpa pin versi). Tambah `DONE_DEV_ENV=1` ke
`.env` setelah langkah ini selesai.

## 3. Buat organisasi RugRadar, sekali saja

Halaman: https://docs.terminal3.io/developers/adk/get-started/create-organisation

Sebelum membuat apa pun, cek `.env`. Kalau `ORG_DID` sudah ada, pakai
itu. Kalau belum, list organisasi dengan
`(await t3n.myOrgs()).map(d => d.value)` dan pakai satu organisasi
yang kamu admin. Buat baru hanya kalau tidak ada sama sekali, karena
membuat organisasi tidak idempotent dan punya beberapa organisasi
merusak activity log.

```bash
npx tsx --env-file=.env src/t3/quickstart.ts --org
```

Perintah ini membuat organisasi bernama `RugRadar T3` dan mencetak
DID-nya. Simpan sebagai `ORG_DID` di `.env`. Tambah
`DONE_CREATE_ORG=1` ke `.env`.

## 4. Buat agent, sekali saja

Masih di halaman yang sama dengan langkah 3.

```bash
npx tsx --env-file=.env src/t3/quickstart.ts --agent
```

Perintah ini membuat agent bernama `RugRadar Checker` lewat
organisasi di langkah 3. Output run ini mencetak API key agent satu
kali. Kirim output run itu ke file `agent-output.tmp` yang sudah
di-gitignore, salin `ORG_DID`, `AGENT_DID`, dan `AGENT_API_KEY` ke
`.env`, lalu hapus file itu. Jangan pernah menampilkan `AGENT_API_KEY`
di chat, log, atau laporan. Tambah `DONE_CREATE_AGENT=1` ke `.env`.

## 5. Danai agent dengan 5 kredit, sekali saja

Masih di halaman yang sama dengan langkah 3.

```bash
npx tsx --env-file=.env src/t3/quickstart.ts --fund-agent
```

Ini mendanai agent dengan 5 kredit dari saldo sendiri. Tambah
`DONE_FUND_AGENT=1` ke `.env`. Cek saldo dengan
`formatTokens((await t3n.getBalance()).available)` dan catat sisanya.
Seluruh panduan ini memakai sekitar 3.000 test credits.

## 6. Build kontrak TEE, verifikasi ulang

Halaman: https://docs.terminal3.io/developers/adk/get-started/walkthrough/write-contract
dan https://docs.terminal3.io/developers/adk/get-started/walkthrough/build-contract

Kontrak sudah ditulis di `tee-contract/`, berbasis starter resmi
`Terminal-3/agent-vault-starter`. Jangan tulis ulang. Verifikasi ulang:

```bash
cd tee-contract
cargo test
cargo build --target wasm32-wasip2 --release
```

Yang harus keluar: `cargo test` 9/9 lolos, build berhasil, dan file
`target/wasm32-wasip2/release/rugradar_policy.wasm` 176K dengan sha256
yang sama seperti di atas. Tambah `DONE_BUILD=1` ke `.env` di root
repo, lalu kembali ke root repo dengan `cd ..`.

Catatan tentang halaman write-contract: halaman itu menyuruh clone
`agent-vault-starter` di samping proyek. Di repo ini, bagian `wit`
yang dibutuhkan sudah di-vendor di `tee-contract/wit/deps/`, jadi
tidak perlu clone ulang. Kalau halaman itu berubah, ikuti halaman
itu dan laporkan perbedaannya, jangan diam-diam mengganti kontrak.

## 7. Daftarkan kontrak, sekali saja

Halaman: https://docs.terminal3.io/developers/adk/get-started/walkthrough/register-contract

Daftarkan kontrak dengan `registerContract` di `src/t3/client.js`,
tail `rugradar-policy`, versi `0.1.0`, dari file WASM langkah 6.
Salin contract id yang dicetak run registrasi ke `.env` sebagai
`CONTRACT_ID`, karena id itu tidak bisa dicari lagi nanti. Tambah
`DONE_REGISTER=1` ke `.env`.

Peringatan penting: `runTeeCheck` di `src/t3/client.js` saat ini
mendaftarkan kontrak setiap kali dipanggil. Itu harus diperbaiki
dulu di Freebuff: kalau `CONTRACT_ID` sudah ada di `.env`, pakai
id itu dan jangan daftar lagi. Daftarkan kontrak hanya sekali,
lalu commit perbaikan itu ke repo.

## 8. Buat policy map dan simpan policy contoh

Halaman: https://docs.terminal3.io/developers/adk/get-started/walkthrough/invoke-contract

Buat map `rugradar-policy` dengan `ensurePolicyMap` di
`src/t3/client.js`. Map itu private, hanya kontrak yang terdaftar
yang boleh membaca dan menulis. Lalu simpan policy contoh dari
`tee-contract/examples/policy.json` lewat fungsi `store` di kontrak:

```json
{"max_buy_tax_bps":1000,"max_sell_tax_bps":1000,"max_top_holder_bps":1000,"min_liquidity_usd":1000,"require_not_honeypot":true}
```

Artinya: pajak beli dan jual maksimal 10 persen, top holder maksimal
10 persen, tolak honeypot, likuiditas minimal US$1.000. Policy
disimpan tersegel dan tidak pernah dikembalikan ke pemanggil.
Tambah `DONE_STORE=1` ke `.env`.

Halaman invoke-contract juga menyebut run `--store`, `--grant`,
`--check`, `--try-store`, dan `--log`, masing-masing di run sendiri.
Di repo ini, fungsi yang ada adalah `store`, `check`, dan `forget`
di `src/t3/client.js`. Petakan tiap flag docs ke fungsi yang ada di
repo ini. Kalau satu flag tidak ada padanannya di repo ini, berhenti
dan laporkan ketidakcocokan persis itu beserta URL halamannya, jangan
mengarang flag baru. Tambah marker `DONE_GRANT`, `DONE_TRY_STORE`,
dan `DONE_LOG` hanya untuk langkah yang benar-benar sudah jalan.

## 9. Satu TEE check live, CAKE di BSC

Masih di halaman invoke-contract, dan halaman test:
https://docs.terminal3.io/developers/adk/get-started/walkthrough/test

```bash
node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82
```

Perintah ini mengambil data live GoPlus dan DexScreener untuk CAKE,
menghitung skor lokal, lalu menjalankan satu TEE check. Hasil lokal
yang sudah terverifikasi tanpa key, 28 Nov 2026: WASPADA, trust
75/100, grade B, risk 25, alasan mintable, harga US$1.54, likuiditas
sekitar US$745.000, DEX Pancakeswap. Hasil TEE harus sama dengan
skor lokal itu, karena aturan skornya sama persis. Yang boleh keluar
dari TEE hanya `acceptable`, score band, verdict, dan enam boolean.
Policy tidak boleh muncul di output. Tambah `DONE_CHECK=1` ke `.env`.

## 10. Test dan aktifkan TEE di dashboard

```bash
npm test
```

Harus 9/9 lolos. Tambah `DONE_TEST=1` ke `.env`.

Lalu aktifkan TEE check di dashboard dan verifikasi:

```bash
RUGRADAR_TEE_ACTIVE=1 node src/server.js
curl -s http://localhost:3000/api/health
curl -s http://localhost:3000/api/trust/bsc/0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82
```

`GET /api/health` harus menjawab `tee_active: true`. Kalau masih
`false`, TEE belum live, jangan klaim sudah live.

## 11. Push ke GitHub

```bash
git status
git add RUNBOOK-FREEBUFF.md README.md src/t3/client.js .gitignore
git commit -m "RugRadar T3: Freebuff runbook, TEE contract registered, live check verified"
git push origin main
```

Sebelum commit, cek `git status` dengan teliti. Yang tidak boleh
masuk commit: `.env`, `agent-output.tmp`, `node_modules/`,
`data/*.jsonl`, `tee-contract/target/`, dan file apa pun yang berisi
key. Kalau ada satu saja yang muncul di `git status`, berhenti dan
perbaiki `.gitignore` dulu.

## Environment yang dibutuhkan

| Nama | Dari mana | Disimpan di |
|---|---|---|
| `T3N_API_KEY` | Claim page Terminal 3, tampil sekali | `.env` di Freebuff saja |
| `T3N_PRIVATE_KEY` | Key yang sama dengan `T3N_API_KEY` | `.env` di Freebuff saja |
| `ORG_DID` | Output langkah 3, `did:t3n:...` | `.env` |
| `AGENT_DID` | Output langkah 4, `did:t3n:...` | `.env` |
| `AGENT_API_KEY` | Output langkah 4, tampil sekali | `.env`, jangan pernah ditampilkan |
| `CONTRACT_ID` | Output langkah 7, tidak bisa dicari lagi | `.env` |
| `DONE_*` | Marker tiap langkah di atas | `.env` |

## Yang harus dilaporkan kembali ke Muse

Laporkan hanya ini, tidak lebih:

- Tenant DID, `did:t3n:...` dari langkah 1
- Organisation DID, dari langkah 3
- Agent DID, dari langkah 4, tanpa API key-nya
- Nama kontrak, `rugradar-policy`, versi `0.1.0`
- Contract ID, dari langkah 7
- Hasil check TEE langkah 9: `acceptable`, score band, verdict,
  dan apakah sama dengan skor lokal WASPADA 75 grade B
- Saldo tersisa, dari `formatTokens((await t3n.getBalance()).available)`
- Link commit GitHub setelah push langkah 11

DID dan contract ID aman dibagikan. Key tidak pernah dibagikan.

## Kalau satu langkah gagal

Berhenti di langkah itu. Salin error persis apa adanya, sebut URL
halaman docs yang sedang diikuti, dan sebut langkah runbook yang
sedang jalan. Jangan coba jalan pintas, jangan ulangi langkah
pembuatan organisasi, agent, pendanaan, atau registrasi kontrak
yang sudah ditandai selesai di `.env`.
