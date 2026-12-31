// Shared terminating decimal division operands. Preserve the original bank's
// random draw order and defaults; callers may request hundredths quotients.
export function decimalDivisionNumbers(config, rng) {
  const int = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
  let a, b, answer;
  do {
    const decimalDivisor = config.mixedDivision ? rng() < 0.5 : config.decimalDivisor;
    const decimalQuotient = config.mixedDivision ? !decimalDivisor : config.decimalQuotient;
    const scale = decimalQuotient ? 10 ** (config.quotientPlaces ?? 1) : 1;
    b = int(2, config.maxDivisor ?? 12) / (decimalDivisor ? 10 : 1);
    answer = int(1, config.maxQuotient ?? 20) / scale;
    // Decimal inputs use at most a thousandth (tenths divisor × hundredths quotient).
    a = Math.round(b * answer * 1000) / 1000;
  } while (config.mixedDivision && Number.isInteger(a) && Number.isInteger(b));
  return { a, b, answer };
}
