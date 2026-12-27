/** @type {import('next').NextConfig} */
// התמונות מוקטנות בדפדפן לפני ההעלאה; 4MB מתאים גם למגבלת הבקשה של Vercel
const nextConfig = { experimental: { serverActions: { bodySizeLimit: "4mb" } } };
export default nextConfig;
