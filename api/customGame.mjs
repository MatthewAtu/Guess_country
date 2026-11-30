//add mod function to make custom games
//save data so player cannot play again from same browser
//watch equal signs 

// fetch(`/api/test?value=123`)
//   .then(res => res.json())
//   .then(console.log);
// then 
// you might not even need to have a new api just use test
// you dead could just check the ?value and if it exists then find the key and return the country

let countrynames = [];
let continentnames = [];
let flagImg = [];
let capitalnames = [];
let countryLanguages = [];

const currDate = new Date().toISOString().slice(0, 10);
const langNames = new Intl.DisplayNames(["en"], { type: "language" });
function languageNames(csv) {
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
  
const loadCountryData = async () => {
  const allCountries = [];

  const response = await fetch(
    `https://secure.geonames.org/countryInfoJSON?username=mattatulol`
  )

  if (!response.ok) {
    throw new Error(`Country API error: ${response.status}`);
  }

  const result = await response.json();

  allCountries.push(...result.geonames);
  
  return allCountries;
};


try{
    const countries = await loadCountryData();

    if (countries) {
      countrynames = countries.map(
        country => country.countryName
      );
      continentnames = countries.map(
        country => country.continentName
      );
      flagImg = countries.map(
        country => `https://flagcdn.com/w320/${country.countryCode.toLowerCase()}.png`  
      );
      capitalnames = countries.map(
        country => country.capital
      );
      countryLanguages = countries.map(
        country =>  languageNames(country.languages)
      );

      console.log(currDate + ": daily data loaded successfully.");
    }else {
      console.log("daily data loaded unsuccessfully.");
    }
  }
  catch(error){
    console.log(error);
  }

export default function handler(req, res) {
  // If no internal header → user visited in browser → redirect to homepage
  if (!req.headers["x-internal-request"]) {
    return res.redirect(302, "/");
  }

  // Otherwise, allow API logic
  const { value } = req.query;

  let customCountryNames = countrynames[value];
  let customContinentNames = continentnames[value];
  let customFlagImg = flagImg[value];
  let customCapitalnames = capitalnames[value];
  let customCountryLanguages = countryLanguages[value];

  console.log("value prop: " + value, " country:", countrynames[value]);
  console.log(customCountryNames, customContinentNames, customFlagImg, customCapitalnames, customCountryLanguages);

  res.status(200).json({ customCountryNames, customContinentNames, customFlagImg, customCapitalnames, customCountryLanguages });
}