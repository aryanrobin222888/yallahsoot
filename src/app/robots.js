export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/', '/private/'],
      },
    ],
    sitemap: 'https://Yallashoot.com/sitemap.xml',
    host: 'https://Yallashoot.com',
  };
}
