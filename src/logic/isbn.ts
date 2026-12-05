export function normalizeIsbn(input: string): string {
  return input.replace(/[-\s]/g, "");
}

//13 Letters is a 13-length ISBN
export function isValidIsbn(input: string): boolean {
  const cleanedInput = normalizeIsbn(input); //Clean - and " "

  //Muster: 979|978 und dann Ziffern. Länge 13
  if (!/^(978|979)[0-9]{10}$/.test(cleanedInput)) {
    return false;
  }

  //Rule every odd idx -> * 3, every even -> * 1, idx === 0 -> * 1
  // #region checksum
  //Rule every odd idx -> * 3, every even -> * 1, idx === 0 -> * 1
  const checkSum = cleanedInput
    .split("")
    .map((val) => parseInt(val))
    .map((val, idx) => {
      if (idx % 2 === 0) return val;

      return val * 3;
    })
    .reduce((prev, curr) => prev + curr, 0);

  return checkSum % 10 === 0;
  // #endregion checksum
}
