import { describe, expect, it } from 'vitest';
import { isAllowedByRobots } from './robots';

const UA = 'HarpoonBot/0.1';

describe('isAllowedByRobots', () => {
  it('allows everything without rules', () => {
    expect(isAllowedByRobots('', UA, '/jobs/1')).toBe(true);
  });

  it('applies the * group', () => {
    const robots = 'User-agent: *\nDisallow: /private\n';
    expect(isAllowedByRobots(robots, UA, '/private/x')).toBe(false);
    expect(isAllowedByRobots(robots, UA, '/jobs/1')).toBe(true);
  });

  it('prefers a group naming our bot over *', () => {
    const robots = [
      'User-agent: *',
      'Disallow: /',
      '',
      'User-agent: harpoonbot',
      'Allow: /',
    ].join('\n');
    expect(isAllowedByRobots(robots, UA, '/jobs/1')).toBe(true);
  });

  it('lets the longest rule win, Allow on ties', () => {
    const robots = 'User-agent: *\nDisallow: /jobs\nAllow: /jobs/public\n';
    expect(isAllowedByRobots(robots, UA, '/jobs/public/1')).toBe(true);
    expect(isAllowedByRobots(robots, UA, '/jobs/1')).toBe(false);
  });

  it('supports wildcards and end anchors', () => {
    const robots = 'User-agent: *\nDisallow: /*.pdf$\nDisallow: /*?session=\n';
    expect(isAllowedByRobots(robots, UA, '/files/cv.pdf')).toBe(false);
    expect(isAllowedByRobots(robots, UA, '/files/cv.pdf.html')).toBe(true);
    expect(isAllowedByRobots(robots, UA, '/jobs?session=1')).toBe(false);
  });

  it('treats an empty Disallow as allow-all and ignores comments', () => {
    const robots = 'User-agent: * # everyone\nDisallow:\n';
    expect(isAllowedByRobots(robots, UA, '/anything')).toBe(true);
  });

  it('shares rules between consecutive user-agent lines', () => {
    const robots =
      'User-agent: googlebot\nUser-agent: harpoonbot\nDisallow: /\n';
    expect(isAllowedByRobots(robots, UA, '/jobs/1')).toBe(false);
  });
});
