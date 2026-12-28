import { expect, test } from "bun:test";
import { couleurRole, ROLES, traitRole } from "../src/lib/libelles";

const BLEU = "#1c7ed6";
const ROSE = "#d6336c";

test("mariage : bleu et rose, tirets côté époux, pointillés côté épouse", () => {
  const attendu = {
    "époux": [BLEU, null], "épouse": [ROSE, null],
    "père de l'époux": [BLEU, "tirets"], "mère de l'époux": [ROSE, "tirets"],
    "père de l'épouse": [BLEU, "points"], "mère de l'épouse": [ROSE, "points"],
  };
  for (const [role, [couleur, trait]] of Object.entries(attendu)) {
    expect(ROLES).toContain(role);
    expect([couleurRole(role), traitRole(role)]).toEqual([couleur, trait]);
  }
});

test("les autres rôles gardent leur couleur, sans contour", () => {
  expect(couleurRole("enfant")).toBe("#f59f00");
  for (const role of ["père", "mère", "enfant", "témoin", null]) expect(traitRole(role)).toBeNull();
});
