import {
  formatLocation,
  formatSalary,
  languageLabel,
  workModeLabel,
} from './format';

describe('job formatting', () => {
  it('formats salary ranges, single bounds and missing salaries', () => {
    expect(
      formatSalary({ min: 5500, max: 7000, currency: 'EUR', period: 'MONTH' }),
    ).toBe('5,500–7,000 EUR / month');
    expect(
      formatSalary({ min: 20000, max: null, currency: 'PLN', period: 'MONTH' }),
    ).toBe('from 20,000 PLN / month');
    expect(
      formatSalary({ min: null, max: 90, currency: 'EUR', period: 'HOUR' }),
    ).toBe('up to 90 EUR / hour');
    expect(formatSalary(null)).toBeNull();
  });

  it('adds the country unless the location already names it', () => {
    expect(formatLocation({ location: 'Tallinn', countryCode: 'EE' })).toBe(
      'Tallinn, Estonia',
    );
    expect(
      formatLocation({ location: 'Warsaw, Poland', countryCode: 'PL' }),
    ).toBe('Warsaw, Poland');
    expect(formatLocation({ location: 'Remote', countryCode: null })).toBe(
      'Remote',
    );
  });

  it('labels work modes and languages', () => {
    expect(workModeLabel('ONSITE')).toBe('On-site');
    expect(workModeLabel(null)).toBeNull();
    expect(languageLabel('pl', 'C1')).toBe('Polish C1');
    expect(languageLabel('et', 'NATIVE')).toBe('Estonian native');
  });
});
