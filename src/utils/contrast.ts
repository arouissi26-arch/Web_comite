/** Calculates WCAG relative-luminance contrast from the canonical CSS role tokens. */
export function contrastRatio(tokenSource: string, foreground: string, background: string): number {
  const colors = Object.fromEntries(
    [...tokenSource.matchAll(/--([\w-]+)\s*:\s*(#[\da-fA-F]{6})\s*;/g)].map((match) => [match[1], match[2]]),
  ) as Record<string, string>;
  const luminance = (hex: string): number => {
    const channels = hex.slice(1).match(/.{2}/g);
    if (!channels || channels.length !== 3) throw new Error(`Invalid token color for ${foreground} or ${background}`);
    const values = channels.map((channel) => Number.parseInt(channel, 16) / 255);
    const [red, green, blue] = values;
    if (red === undefined || green === undefined || blue === undefined) throw new Error('Invalid RGB token.');
    const linear = [red, green, blue].map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    const [linearRed, linearGreen, linearBlue] = linear;
    if (linearRed === undefined || linearGreen === undefined || linearBlue === undefined) throw new Error('Invalid RGB channels.');
    return 0.2126 * linearRed + 0.7152 * linearGreen + 0.0722 * linearBlue;
  };
  const fg = colors[foreground];
  const bg = colors[background];
  if (!fg || !bg) throw new Error(`Missing canonical color token: ${foreground} or ${background}`);
  const values = [luminance(fg), luminance(bg)].sort((first, second) => second - first);
  const [lighter, darker] = values;
  if (lighter === undefined || darker === undefined) throw new Error('Could not calculate contrast pair.');
  return (lighter + 0.05) / (darker + 0.05);
}
