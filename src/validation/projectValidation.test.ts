import { describe, expect, it } from "vitest";

import { zCreateProjectForm, zProjectSubtitle } from "./projectValidation";

describe("zProjectSubtitle", () => {
    it("accepts up to 255 characters", () => {
        expect(zProjectSubtitle.safeParse("a".repeat(255)).success).toBe(true);
    });

    it("rejects more than 255 characters", () => {
        const result = zProjectSubtitle.safeParse("a".repeat(256));

        expect(result.error?.issues[0].code).toBe("too_big");
    });
});

describe("zCreateProjectForm subtitle", () => {
    const subtitle = zCreateProjectForm.shape.subtitle;

    it("rejects a blank subtitle", () => {
        expect(subtitle.safeParse("  ").error?.issues[0].code).toBe("too_small");
    });

    it("rejects more than 255 characters", () => {
        expect(subtitle.safeParse("a".repeat(256)).error?.issues[0].code).toBe("too_big");
    });
});
