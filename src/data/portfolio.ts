import type { ImageMetadata } from 'astro';
import annaprashan from '../assets/cakes/annaprashan.webp';
import ombre from '../assets/cakes/anniv-ombre.webp';
import tier from '../assets/cakes/anniv-tier.webp';
import babyshower from '../assets/cakes/babyshower.webp';
import blueflowers from '../assets/cakes/blueflowers.webp';
import brownies from '../assets/cakes/brownies.webp';
import castle from '../assets/cakes/castle.webp';
import chocolate from '../assets/cakes/chocolate.webp';
import fruit from '../assets/cakes/fruit.webp';
import gym from '../assets/cakes/gym.webp';
import heartrose from '../assets/cakes/heartrose.webp';
import rainbow from '../assets/cakes/rainbow.webp';
import teacher from '../assets/cakes/teacher.webp';
import twotheme from '../assets/cakes/twotheme.webp';

export interface Work {
  id: string; name: string; nameHi: string; alt: string; altHi: string; photo: ImageMetadata;
  /** Background removed, so it sits on a brand colour. Boxed photos fill the frame. */
  cutout: boolean;
  occasion?: 'Birthday' | 'Anniversary' | 'Baby shower' | 'Annaprashan';
}

/** Real work by the bakery. Only add photos that may be published: no customer names without permission. */
export const portfolio: Work[] = [
  { id: 'annaprashan', name: 'Annaprashan cake', nameHi: 'अन्नप्राशन केक', occasion: 'Annaprashan', photo: annaprashan, cutout: true, alt: 'White cake with a sugar baby, plates of tiny fruit and sweets, marigold garlands, and Shubh Annaprashan written in Hindi', altHi: 'सफ़ेद केक पर चीनी से बना शिशु, फल और मिठाई की थालियाँ, गेंदे की मालाएँ और शुभ अन्नप्राशन लिखा हुआ' },
  { id: 'heartrose', name: 'Rose and heart cake', nameHi: 'गुलाब और दिल वाला केक', occasion: 'Birthday', photo: heartrose, cutout: true, alt: 'Cream and brown brushed cake with a purple faceted heart, a pink rose and a gold Happy Birthday topper', altHi: 'क्रीम और भूरे रंग का केक, जिस पर बैंगनी दिल, गुलाबी गुलाब और सुनहरा हैप्पी बर्थडे टॉपर है' },
  { id: 'rainbow', name: 'Rainbow and clouds cake', nameHi: 'इंद्रधनुष और बादल केक', occasion: 'Birthday', photo: rainbow, cutout: true, alt: 'Pink birthday cake with a pastel rainbow and smiling sugar clouds', altHi: 'गुलाबी जन्मदिन केक पर हल्के रंगों का इंद्रधनुष और मुस्कुराते बादल' },
  { id: 'gym', name: 'Gym and snacks cake', nameHi: 'जिम और स्नैक्स केक', occasion: 'Birthday', photo: gym, cutout: true, alt: 'White birthday cake with a flexing sugar figure, dumbbells, a burger, fries, a wrap and a slice of pizza', altHi: 'सफ़ेद जन्मदिन केक पर कसरत करता पुतला, डंबल, बर्गर, फ्राइज़, रैप और पिज़्ज़ा' },
  { id: 'babyshower', name: 'Radha Krishna cake', nameHi: 'राधा कृष्ण केक', occasion: 'Baby shower', photo: babyshower, cutout: true, alt: 'Two tier white cake with Radha and Krishna figures, roses and a Baby Shower topper', altHi: 'दो मंज़िला सफ़ेद केक पर राधा और कृष्ण, गुलाब और बेबी शावर टॉपर' },
  { id: 'anniv-tier', name: 'Lit heart cake', nameHi: 'रोशनी वाला दिल केक', occasion: 'Anniversary', photo: tier, cutout: true, alt: 'Two white cakes joined by a heart-shaped stand with lights, flowers and a Happy 25th Anniversary topper', altHi: 'दिल के आकार के रोशनी वाले स्टैंड से जुड़े दो सफ़ेद केक, फूल और 25वीं सालगिरह का टॉपर' },
  { id: 'blueflowers', name: 'Blue flower cake', nameHi: 'नीले फूलों वाला केक', occasion: 'Birthday', photo: blueflowers, cutout: true, alt: 'White cake painted with blue and gold flowers, with Happy Birthday Bade Bhaiya written in gold', altHi: 'नीले और सुनहरे फूलों वाला सफ़ेद केक, जिस पर हैप्पी बर्थडे बड़े भैया लिखा है' },
  { id: 'castle', name: 'Castle cake', nameHi: 'महल केक', occasion: 'Birthday', photo: castle, cutout: true, alt: 'Two tier lilac castle cake with glitter towers, gold doors, butterflies and cartoon characters', altHi: 'चमकीली मीनारों, सुनहरे दरवाज़ों, तितलियों और कार्टून पात्रों वाला दो मंज़िला महल केक' },
  { id: 'twotheme', name: 'Half and half cake', nameHi: 'आधा-आधा केक', occasion: 'Birthday', photo: twotheme, cutout: true, alt: 'Two tier cake split down the middle, pink with roses on one side and a green jungle theme on the other', altHi: 'दो मंज़िला केक, एक ओर गुलाबी रंग और गुलाब, दूसरी ओर हरा जंगल' },
  { id: 'chocolate', name: 'Dark chocolate cake', nameHi: 'डार्क चॉकलेट केक', occasion: 'Birthday', photo: chocolate, cutout: false, alt: 'Glossy dark chocolate cake in its box, with chocolate bars, gold spheres and gold leaf', altHi: 'डिब्बे में चमकदार डार्क चॉकलेट केक, चॉकलेट बार, सुनहरे गोले और सुनहरे वर्क के साथ' },
  { id: 'anniv-ombre', name: 'Lavender and silver cake', nameHi: 'लैवेंडर और सिल्वर केक', occasion: 'Anniversary', photo: ombre, cutout: true, alt: 'Cake shaded from white to deep lavender with silver edges, flowers and a gold 25th Anniversary topper', altHi: 'सफ़ेद से गहरे बैंगनी रंग का केक, चाँदी जैसे किनारे, फूल और 25वीं सालगिरह का टॉपर' },
  { id: 'teacher', name: 'Teacher cupcakes', nameHi: 'टीचर कपकेक', photo: teacher, cutout: false, alt: 'Box of four chocolate cupcakes decorated with a Best Teacher badge, a pencil and ruler, a smiley and Thank You', altHi: 'चार चॉकलेट कपकेक का डिब्बा, जिन पर बेस्ट टीचर, पेंसिल, स्केल, स्माइली और थैंक यू बना है' },
  { id: 'fruit', name: 'Fruit and nut cake', nameHi: 'फल और मेवा केक', photo: fruit, cutout: true, alt: 'Golden cake topped with cashews, pistachios and candied fruit, tied with a red ribbon', altHi: 'काजू, पिस्ता और कैंडी फलों से सजा सुनहरा केक, लाल रिबन के साथ' },
  { id: 'brownies', name: 'Almond brownies', nameHi: 'बादाम ब्राउनी', photo: brownies, cutout: false, alt: 'Box of dark chocolate brownies topped with chopped almonds', altHi: 'कटे बादाम से सजी डार्क चॉकलेट ब्राउनी का डिब्बा' },
];
/** Shown first on the homepage. The owner can change this from her page. */
export const homePicks = ['heartrose', 'rainbow', 'anniv-tier', 'gym', 'teacher', 'brownies'];
export const work = (id: string) => portfolio.find((w) => w.id === id)!;
