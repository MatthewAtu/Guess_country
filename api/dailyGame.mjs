//roll one daily game 
//send the date to the front end and store it in the local storage on page load it sees the date in the storage and loads the country
//save data so player cannot play again from same browser
//get date make it a number then add a secret key to it using sha256
//use mod(195) for the hash to make sure it is a valid index
//base URL should route to daily game

import { createClient } from 'redis';

let countrynames = [];
let continentnames = [];
let flagImg = [];
let capitalnames = [];
let countryLanguages = [];

const now = new Date();

const UTCdate = Date.UTC(
  now.getUTCFullYear(),
  now.getUTCMonth(),
  now.getUTCDate(),
  now.getUTCHours(),
  now.getUTCMinutes(),
  now.getUTCSeconds()
);

const currDate = new Date(UTCdate).toISOString();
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
    } catch(error){
      console.log(error);
    }

    const readDB = async (key) => {
        const redis = createClient({ url: process.env.REDIS_URL });

        try {
            redis.on("error", err => {
                console.log("Redis Client Error:", err);
            });

            await redis.connect();
            console.log("Redis Read connected!");

            let result;

            if (key === "currentDayIndex") {
                result = Number(await redis.get("currentDayIndex"));
            } else if (key === "DailyCompleteStatus") {
                result = await redis.get("DailyCompleteStatus");
            }

            return result;

        } catch (err) {
            console.error("callDB error:", err);
        } finally {
            if (redis.isOpen) {
              console.log("redis close")
              redis.destroy();
            }
        }
    };

    const writeDB = async (key, value) => {
      const redis = createClient({ url: process.env.REDIS_URL });

      try{
        redis.on("error", err => console.log("Redis Client Error:", err));
        await redis.connect();
        console.log("Redis Write connected!");

        switch (key) {
          case "currentDayIndex":
            await redis.set("currentDayIndex", value);
            console.log("wrote: ", await redis.get(key));
          break;

          case "DailyCompleteStatus":
            await redis.set("DailyCompleteStatus", value);
            console.log("wrote: ", await redis.get(key));
          break;
          default:
            console.log(`${key}`, "is an invalid key.");
            break;
        }
      }catch(err) {
        console.error("callDB error:", err);
      } finally {
        if(redis.isOpen){
          console.log("redis close");
          redis.destroy();
        }
      }
    }

    const getDateIndex = () => {
      const anchor = Date.UTC(2025, 0, 1, 0, 0, 0, 0);
      const now = new Date();

      const UTCnow = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
      );

      const msPerDay = 1000 * 60 * 60 * 24;
      const dayNumber = Math.floor((UTCnow - anchor) / msPerDay);

      return ((dayNumber % 195) + 195) % 195;;
    }

export default async function handler(req, res) {
  if (!req.headers["x-internal-request"]) {
    return res.redirect(302, "/");
  }

  let keys = {
    dailyIndex: "currentDayIndex",
  }

  var countryIndex = getDateIndex();
  const lastIndex = await readDB(keys.dailyIndex);

  console.log("country:", lastIndex, countryIndex);
  
  if (lastIndex !== countryIndex){
    await writeDB(keys.dailyIndex, countryIndex);
  }
  
  let dailyCountryNames = countrynames[countryIndex];
  let dailyContinentNames = continentnames[countryIndex];
  let dailyFlagImg = flagImg[countryIndex];
  let dailyCapitalnames = capitalnames[countryIndex];
  let dailyCountryLanguages = countryLanguages[countryIndex];


  console.log(dailyCountryNames, dailyContinentNames, dailyFlagImg, dailyCapitalnames, dailyCountryLanguages);

  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ dailyCountryNames, dailyContinentNames, dailyFlagImg, dailyCapitalnames, dailyCountryLanguages});
}