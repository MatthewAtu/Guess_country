//update boxes so value cannot be seen by highlighting it
//save data so player cannot play again from same browser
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
  
  res.status(200).json({ countrynames, continentnames, flagImg, capitalnames, countryLanguages });
}
