import { describe, it, expect } from "vitest";
import { intent } from "./intent.js";

describe("Atlas commercial interpretation", () => {
  const examples = [
    ["Birmingham commercial photographer", "commercial photography"],
    ["wedding photographer", "wedding photography"],
    ["commercial cleaning company", "commercial cleaning"],
    ["domestic roofing specialist", "roof repairs"],
    ["roofing material supplier", "roofing materials"],
    ["recruitment agency", "recruitment services"],
    ["IT support company", "IT support"],
    ["independent perfume brand", "perfume"],
    ["electric vehicle charging installer", "EV charging"],
    ["restaurant equipment supplier", "catering equipment"],
    ["mental health support staffing provider", "agency staffing"],
    ["construction subcontractor", "construction"],
    ["architectural practice", "architectural services"],
    ["software development consultancy", "software development"],
    ["catering business", "catering services"],
    ["logistics company with two vehicles", "courier services"],
    ["marketing agency", "marketing services"],
    ["commercial furniture supplier", "office furniture"],
    ["property maintenance contractor", "property maintenance"],
    ["I own two vans", "courier services"],
    ["I sell equipment for restaurants", "catering equipment"],
    ["I supply materials to roofers", "roofing materials"],
    ["I sell cameras to photographers", "camera equipment"],
    ["I do residential cleaning", "domestic cleaning"]
  ];
  for (const [query, term] of examples) {
    it(query, () => {
      const parsed = intent(query);
      expect(parsed.term).toBe(term);
      expect(parsed.known).toBe(true);
      for (const field of [parsed.triggers, parsed.buyers, parsed.related, parsed.exclude]) expect(field.length > 0).toBe(true);
    });
  }
  it("preserves radius and city without asserting coverage", () => {
    const parsed = intent("I provide commercial cleaning and want offices within 30 miles of Birmingham that might need a new provider.");
    expect(parsed.location).toBe("Birmingham");
    expect(parsed.miles).toBe(30);
    expect(parsed.term).toBe("commercial cleaning");
    expect(intent("Photography within 10 km of Leeds").miles).toBe(6.2);
    expect(intent("IT support in Newcastle upon Tyne").location).toBe("Newcastle upon Tyne");
    expect(intent("Birmingham commercial photographer").location).toBe("Birmingham");
  });
  it("asks for clarification when the seller and product cannot be identified", () => {
    for (const query of ["first-time entrepreneur with limited experience", "MIF", "I need a roofing supplier", "I want to hire photographers", "", "vanilla cake"]) {
      expect(intent(query).known).toBe(false);
      expect(intent(query).buyers.length).toBe(0);
    }
  });
});
