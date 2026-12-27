/** Festival looks for the top of the homepage. They come and go by date; the owner can also pick one, or switch them off. */
export interface Festival { id: string; en: string; hi: string; line: string; lineHi: string; /** 'MM-DD' repeats every year; 'YYYY-MM-DD' is for festivals that move. Add the next year's dates here. */ dates?: [string, string][]; /** Month and which Sunday, for days like Mother's Day. Shown for the week before. */ sunday?: [number, number]; art: string; colours: string[] }
const star = 'M0-9 2.6-3 9-3 4 1.5 6 8.5 0 4.5-6 8.5-4 1.5-9-3-2.6-3z', heart = 'M0 8C-12 0-9-9-4-8q3 0 4 3 1-3 4-3c5-1 8 8-4 16z', flower = 'M0-9 3-4 8-5 5 0 8 5 3 4 0 9-3 4-8 5-5 0-8-5-3-4z', round = 'M0-9a9 9 0 1 1 0 18a9 9 0 1 1 0-18z';
const lamp = 'M0-11q5 5 0 10-5-5 0-10zM-10 0h20q-2 9-10 9t-10-9z', bunting = 'M-13-9h26L0 11z', kite = 'M0-11 9-1 0 11-9-1z', tricolour = ['#f08a24', '#fffdf6', '#2f8a4a'];
/** When two overlap, the one higher in this list shows. */
export const festivals: Festival[] = [
  { id: 'newyear', en: 'Happy New Year', hi: 'नया साल मुबारक', line: 'Begin it with something sweet.', lineHi: 'शुरुआत कुछ मीठे से करें।', dates: [['12-26', '12-31'], ['01-01', '01-03']], art: star, colours: ['#f2b233', '#e2637c', '#a3122f'] },
  { id: 'sankranti', en: 'Happy Makar Sankranti', hi: 'मकर संक्रांति की शुभकामनाएँ', line: 'Kites up, sweets out.', lineHi: 'आसमान में पतंग, थाली में मिठास।', dates: [['01-13', '01-15']], art: kite, colours: ['#e2407c', '#f2a51f', '#3f8fd0', '#3fa66b'] },
  { id: 'republic', en: 'Happy Republic Day', hi: 'गणतंत्र दिवस की शुभकामनाएँ', line: 'Celebrate the day with something homemade.', lineHi: 'घर की बनी मिठास के साथ मनाएँ।', dates: [['01-23', '01-26']], art: bunting, colours: tricolour },
  { id: 'valentine', en: 'Happy Valentine’s Day', hi: 'वैलेंटाइन डे मुबारक', line: 'For someone you love, say it with a cake.', lineHi: 'किसी अपने के लिए, केक से कहिए।', dates: [['02-07', '02-14']], art: heart, colours: ['#c4183c', '#f08aa0', '#e2637c'] },
  { id: 'women', en: 'Happy Women’s Day', hi: 'महिला दिवस की शुभकामनाएँ', line: 'For the woman who does so much for you.', lineHi: 'उनके लिए, जो आपके लिए इतना कुछ करती हैं।', dates: [['03-05', '03-08']], art: flower, colours: ['#8b5cc4', '#e2637c', '#f2a51f'] },
  { id: 'eid', en: 'Eid Mubarak', hi: 'ईद मुबारक', line: 'Something sweet for a sweet day.', lineHi: 'मीठी ईद पर कुछ मीठा।', dates: [['2027-03-09', '2027-03-11']], art: 'M3-10A10 10 0 1 0 9 5 8 8 0 1 1 3-10z', colours: ['#2f8a6a', '#d9a32a'] },
  { id: 'holi', en: 'Happy Holi', hi: 'होली मुबारक', line: 'A festival of colour deserves a colourful cake.', lineHi: 'रंगों के त्योहार पर रंगीन केक।', dates: [['2027-03-18', '2027-03-24']], art: 'M0-10C7-2 8 2 6 5A7 7 0 0 1-6 5C-8 2-7-2 0-10z', colours: ['#e2407c', '#f2a51f', '#3fa66b', '#3f8fd0', '#8b5cc4'] },
  { id: 'mother', en: 'Happy Mother’s Day', hi: 'मदर्स डे मुबारक', line: 'She has cut enough cakes for you. Get one for her.', lineHi: 'इस बार माँ के लिए एक केक।', sunday: [5, 2], art: heart, colours: ['#e2637c', '#f6a5c4', '#a3122f'] },
  { id: 'father', en: 'Happy Father’s Day', hi: 'फ़ादर्स डे मुबारक', line: 'He says he needs nothing. Bring him cake.', lineHi: 'पापा कहेंगे कुछ नहीं चाहिए। फिर भी केक ले आइए।', sunday: [6, 3], art: star, colours: ['#3f78b0', '#d9a32a', '#8a1230'] },
  { id: 'friend', en: 'Happy Friendship Day', hi: 'फ़्रेंडशिप डे मुबारक', line: 'One cake, many forks.', lineHi: 'एक केक, और सारे दोस्त।', sunday: [8, 1], art: heart, colours: ['#f2a51f', '#3fa66b', '#e2407c', '#3f8fd0'] },
  { id: 'independence', en: 'Happy Independence Day', hi: 'स्वतंत्रता दिवस की शुभकामनाएँ', line: 'Celebrate the day with something homemade.', lineHi: 'घर की बनी मिठास के साथ मनाएँ।', dates: [['08-13', '08-15']], art: bunting, colours: tricolour },
  { id: 'rakhi', en: 'Happy Raksha Bandhan', hi: 'रक्षाबंधन की शुभकामनाएँ', line: 'A sweet surprise for your brother or sister.', lineHi: 'भाई या बहन के लिए एक मीठा सरप्राइज़।', dates: [['2027-08-09', '2027-08-17']], art: flower, colours: ['#c4183c', '#f2a51f', '#e2637c'] },
  { id: 'janmashtami', en: 'Happy Janmashtami', hi: 'जन्माष्टमी की शुभकामनाएँ', line: 'Bring home something sweet for the celebration.', lineHi: 'इस उत्सव पर घर लाएँ कुछ मीठा।', dates: [['2027-08-21', '2027-08-25']], art: 'M0 11C-9 2-8-10 0-11 8-10 9 2 0 11zM0-6a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', colours: ['#1f7a8c', '#d9a32a', '#2f8a6a'] },
  { id: 'ganesh', en: 'Happy Ganesh Chaturthi', hi: 'गणेश चतुर्थी की शुभकामनाएँ', line: 'New beginnings, sweetly made.', lineHi: 'शुभ शुरुआत, मिठास के साथ।', dates: [['2027-09-01', '2027-09-04']], art: flower, colours: ['#e8741a', '#c4183c', '#f2b233'] },
  { id: 'teacher', en: 'Happy Teachers’ Day', hi: 'शिक्षक दिवस की शुभकामनाएँ', line: 'A small thank you for a favourite teacher.', lineHi: 'अपने प्रिय शिक्षक को एक मीठा धन्यवाद।', dates: [['09-02', '09-05']], art: star, colours: ['#3f78b0', '#f2b233', '#a3122f'] },
  { id: 'dussehra', en: 'Happy Durga Puja and Dussehra', hi: 'दुर्गा पूजा और दशहरा की शुभकामनाएँ', line: 'Good food, good company, something sweet.', lineHi: 'अपनों का साथ, और कुछ मीठा।', dates: [['2027-10-04', '2027-10-09']], art: flower, colours: ['#c4183c', '#e8741a', '#f2b233'] },
  { id: 'diwali', en: 'Happy Diwali', hi: 'दीपावली की शुभकामनाएँ', line: 'Bring home light, and something sweet.', lineHi: 'घर लाएँ रोशनी, और कुछ मीठा।', dates: [['2027-10-21', '2027-10-31']], art: lamp, colours: ['#d9731a', '#a3122f', '#f2a51f'] },
  { id: 'chhath', en: 'Happy Chhath Puja', hi: 'छठ पूजा की शुभकामनाएँ', line: 'Warm wishes to you and your family.', lineHi: 'आपको और आपके परिवार को छठ की शुभकामनाएँ।', dates: [['2027-11-02', '2027-11-05']], art: round, colours: ['#f08a24', '#f2b233', '#d9531a'] },
  { id: 'children', en: 'Happy Children’s Day', hi: 'बाल दिवस की शुभकामनाएँ', line: 'Let them choose the cake today.', lineHi: 'आज केक बच्चे चुनेंगे।', dates: [['11-11', '11-14']], art: 'M0-11a8 10 0 1 1 0 19l3 4h-6l3-4a8 10 0 1 1 0-19z', colours: ['#e2407c', '#3f8fd0', '#f2a51f', '#3fa66b'] },
  { id: 'christmas', en: 'Merry Christmas', hi: 'क्रिसमस की शुभकामनाएँ', line: 'Share a cake with everyone you love.', lineHi: 'अपनों के साथ केक बाँटें।', dates: [['12-18', '12-25']], art: 'M-2-10h4v3a8 8 0 1 1-4 0z', colours: ['#a3122f', '#2f7d4f', '#f2b233'] },
];
/** The dates a festival shows in one year, first and last. */
export function festivalDates(f: Festival, year: number): [string, string][] {
  const out = (f.dates ?? []).filter(([from]) => from.length === 5 || from.startsWith(String(year))).map(([a, b]): [string, string] => (a.length === 5 ? [`${year}-${a}`, `${year}-${b}`] : [a, b]));
  if (f.sunday) { const [month, nth] = f.sunday, first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(), day = 1 + ((7 - first) % 7) + (nth - 1) * 7, iso = (d: number) => new Date(Date.UTC(year, month - 1, d)).toISOString().slice(0, 10); out.push([iso(day - 5), iso(day)]); }
  return out;
}
export type Choice = 'auto' | 'off' | { id: string; until: string };
/** Which look today gets, if any. */
export function festivalFor(today: string, choice: Choice = 'auto'): Festival | null {
  if (choice === 'off') return null;
  if (typeof choice === 'object' && choice && choice.until >= today) return festivals.find((f) => f.id === choice.id) ?? null;
  return festivals.find((f) => festivalDates(f, Number(today.slice(0, 4))).some(([from, to]) => today >= from && today <= to)) ?? null;
}
/** A garland to hang across the top. */
export function garland(f: Festival, count: number): string {
  const step = 60, w = count * step, sag = (x: number) => 8 + 14 * Math.sin(((x % 180) / 180) * Math.PI);
  let wire = `M0 ${sag(0)}`; for (let x = 10; x <= w; x += 10) wire += `L${x} ${sag(x).toFixed(1)}`;
  const bits = Array.from({ length: count }, (_, i) => { const x = i * step + 30; return `<g transform="translate(${x} ${(sag(x) + 15).toFixed(1)})"><path d="M0-14v5" stroke="#8a1230"/><path d="${f.art}" fill="${f.colours[i % f.colours.length]}" fill-rule="evenodd" stroke="#8a123033"/></g>`; }).join('');
  return `<svg viewBox="0 0 ${w} 52" width="${w}" height="52" aria-hidden="true"><path d="${wire}" fill="none" stroke="#8a1230" stroke-width="1.5"/>${bits}</svg>`;
}
