import { integrasjonerAudience } from '@/util/audience';
import { erProd, hentFamilieIntegrasjonerBaseUrl } from '@/util/miljø';

export async function hentFamilieIntegrasjonerConfig() {
    const audience = erProd() ? integrasjonerAudience.PROD : integrasjonerAudience.DEV;

    return {
        audience,
        integrasjonerBaseUrl: hentFamilieIntegrasjonerBaseUrl(),
    };
}
