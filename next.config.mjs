/** @type {import('next').NextConfig} */
// התמונות מוקטנות בדפדפן לפני ההעלאה; 4MB מתאים גם למגבלת הבקשה של Vercel
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];
const nextConfig = { poweredByHeader: false, headers: async () => [{ source: "/:path*", headers: securityHeaders }], experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // מנגנון הקטנת התמונות של Next כבוי: תמונת הפתיחה לטלפון נוצרת פעם אחת בשמירה בניהול
  images: { unoptimized: true } };
export default nextConfig;
