
// Utility to calculate Italian Codice Fiscale
// Note: This is a simplified version. A full version requires a database of ALL Italian municipality codes.
// We include a small map for common cities and allow manual override.

const MONTH_CODES: Record<number, string> = {
  0: 'A', 1: 'B', 2: 'C', 3: 'D', 4: 'E', 5: 'H',
  6: 'L', 7: 'M', 8: 'P', 9: 'R', 10: 'S', 11: 'T'
};

const ODD_VALUES: Record<string, number> = {
  '0': 1, '1': 0, '2': 5, '3': 7, '4': 9, '5': 13, '6': 15, '7': 17, '8': 19, '9': 21,
  'A': 1, 'B': 0, 'C': 5, 'D': 7, 'E': 9, 'F': 13, 'G': 15, 'H': 17, 'I': 19, 'J': 21,
  'K': 2, 'L': 4, 'M': 18, 'N': 20, 'O': 11, 'P': 3, 'Q': 6, 'R': 8, 'S': 12, 'T': 14,
  'U': 16, 'V': 10, 'W': 22, 'X': 25, 'Y': 24, 'Z': 23
};

const EVEN_VALUES: Record<string, number> = {
  '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  'A': 0, 'B': 1, 'C': 2, 'D': 3, 'E': 4, 'F': 5, 'G': 6, 'H': 7, 'I': 8, 'J': 9,
  'K': 10, 'L': 11, 'M': 12, 'N': 13, 'O': 14, 'P': 15, 'Q': 16, 'R': 17, 'S': 18, 'T': 19,
  'U': 20, 'V': 21, 'W': 22, 'X': 23, 'Y': 24, 'Z': 25
};

const CHECK_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Common City Codes (Belfiore) - A tiny subset for demo purposes
const COMMON_CITIES: Record<string, string> = {
  'ROMA': 'H501',
  'MILANO': 'F205',
  'TORINO': 'L219',
  'NAPOLI': 'F839',
  'LEINI': 'E518',
  'SETTIMO TORINESE': 'I696',
  'COLLEGNO': 'C860',
  'RIVOLI': 'H355',
  'VENARIA': 'L727',
  'MONCALIERI': 'F335',
  'NICHELINO': 'F889',
  'GRUGLIASCO': 'E216',
  'CHIERI': 'C627',
  'PINEROLO': 'G674',
  'IVREA': 'E379'
};

const getConsonants = (str: string) => str.toUpperCase().replace(/[^B-DF-HJ-NP-TV-Z]/g, '');
const getVowels = (str: string) => str.toUpperCase().replace(/[^AEIOU]/g, '');

const calculateNameCode = (name: string, isSurname: boolean): string => {
  const cons = getConsonants(name);
  const vows = getVowels(name);
  const full = cons + vows + 'XXX';
  
  if (isSurname) {
    return full.substring(0, 3);
  } else {
    // For first name: if 4+ consonants, use 1st, 3rd, 4th
    if (cons.length >= 4) {
      return cons[0] + cons[2] + cons[3];
    }
    return full.substring(0, 3);
  }
};

export const calculateCF = (
  name: string,
  surname: string,
  birthDate: string, // YYYY-MM-DD
  gender: 'M' | 'F',
  city: string
): string => {
  if (!name || !surname || !birthDate || !gender || !city) return '';

  const surnameCode = calculateNameCode(surname, true);
  const nameCode = calculateNameCode(name, false);

  const d = new Date(birthDate);
  const year = d.getFullYear().toString().substring(2);
  const month = MONTH_CODES[d.getMonth()];
  let day = d.getDate();
  if (gender === 'F') day += 40;
  const dayStr = day.toString().padStart(2, '0');

  // City Code Lookup
  let cityCode = COMMON_CITIES[city.trim().toUpperCase()];
  if (!cityCode) {
     // Fallback: If user didn't enter a known city, we can't guess the code.
     // In a real app, you'd need the full Belfiore database.
     // For this demo, we return a partial code or placeholder if not found.
     // We'll assume the user might input the CODE directly if it's not found in name map.
     if (/^[A-Z]\d{3}$/.test(city.toUpperCase())) {
         cityCode = city.toUpperCase();
     } else {
         return `${surnameCode}${nameCode}${year}${month}${dayStr}XXXX`;
     }
  }

  const partialCF = `${surnameCode}${nameCode}${year}${month}${dayStr}${cityCode}`;

  // Calculate Check Character
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    const char = partialCF[i];
    if ((i + 1) % 2 !== 0) { // Odd position (1st, 3rd...) -> Index 0, 2...
      sum += ODD_VALUES[char] || 0;
    } else {
      sum += EVEN_VALUES[char] || 0;
    }
  }
  
  const checkChar = CHECK_CHARS[sum % 26];
  return partialCF + checkChar;
};
