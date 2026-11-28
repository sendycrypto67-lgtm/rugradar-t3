# RugRadar T3

Cek keamanan token gratis, tanpa signup dan tanpa wallet, dengan policy
risiko privat yang ditegakkan di dalam kontrak TEE Terminal 3.

Dibangun untuk **Terminal 3 Build+Scale Agent Micro Grant** di DoraHacks,
deadline **24 Desember 2026 jam 22.59 WIB**. Hadiah total US$1.800 untuk
2 builder teratas. Penilaian 80 persen traction dan 20 persen visibilitas
online.

## Apa itu RugRadar T3

RugRadar sudah ada sebagai bot Telegram: cek honeypot, pajak beli dan
jual, mintable, hidden owner, proxy, holder, plus logo dan data pasar
DexScreener, dalam 2 bahasa, limit 10 cek per user per hari. RugRadar T3
adalah adaptasi bot itu menjadi alat publik gratis di web, dengan satu
tambahan penting: **policy risiko privat di dalam TEE**.

Cara kerja:

1. Kamu paste alamat kontrak token, pilih chain, dan dapat score card:
   verdict AMAN, WASPADA, atau BAHAYA, trust score 0-100, grade A sampai
   D, plus harga, likuiditas, volume 24 jam, dan DEX dari DexScreener.
2. Data keamanan diambil live dari GoPlus, data pasar live dari
   DexScreener. Keduanya gratis dan tanpa API key.
3. Kamu bisa menyimpan policy risiko privatmu sendiri, misalnya pajak
   beli maksimal 10 persen, top holder maksimal 10 persen, tolak
   honeypot, likuiditas minimal US$1.000. Policy itu tersegel di tenant
   map `z:<tid>:rugradar-policy` dan hanya dibaca di dalam enclave.
4. Agent yang bertanya "apakah token ini boleh dibeli menurut policy
   saya?" hanya mendapat jawaban `acceptable` plus score band dan
   verdict. Agent tidak pernah melihat nilai policy kamu.

## Kenapa Terminal 3 cocok

- Policy dan watchlist adalah data privat yang sensitif. Kalau policy
  bocor, orang lain tahu ambang belimu dan bisa memanfaatkannya.
- Di Terminal 3, policy disimpan tersegel dan kuncinya adalah DID
  pemanggil, bukan alamat yang diambil dari input. `store` dan `forget`
  menolak panggilan delegasi, jadi agent tidak bisa menimpa policy yang
  dipakai untuk menilainya.
- Kontrak ini tidak mengimpor HTTP. Tidak ada jalur bagi policy untuk
  keluar dari enclave lewat kontrak ini.
- Setiap cek tercatat di `data/checks.jsonl` sebagai bukti traction:
  total cek, user unik (hash dari IP plus user agent, IP mentah tidak
  pernah disimpan), dan token yang paling sering dicek. Itu yang dinilai
  80 persen oleh juri.

## Scoring

Aturan yang sama persis dengan bot RugRadar (`token-check-bot/goplus.py`),
diimplementasikan dua kali dan harus selalu sama: `src/scorer.js` dan
`tee-contract/src/logic.rs`.

- Verdict **BAHAYA** kalau honeypot atau tidak bisa dijual semua.
- Verdict **WASPADA** kalau pajak beli atau jual di atas 10 persen,
  mintable, hidden owner, atau proxy. Selain itu **AMAN**.
- Risk score 0-100: honeypot atau tidak bisa dijual semua langsung 100,
  mintable 25, hidden owner 20, proxy 20, pajak di atas 10 persen 15
  tiap sisi, top holder di atas 10 persen 10, creator di atas 10 persen
  10, maksimal 100. Trust score adalah 100 dikurangi risk. Grade A
  minimal 80, B minimal 60, C minimal 40, selain itu D.

## Quickstart (tanpa kunci T3)

```bash
npm install
npm test            # unit test scorer, 9/9
node src/server.js  # dashboard di http://localhost:3000
```

API:

- `GET /` dashboard
- `GET /api/trust/:chain/:address` score card live, contoh:
  `/api/trust/bsc/0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`
- `GET /api/leaderboard` total cek, user unik, token teratas
- `GET /api/health` status, termasuk status TEE

Chain yang didukung: `bsc`, `eth`, `base`, `arbitrum`, `polygon`,
`optimism`, `solana`.

## Cara klaim kunci T3

Kunci harus diklaim Sendy sendiri lewat browser pribadinya, karena kunci
hanya tampil sekali:

1. Buka https://www.terminal3.io/claim-page di browser pribadi, sign in
   dengan email kerja. Kamu langsung dapat API key dan test credits,
   tanpa menunggu approval.
2. Simpan kunci di shell, jangan pernah di file atau repo:
   `export T3N_API_KEY="<key>"` dan `export T3N_PRIVATE_KEY="<key>"`.
   Keduanya adalah private key dari wallet ETH yang didaftarkan ke T3.
3. Buat organisasi (wajib walau solo), buat agent lewat organisasi itu,
   dan danai agent dengan 5 kredit:
   ```bash
   npx tsx src/t3/quickstart.ts
   npx tsx src/t3/quickstart.ts --org
   npx tsx src/t3/quickstart.ts --agent
   npx tsx src/t3/quickstart.ts --fund-agent
   ```
   ApiKey agent hanya tampil sekali, simpan terenkripsi langsung.
4. Daftarkan kontrak, buat policy map, simpan policy, lalu jalankan
   satu TEE check live:
   ```bash
   node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82
   ```
5. Aktifkan TEE check di dashboard dengan `RUGRADAR_TEE_ACTIVE=1`,
   setelah langkah 4 berhasil.

Detail alur dan catatan API ada di `src/t3/README.md` dan
`tee-contract/README.md`. Catatan API itu diverifikasi terhadap
`@terminal3/t3n-sdk` 5.44.1 yang terpasang, bukan ditebak dari
walkthrough lama. Satu koreksi penting: `TenantMapsNamespace` di 5.44.1
tidak punya `list()`, jadi keberadaan map dicek dengan
`maps.getStatus(tail)`, di mana `"absent"` berarti nama map masih bebas.

## Jalur Freebuff, key tetap di Freebuff

Kunci T3 diklaim Sendy sendiri dan disimpan Sendy. Muse tidak bisa
sambung langsung ke API Terminal 3, karena tiap request harus
ditandatangani, bukan sekadar key di header, jadi jalur yang dipilih
adalah Freebuff.

Freebuff yang menjalankan prompt onboarding T3 di repo ini, dengan
key di `.env` Freebuff saja. Langkah lengkapnya ada di
`RUNBOOK-FREEBUFF.md`, testnet saja, berurutan dari quickstart,
buat organisasi RugRadar, buat agent, danai 5 kredit, daftarkan
kontrak TEE yang sudah ada, simpan policy contoh, cek CAKE di BSC,
lalu push ke GitHub.

Aturan yang sama berlaku di Freebuff: key tidak pernah masuk chat,
tidak pernah dicetak, tidak pernah di-commit ke file apa pun.
Yang dilaporkan kembali ke Muse hanya DID, contract ID, dan hasil
cek, ketiganya aman dibagikan. Jangan pernah kirim key sementara
ke Muse, jalur itu tidak dipakai.

## Status verifikasi, 28 Nov 2026

Semua ini dijalankan dan dicek di mesin ini, sebelum laporan ini ditulis:

- `node --test test/scorer.test.js`: **9/9 lolos**.
- `cargo test` di `tee-contract/`: **9/9 lolos**.
- `cargo build --target wasm32-wasip2 --release`: **berhasil**,
  `rugradar_policy.wasm` 176K, sha256
  `3a4bad6f932a4ca2ad222df6041c90bc472872d532652e08aed4836569b73962`.
- Server lokal di port 3000: `GET /api/health` menjawab `ok: true`,
  `tee_active: false`, dengan catatan jujur bahwa TEE check belum aktif.
- Satu cek token nyata, CAKE di BSC
  (`0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`): GoPlus dan DexScreener
  live menjawab. Hasil: **WASPADA, trust 75/100, grade B, risk 25**,
  alasan mintable, harga US$1.54, likuiditas US$745.917,40, DEX
  Pancakeswap, volume 24 jam US$621.072,95. Alamat yang salah format
  dijawab 400 dengan pesan yang jelas.
- `GET /api/leaderboard` setelah cek itu: total cek 1, user unik 1,
  token teratas CAKE. Log cek lalu dikosongkan supaya leaderboard
  publik mulai dari nol untuk user asli.
- `npx tsx src/t3/quickstart.ts` tanpa kunci: gagal dengan pesan yang
  jelas, minta `T3N_API_KEY`, tidak crash.

Yang **belum** terverifikasi, karena butuh kunci T3: registrasi kontrak
di T3N, pembuatan policy map, `store` dan `check` live di dalam TEE,
dan pembuatan organisasi, agent, dan pendanaan. Kode untuk semua itu
sudah ditulis mengikuti docs dan SDK 5.44.1 yang terpasang, tapi belum
dijalankan. Jangan klaim TEE live sebelum langkah itu berhasil.

## Checklist submit DoraHacks

- [x] Repo dan kode inti jalan, test hijau, build WASM berhasil
- [x] Dashboard publik gratis, tanpa signup dan tanpa wallet
- [x] Score card live dari GoPlus dan DexScreener
- [ ] Kunci T3 diklaim dan kontrak terdaftar, TEE check live
- [x] Repo publik di GitHub:
  https://github.com/sendycrypto67-lgtm/rugradar-t3, branch main,
  25 file ter-upload 28 Nov 2026
- [ ] Video demo (belum dibuat)
- [ ] Submit ke DoraHacks, repo plus video demo
- [ ] Traction push sampai 24 Des 2026 (lihat rencana di bawah)

## Rencana traction

Penilaian 80 persen traction, jadi produknya dibuat gratis dan gampang
dibagikan:

1. **Dashboard publik** sebagai kanal utama. Tempel link cek di setiap
   posting, supaya satu klik langsung ke score card token itu.
2. **Bot Telegram RugRadar** sebagai kanal kedua, setelah VPS bisa
   di-SSH lagi dan bot di-redeploy. Bot yang sama, aturan skor yang
   sama, dan setiap cek bot bisa mengarah ke dashboard.
3. **Posting X dengan score card.** Setiap posting menunjukkan satu
   token nyata, verdict dan trust score-nya, plus link cek. Bukan
   posting kosong, dan bukan spam massal. Targetnya token yang sedang
   ramai dibicarakan, karena orang mengecek sebelum beli.
4. **Leaderboard sebagai bukti.** `GET /api/leaderboard` menunjukkan
   total cek dan user unik. Angka itu yang dilaporkan ke juri, bukan
   klaim tanpa data. Kredit T3 yang dipakai lintas DID unik juga
   tercatat dari pemakaian TEE check setelah aktif.

## Blocker yang jujur

1. **Butuh kunci T3 yang diklaim Sendy sendiri.** Muse tidak bisa
   klaim kunci ini: claim page butuh sign in lewat browser pribadi
   Sendy, dan kunci hanya tampil sekali. Tanpa kunci ini, TEE check
   tidak bisa diaktifkan, dan submission hanya bisa mengandalkan scorer
   lokal plus kontrak WASM yang sudah terbuild tapi belum terdaftar.
2. **Butuh VPS bisa di-SSH lagi untuk redeploy bot Telegram.**
   Server Altare lama sudah dihapus 28 Nov, dan SSH ke server baru
   `topnod-test-2` masih di-reset proxy. Bot Telegram RugRadar sekarang
   mati. Dashboard web tidak butuh VPS itu, tapi kanal traction bot
   Telegram tertahan sampai SSH bisa.
3. **Video demo belum dibuat.** Butuh rekaman dashboard, satu cek
   token live, dan penjelasan TEE, sekitar 2 menit.
4. **Repo sudah di GitHub, runbook Freebuff sudah ada.** Langkah
   yang masih tertahan hanya eksekusi live di Freebuff dengan key
   Sendy, lihat `RUNBOOK-FREEBUFF.md`.

## Struktur proyek

```
rugradar-t3/
  package.json            Node project, @terminal3/t3n-sdk terbaru, tsx
  public/index.html       Dashboard
  src/scorer.js           Port scorer RugRadar (GoPlus), plus toSignals
  src/goplus.js           Fetch live GoPlus dan DexScreener, tanpa key
  src/server.js           Dashboard dan API, log traction
  src/t3/quickstart.ts    Docs Quickstart, plus org, agent, fund
  src/t3/client.js        Authenticate, policy map, checkAgent
  src/t3/run-check.mjs    CLI satu TEE check untuk token nyata
  test/scorer.test.js     Unit test scorer, 9 kasus
  tee-contract/           Kontrak TEE Rust ke WASM
    Cargo.toml
    wit/world.wit         world rugradar-policy, host 2.4.0 dan 2.0.0
    wit/deps/             Vendored dari agent-vault-starter
    src/logic.rs          Policy dan scoring murni
    src/lib.rs            Guest entry point, wasm32 only
    tests/logic.rs        Test native, 9 kasus
    examples/             Contoh policy dan signals JSON
```

## Keamanan

- Semua secret hanya lewat environment: `T3N_API_KEY`,
  `T3N_PRIVATE_KEY`, `ORG_DID`, `AGENT_DID`, `AGENT_API_KEY`.
  Tidak ada secret di file, repo, log, atau laporan.
- Policy tidak pernah dikembalikan, di-log, atau dimasukkan ke pesan
  error oleh kontrak. Yang keluar dari TEE hanya `acceptable`, score
  band, verdict, dan enam boolean.
- Cek publik tidak menyimpan IP mentah, hanya hash client untuk
  menghitung user unik.
