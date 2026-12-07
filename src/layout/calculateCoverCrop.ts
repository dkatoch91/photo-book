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
  const scale = Math.max(boxWidth / imageWidth, boxHeight / imageHeight);
  const sWidth = boxWidth / scale;
  const sHeight = boxHeight / scale;

  return {
    sx: (imageWidth - sWidth) / 2,
    sy: (imageHeight - sHeight) / 2,
    sWidth,
    sHeight,
  };
}
