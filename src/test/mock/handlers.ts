import { HttpResponse, http } from 'msw';
import type { HentMinSideBarnetrygdSuksess } from '@/typer/api/barnetrygd';
import { hentFamilieBaSakBaseUrl } from '@/util/miljø';
import { dokumenterFraSaf } from './mockdata/dokumenter';

export const handlers = [
    http.get('http://fakedings.intern.dev.nav.no/fake/tokenx', () => {
        return HttpResponse.json('1234', { status: 200 });
    }),
    http.get(`${hentFamilieBaSakBaseUrl()}/api/minside/barnetrygd`, () => {
        return HttpResponse.json<HentMinSideBarnetrygdSuksess>(
            {
                barnetrygd: {
                    ordinær: {
                        startmåned: '2024-10',
                    },
                    utvidet: {
                        startmåned: '2024-11',
                    },
                },
            },
            { status: 200 }
        );
    }),
    http.get('http://familie-integrasjoner/api/journalpostselvbetjening/dokumentoversikt/BAR', () => {
        return HttpResponse.json(dokumenterFraSaf, { status: 200 });
    }),
];
