export const roundDownTo2 = (num: number) => Math.floor(num * 100) / 100;

export function roundUpToNearestMultiple(
  num: number,
  multiple: number,
): number {
  return Math.ceil(num / multiple) * multiple;
}
