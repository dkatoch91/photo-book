// Shared by the app and the caption server so both build the same image URL.
export const PEXELS_PHOTO_IDS: readonly string[] = [
  '7322361', '13197852', '4127434', '32842391', '16760863', '32842395', '32058717', '8317785',
  '40462717', '38407506', '35245328', '35119987', '35245346', '18857314', '31156736', '38809379',
  '37409074', '32465951', '33769388', '38303613', '36814441', '18379520', '12969212',
  '27051224', '12775200', '25695907', '40513226', '4262410',
];

const PHOTO_ID_PATTERN = /^[1-9]\d{0,11}$/;

export function isPexelsPhotoId(id: string): boolean {
  return PHOTO_ID_PATTERN.test(id);
}

export function pexelsImageUrl(id: string): string {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1200`;
}

export function pexelsPageUrl(id: string): string {
  return `https://www.pexels.com/photo/${id}/`;
}
