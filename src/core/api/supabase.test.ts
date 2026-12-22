import { getAccessToken } from './supabase';

const mockAuth = { getSession: jest.fn(), refreshSession: jest.fn(), signInAnonymously: jest.fn() };
jest.mock('./config', () => ({ SUPABASE_URL: 'https://x.example', SUPABASE_ANON_KEY: 'public' }));
jest.mock('./secureStorage', () => ({ secureStorage: {} }));
jest.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: mockAuth }) }));

const session = (t: string) => ({ data: { session: { access_token: t } }, error: null });
const none = { data: { session: null }, error: null };
const offline = { data: { session: null }, error: { name: 'AuthRetryableFetchError', message: 'fetch failed' } };

describe('getAccessToken', () => {
  beforeEach(() => jest.resetAllMocks());

  it('uses the saved session', async () => {
    mockAuth.getSession.mockResolvedValue(session('saved'));
    expect(await getAccessToken()).toBe('saved');
    expect(mockAuth.signInAnonymously).not.toHaveBeenCalled();
  });

  it('renews a refused session instead of making a new account (the purchase belongs to the account)', async () => {
    mockAuth.getSession.mockResolvedValue(session('old'));
    mockAuth.refreshSession.mockResolvedValue(session('renewed'));
    expect(await getAccessToken(true)).toBe('renewed');
    expect(mockAuth.signInAnonymously).not.toHaveBeenCalled();
  });

  it('makes a new account only when the old one is gone, not when offline', async () => {
    mockAuth.getSession.mockResolvedValue(session('old'));
    mockAuth.refreshSession.mockResolvedValue(offline);
    await expect(getAccessToken(true)).rejects.toMatchObject({ code: 'network' });
    mockAuth.getSession.mockResolvedValue(offline);
    await expect(getAccessToken()).rejects.toMatchObject({ code: 'network' });
    expect(mockAuth.signInAnonymously).not.toHaveBeenCalled();

    mockAuth.getSession.mockResolvedValue(session('old'));
    mockAuth.refreshSession.mockResolvedValue({ data: { session: null }, error: { name: 'AuthApiError', message: 'User not found' } });
    mockAuth.signInAnonymously.mockResolvedValue(session('new'));
    expect(await getAccessToken(true)).toBe('new');
  });

  it('creates one account for two first calls at the same time', async () => {
    let saved: ReturnType<typeof session> | typeof none = none;
    mockAuth.getSession.mockImplementation(async () => saved);
    mockAuth.signInAnonymously.mockImplementation(async () => (saved = session('first')));
    expect(await Promise.all([getAccessToken(), getAccessToken()])).toEqual(['first', 'first']);
    expect(mockAuth.signInAnonymously).toHaveBeenCalledTimes(1);
  });
});
