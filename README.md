# Tayanch — AR detal

Chizmachilik uchun kengaytirilgan reallik (AR) sahifasi. Telefon kamerasini detal chizmasiga qaratsangiz,
chizmadagi ustdan ko'rinish ustida payvandlangan "Tayanch" detalining 3D modeli haqiqiy o'lchamda (1:1) paydo bo'ladi.

**Sahifa:** https://avazshukurov1986-ctrl.github.io/tayanch-ar/

## Qanday ishlatiladi

1. [chizma.png](chizma.png) ni A4 qog'ozga chop eting (yoki kompyuter ekranida oching).
2. Telefonda sahifani oching va **Kamerani yoqish** tugmasini bosing.
3. Kamerani chizmaga qarating.

Tugmalar:
- **Aylantirish** — detal o'z o'qi atrofida aylanadi.
- **Ajratish** — plita, silindr va qovurg'alar alohida ajralib ko'rinadi.
- **Payvand** — payvand choklarini ko'rsatadi yoki yashiradi.
- **Asl holat** — boshlang'ich holatga qaytaradi.

AR rejimida bitta barmoq bilan surib detalni aylantirasiz, ikki barmoq bilan kattalashtirasiz.
**Kamerasiz 3D ko'rish** rejimi kompyuterda ham ishlaydi.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `index.html`, `css/style.css` | Sahifa |
| `js/model.js` | Detalning 3D modeli (o'lchamlar shu yerda) |
| `js/app.js` | AR va 3D rejimlar, tugmalar |
| `chizma.svg` | Chizmaning manbasi |
| `chizma.png`, `targets.mind` | Chizma rasmi va undan tuzilgan AR marker |
| `tools/marker-yaratish.html` | Chizma o'zgarsa, PNG va markerni qayta tuzish uchun |

Chizmani o'zgartirsangiz, `tools/marker-yaratish.html` ni oching. U yangi `chizma.png` va `targets.mind` fayllarini
beradi, ularni loyihadagi eski fayllar o'rniga qo'ying.

## Kutubxonalar

- [three.js](https://threejs.org) 0.160 — 3D grafika (MIT litsenziyasi)
- [MindAR](https://github.com/hiukim/mind-ar-js) 1.2.5 — rasmni tanish orqali AR (MIT litsenziyasi)

Ikkalasi ham jsDelivr CDN orqali yuklanadi.
