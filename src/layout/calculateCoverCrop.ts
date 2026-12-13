export type CoverCrop = {
  sx: number;
  sy: number;
  sWidth: number;
  sHeight: number;
};

export function calculateCoverCrop(
  imageWidth: number,
  imageHeight: number,
  boxWidth: number,
  boxHeight: number,
): CoverCrop {
  const boxAspect = boxWidth / boxHeight;
  const imageIsWiderThanBox = imageWidth / imageHeight > boxAspect;

  // Use the matching side of the image exactly, so rounding never puts the crop outside it.
  if (imageIsWiderThanBox) {
    const sWidth = imageHeight * boxAspect;
    return { sx: (imageWidth - sWidth) / 2, sy: 0, sWidth, sHeight: imageHeight };
  }

  const sHeight = imageWidth / boxAspect;
  return { sx: 0, sy: (imageHeight - sHeight) / 2, sWidth: imageWidth, sHeight };
}
