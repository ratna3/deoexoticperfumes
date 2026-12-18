export const COCREATE_HIGHLIGHTS = {
  pitching: {
    src: '/pitching.jpg',
    alt: 'Founder pitching Deo Exotic Perfumers on stage at CoCreate 2025 in Las Vegas, Nevada, US',
    badge: 'Live Pitch • Las Vegas, NV',
    caption: 'Presenting centuries-old Kannauj attar craftsmanship on the CoCreate 2025 stage.',
  },
  certificate: {
    src: encodeURI('/official certificate.jpg'),
    alt: 'Official Alibaba.com CoCreate Pitch 2025 Top 70 Certificate of Achievement awarded to Deo Exotic Attar & Perfume',
    badge: 'Official Top 70 Certificate',
    caption: 'Awarded Top 70 Semifinalist out of 10,000+ competing startups & businesses worldwide.',
  },
};

export const COCREATE_GALLERY = [
  { file: 'pitching.jpg', alt: 'Pitching Deo Exotic at CoCreate 2025 in Las Vegas' },
  { file: 'official certificate.jpg', alt: 'Official Top 70 Certificate at CoCreate Pitch 2025' },
  { file: 'Cocreate stage.jpg', alt: 'CoCreate 2025 main stage in Las Vegas, Nevada' },
  { file: 'CoCreate faculty.jpg', alt: 'CoCreate 2025 faculty and mentors' },
  { file: 'front row seat.jpg', alt: 'Front row at CoCreate Pitch 2025' },
  { file: 'my pitch schedule.jpg', alt: 'Official CoCreate 2025 pitch schedule' },
  { file: 'me .jpg', alt: 'Founder at CoCreate 2025 Las Vegas' },
  { file: 'me with Alex.jpg', alt: 'With Alex at CoCreate 2025 Las Vegas' },
  { file: 'me with big b .jpg', alt: 'At CoCreate 2025 in Las Vegas' },
  { file: 'me with rudy manwar.jpg', alt: 'With Rudy Manwar at CoCreate 2025' },
  { file: 'haha its me.jpg', alt: 'CoCreate 2025 Las Vegas moments' },
  { file: 'hehe.jpg', alt: 'Founders gathering at CoCreate 2025' },
].map((item) => ({
  src: encodeURI(`/${item.file}`),
  alt: item.alt,
}));
