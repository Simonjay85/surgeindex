import { afterEach, describe, expect, it, vi } from "vitest";
import { INDEXNOW_KEY, submitIndexNow } from "../lib/indexnow";

afterEach(() => vi.unstubAllGlobals());

describe("IndexNow submissions", () => {
  it("verifies the public key and submits only URLs for the configured HTTPS host", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/${INDEXNOW_KEY}.txt`)) return new Response(INDEXNOW_KEY);
      expect(init?.method).toBe("POST");
      const body = JSON.parse(String(init?.body)) as { host: string; urlList: string[] };
      expect(body.host).toBe("surgeindex.lol");
      expect(body.urlList).toEqual(["https://surgeindex.lol/top-10/reddit"]);
      return new Response(null, { status: 202 });
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(submitIndexNow(["https://surgeindex.lol/top-10/reddit"], "https://surgeindex.lol")).resolves.toBe(202);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("refuses an unverified key and a URL for another host", async () => {
    const fetchMock = vi.fn(async () => new Response("wrong key"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(submitIndexNow(["https://surgeindex.lol/top-10/reddit"], "https://surgeindex.lol")).resolves.toBe(412);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockClear();
    await expect(submitIndexNow(["https://example.com/path"], "https://surgeindex.lol")).resolves.toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
