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
  | { kind: "found"; locations: GeocodingLocation[] }
  | { kind: "not found"; message: string };

type GeolocationResults = {
  results?: GeocodingLocation[];
};

type WeatherResults =
  | {
      kind: "success";
      data: WeatherData;
    }
  | {
      kind: "error";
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
const mapWeatherMetric = (metric: keyof WeatherData["current_units"]) => {
  switch (metric) {
    case "apparent_temperature": {
      return "Feels Like";
    }
    case "precipitation": {
      return "Precipitation";
    }
    case "relative_humidity_2m": {
      return "Humidity";
    }
    case "wind_speed_10m": {
      return "Wind";
    }
  }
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

  time.forEach((timestamp, index) => {
    // Skip timestamps that aren't on the selected date.
    if (timestamp.slice(0, 10) !== date) return;

    const temperature = temperature_2m[index];
    const weatherCode = weather_code[index];

    // Skip incomplete data, while still allowing a valid value of 0.
    if (temperature === undefined || weatherCode === undefined) return;

    const hour = formatHour(timestamp);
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
    hourlyForcastList.appendChild(hourlyForecastItem);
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
      dayMenuLabel.textContent = formatDayLong(item);
      closeDropdown(dayMenuTrigger, dayMenu);
    });
    dailyFilterListItem.appendChild(dailyFilterButton);
    dayMenu.appendChild(dailyFilterListItem);
  });
}

function renderDailyForecast(weatherData: WeatherData["daily"]) {
  const { time, temperature_2m_max, temperature_2m_min, weather_code } =
    weatherData;
  time.forEach((time, index) => {
    const maxTemp = temperature_2m_max[index];
    const minTemp = temperature_2m_min[index];
    const weatherCode = weather_code[index];
    if (
      (!maxTemp && maxTemp !== 0) ||
      (!minTemp && minTemp !== 0) ||
      (!weatherCode && weatherCode !== 0)
    )
      return;
    const day = formatDayShort(time);
    const dailyForecastItem = document.createElement("li");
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
const weatherDashboard = document.querySelector(
  ".weather-dashboard",
) as HTMLDivElement;
const currentWeatherIcon = document.querySelector(".current-weather-icon");
const dayMenu = document.querySelector(".day-menu") as HTMLUListElement;
const dayMenuTrigger = document.querySelector(
  ".day-menu-trigger",
) as HTMLButtonElement;
const dayMenuLabel = document.querySelector(
  ".day-menu-label",
) as HTMLSpanElement;
const searchInput = document.querySelector(
  "#location-search",
) as HTMLInputElement;
const metricsList = document.querySelector(
  ".weather-metrics",
) as HTMLDListElement;
const searchStatus = document.querySelector(".search-status") as HTMLDivElement;
const searchResultsList = document.querySelector(
  ".search-results",
) as HTMLUListElement;

const displayWeatherData = async (location: GeocodingLocation) => {
  try {
    weatherDashboard.hidden = false;
    currentWeatherLoading.hidden = false;
    if (weatherErrorSection.hidden === false) {
      weatherErrorSection.hidden = true;
    }
    weatherApp.dataset.state = "loading";
    const weatherData = await fetchWeather(
      location.latitude,
      location.longitude,
    );
    console.log(weatherData);
    dailyForcastList.innerHTML = "";
    hourlyForcastList.innerHTML = "";
    metricsList.innerHTML = "";
    dayMenu.innerHTML = "";

    switch (weatherData.kind) {
      case "success": {
        const { hourly, daily, current_units, current } = weatherData.data;
        const { time, temperature_2m, weather_code } = current;
        const displayedMetrics = [
          "apparent_temperature",
          "relative_humidity_2m",
          "wind_speed_10m",
          "precipitation",
        ] as const;
        const normalizedCurrentTemperature =
          normalizeTemperature(temperature_2m);
        const { name, country } = location;
        const formattedDate = formatDate(time);
        currentCity.textContent = `${name}, ${country}`;
        dayMenuLabel.textContent = `${formatDayLong(daily.time[0] as string)}`;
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
        for (const metric of displayedMetrics) {
          const weatherMetricElement = document.createElement("div");

          const shouldAddSpace =
            metric === "wind_speed_10m" || metric === "precipitation";

          const weatherMetricLabelElement = document.createElement("dt");
          const weatherMetricValueElement = document.createElement("dd");

          weatherMetricLabelElement.textContent = mapWeatherMetric(metric);

          weatherMetricValueElement.textContent = `${Math.round(current[metric])}${shouldAddSpace ? " " : ""}${current_units[metric] === "°C" ? "°" : current_units[metric]}`;
          weatherMetricElement.classList.add("weather-metric");
          weatherMetricElement.append(
            weatherMetricLabelElement,
            weatherMetricValueElement,
          );
          metricsList.appendChild(weatherMetricElement);
        }

        // Daily forcast UI mapping

        renderDayMenuList(daily.time, hourly);
        renderDailyForecast(weatherData.data.daily);
        renderHourlyForecastDetails(daily.time[0] as string, hourly);
        break;
      }
      case "error": {
        weatherApp.dataset.state = "error";
        weatherErrorSection.hidden = false;
        const retryButton = document.querySelector(
          "#retry-loading-weather-data",
        ) as HTMLButtonElement;

        retryButton.addEventListener("click", async () => {
          await displayWeatherData(location);
        });

        break;
      }
    }
  } finally {
    currentWeatherLoading.hidden = true;
    if (weatherApp.dataset.state === "loading") {
      weatherApp.dataset.state = "";
    }
  }
};
function setDropdown(trigger: HTMLButtonElement, menu: HTMLUListElement) {
  const isExpanded = menu.hidden;
  if (isExpanded === true) {
    trigger.setAttribute("aria-expanded", `${isExpanded}`);
    menu.hidden = !isExpanded;
    trigger.focus();
    return;
  }
  trigger.setAttribute("aria-expanded", `${isExpanded}`);
  menu.hidden = !isExpanded;
}
function closeDropdown(trigger: HTMLButtonElement, menu: HTMLUListElement) {
  trigger.setAttribute("aria-expanded", "false");
  menu.hidden = true;
  trigger.focus();
}
dayMenuTrigger.addEventListener("click", () => {
  setDropdown(dayMenuTrigger, dayMenu);
});
document.addEventListener("pointerdown", (e) => {
  const element = e.target;
  if (dayMenu.hidden) return;
  if (!dayMenu.parentElement?.contains(element as Node)) {
    dayMenuTrigger.setAttribute("aria-expanded", "false");
    dayMenu.hidden = true;
  }
});
dayMenu.parentElement?.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeDropdown(dayMenuTrigger, dayMenu);
  }
});

searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    searchStatus.dataset.state = "loading";

    searchStatus.hidden = false;
    const formData = new FormData(searchForm);
    const location = formData.get("location");
    if (typeof location !== "string") return;
    const normalizedLocation = location.trim();
    if (normalizedLocation === "") return;
    searchInput.value = "";
    const searchResults = await getGeolocation(normalizedLocation);
    switch (searchResults.kind) {
      case "not found": {
        weatherApp.dataset.state = "no-results";
        searchStatus.hidden = true;
        return;
      }
      case "found": {
        const results = searchResults.locations;
        results.forEach((result) => {
          const resultItem = document.createElement("li");
          const actionButton = document.createElement("button");
          actionButton.textContent = `${result.name}${result.country ? "," : ""} ${result.country ? result.country : ""}`;
          resultItem.appendChild(actionButton);
          searchResultsList.appendChild(resultItem);
          searchStatus.dataset.state = "success";
          actionButton.addEventListener("click", async () => {
            searchStatus.hidden = true;
            searchStatus.dataset.state = "";
            searchResultsList.innerHTML = "";
            await displayWeatherData(result);
          });
          return;
        });
      }
    }
  } finally {
    // searchStatus.dataset.state = "";
  }
  // await displayWeatherData(normalizedLocation);
});

const getGeolocation = async (name: string): Promise<Geocoding> => {
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${name}`,
  );
  if (!response.ok) throw new Error("Something went wrong");
  const data: GeolocationResults = await response.json();

  const { results } = data;
  console.log(results);
  if (!results || results.length === 0)
    return { kind: "not found", message: "No search result found!" };

  return { kind: "found", locations: results };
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

const fetchWeather = async (
  latitude: number,
  longitude: number,
): Promise<WeatherResults> => {
  try {
    const weatherData = await getCurrentWeatherInfo({
      latitude,
      longitude,
    });
    return {
      kind: "success",
      data: weatherData,
    };
  } catch (error) {
    console.log(error);
    return {
      kind: "error",
      message: "Something went wrong",
    };
  }
};
