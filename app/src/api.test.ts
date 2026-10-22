import { describe, expect, it } from "vitest";
import { explain } from "./api";
import { b64uToBytes } from "./push";

describe("explain", () => {
  it("says plainly what went wrong", () => {
    expect(explain(401)).toBe("Wrong passcode.");
    expect(explain(0)).toMatch(/No connection/);
    expect(explain(503)).toMatch(/HQ_PASSCODE/);
    expect(explain(500, "boom")).toBe("Something went wrong: boom");
  });
});

describe("b64uToBytes", () => {
  it("decodes base64url without padding", () => {
    expect([...b64uToBytes("AQID_-8")]).toEqual([1, 2, 3, 255, 239]);
  });
});
