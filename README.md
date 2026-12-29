# HIDAYAH
Namoz vaqtlari, kun tartibi va Qur'on. Sayt va o'rnatiladigan ilova (PWA) bitta kod. Cloudflare Workers'da bepul ishlaydi.

- Sinash: `npm ci && npm run dev`, so'ng http://localhost:3000.
- Internetga qo'yish: Cloudflare → Workers & Pages → Create application → GitHub → `hidayah` → Save and Deploy. Shundan keyin `main` ga tushgan har bir o'zgarish o'zi chiqadi.
- `public/` sayt, `worker/` server (hisob, sinxronlash, bildirishnoma, @namoz_vaqti), `tools/` Qur'on matnini yig'ish va tekshirish.
- Tekshiruv: `npm test`; Qur'on matni uchun `tools/check-quran.py`.
- Tafsir va Mansur tarjimasi: quranenc.com. Matni o'zgartirilmasin, manba va versiya ko'rsatilsin, yangi versiyasi chiqsa `tools/add-quranenc.py` bilan yangilansin.
