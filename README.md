# HIDAYAH
Namoz vaqtlari, kun tartibi va Qur'on. Sayt va o'rnatiladigan ilova (PWA) bitta kod.

- Ishga tushirish: `npm ci && npm start`, so'ng http://localhost:3000. Node 22.13+.
- Internetga qo'yish: `Dockerfile` tayyor. HTTPS shart (bildirishnoma va o'rnatish uchun). `/data` doimiy disk bo'lsin: hisoblar shu yerda.
- O'zgaruvchilar: `SITE_URL` (sayt manzili), `DATA_DIR`, `PORT`, `TRUST_PROXY=1` (hosting proksisi ortida).
- Server doim yoniq tursin: bildirishnoma va @namoz_vaqti kanalini o'qish shunga bog'liq.
- Yangilanish: yangi kod serverga qo'yilsa, hamma qurilmada o'zi yangilanadi.
- Tekshiruv: `npm test`; Qur’on matni uchun `tools/check-quran.py`.
- Tafsir va Mansur tarjimasi: quranenc.com (matni o‘zgartirilmasin, manba va versiya ko‘rsatilsin, yangi versiyasi chiqsa `tools/add-quranenc.py` bilan yangilansin).
