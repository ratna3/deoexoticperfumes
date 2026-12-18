export const COCREATE_HIGHLIGHTS = {
  pitching: {
    src: '/pitching.jpg',
    alt: 'Founder pitching Deo Exotic Perfumers on stage at CoCreate 2025 in Las Vegas, Nevada, US',
    width: 1280,
    height: 853,
    badge: 'Live Pitch • Las Vegas, NV',
    caption: 'Presenting centuries-old Kannauj attar craftsmanship on the CoCreate 2025 stage.',
  },
  certificate: {
    src: encodeURI('/official certificate.jpg'),
    alt: 'Official Alibaba.com CoCreate Pitch 2025 Top 70 Certificate of Achievement awarded to Deo Exotic Attar & Perfume',
    width: 1280,
    height: 932,
    badge: 'Official Top 70 Certificate',
    caption: 'Awarded Top 70 Semifinalist out of 10,000+ competing startups & businesses worldwide.',
  },
};

export const COCREATE_GALLERY = [
  { file: 'pitching.jpg', width: 1280, height: 853, alt: 'Pitching Deo Exotic at CoCreate 2025 in Las Vegas' },
  { file: 'official certificate.jpg', width: 1280, height: 932, alt: 'Official Top 70 Certificate at CoCreate Pitch 2025' },
  { file: 'Cocreate stage.jpg', width: 1600, height: 1066, alt: 'CoCreate 2025 main stage in Las Vegas, Nevada' },
  { file: 'CoCreate faculty.jpg', width: 1160, height: 620, alt: 'CoCreate 2025 faculty and mentors' },
  { file: 'front row seat.jpg', width: 1600, height: 1200, alt: 'Front row at CoCreate Pitch 2025' },
  { file: 'my pitch schedule.jpg', width: 702, height: 425, alt: 'Official CoCreate 2025 pitch schedule' },
  { file: 'me .jpg', width: 1600, height: 1067, alt: 'Founder at CoCreate 2025 Las Vegas' },
  { file: 'me with Alex.jpg', width: 1600, height: 701, alt: 'With Alex at CoCreate 2025 Las Vegas' },
  { file: 'me with big b .jpg', width: 1600, height: 701, alt: 'At CoCreate 2025 in Las Vegas' },
  { file: 'me with rudy manwar.jpg', width: 1600, height: 701, alt: 'With Rudy Manwar at CoCreate 2025' },
  { file: 'haha its me.jpg', width: 1600, height: 1200, alt: 'CoCreate 2025 Las Vegas moments' },
  { file: 'hehe.jpg', width: 1375, height: 701, alt: 'Founders gathering at CoCreate 2025' },
].map((item) => ({
  src: encodeURI(`/${item.file}`),
  width: item.width,
  height: item.height,
  alt: item.alt,
}));
