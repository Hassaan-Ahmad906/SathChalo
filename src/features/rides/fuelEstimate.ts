export type FuelInputs = { distanceKm: string; efficiencyKmPerLitre: string; pricePerLitre: string; occupants: string };
export type FuelEstimate = { inputs: FuelInputs; totalPkr: number; perPersonPkr: number; litres: number };
export class FuelInputError extends Error {}
function hundredths(value: string, label: string, maximum: number): bigint {
  if (!/^\d{1,5}(?:\.\d{1,2})?$/.test(value)) throw new FuelInputError(`Enter ${label} as a positive number, with up to two decimal places.`);
  const [whole, decimal = ''] = value.split('.');
  const scaled = BigInt(whole!) * 100n + BigInt(decimal.padEnd(2, '0'));
  if (scaled <= 0n || scaled > BigInt(maximum) * 100n) throw new FuelInputError(`Check ${label}. It must be greater than zero and at most ${maximum}.`);
  return scaled;
}
const round = (numerator: bigint, denominator: bigint) => (numerator + denominator / 2n) / denominator;
/** Editable distance and driver-entered fuel assumptions; no live price or payment. */
export function estimateFuelShare(inputs: FuelInputs, maximumOccupants: number): FuelEstimate {
  if (!Number.isInteger(maximumOccupants) || maximumOccupants < 2 || maximumOccupants > 9 || !/^[2-9]$/.test(inputs.occupants)
    || Number(inputs.occupants) > maximumOccupants) throw new FuelInputError('Choose expected occupants within the offered seats, including the driver.');
  const distance = hundredths(inputs.distanceKm, 'estimated distance', 10000);
  const efficiency = hundredths(inputs.efficiencyKmPerLitre, 'fuel efficiency', 100);
  const price = hundredths(inputs.pricePerLitre, 'your fuel price', 10000);
  const numerator = distance * price;
  const totalCents = round(numerator, efficiency), perPersonCents = round(numerator, efficiency * BigInt(inputs.occupants));
  if (totalCents > 9999999999n || perPersonCents > 9999999999n) throw new FuelInputError('This estimate is too large. Check distance, efficiency and price.');
  return { inputs: { ...inputs }, totalPkr: Number(totalCents) / 100, perPersonPkr: Number(perPersonCents) / 100, litres: Number(distance) / Number(efficiency) };
}
