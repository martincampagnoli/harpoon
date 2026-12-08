import { describe, expect, it } from 'vitest';
import { pageToPostingText } from './html-to-text';

describe('pageToPostingText', () => {
  it('prefers the schema.org JobPosting', () => {
    const html = `<html><head><script type="application/ld+json">${JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebPage' },
          {
            '@type': 'JobPosting',
            title: 'Senior Angular Engineer',
            hiringOrganization: { name: 'Kalev Payments' },
            jobLocation: {
              address: { addressLocality: 'Tallinn', addressCountry: 'EE' },
            },
            jobLocationType: 'TELECOMMUTE',
            baseSalary: {
              currency: 'EUR',
              value: { minValue: 5500, maxValue: 7000, unitText: 'MONTH' },
            },
            description:
              '<p>Build payments UIs.</p><ul><li>Angular</li><li>NestJS</li></ul>',
          },
        ],
      },
    )}</script></head><body>Cookie banner</body></html>`;

    const text = pageToPostingText(html);

    expect(text).toContain('Senior Angular Engineer');
    expect(text).toContain('Company: Kalev Payments');
    expect(text).toContain('Location: Tallinn, EE');
    expect(text).toContain('Remote');
    expect(text).toContain('Salary: 5500–7000 EUR per month');
    expect(text).toContain('• Angular');
    expect(text).not.toContain('Cookie banner');
  });

  it('falls back to visible text without scripts, styles or tags', () => {
    const html = `<html><head><title>x</title><style>p{}</style></head>
      <body><script>track()</script><h1>Frontend Developer</h1>
      <p>Salary&nbsp;20&#160;000 PLN &amp; benefits</p><!-- hidden --></body></html>`;

    const text = pageToPostingText(html);

    expect(text).toBe('Frontend Developer\n\nSalary 20 000 PLN & benefits');
  });

  it('does not mistake <link>, <pre> or <path> for list items or paragraphs', () => {
    const html = '<link rel="x"><pre>Senior</pre> <span>role</span>';
    expect(pageToPostingText(html)).toBe('Senior role');
  });

  it('skips broken JSON-LD', () => {
    const html = `<script type="application/ld+json">{oops</script><p>Visible posting</p>`;
    expect(pageToPostingText(html)).toBe('Visible posting');
  });
});
