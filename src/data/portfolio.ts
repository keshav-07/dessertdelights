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
import bouquet from '../assets/cakes/bouquet.webp';
import chick from '../assets/cakes/chick.webp';
import blackgold from '../assets/cakes/blackgold.webp';
import twelve from '../assets/cakes/twelve.webp';
import car from '../assets/cakes/car.webp';
import redrose from '../assets/cakes/redrose.webp';
import goldrose from '../assets/cakes/goldrose.webp';
import purplerose from '../assets/cakes/purplerose.webp';
import rosebox from '../assets/cakes/rosebox.webp';
import initials from '../assets/cakes/initials.webp';
import lovebox from '../assets/cakes/lovebox.webp';
import petals from '../assets/cakes/petals.webp';
import petalpaint from '../assets/cakes/petalpaint.webp';
import fruitbox from '../assets/cakes/fruitbox.webp';

export interface Work {
  id: string; name: string; nameHi: string; alt: string; altHi: string; photo: ImageMetadata;
  /** Background removed, so it sits on a brand colour. Boxed photos fill the frame. */
  cutout: boolean;
  occasion?: 'Birthday' | 'Anniversary' | 'Baby shower' | 'Annaprashan';
}

/** Real work by the bakery. Only add photos that may be published: no customer names without permission. */
export const portfolio: Work[] = [
  { id: 'bouquet', name: 'Rose bouquet cake', nameHi: 'गुलाब का गुलदस्ता केक', occasion: 'Anniversary', photo: bouquet, cutout: true, alt: 'White cake shaped like a bouquet, with red roses along the top, a red ribbon bow and red Happy Anniversary lettering', altHi: 'गुलदस्ते के आकार का सफ़ेद केक, ऊपर लाल गुलाब, लाल रिबन और लाल रंग में हैप्पी एनिवर्सरी' },
  { id: 'chick', name: 'Chick and flowers cake', nameHi: 'चूज़ा और फूलों वाला केक', occasion: 'Birthday', photo: chick, cutout: true, alt: 'Pastel striped cake with a yellow chick in a party hat, tall flowers and two little bees', altHi: 'हल्के रंगों की धारियों वाला केक, पार्टी टोपी पहने पीला चूज़ा, लंबे फूल और दो छोटी मधुमक्खियाँ' },
  { id: 'blackgold', name: 'Black and gold cake', nameHi: 'काला और सुनहरा केक', occasion: 'Birthday', photo: blackgold, cutout: true, alt: 'Cream and black cake split by a line of gold leaf, with black and gold spheres and a gold Happy Birthday topper', altHi: 'क्रीम और काले रंग का केक, बीच में सुनहरा वर्क, काले और सुनहरे गोले और सुनहरा हैप्पी बर्थडे टॉपर' },
  { id: 'twelve', name: 'Dancing couple cake', nameHi: 'नाचते जोड़े वाला केक', occasion: 'Anniversary', photo: twelve, cutout: true, alt: 'Two pale cakes side by side with a dancing couple in front, roses, pearls and a gold Happy Anniversary topper', altHi: 'साथ रखे दो हल्के रंग के केक, सामने नाचता जोड़ा, गुलाब, मोती और सुनहरा हैप्पी एनिवर्सरी टॉपर' },
  { id: 'car', name: 'Red car cake', nameHi: 'लाल कार वाला केक', occasion: 'Birthday', photo: car, cutout: true, alt: 'Round cake with a red car on green grass, a blue sky, white clouds and a yellow sun', altHi: 'गोल केक पर हरी घास में लाल कार, नीला आसमान, सफ़ेद बादल और पीला सूरज' },
  { id: 'redrose', name: 'Red roses cake', nameHi: 'लाल गुलाब वाला केक', occasion: 'Anniversary', photo: redrose, cutout: true, alt: 'White cake with red roses, tiny white flowers, pearls and a gold Happy Anniversary topper', altHi: 'लाल गुलाब, छोटे सफ़ेद फूल, मोती और सुनहरे हैप्पी एनिवर्सरी टॉपर वाला सफ़ेद केक' },
  { id: 'goldrose', name: 'Chocolate and gold roses cake', nameHi: 'चॉकलेट और सुनहरे गुलाब का केक', occasion: 'Birthday', photo: goldrose, cutout: true, alt: 'Glossy chocolate cake with gold roses on the side, a gold rim and a gold Happy Birthday topper', altHi: 'चमकदार चॉकलेट केक, किनारे पर सुनहरे गुलाब और सुनहरा हैप्पी बर्थडे टॉपर' },
  { id: 'purplerose', name: 'Purple rose cake', nameHi: 'बैंगनी गुलाब वाला केक', occasion: 'Birthday', photo: purplerose, cutout: true, alt: 'White cake with purple waves around the side, a deep purple rose, green leaves and a gold Happy Birthday topper', altHi: 'सफ़ेद केक, किनारे पर बैंगनी लहरें, गहरा बैंगनी गुलाब, हरी पत्तियाँ और सुनहरा हैप्पी बर्थडे टॉपर' },
  { id: 'rosebox', name: 'Long rose cake', nameHi: 'गुलाबों वाला लंबा केक', occasion: 'Anniversary', photo: rosebox, cutout: true, alt: 'Long white cake with red roses, tiny white flowers, pearls and gold Happy Anniversary lettering', altHi: 'लंबा सफ़ेद केक, लाल गुलाब, छोटे सफ़ेद फूल, मोती और सुनहरा हैप्पी एनिवर्सरी' },
  { id: 'initials', name: 'Initials bouquet cake', nameHi: 'नाम के अक्षरों वाला गुलदस्ता केक', occasion: 'Anniversary', photo: initials, cutout: true, alt: 'Bouquet-shaped white cake with red roses, a red ribbon bow, two initials and a red heart', altHi: 'गुलदस्ते के आकार का सफ़ेद केक, लाल गुलाब, लाल रिबन, दो अक्षर और लाल दिल' },
  { id: 'lovebox', name: 'Anniversary surprise box', nameHi: 'सालगिरह सरप्राइज़ बॉक्स', occasion: 'Anniversary', photo: lovebox, cutout: false, alt: 'Box with a white cake, red roses, hearts, a cartoon couple, a chocolate bar, a calendar with the day marked and a card', altHi: 'डिब्बे में सफ़ेद केक, लाल गुलाब, दिल, कार्टून जोड़ा, चॉकलेट, ख़ास तारीख़ वाला कैलेंडर और कार्ड' },
  { id: 'petals', name: 'Rose petal gift box', nameHi: 'गुलाब की पंखुड़ियों वाला गिफ़्ट बॉक्स', occasion: 'Anniversary', photo: petals, cutout: true, alt: 'Clear round box full of red rose petals, tied with a red ribbon, with gold Happy Anniversary lettering', altHi: 'लाल गुलाब की पंखुड़ियों से भरा गोल पारदर्शी बॉक्स, लाल रिबन और सुनहरा हैप्पी एनिवर्सरी' },
  { id: 'petalpaint', name: 'Painted flower cake', nameHi: 'फूलों की पेंटिंग वाला केक', photo: petalpaint, cutout: true, alt: 'White cake with pink and coral flowers painted in cream, pearls and gold beads', altHi: 'सफ़ेद केक पर क्रीम से बने गुलाबी और मूँगिया फूल, मोती और सुनहरे दाने' },
  { id: 'fruitbox', name: 'Fresh fruit cake', nameHi: 'ताज़े फलों वाला केक', photo: fruitbox, cutout: false, alt: 'Large white cake in its box, topped with kiwi, orange, apple and cherries, with chocolate dripping down the side', altHi: 'डिब्बे में बड़ा सफ़ेद केक, ऊपर कीवी, संतरा, सेब और चेरी, किनारे पर चॉकलेट' },
  { id: 'annaprashan', name: 'Annaprashan cake', nameHi: 'अन्नप्राशन केक', occasion: 'Annaprashan', photo: annaprashan, cutout: true, alt: 'White cake with a sugar baby, plates of tiny fruit and sweets, marigold garlands, and Shubh Annaprashan written in Hindi', altHi: 'सफ़ेद केक पर चीनी से बना शिशु, फल और मिठाई की थालियाँ, गेंदे की मालाएँ और शुभ अन्नप्राशन लिखा हुआ' },
  { id: 'heartrose', name: 'Rose and heart cake', nameHi: 'गुलाब और दिल वाला केक', occasion: 'Birthday', photo: heartrose, cutout: true, alt: 'Cream and brown brushed cake with a purple faceted heart, a pink rose and a gold Happy Birthday topper', altHi: 'क्रीम और भूरे रंग का केक, जिस पर बैंगनी दिल, गुलाबी गुलाब और सुनहरा हैप्पी बर्थडे टॉपर है' },
  { id: 'rainbow', name: 'Rainbow and clouds cake', nameHi: 'इंद्रधनुष और बादलों वाला केक', occasion: 'Birthday', photo: rainbow, cutout: true, alt: 'Pink birthday cake with a pastel rainbow and smiling sugar clouds', altHi: 'गुलाबी जन्मदिन केक पर हल्के रंगों का इंद्रधनुष और मुस्कुराते बादल' },
  { id: 'gym', name: 'Gym and snacks cake', nameHi: 'जिम और स्नैक्स वाला केक', occasion: 'Birthday', photo: gym, cutout: true, alt: 'White birthday cake with a flexing sugar figure, dumbbells, a burger, fries, a wrap and a slice of pizza', altHi: 'सफ़ेद जन्मदिन केक पर कसरत करता पुतला, डंबल, बर्गर, फ्राइज़, रैप और पिज़्ज़ा' },
  { id: 'babyshower', name: 'Radha Krishna cake', nameHi: 'राधा कृष्ण केक', occasion: 'Baby shower', photo: babyshower, cutout: true, alt: 'Two tier white cake with Radha and Krishna figures, roses and a Baby Shower topper', altHi: 'दो मंज़िला सफ़ेद केक पर राधा और कृष्ण, गुलाब और बेबी शावर टॉपर' },
  { id: 'anniv-tier', name: 'Lit heart cake', nameHi: 'रोशनी और दिल वाला केक', occasion: 'Anniversary', photo: tier, cutout: true, alt: 'Two white cakes joined by a heart-shaped stand with lights, flowers and a Happy 25th Anniversary topper', altHi: 'दिल के आकार के रोशनी वाले स्टैंड से जुड़े दो सफ़ेद केक, फूल और 25वीं सालगिरह का टॉपर' },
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
export const homePicks = ['bouquet', 'chick', 'heartrose', 'blackgold', 'teacher', 'brownies'];
export const work = (id: string) => portfolio.find((w) => w.id === id)!;
