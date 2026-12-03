/** Uzbek-language messages returned by the API. */
const MESSAGES = {
  'validation.required': 'Bu maydon to‘ldirilishi shart: {field}',
  'validation.invalid': 'Noto‘g‘ri qiymat: {field}',
  'validation.email': 'To‘g‘ri elektron pochta manzilini kiriting',
  'validation.password': 'Parol kamida 8 ta belgidan iborat bo‘lishi kerak',
  'validation.weakPassword': 'Parol juda zaif: harf, raqam va belgilardan foydalaning',
  'validation.username': 'Faqat harflar, raqamlar, nuqta va pastki chiziqqa ruxsat etiladi (3–30 belgi)',
  'validation.name': 'Ism 2–60 belgi orasida bo‘lishi kerak',
  'validation.loginFailed': 'Login yoki parol noto‘g‘ri',
  'validation.rateLimited': 'Juda ko‘p urinish bo‘ldi. Iltimos, biroz kutib turing.',
  'validation.locked': 'Hisob vaqtincha bloklandi. {minutes} daqiqadan keyin qayta urining.',
  'validation.unauthorized': 'Avval tizimga kiring',
  'validation.forbidden': 'Bu amalni bajarish huquqiga ega emassiz',
  'validation.sessionExpired': 'Sessiya muddati tugadi. Qayta kiring.',
  'validation.notFound': 'Topilmadi',
  'validation.duplicate': 'Bunday yozuv allaqachon mavjud',
  'validation.csrf': 'Xavfsizlik tekshiruvi muvaffaqiyatsiz. Sahifani yangilang.',
  'validation.generic': 'Ma’lumotlarni tekshirib qaytadan urining',
  'validation.uploadSize': 'Fayl hajmi juda katta',
  'validation.uploadType': 'Faqat PDF, PNG yoki JPG fayllarga ruxsat etiladi',
  'validation.wordGerman': 'Nemis tilidagi so‘zni kiriting',
  'validation.wordUzbek': 'O‘zbekcha tarjimasini kiriting',
  'validation.tooManyFiles': 'Bir vaqtning o‘zida 15 ta fayldan ko‘p yuklab bo‘lmaydi',

  'notify.saved': 'Muvaffaqiyatli saqlandi',
  'notify.deleted': 'O‘chirildi',
  'notify.loggedOut': 'Siz tizimdan chiqdingiz',
  'notify.registered': 'Hisobingiz yaratildi. Xush kelibsiz!',
  'notify.loggedIn': 'Xush kelibsiz!',
  'notify.passwordChanged': 'Parol o‘zgartirildi',
  'notify.statusUpdated': 'Holat yangilandi',
  'notify.readUpdated': 'O‘qilgan deb belgilandi',
  'notify.uploaded': 'Fayl yuklandi',
  'notify.saveError': 'Saqlash paytida xatolik yuz berdi. Iltimos, qayta urining.',
  'notify.progressReset': 'O‘rganish natijalari tiklandi',
  'notify.roleUpdated': 'Foydalanuvchi huquqi o‘zgartirildi',
  'notify.blockUpdated': 'Foydalanuvchi holati o‘zgartirildi',
};

function t(key, vars = {}) {
  let message = MESSAGES[key] || key;
  Object.entries(vars).forEach(([name, value]) => {
    message = message.replaceAll(`{${name}}`, String(value));
  });
  return message;
}

module.exports = { t, MESSAGES };
