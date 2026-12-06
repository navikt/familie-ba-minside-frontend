// @vitest-environment node
import { logger } from '@navikt/next-logger';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { GET as hentDokument } from '@/app/api/dokument/route';
import { GET as hentDokumenter } from '@/app/api/dokumenter/route';
import { hentOboToken } from '@/server/auth/hentOboToken';

vi.mock('@/server/auth/hentOboToken', () => ({ hentOboToken: vi.fn() }));
vi.mock('@navikt/next-logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/util/unleash', async importOriginal => ({
    ...(await importOriginal<typeof import('@/util/unleash')>()),
    initialiserUnleash: vi.fn(),
}));

afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetAllMocks();
});

describe.each([
    {
        navn: 'dokument',
        get: hentDokument,
        path: '/api/journalpostselvbetjening/journalpost-test/dokument/dokument-test',
        response: () => new Response('dokument-test', { headers: { 'Content-Type': 'application/pdf' } }),
    },
    {
        navn: 'dokumenter',
        get: hentDokumenter,
        path: '/api/journalpostselvbetjening/dokumentoversikt/BAR',
        response: () => Response.json({ tema: [] }),
    },
])('$navn', ({ get, path, response }) => {
    test.each([
        ['dev', 'dev-gcp', 'http://familie-integrasjoner'],
        ['prod', 'prod-gcp', 'http://familie-integrasjoner'],
    ])('velger riktig audience og URL i %s med GCP-toggle %s', async (env, cluster, baseUrl) => {
        vi.stubEnv('ENV', env);
        vi.mocked(hentOboToken).mockResolvedValue({ ok: true, token: 'test-token' });
        const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response());
        const req = new NextRequest(
            'http://localhost/api/dokument?journalpostId=journalpost-test&dokumentInfoId=dokument-test'
        );

        const result = await get(req);

        expect(result.status).toBe(200);
        expect(hentOboToken).toHaveBeenCalledWith(req, `${cluster}:teamfamilie:familie-integrasjoner`);
        expect(fetchMock).toHaveBeenCalledWith(`${baseUrl}${path}`, expect.any(Object));
    });

    test('sender ikke dokumentkall når tokenutveksling feiler', async () => {
        vi.mocked(hentOboToken).mockResolvedValue({ ok: false, error: 'Tokenutveksling feilet' });
        const fetchMock = vi.spyOn(globalThis, 'fetch');

        const result = await get(new NextRequest('http://localhost/api/dokument'));

        expect(result.status).toBe(401);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});

test('dokumenter svarer 504 og logger én linje når familie-integrasjoner ikke svarer i tide', async () => {
    vi.mocked(hentOboToken).mockResolvedValue({ ok: true, token: 'test-token' });
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const fetchMock = vi
        .spyOn(globalThis, 'fetch')
        .mockRejectedValue(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));

    const result = await hentDokumenter(new NextRequest('http://localhost/api/dokumenter'));

    expect(result.status).toBe(504);
    expect(timeout).toHaveBeenCalledWith(20_000);
    expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ signal: timeout.mock.results[0].value })
    );
    expect(logger.error).toHaveBeenCalledTimes(1);
});
