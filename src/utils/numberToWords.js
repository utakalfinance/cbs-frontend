const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

const twoDigits = (n) => {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ""}`.trim();
};

const threeDigits = (n) => {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (!h) return twoDigits(rem);
  return `${ONES[h]} Hundred${rem ? ` ${twoDigits(rem)}` : ""}`.trim();
};

const integerToIndianWords = (num) => {
  if (num === 0) return "Zero";
  let n = Math.floor(num);
  const parts = [];

  const crore = Math.floor(n / 10000000);
  if (crore) {
    parts.push(`${integerToIndianWords(crore)} Crore`);
    n %= 10000000;
  }

  const lakh = Math.floor(n / 100000);
  if (lakh) {
    parts.push(`${twoDigits(lakh)} Lakh`);
    n %= 100000;
  }

  const thousand = Math.floor(n / 1000);
  if (thousand) {
    parts.push(`${twoDigits(thousand)} Thousand`);
    n %= 1000;
  }

  if (n > 0) {
    parts.push(threeDigits(n));
  }

  return parts.join(" ").trim();
};

export const amountToIndianWords = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return "";

  const totalPaise = Math.round(num * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;

  const rupeeText = `Rupees ${integerToIndianWords(rupees)}`;
  if (!paise) return `${rupeeText} Only`;
  return `${rupeeText} and ${twoDigits(paise)} Paise Only`;
};
