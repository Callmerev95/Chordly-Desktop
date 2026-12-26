import { describe, expect, it } from 'vitest';
import { initiatorDomainsFor, installRules, RULE_IDS, youtubeRules } from '../lib/rules';
import { matchPatternsFor, PRODUCTION_ORIGIN } from '../site.config';
import { installBrowser } from './helpers';

const origins = [PRODUCTION_ORIGIN, 'http://localhost:5173'];

describe('extension request rules', () => {
  it('scopes YouTube and DNR rules to the Chordly and dev origins', () => {
    const domains = initiatorDomainsFor(origins);
    const rules = youtubeRules(domains);

    expect(domains).toEqual(['web-player.chordly.my.id', 'localhost']);
    expect(rules).toHaveLength(7);
    expect(rules.every((rule) => rule.condition.initiatorDomains?.includes('web-player.chordly.my.id'))).toBe(true);
    expect(rules.find((rule) => rule.id === 1)?.action.requestHeaders).toContainEqual({
      header: 'Origin',
      operation: 'set',
      value: 'https://music.youtube.com',
    });
    expect(rules.find((rule) => rule.id === 7)?.action.requestHeaders).toEqual([
      { header: 'Origin', operation: 'remove' },
      { header: 'Referer', operation: 'remove' },
    ]);
    expect(RULE_IDS[0]).toBe(1);
    expect(RULE_IDS.at(-1)).toBe(99);
    expect(matchPatternsFor(origins)).toEqual(['https://web-player.chordly.my.id/*', 'http://localhost/*']);
  });

  it('installs the dynamic rules with Chordly as initiator', async () => {
    const { browser } = installBrowser();
    await installRules(origins);
    const update = browser.declarativeNetRequest.updateDynamicRules;
    expect(update).toHaveBeenCalledTimes(1);
    const options = (update.mock.calls[0] as unknown as [{ removeRuleIds: number[]; addRules: any[] }])[0];
    expect(options.removeRuleIds).toEqual(RULE_IDS);
    expect(options.addRules.every((rule) => rule.condition.initiatorDomains.includes('web-player.chordly.my.id'))).toBe(true);
  });
});
