export function getRandomElement<T>(
  arr: readonly T[],
  rng: () => number = Math.random,
): T {
  const index = Math.min(arr.length - 1, Math.max(0, Math.floor(rng() * arr.length)));
  return arr[index];
}
