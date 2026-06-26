export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/private/', '/go/'],
      },
    ],
    sitemap: 'https://yellashoots.com/sitemap.xml',
  };
}
