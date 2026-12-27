/** Words the owner can change from her page. Whatever she saves replaces the wording here. */
import { business as b } from '../config/business.ts';
export const texts = {
  'home.title': { where: 'Homepage: big title', en: 'Homemade cakes, boxed for your day', hi: 'आपके ख़ास दिन के लिए घर का बना केक' },
  'home.lead': { where: 'Homepage: line under the title', en: 'Eggless, and made in any shape or colour you ask for.', hi: 'बिना अंडे का, आपके मनचाहे आकार और रंग में।' },
  'home.shruti': { where: 'Homepage: about Shruti', en: 'She is the one who started this bakery, and she still bakes every cake herself.', hi: 'इस बेकरी की शुरुआत उन्होंने ही की, और आज भी हर केक ख़ुद बनाती हैं।' },
  'shruti.lead': { where: "Shruti's page: first lines", en: 'She is the one who started Dessert Delights, at home in Naugachhia. Every cake that leaves this bakery is baked by her.', hi: 'Dessert Delights की शुरुआत उन्होंने ही की, नवगछिया में अपने घर से। यहाँ से निकलने वाला हर केक उन्हीं का बनाया होता है।' },
  'shruti.more': { where: "Shruti's page: second lines", en: 'She begins with your idea: the shape you want, the colour you love, the name that goes on top. Then she bakes and decorates it herself, for you and nobody else.', hi: 'शुरुआत आपके ख़याल से होती है: आपका मनचाहा आकार, आपका पसंदीदा रंग, और ऊपर लिखा जाने वाला नाम। फिर वे उसे ख़ुद बनाती और सजाती हैं, सिर्फ़ आपके लिए।' },
  'menu.lead': { where: 'Menu: line under the title', en: 'All homemade, vegetarian and eggless. Tell us what you would like, and we will tell you the price.', hi: 'सब कुछ घर का बना, शाकाहारी और बिना अंडे का। आपको क्या चाहिए, हमें बताएँ और हम क़ीमत बता देंगे।' },
  hours: { where: 'Opening hours', en: b.hours, hi: b.hoursHi },
} as const;
export type TextKey = keyof typeof texts;
