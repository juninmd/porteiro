import { describe, expect, test } from "bun:test";
import { toApiError } from "./api";

describe("toApiError", () => {
  const wrong = (attempts_left: number) =>
    toApiError({ code: "wrong_password", message: "senha incorreta", attempts_left }).message;

  test("a refused password says how many tries are left", () => {
    expect(wrong(4)).toBe("Senha incorreta. Restam 4 tentativas antes do bloqueio temporário.");
    expect(wrong(1)).toBe("Senha incorreta. Resta 1 tentativa antes do bloqueio temporário.");
  });

  test("other errors keep their own text", () => {
    const locked = {
      code: "locked_out",
      message: "muitas tentativas: aguarde 30 s",
      retry_after: 30,
      attempts_left: 0,
    };
    expect(toApiError(locked).message).toBe("muitas tentativas: aguarde 30 s");
    expect(toApiError("fora do ar").message).toBe("fora do ar");
  });
});
