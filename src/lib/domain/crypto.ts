/**
 * درهم‌سازی رمز عبور.
 *
 * مرز صریح: این سامانه کارخواه‌محور است و سروری ندارد؛ بنابراین درهم‌سازی هم در
 * مرورگر انجام می‌شود. این کار رمز را از «متن ساده در حافظه مرورگر» بیرون
 * می‌آورد، اما جایگزین یک تابع مشتق کلید سرورمحور (bcrypt یا Argon2) نیست و
 * چنین ادعایی هم نمی‌شود. در نسخه عملیاتی، اعتبارسنجی و درهم‌سازی باید سمت
 * سرور انجام شود؛ ساختار این ماژول عمداً کوچک و قابل تعویض نگه داشته شده است.
 *
 * پیاده‌سازی SHA-256 به صورت همگام است تا لایه دامنه بدون async بماند و همان
 * توابع در Node و در مرورگر یکسان کار کنند (Web Crypto فقط ناهمگام است).
 */

const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const rotr = (x: number, n: number): number => (x >>> n) | (x << (32 - n));

/** بایت‌های UTF-8 یک رشته */
const utf8Bytes = (text: string): number[] => {
  const out: number[] = [];
  for (const char of text) {
    let code = char.codePointAt(0) as number;
    if (code < 0x80) out.push(code);
    else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000)
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    else {
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 63),
        0x80 | ((code >> 6) & 63),
        0x80 | (code & 63),
      );
    }
    void code;
  }
  return out;
};

/** SHA-256 — خروجی هگز ۶۴ نویسه‌ای */
export const sha256 = (text: string): string => {
  const bytes = utf8Bytes(text);
  const bitLength = bytes.length * 8;

  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  // طول پیام در ۸ بایت پایانی (بالاترین ۴ بایت برای این دامنه همیشه صفر است)
  bytes.push(0, 0, 0, 0);
  bytes.push((bitLength >>> 24) & 255, (bitLength >>> 16) & 255, (bitLength >>> 8) & 255, bitLength & 255);

  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const w = new Array<number>(64);

  for (let i = 0; i < bytes.length; i += 64) {
    for (let t = 0; t < 16; t += 1) {
      const o = i + t * 4;
      w[t] = ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t += 1) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + K[t] + w[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  return h.map((x) => x.toString(16).padStart(8, '0')).join('');
};

/** نمک تصادفی برای هر حساب تا دو رمز یکسان، درهم‌سازی یکسان نداشته باشند. */
export const makeSalt = (): string => {
  try {
    const buf = new Uint8Array(16);
    (globalThis.crypto as Crypto).getRandomValues(buf);
    return [...buf].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    // محیط بدون Web Crypto (برخی اجراکننده‌های آزمون) — نمک با کیفیت کمتر
    return Array.from({ length: 16 }, () =>
      Math.floor(Math.random() * 256)
        .toString(16)
        .padStart(2, '0'),
    ).join('');
  }
};

/**
 * تکرار درهم‌سازی برای بالا بردن هزینه حمله فرهنگ‌نامه‌ای. عدد تکرار عمداً
 * محافظه‌کارانه است تا ورود روی دستگاه‌های ضعیف هم محسوس نباشد.
 */
const ITERATIONS = 600;

export const hashPassword = (password: string, salt: string): string => {
  let digest = sha256(`${salt}:${password}`);
  for (let i = 1; i < ITERATIONS; i += 1) digest = sha256(`${digest}:${salt}`);
  return digest;
};

export const verifyPassword = (password: string, salt: string, hash: string): boolean =>
  hashPassword(password, salt) === hash;

/** کد یک‌بارمصرف شش‌رقمی */
export const makeOtp = (): string => {
  try {
    const buf = new Uint32Array(1);
    (globalThis.crypto as Crypto).getRandomValues(buf);
    return String(100000 + (buf[0] % 900000));
  } catch {
    return String(100000 + Math.floor(Math.random() * 900000));
  }
};
