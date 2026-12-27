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
  id: string; name: string; alt: string; photo: ImageMetadata;
  /** Background removed, so it sits on a brand colour. Boxed photos fill the frame. */
  cutout: boolean;
  occasion?: 'Birthday' | 'Anniversary' | 'Baby shower' | 'Annaprashan';
}

/** Real work by the bakery. Only add photos that may be published: no customer names without permission. */
export const portfolio: Work[] = [
  { id: 'annaprashan', name: 'Annaprashan cake', occasion: 'Annaprashan', photo: annaprashan, cutout: true, alt: 'White cake with a sugar baby, plates of tiny fruit and sweets, marigold garlands, and Shubh Annaprashan written in Hindi' },
  { id: 'heartrose', name: 'Rose and heart cake', occasion: 'Birthday', photo: heartrose, cutout: true, alt: 'Cream and brown brushed cake with a purple faceted heart, a pink rose and a gold Happy Birthday topper' },
  { id: 'rainbow', name: 'Rainbow and clouds cake', occasion: 'Birthday', photo: rainbow, cutout: true, alt: 'Pink birthday cake with a pastel rainbow and smiling sugar clouds' },
  { id: 'gym', name: 'Gym and snacks cake', occasion: 'Birthday', photo: gym, cutout: true, alt: 'White birthday cake with a flexing sugar figure, dumbbells, a burger, fries, a wrap and a slice of pizza' },
  { id: 'babyshower', name: 'Radha Krishna cake', occasion: 'Baby shower', photo: babyshower, cutout: true, alt: 'Two tier white cake with Radha and Krishna figures, roses and a Baby Shower topper' },
  { id: 'anniv-tier', name: 'Lit heart cake', occasion: 'Anniversary', photo: tier, cutout: true, alt: 'Two white cakes joined by a heart-shaped stand with lights, flowers and a Happy 25th Anniversary topper' },
  { id: 'blueflowers', name: 'Blue flower cake', occasion: 'Birthday', photo: blueflowers, cutout: true, alt: 'White cake painted with blue and gold flowers, with Happy Birthday Bade Bhaiya written in gold' },
  { id: 'castle', name: 'Castle cake', occasion: 'Birthday', photo: castle, cutout: true, alt: 'Two tier lilac castle cake with glitter towers, gold doors, butterflies and cartoon characters' },
  { id: 'twotheme', name: 'Half and half cake', occasion: 'Birthday', photo: twotheme, cutout: true, alt: 'Two tier cake split down the middle, pink with roses on one side and a green jungle theme on the other' },
  { id: 'chocolate', name: 'Dark chocolate cake', occasion: 'Birthday', photo: chocolate, cutout: false, alt: 'Glossy dark chocolate cake in its box, with chocolate bars, gold spheres and gold leaf' },
  { id: 'anniv-ombre', name: 'Lavender and silver cake', occasion: 'Anniversary', photo: ombre, cutout: true, alt: 'Cake shaded from white to deep lavender with silver edges, flowers and a gold 25th Anniversary topper' },
  { id: 'teacher', name: 'Teacher cupcakes', photo: teacher, cutout: false, alt: 'Box of four chocolate cupcakes decorated with a Best Teacher badge, a pencil and ruler, a smiley and Thank You' },
  { id: 'fruit', name: 'Fruit and nut cake', photo: fruit, cutout: true, alt: 'Golden cake topped with cashews, pistachios and candied fruit, tied with a red ribbon' },
  { id: 'brownies', name: 'Almond brownies', photo: brownies, cutout: false, alt: 'Box of dark chocolate brownies topped with chopped almonds' },
];
export const work = (id: string) => portfolio.find((w) => w.id === id)!;
