interface Coordinates {
  latitude: number;
  longitude: number;
}
interface GeocodingLocation {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}
interface WeatherData {
  current: {
    time: string;
    temperature_2m: number;
    precipitation: number;
    wind_speed_10m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    weather_code: number;
  };
  current_units: {
    apparent_temperature: string;
    precipitation: string;
    wind_speed_10m: string;
    relative_humidity_2m: string;
  };

  daily: {
    time: string[];
    temperature_2m_min: number[];
    temperature_2m_max: number[];
    weather_code: number[];
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
  };
}
type Geocoding =
  | { kind: "found"; location: GeocodingLocation }
  | { kind: "not found" };

type GeolocationResults = {
  results?: GeocodingLocation[];
};

type WeatherResults =
  | {
      kind: "success";
      data: {
        location: GeocodingLocation;
        weatherData: WeatherData;
      };
    }
  | {
      kind: "error";
      message: string;
    }
  | {
      kind: "not found";
      message: string;
    };

type WeatherCondition =
  | "sunny"
  | "partly-cloudy"
  | "cloudy"
  | "foggy"
  | "drizzle"
  | "rainy"
  | "snowy"
  | "stormy"
  | "unknown";

function getWeatherCondition(code: number): WeatherCondition {
  switch (code) {
    case 0:
    case 1:
      return "sunny";

    case 2:
      return "partly-cloudy";

    case 3:
      return "cloudy";

    case 45:
    case 48:
      return "foggy";

    case 51:
    case 53:
    case 55:
    case 56:
    case 57:
      return "drizzle";

    case 61:
    case 63:
    case 65:
    case 66:
    case 67:
    case 80:
    case 81:
    case 82:
      return "rainy";

    case 71:
    case 73:
    case 75:
    case 77:
    case 85:
    case 86:
      return "snowy";

    case 95:
    case 96:
    case 97:
    case 99:
      return "stormy";

    default:
      return "unknown";
  }
}

const weatherIconMap: Record<WeatherCondition, string> = {
  sunny: "/assets/images/icon-sunny.webp",
  "partly-cloudy": "/assets/images/icon-partly-cloudy.webp",
  cloudy: "/assets/images/icon-overcast.webp",
  drizzle: "/assets/images/icon-drizzle.webp",
  foggy: "/assets/images/icon-fog.webp",
  rainy: "/assets/images/icon-rain.webp",
  snowy: "/assets/images/icon-snow.webp",
  stormy: "/assets/images/icon-storm.webp",
  unknown: "",
};

const formatDate = (time: string): string => {
  return Intl.DateTimeFormat("en-Us", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(time));
};
const formatDayShort = (time: string): string => {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
  }).format(new Date(time));
};
const formatDayLong = (time: string): string => {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
  }).format(new Date(time));
};
const formatHour = (time: string) => {
  const hour = new Date(time).getHours() + 1;
  if (hour > 12 && hour !== 24) return `${hour - 12} PM`;
  if (hour === 24) return `${hour - 12} AM`;
  if (hour === 12) return `${hour} PM`;
  return `${hour} AM`;
};

function renderHourlyForecastDetails(
  date: string,
  data: WeatherData["hourly"],
) {
  const { time, temperature_2m, weather_code } = data;
  const dailyHourlyTime = time.filter((time) => time.slice(0, 10) === date);
  dailyHourlyTime.forEach((item) => {
    const index = time.indexOf(item);
    const temperature = temperature_2m[index];
    const weatherCode = weather_code[index];
    const hour = formatHour(item);
    if (
      (!temperature && temperature !== 0) ||
      (!weatherCode && weatherCode !== 0)
    )
      return;
    const hourlyForecastItem = document.createElement("li");
    const weatherIcon = document.createElement("img");
    const timeElement = document.createElement("span");
    const temperatureElement = document.createElement("span");
    weatherIcon.setAttribute(
      "src",
      weatherIconMap[getWeatherCondition(weatherCode)],
    );
    weatherIcon.setAttribute("alt", getWeatherCondition(weatherCode));
    timeElement.textContent = hour;
    temperatureElement.textContent = `${normalizeTemperature(temperature)}`;
    hourlyForecastItem.append(weatherIcon, timeElement, temperatureElement);
    hourlyForecastItem.classList.add("hourly-forecast__item");
    hourlyForcastList?.appendChild(hourlyForecastItem);
  });
}

function renderDayMenuList(time: string[], weatherData: WeatherData["hourly"]) {
  time.forEach((item) => {
    const dailyFilterButton = document.createElement("button");
    const dailyFilterListItem = document.createElement("li");
    dailyFilterButton.textContent = formatDayLong(item);
    dailyFilterButton.addEventListener("click", () => {
      hourlyForcastList.innerHTML = "";
      renderHourlyForecastDetails(item, weatherData);
      dayMenuTrigger.textContent = formatDayLong(item);
    });
    dailyFilterListItem.appendChild(dailyFilterButton);
    dayMenu.appendChild(dailyFilterListItem);
  });
}

const normalizeTemperature = (temperature: number) => Math.round(temperature);

const searchForm = document.querySelector(".search-form") as HTMLFormElement;
const currentCity = document.querySelector(
  ".current-weather__city",
) as HTMLParagraphElement;
const currentDate = document.querySelector(
  ".current-weather__date",
) as HTMLParagraphElement;
const currentTemperature = document.querySelector(
  ".current-temp",
) as HTMLParagraphElement;
const currentLocation = document.querySelector(
  ".current-weather__location",
) as HTMLDivElement;
const currentWeatherLoading = document.querySelector(
  ".weather-state--loading",
) as HTMLDivElement;
const currentWeatherMetrics = document.querySelectorAll(
  ".weather-metric",
) as NodeListOf<HTMLDivElement>;
const dailyForcastList = document.querySelector(
  ".daily-forecast__list",
) as HTMLUListElement;
const hourlyForecastCards = document.querySelectorAll(".hourly-forecast__item");
const hourlyForcastList = document.querySelector(
  ".hourly-forecast__list",
) as HTMLUListElement;
const currentWeatherMetricsList = document.querySelector("weather-metrics");
const artWork = document.querySelector(
  ".current-weather__artwork",
) as HTMLPictureElement;
const noWeatherResults = document.querySelector(
  ".weather-state--empty",
) as HTMLDivElement;
const weatherErrorSection = document.querySelector(
  ".weather-state--error",
) as HTMLDivElement;
const weatherApp = document.querySelector(".weather-app") as HTMLElement;
const currentWeatherIcon = document.querySelector(".current-weather-icon");
const dayMenu = document.querySelector(".day-menu") as HTMLUListElement;
const dayMenuTrigger = document.querySelector(
  ".day-menu-trigger",
) as HTMLButtonElement;

function setDropdown(trigger: HTMLButtonElement, menu: HTMLUListElement) {
  const isExpanded = trigger.getAttribute("aria-expanded");
  if (isExpanded === "true") {
    trigger.setAttribute("aria-expanded", "false");
    menu.hidden = true;
    trigger.focus();
    return;
  }
  trigger.setAttribute("aria-expanded", "true");
  menu.hidden = false;
  menu.focus();
}
dayMenuTrigger.addEventListener("click", () => {
  setDropdown(dayMenuTrigger, dayMenu);
});
// dayMenu.addEventListener("focusout", () => {
//   dayMenu.hidden = true;
// });

// let isLoading = false;

searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const weatherDashboard = document.querySelector(
    ".weather-dashboard",
  ) as HTMLDivElement;

  // weatherErrorSection.hidden = true;
  // noWeatherResults.hidden = true;
  const formData = new FormData(searchForm);
  const location = formData.get("location");
  if (typeof location !== "string") return;
  const normalizedLocation = location.trim();
  if (normalizedLocation === "") return;
  try {
    weatherDashboard.hidden = false;
    if (noWeatherResults.hidden === false) {
      noWeatherResults.hidden = true;
    }
    if (weatherErrorSection.hidden === false) {
      weatherErrorSection.hidden = true;
    }
    weatherApp.dataset.state = "loading";

    const weatherData = await fetchWeather(normalizedLocation);
    console.log(weatherData);

    switch (weatherData.kind) {
      case "success": {
        const {
          time: hourlyTime,
          temperature_2m: hourlyTemperature,
          weather_code: hourlyWeatherCode,
        } = weatherData.data.weatherData.hourly;
        const {
          time,
          temperature_2m,
          apparent_temperature,
          precipitation,
          relative_humidity_2m,
          wind_speed_10m,
          weather_code,
        } = weatherData.data.weatherData.current;
        const {
          apparent_temperature: feelsLike,
          precipitation: curr_precipitation,
          wind_speed_10m: windSpeed,
          relative_humidity_2m: humidity,
        } = weatherData.data.weatherData.current_units;
        const {
          temperature_2m_max,
          temperature_2m_min,
          time: dailtyTime,
          weather_code: dailyWeatherCode,
        } = weatherData.data.weatherData.daily;
        const metrics = [
          normalizeTemperature(apparent_temperature),
          relative_humidity_2m,
          wind_speed_10m,
          precipitation,
        ];
        const metricUnits = ["°", "%", " km/h", " mm"];
        const normalizedCurrentTemperature =
          normalizeTemperature(temperature_2m);
        const { name, country } = weatherData.data.location;
        const formattedDate = formatDate(time);
        // currentWeatherLoading.hidden = true;
        // currentLocation.hidden = false;
        // currentTemperature.hidden = false;
        // artWork.hidden = false;
        currentCity.textContent = `${name}, ${country}`;
        currentDate.textContent = formattedDate;
        currentTemperature.textContent = `${normalizedCurrentTemperature}°`;
        currentWeatherIcon?.setAttribute(
          "src",
          weatherIconMap[getWeatherCondition(weather_code)],
        );
        currentWeatherIcon?.setAttribute(
          "alt",
          getWeatherCondition(weather_code),
        );
        currentWeatherMetrics.forEach((metric, index) => {
          const title = metric.querySelector("dd") as HTMLDListElement;
          title.textContent = `${metrics[index]}${metricUnits[index]}`;
        });
        // dailyForcastCards.forEach((card, index) => {
        //   const childElements = card.querySelectorAll("span");
        //   const [maxTemp, minTemp, day] = [
        //     temperature_2m_max[index],
        //     temperature_2m_min[index],
        //     dailtyTime[index],
        //   ];
        //   if (!maxTemp || !minTemp || !day) return;
        //   const dayElement = childElements[0] as HTMLSpanElement;
        //   const maxTempElement = childElements[1] as HTMLSpanElement;
        //   const minTempElement = childElements[2] as HTMLSpanElement;
        //   dayElement.textContent = `${formatDay(day)}`;
        //   maxTempElement.textContent = `${normalizeTemperature(maxTemp)}°`;
        //   minTempElement.textContent = `${normalizeTemperature(minTemp)}°`;
        // });
        // Daily forcast UI mapping
        dailyForcastList.innerHTML = "";
        hourlyForcastList.innerHTML = "";
        const exampleDay = dailtyTime[0];
        const exampleHourlyTime = hourlyTime.filter(
          (time) => time.slice(0, 10) === exampleDay,
        );
        dailtyTime.forEach((time, index) => {
          const maxTemp = temperature_2m_max[index];
          const minTemp = temperature_2m_min[index];
          const weatherCode = dailyWeatherCode[index];
          if (
            (!maxTemp && maxTemp !== 0) ||
            (!minTemp && minTemp !== 0) ||
            (!weatherCode && weatherCode !== 0)
          )
            return;
          const day = formatDayShort(time);
          const dailyForecastItem = document.createElement("li");
          const dailyFilterButton = document.createElement("button");
          const dailyFilterListItem = document.createElement("li");
          dailyFilterButton.textContent = formatDayLong(time);
          dailyFilterButton.addEventListener("click", () => {
            hourlyForcastList.innerHTML = "";
            renderHourlyForecastDetails(
              time,
              weatherData.data.weatherData.hourly,
            );
            dayMenuTrigger.textContent = formatDayLong(time);
            setDropdown(dayMenuTrigger, dayMenu);
          });
          dailyFilterListItem.appendChild(dailyFilterButton);
          dayMenuTrigger.textContent = `${formatDayLong(exampleDay as string)}`;
          dayMenu.appendChild(dailyFilterListItem);
          const dayElement = document.createElement("span");
          dayElement.textContent = day;
          const weatherIcon = document.createElement("img");
          weatherIcon.setAttribute(
            "src",
            weatherIconMap[getWeatherCondition(weatherCode)],
          );
          weatherIcon.setAttribute("alt", getWeatherCondition(weatherCode));
          const maxTempElement = document.createElement("span");
          maxTempElement.textContent = `${normalizeTemperature(maxTemp)}`;
          const minTempELement = document.createElement("span");
          minTempELement.textContent = `${normalizeTemperature(minTemp)}`;
          dailyForecastItem.appendChild(dayElement);
          dailyForecastItem.appendChild(weatherIcon);
          dailyForecastItem.appendChild(maxTempElement);
          dailyForecastItem.appendChild(minTempELement);
          dailyForecastItem.classList.add("daily-forecast__item");
          dailyForcastList.appendChild(dailyForecastItem);
        });

        // hourlyForecastCards.forEach((card, index) => {
        //   const childElements = card.querySelectorAll("span");
        //   const [time, temperature] = [
        //     hourlyTime[index],
        //     hourlyTemperature[index],
        //   ];
        //   if (!time || !temperature) return;
        //   const timeElement = childElements[0] as HTMLSpanElement;
        //   const temperatureElement = childElements[1] as HTMLSpanElement;
        //   timeElement.textContent = `${new Date(time).getHours()} PM`;
        //   temperatureElement.textContent = `${normalizeTemperature(temperature)}`;
        // });
        exampleHourlyTime.forEach((item) => {
          const index = hourlyTime.indexOf(item);
          const temperature = hourlyTemperature[index];
          const weatherCode = hourlyWeatherCode[index];
          const time = formatHour(item);
          if (
            (!temperature && temperature !== 0) ||
            (!weatherCode && weatherCode !== 0)
          )
            return;
          const hourlyForecastItem = document.createElement("li");
          const weatherIcon = document.createElement("img");
          const timeElement = document.createElement("span");
          const temperatureElement = document.createElement("span");
          weatherIcon.setAttribute(
            "src",
            weatherIconMap[getWeatherCondition(weatherCode)],
          );
          weatherIcon.setAttribute("alt", getWeatherCondition(weatherCode));
          timeElement.textContent = time;
          temperatureElement.textContent = `${normalizeTemperature(temperature)}`;
          hourlyForecastItem.append(
            weatherIcon,
            timeElement,
            temperatureElement,
          );
          hourlyForecastItem.classList.add("hourly-forecast__item");
          hourlyForcastList?.appendChild(hourlyForecastItem);
        });
        break;
      }
      case "not found": {
        weatherApp.dataset.state = "no-results";
        noWeatherResults.hidden = false;
        // weatherDashboard.hidden = true;
        break;
      }
      case "error": {
        weatherApp.dataset.state = "error";
        // weatherDashboard.hidden = true;
        // noWeatherResults.hidden = true;
        weatherErrorSection.hidden = false;
        break;
      }
    }
  } finally {
    // isLoading = false;
    if (weatherApp.dataset.state === "loading") {
      weatherApp.dataset.state = "";
    }
  }
});

const getGeolocation = async (name: string): Promise<Geocoding> => {
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${name}`,
  );
  if (!response.ok) throw new Error("Something went wrong");
  const data: GeolocationResults = await response.json();

  const { results } = data;
  if (!results || results.length === 0) return { kind: "not found" };
  const firstMatch = results[0];
  if (!firstMatch) return { kind: "not found" };

  return { kind: "found", location: firstMatch };
};

const getCurrentWeatherInfo = async ({ latitude, longitude }: Coordinates) => {
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m`,
  );
  if (!response.ok) throw new Error("Failed to fetch weather info.");

  const weatherData: WeatherData = await response.json();
  console.log(weatherData);
  return weatherData;
};

const fetchWeather = async (name: string): Promise<WeatherResults> => {
  try {
    const locationResults = await getGeolocation(name);
    switch (locationResults.kind) {
      case "found": {
        const { latitude, longitude } = locationResults.location;
        const weatherData = await getCurrentWeatherInfo({
          latitude,
          longitude,
        });
        return {
          kind: "success",
          data: { location: locationResults.location, weatherData },
        };
      }
      case "not found":
        return {
          kind: "not found",
          message: "No search result found!",
        };
      default: {
        const unexpected: never = locationResults;
        return unexpected;
      }
    }
  } catch (error) {
    console.log(error);
    return {
      kind: "error",
      message: "Something went wrong",
    };
  }
};
