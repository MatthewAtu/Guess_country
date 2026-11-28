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
  
const loadCountryData = async () => {
    const allCountries = [];
    let offset = 0;
    const limit = 100;

    while (true) {
        const response = await fetch(
            `https://api.restcountries.com/countries/v5?classification.un_member=true&limit=${limit}&offset=${offset}&response_fields=names.common,capitals,flag.url_png,languages,continents`,
            {
                headers: {
                    Authorization: `${process.env.REST_API_KEY}`
                }
            }
        );

        if (!response.ok) {
            throw new Error(`Country API error: ${response.status}`);
        }

        const result = await response.json();

        allCountries.push(...result.data.objects);

        if (!result.data.meta.more) {
            break;
        }

        offset += limit;
    }

    return allCountries;
};

try{
    const countries = await loadCountryData();

    if (countries) {
      countrynames = countries.map(
        country => country.names.common
      );
      continentnames = countries.map(
        country => country.continents
      );
      flagImg = countries.map(
        country => country.flag.url_png
      );
      capitalnames = countries.map(
        country => country.capitals.map(capital => capital.name)
      );
      countryLanguages = countries.map(
        country => country.languages.map(language => language.name)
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