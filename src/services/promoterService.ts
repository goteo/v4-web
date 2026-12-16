import { withoutCache } from "../openapi/cacheInterceptor";
import { apiUsersIdpromotercertificatePost, apiUsersIdpromoterGet } from "../openapi/client";

import type { Promoter } from "../openapi/client";

/** Every call goes through the relay, the only way to read the status of a 413 from the browser. */
const RELAY = "/api/relay";

export class CertificateError extends Error {
    constructor(public readonly status?: number) {
        super(`Bank certificate request failed: ${status ?? "no response"}`);
    }
}

/**
 * Private data of the Users who own Projects. The bank certificate lives in a private storage
 * of the API, it must never go through `uploadImage`, which makes files public.
 */
export class PromoterService {
    /**
     * @throws {CertificateError} if it could not be loaded
     */
    async getPromoter(userId: string): Promise<Promoter> {
        const { data, error, response } = await withoutCache(() =>
            apiUsersIdpromoterGet({ baseUrl: RELAY, path: { id: userId } }),
        );

        if (error || !data) throw new CertificateError(response?.status);

        return data;
    }

    /**
     * Uploads a bank certificate, replacing the previous one.
     * @returns The Promoter, with the date and name of the new certificate
     * @throws {CertificateError} if it was not stored
     */
    async uploadCertificate(userId: string, file: File): Promise<Promoter> {
        const { data, error, response } = await apiUsersIdpromotercertificatePost({
            baseUrl: RELAY,
            path: { id: userId },
            body: { file },
        });

        if (error || !data?.bankCertificateUploadedAt) {
            throw new CertificateError(response?.status);
        }

        return data;
    }

    /**
     * @returns The translation key for a failed upload
     */
    certificateErrorKey(status?: number): string {
        switch (status) {
            case 413:
                return "system.error.file.sizeTooLarge";
            case 422:
                return "pages.project.edit.aboutYou.paymentData.bankCertificateInvalid";
            default:
                return "system.error.file.uploadFailed";
        }
    }
}

export const promoterService = new PromoterService();
