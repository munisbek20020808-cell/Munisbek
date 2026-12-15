# SMM Arena — jonli viktorina (50+ o'yinchi)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/munisbek20020808-cell/Munisbek)

O'quvchilar telefondan **akkauntsiz** kiradi: havolani ochadi yoki QR kodni skanerlaydi, ismini yozadi.
Katta ekranda savol, javoblar diagrammasi va har savoldan keyin o'zgaradigan reyting chiqadi.

- O'quvchi sahifasi: `https://SIZNING-MANZIL/`
- Boshqaruvchi (o'qituvchi): `https://SIZNING-MANZIL/host` — parol bilan

## Internetga joylash (bepul, ~10 daqiqa, bir marta)

### 1. GitHub'ga yuklash
1. https://github.com da akkaunt oching (bor bo'lsa — kiring).
2. O'ng yuqorida **+** → **New repository** → nomi: `smm-arena` → **Create repository**.
3. Ochilgan sahifada **uploading an existing file** havolasini bosing.
4. Zip ichidagi **barcha fayl va `public` papkasini** sudrab tashlang (`node_modules` kerak emas).
5. **Commit changes** tugmasini bosing.

### 2. Render'da ishga tushirish
1. https://render.com → **Get Started** → **GitHub bilan kiring**.
2. **New +** → **Blueprint** → `smm-arena` repozitoriyasini tanlang.
3. `HOST_PASSWORD` so'raladi — **o'zingiz parol o'ylab yozing** (o'quvchilarga aytmang).
4. **Apply / Deploy** bosing. 2–4 daqiqadan keyin `https://smm-arena-xxxx.onrender.com` manzili chiqadi.

> Blueprint ishlamasa: **New +** → **Web Service** → repozitoriyani tanlang →
> Build command: `npm install` · Start command: `npm start` · Instance type: **Free** →
> **Environment** bo'limida `HOST_PASSWORD` qo'shing → **Deploy**.

## Darsda
1. Darsdan **5 daqiqa oldin** `.../host` ni oching va parolni kiriting
   (bepul server 15 daqiqa ishlatilmasa "uxlaydi", birinchi ochilishi ~1 daqiqa).
2. Ekranda QR kod va manzil chiqadi — o'quvchilar skanerlaydi yoki Telegram'da havolani ochadi.
3. Ismlar ekranda paydo bo'ladi → **Boshlash**.

### Boshqaruv
| Tugma | Vazifasi |
|---|---|
| Boshlash | 1-savol |
| Javoblarni ko'rsatish | Taymerni kutmay savolni yopish |
| Reyting → / Keyingi savol → | Keyingi bosqich |
| ↺ Boshidan | Ballar 0, kutish zaliga qaytish (o'yinchilar qoladi) |
| Yakunlash | Darhol g'oliblarni ko'rsatish |
| Ro'yxatni tozalash | Hamma o'yinchilarni chiqarish |
| Ism yonidagi × | Bitta o'yinchini chiqarish |

Hamma javob bersa yoki vaqt tugasa — natija o'zi ochiladi.

## Savollarni o'zgartirish
`questions.js` faylini GitHub'da oching → qalam belgisi → tahrirlang → **Commit**. Render o'zi yangilaydi.
`a` — to'g'ri javob raqami: 0 = A, 1 = B, 2 = C, 3 = D. `t` — soniya.

## Ball tizimi
To'g'ri javob: 500–1000 ball (qanchalik tez — shuncha ko'p) + ketma-ket to'g'ri javoblar uchun +100 dan +500 gacha bonus.

## O'z kompyuteringizda (internetsiz, bitta Wi-Fi)
Node.js o'rnating (https://nodejs.org), papkada: `npm install` → `npm start`.
O'quvchilar kompyuteringiz IP manzilini ochadi: `http://192.168.x.x:3000`. Parol: `HOST_PASSWORD` (standart `smm2026`).
