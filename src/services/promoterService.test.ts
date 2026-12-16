import { describe, expect, it, vi } from "vitest";

import { promoterService } from "./promoterService";

vi.mock("../openapi/client", () => ({}));
vi.mock("../openapi/cacheInterceptor", () => ({}));

describe("certificateErrorKey", () => {
    it("tells a file that is too large from one that is not valid", () => {
        expect(promoterService.certificateErrorKey(413)).toBe("system.error.file.sizeTooLarge");
        expect(promoterService.certificateErrorKey(422)).toBe(
            "pages.project.edit.aboutYou.paymentData.bankCertificateInvalid",
        );
    });

    it("falls back to a generic error", () => {
        for (const status of [undefined, 401, 403, 500]) {
            expect(promoterService.certificateErrorKey(status)).toBe(
                "system.error.file.uploadFailed",
            );
        }
    });
});
