Object.assign(BN, {
  'All 114 surahs with their meanings.': 'অর্থসহ কুরআনের ১১৪টি সূরা।',
  'Large Arabic text with vowel marks and meanings.': 'বড় হরফে যের, যবর, পেশসহ আরবি আর অর্থ।',
  'Tanzil Project': 'তানযিল প্রকল্প',
  'Madinah text from {0}. IndoPak text and font by DigitalKhatt.': 'মদিনা হরফের আরবি পাঠ {0} থেকে। ইন্দোপাক হরফ ও ফন্ট ডিজিটাল খাত্তের।',
  'English meaning by M. Pickthall (1930).': 'ইংরেজি অর্থ এম. পিকথলের (১৯৩০)।',
  'The pronunciation guide is computer generated. It may contain mistakes.': 'উচ্চারণ কম্পিউটারে তৈরি। এতে ভুল থাকতে পারে।',
  'QuranEnc.com': 'কুরআন এনসাইক্লোপিডিয়া',
  'Terms of use': 'ব্যবহারের শর্ত'
});

// The numbered Tanzil rows stay intact. Only the view splits off the first four words.
// 95 and 97 have a different first mark. Use each surah’s own opening, including its space.
function madinahOpening(s) {
  if (!s.n || s.n === 1 || s.n === 9) return '';
  const prefix = s.v[0][0].split(' ', 4).join(' ') + ' ';
  // Older offline copies did not include an opening in the first row.
  return prefix.replace(/\u0651/g, '') === (SURAHS[0].v[0][0] + ' ').replace(/\u0651/g, '') ? prefix : '';
}
function quranCredit() {
  const source = `<a href="https://tanzil.net/">${T('Tanzil Project')}</a>`;
  return T`Madinah text from ${source}. IndoPak text and font by DigitalKhatt.` + (S.lang === 'en' ? ' ' + T('English meaning by M. Pickthall (1930).') : '');
}
// Keep common spellings searchable after changing to Tanzil’s chapter names.
const surahSpelling = s => s.replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/ah$/, 'a');
