import { describe, expect, it } from 'vitest';
import { oauthReturnPath } from '../oauth-return-path';
describe('OAuth return path', () => {
  it('preserves the consent request query and fragment', () => {
    expect(oauthReturnPath('/.lovable/oauth/consent?authorization_id=request-123#confirm')).toBe('/.lovable/oauth/consent?authorization_id=request-123#confirm');
  });
  it.each(['//evil.example', '/\\evil.example', 'https://evil.example', '/\nunsafe', null, '/..//evil.example'])('rejects unsafe return %s', value => {
    expect(oauthReturnPath(value)).toBe('/');
  });
});