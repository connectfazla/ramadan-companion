import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const cities = JSON.parse(read('data/cities.json'));
const { TZ, times, rules } = vm.runInNewContext('var self = globalThis;\n' +
  ['adhan.umd.min', 'geo', 'bd', 'times'].map(f => read('js/' + f + '.js')).join('\n;') + '\n;({ TZ, times, rules })');

// Local Fajr, Dhuhr, Asr, Maghrib, Isha, then separate sahari/iftar where given.
// Limits are observed absolute differences in minutes, not religious tolerances.
const samples = [
  // Islamic Foundation, Dhaka district, p. 1. Separate sahari end and Fajr call.
  // https://islamicfoundation.gov.bd/pages/files/6922da48933eb65569e03696
  ['Dhaka', '2026-02-19', '05:15 - - 17:58 - 05:12', [2, 0, 0, 0, 0, 0]],
  ['Dhaka', '2026-03-20', '04:49 - - 18:11 - 04:47', [1, 0, 0, 0, 0, 0]],
  // Dawat-e-Islami, p. 4, rounded to nearest minute.
  // https://data2.dawateislami.net/socialmedia/slider/karachi-ramadan-calender-2024.pdf
  ['Karachi', '2024-03-12', '05:27 12:42 17:01 18:41 19:56', [1, 1, 1, 1, 1]],
  // Jumma Masjid's adhan column and separate Sehri End / Iftar. Subh Sadiq is 05:22.
  // https://www.jummamasjidbangalore.org/prayer-times
  ['Bengaluru', '2026-12-24', '05:40 12:45 16:15 18:06 19:30 05:19 18:03', [18, 25, 9, 6, 14, 3, 3]],
  // https://qurancomplex.gov.sa/files/Praying_Calender_1448_MAKKAH.pdf (p. 9)
  ['Makkah (Mecca)', '2027-02-08', '05:38 12:35 15:50 18:15 20:15', [0, 0, 0, 0, 0]],
  // https://szgmc.gov.ae/Ftp/Ramadan%20Prayer%20Timings%201447%20%202026.pdf?v=639069862379641282 (p. 2)
  ['Abu Dhabi', '2026-02-18', '05:37 12:39 15:53 18:22 19:36', [0, 0, 3, 0, 0]],
  // https://namazvakitleri.diyanet.gov.tr/en-US/9541/prayer-time-for-istanbul
  ['Istanbul', '2026-12-24', '06:47 13:08 15:27 17:47 19:14', [1, 1, 0, 1, 0]],
  // https://www.esa.gov.eg/praytimes.aspx
  ['Cairo', '2026-12-24', '05:15 11:54 14:42 17:01 18:24', [0, 2, 0, 0, 0]],
  // Kemenag via BAZNAS, 1 and 15 Ramadan. Imsak (04:31, 04:33) is a separate warning.
  // https://bucket-api.baznas.go.id/bucket-api/file?bucket=bzn-fdr-smb-p5739641&file=attachments%2Fppd%2F1770782231642868716_726-jadwal-imsakiyah-ramadan-2026.pdf
  // https://kemenag.go.id/pers-rilis/pemerintah-tetapkan-1-ramadan-1447-h-jatuh-pada-19-februari-2026-ELDWq
  ['Jakarta', '2026-02-19', '04:41 12:10 15:20 18:18 19:28', [0, 0, 0, 0, 0]],
  ['Jakarta', '2026-03-05', '04:43 12:08 15:08 18:13 19:22', [0, 0, 0, 1, 0]],
  // JAKIM WLY01. Imsak (05:56, 05:44) precedes Fajr by ten minutes. Fajr uses 18°.
  // https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=year&zone=WLY01
  // https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/4271-al-kafi-1638-pasca-perubahan-waktu-subuh-adakah-waktu-syuruk-dan-imsak-berubah
  ['Kuala Lumpur', '2026-01-01', '06:06 13:19 16:42 19:17 20:31', [2, 1, 1, 0, 1]],
  ['Kuala Lumpur', '2026-07-01', '05:54 13:20 16:45 19:29 20:44', [1, 1, 1, 1, 2]],
  // https://isomer-user-content.by.gov.sg/48/f989baef-c5eb-440e-b3bb-874626a0664e/Prayer%20timetable%202026.pdf
  ['Singapore', '2026-01-01', '05:44 13:10 16:34 19:11 20:25', [1, 0, 0, 1, 0]],
  // https://www.eastlondonmosque.org.uk/prayer-times (Begins, Asr Mithl 1)
  ['London', '2026-01-01', '06:26 12:09 13:46 16:05 17:42', [1, 0, 0, 0, 4]],
  // https://theislamiccenter.us/prayer-times/
  ['Washington, D.C.', '2026-12-24', '05:41 12:08 14:33 16:51 18:11', [24, 1, 1, 0, 0]],
  // https://islamicfoundation.ca/wp-content/uploads/2026/04/Prayer_Timetable-1.pdf (month/day, no year)
  ['Toronto', '2026-01-01', '06:25 12:21 15:09 16:51 18:09', [0, 1, 35, 0, 9]],
  // https://www.masjidqubaa.org.au/mq_downloads/Prayer_Timetable_Sydney_2026.pdf (Shafi Asr)
  ['Sydney', '2026-01-01', '04:03 13:04 16:44 20:14 21:52', [1, 4, 1, 5, 6]],
  // Habous, city 58. Use the published GMT offset even on runtimes with older time zone data.
  // https://www.habous.gov.ma/data/horaires-2026-10.js?v=426bec493c
  // https://www.habous.gov.ma/data/horaires-2026-12.js?v=6616d96c80
  ['Casablanca', '2026-10-01', '04:57 12:25 15:43 18:19 19:33', [0, 0, 1, 1, 0]],
  ['Casablanca', '2026-12-24', '05:58 12:35 15:10 17:33 18:52', [0, 0, 0, 0, 0]],
  // Diyanet's Lagos schedule, not a Nigerian national standard.
  // https://namazvakitleri.diyanet.gov.tr/en-US/15601/lagos-prayer-times
  ['Lagos', '2026-12-24', '05:38 12:51 16:12 18:45 19:49', [0, 4, 4, 6, 0]]
];

const fields = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'sahari', 'iftar'];
const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
for (const [city, date, published, limits] of samples) {
  test(`${city} ${date} stays within the measured timetable differences`, () => {
    const [n, cc, la, lo, zone] = cities.find(([name]) => name === city);
    const tz = TZ[zone], t = times(date, { place: { n, cc, la, lo, tz }, shift: 0 });
    const clock = new Intl.DateTimeFormat('en-GB', { timeZone: cc === 'MA' ? 'UTC' : tz, hour: '2-digit', minute: '2-digit' });
    const expected = published.split(' ');
    expected.forEach((time, i) => {
      if (time === '-') return;
      const actual = clock.format(t[fields[i]]);
      assert.ok(Math.abs(minutes(actual) - minutes(time)) <= limits[i], `${fields[i]}: ${actual}, published ${time}`);
    });
    if (!expected[5]) assert.equal(t.sahari, t.fajr);
    assert.equal(t.iftar, t.maghrib);
  });
}

test('country corrections respect manual method and minute settings', () => {
  for (const cc of ['ID', 'MA', 'MY']) {
    const place = { cc };
    assert.equal(rules({ place, method: 'mwl' }).iAdj, 0);
    assert.equal(rules({ place, iAdj: 0 }).iAdj, 0);
    assert.equal(rules({ place, sAdj: -3 }).sAdj, -3);
  }
});

test('all 64 districts of Bangladesh can be found by name, and iftar follows each city', () => {
  const bd = cities.filter(r => r[1] === 'BD'), names = bd.map(r => r[0]);
  const districts = 'Bagerhat Bandarban Barguna Barishal Bhola Bogura Brahmanbaria Chandpur Chapainawabganj Chattogram Chuadanga Cox’s~Bazar Cumilla Dhaka Dinajpur Faridpur Feni Gaibandha Gazipur Gopalganj Habiganj Jamalpur Jashore Jhalokathi Jhenaidah Joypurhat Khagrachhari Khulna Kishoreganj Kurigram Kushtia Lakshmipur Lalmonirhat Madaripur Magura Manikganj Meherpur Moulvibazar Munshiganj Mymensingh Naogaon Narail Narayanganj Narsingdi Natore Netrokona Nilphamari Noakhali Pabna Panchagarh Patuakhali Pirojpur Rajbari Rajshahi Rangamati Rangpur Satkhira Shariatpur Sherpur Sirajganj Sunamganj Sylhet Tangail Thakurgaon'.split(' ').map(x => x.replace('~', ' '));
  assert.equal(districts.length, 64);
  assert.deepEqual(districts.filter(d => !names.includes(d)), []);
  assert.equal(new Set(names).size, names.length);
  for (const r of bd) { assert.match(r[5], /[\u0980-\u09ff]/, r[0]); assert.ok(r[2] > 20.5 && r[2] < 26.7 && r[3] > 88 && r[3] < 92.7, r[0]); }
  for (const [n, old] of [['Barishal', 'Barisal'], ['Jashore', 'Jessore'], ['Khulna', 'খুলনা']]) assert.ok(bd.find(r => r[0] === n)[5].includes(old));
});
