import { SITE_MEDIA } from './media';

export const PACKAGING_TIERS = [
  {
    id: 'basic-packaging',
    name: 'Basic Protective Packaging',
    price: 20,
    tagline: 'Eco-conscious velvet pouch with sealed flacon padding.',
    image: SITE_MEDIA.smallRoundBox,
  },
  {
    id: 'wooden-gift-box',
    name: 'Artisanal Wooden Gift Box',
    price: 550,
    tagline: 'Hand-carved polished natural teakwood case with silk interior.',
    image: SITE_MEDIA.exoticBox,
    recommended: true,
  },
  {
    id: 'treasure-box',
    name: 'Imperial Treasure Box Packaging',
    price: 2000,
    tagline: 'Royal brass-filigree heirloom velvet chest with crystal flacon cradle.',
    image: SITE_MEDIA.treasureBox,
  },
];
