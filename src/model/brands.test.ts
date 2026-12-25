import { describe, expect, it } from "vitest";

import { nameHas, safeUrl } from "@/utils";
import { BRANDS, brandOf, LOGO_NAMES } from "./brands";

const nameOf = (address: string) => brandOf(safeUrl(address))?.name;

it("every logo has a name, a color, sites of its own and a drawing", () => {
  const broken = BRANDS.filter(
    (b) =>
      !b.name ||
      !/^#[\da-f]{6}$/.test(b.color) ||
      !b.sites.every((site) => /^[\w-]+(\.[\w-]+)+(\/[\w-]+)*$/.test(site)) ||
      !b.paths.length,
  );
  expect(broken).toEqual([]);
  const sites = BRANDS.flatMap((b) => b.sites);
  expect(new Set(sites).size).toBe(sites.length);
  for (const { name, sites } of BRANDS)
    for (const site of sites) expect(nameOf(site)).toBe(name);
});

it("nameHas: ignores accents, capitals and spaces", () => {
  const find = (text: string) =>
    Object.keys(LOGO_NAMES).filter((id) => nameHas(LOGO_NAMES[id], text));
  expect(find("")).toEqual(Object.keys(LOGO_NAMES));
  expect(find(" GOOGLEMA ")).toEqual(["googlemaps"]);
  for (const text of ["coc", "coc coc", "coccoc", "Cốc"])
    expect(find(text)).toEqual(["coccoc"]);
  expect(find("nothing")).toEqual([]);
});

describe("brandOf", () => {
  it("knows a site by its short addresses and subdomains", () => {
    expect(nameOf("t.me/someone")).toBe("Telegram");
    expect(nameOf("https://youtu.be/abc?t=1")).toBe("YouTube");
    expect(nameOf("www.youtube.com")).toBe("YouTube");
    expect(nameOf("m.facebook.com")).toBe("Facebook");
    expect(nameOf("vi.wikipedia.org/wiki/Phở")).toBe("Wikipedia");
    expect(nameOf("HTTP://GitHub.com:443/a")).toBe("GitHub");
  });

  it("takes the longest match", () => {
    expect(nameOf("google.com")).toBe("Google");
    expect(nameOf("mail.google.com/mail/u/0/#inbox")).toBe("Gmail");
    expect(nameOf("www.google.com/maps/@21,105,12z")).toBe("Google Maps");
    expect(nameOf("google.com/maps?q=a")).toBe("Google Maps");
    expect(nameOf("docs.google.com/document/d/1")).toBe("Google Docs");
    expect(nameOf("docs.google.com/spreadsheets/d/1")).toBe("Google Sheets");
    expect(nameOf("music.youtube.com")).toBe("YouTube Music");
  });

  it("doesn't take a similar address for the brand's", () => {
    expect(nameOf("notgoogle.com")).toBeUndefined();
    expect(nameOf("google.com.example.com")).toBeUndefined();
    expect(nameOf("example.com/google.com")).toBeUndefined();
    expect(nameOf("google.com/mapsandmore")).toBe("Google");
    expect(nameOf("netflix.co")).toBeUndefined();
  });

  it("has nothing for other sites, mail addresses and no address", () => {
    for (const address of ["lazada.vn", "mailto:a@gmail.com", "", "a b"])
      expect(nameOf(address)).toBeUndefined();
  });
});
