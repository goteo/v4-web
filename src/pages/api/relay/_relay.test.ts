import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ALL } from "./[...path]";

vi.mock("../../../auth/session", () => ({ getSession: async () => undefined }));

// Not valid UTF-8, so it does not survive being read as text
const BINARY = Uint8Array.from({ length: 1024 }, (_, i) => (i * 31) % 256);

const upstream = vi.fn<typeof fetch>();

function relay(init: RequestInit): Promise<Response> {
    const request = new Request("http://localhost/api/relay/v4/test", init);

    return ALL({
        request,
        cookies: {},
        params: { path: "v4/test" },
    } as unknown as Parameters<typeof ALL>[0]) as Promise<Response>;
}

async function sentBytes(): Promise<Uint8Array> {
    return new Uint8Array(await new Response(upstream.mock.calls[0][1]?.body).arrayBuffer());
}

describe("API relay", () => {
    beforeEach(() => vi.stubGlobal("fetch", upstream));

    afterEach(() => {
        vi.unstubAllGlobals();
        upstream.mockReset();
    });

    it("downloads binary files untouched, with their name", async () => {
        const disposition = "attachment; filename=certificate.pdf";
        upstream.mockResolvedValue(
            new Response(BINARY, {
                headers: {
                    "content-type": "application/pdf",
                    "content-disposition": disposition,
                    "x-content-type-options": "nosniff",
                    "x-internal": "secret",
                },
            }),
        );

        const response = await relay({ method: "GET" });

        expect(new Uint8Array(await response.arrayBuffer())).toEqual(BINARY);
        expect(response.headers.get("content-disposition")).toBe(disposition);
        expect(response.headers.get("x-content-type-options")).toBe("nosniff");
        expect(response.headers.has("x-internal")).toBe(false);
    });

    it("uploads multipart files untouched, keeping the boundary", async () => {
        upstream.mockResolvedValue(Response.json({}, { status: 201 }));

        const body = new FormData();
        body.append("file", new File([BINARY], "certificate.pdf", { type: "application/pdf" }));
        await relay({ method: "POST", body });

        const contentType = new Headers(upstream.mock.calls[0][1]?.headers).get("content-type")!;
        expect(contentType).toContain("boundary=");

        const sent = await new Response((await sentBytes()) as BodyInit, {
            headers: { "content-type": contentType },
        }).formData();
        const file = sent.get("file") as File;
        expect(new Uint8Array(await file.arrayBuffer())).toEqual(BINARY);
    });

    it("keeps relaying JSON", async () => {
        upstream.mockResolvedValue(Response.json({ title: "Año" }));

        const body = JSON.stringify({ title: "Año" });
        const response = await relay({ method: "PATCH", body });

        expect(new TextDecoder().decode(await sentBytes())).toBe(body);
        expect(await response.json()).toEqual({ title: "Año" });
    });

    it("relays empty bodies and error statuses", async () => {
        upstream.mockResolvedValueOnce(new Response(null, { status: 204 }));
        expect((await relay({ method: "DELETE" })).status).toBe(204);

        upstream.mockResolvedValueOnce(new Response("too large", { status: 413 }));
        expect((await relay({ method: "POST" })).status).toBe(413);
        expect(upstream.mock.calls[1][1]?.body).toBeNull();
    });
});
