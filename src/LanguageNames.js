const langNames = new Intl.DisplayNames(["en"], { type: "language" });

export function languageNames(csv) {
  if (!csv) return [];
  const names = csv.split(",").map((tag) => {
    const base = tag.split("-")[0]; // "en-CA" -> "en"
    try {
      return langNames.of(base) || base;
    } catch {
      return base;
    }
  });
  return [...new Set(names)];
}

export default languageNames;