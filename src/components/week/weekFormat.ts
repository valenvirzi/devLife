/** Signed money as the week report shows it: "+$800", "-$120", "$0". */
export function formatSignedCurrency(amount: number): string {
  if (amount > 0) return `+$${amount}`;
  if (amount < 0) return `-$${Math.abs(amount)}`;
  return "$0";
}

/** Signed stat delta: "+12", "-3", "0". */
export function formatSignedNumber(value: number): string {
  if (value > 0) return `+${value}`;
  return `${value}`;
}
