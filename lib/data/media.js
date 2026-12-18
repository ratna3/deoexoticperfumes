const BLOB_ASSET_BASE =
  process.env.NEXT_PUBLIC_BLOB_ASSET_BASE ||
  'https://7jtihz9ncbzyvxe4.public.blob.vercel-storage.com/site-assets';

export const SITE_MEDIA = {
  treasureBox: `${BLOB_ASSET_BASE}/Treasure-box.png`,
  exoticBox: `${BLOB_ASSET_BASE}/exotic-box.png`,
  royalBottle: `${BLOB_ASSET_BASE}/Royal-bottle.png`,
  dhoopCones: `${BLOB_ASSET_BASE}/dhoop-cones.jpg`,
  smallRoundBox: `${BLOB_ASSET_BASE}/smallround-box.png`,
  cocreatePoster: `${BLOB_ASSET_BASE}/CoCreate2025.jpg`,
};
