// SkyCast Weather Application
// This app uses the WeatherAPI service. Keep your API key private in production.
const API_KEY = "1839e4b18e274f5ea24111715263011";

const myinput = document.getElementById("input");
const btn = document.getElementById("btn");
const cityname = document.getElementById("cityname");
const citytemp = document.getElementById("citytemp");
const citytime = document.getElementById("localTime");
const img = document.getElementById("cityimg");

const suggestionsBox = document.getElementById("suggestions");
const statusBox = document.getElementById("status");
const weatherContent = document.getElementById("weatherContent");
const unitToggle = document.getElementById("unitToggle");
const locationBtn = document.getElementById("locationBtn");

let selectedCity = "";
let currentWeather = null;
let currentForecast = null;
let isCelsius = true;
let suggestionTimer = null;

function showStatus(message, type = "") {
  statusBox.textContent = message;
  statusBox.className = `status ${type}`;
}

function hideSuggestions() {
  suggestionsBox.hidden = true;
  suggestionsBox.innerHTML = "";
}

function weatherUrl(endpoint, query, extra = "") {
  return `https://api.weatherapi.com/v1/${endpoint}.json?key=${API_KEY}&q=${encodeURIComponent(query)}${extra}`;
}

async function fetchWeather(query) {
  if (!query.trim()) {
    showStatus("Please enter a city name.", "error");
    myinput.focus();
    return;
  }

  hideSuggestions();
  showStatus("Getting the latest weather...", "loading");
  btn.disabled = true;
  btn.textContent = "Loading...";

  try {
    const response = await fetch(weatherUrl("forecast", query, "&days=3&aqi=no&alerts=no"));
    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(data.error?.message || "Unable to find weather for this location.");
    }

    currentWeather = data.current;
    currentForecast = data.forecast;
    selectedCity = `${data.location.name}, ${data.location.country}`;
    myinput.value = data.location.name;

    renderWeather(data);
    showStatus("");
    weatherContent.hidden = false;
  } catch (error) {
    showStatus(error.message || "Something went wrong. Please try again.", "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Search <span>→</span>';
  }
}

function temperature(celsius, fahrenheit) {
  const value = isCelsius ? celsius : fahrenheit;
  return `${Math.round(value)}°${isCelsius ? "C" : "F"}`;
}

function renderWeather(data) {
  const location = data.location;
  const current = data.current;
  const today = data.forecast.forecastday[0].day;

  cityname.textContent = location.name;
  document.getElementById("country").textContent = `${location.region ? location.region + ", " : ""}${location.country}`;
  citytime.textContent = `Local time · ${location.localtime}`;
  citytemp.textContent = temperature(current.temp_c, current.temp_f);
  img.src = `https:${current.condition.icon}`;
  img.alt = current.condition.text;
  document.getElementById("condition").textContent = current.condition.text;
  document.getElementById("highLow").innerHTML =
    `H: ${temperature(today.maxtemp_c, today.maxtemp_f)} &nbsp; L: ${temperature(today.mintemp_c, today.mintemp_f)}`;
  document.getElementById("feelsLike").textContent = temperature(current.feelslike_c, current.feelslike_f);
  document.getElementById("daySummary").textContent = current.is_day ? "Daytime conditions" : "Nighttime conditions";
  document.getElementById("humidity").textContent = `${current.humidity}%`;
  document.getElementById("wind").textContent = `${Math.round(current.wind_kph)} km/h`;
  document.getElementById("windDirection").textContent = `${current.wind_dir} direction`;
  document.getElementById("uv").textContent = current.uv;
  document.getElementById("uvText").textContent = getUvDescription(current.uv);
  document.getElementById("visibility").textContent = `${current.vis_km} km`;
  document.getElementById("updatedAt").textContent = `Updated ${current.last_updated}`;
  renderForecast(data.forecast.forecastday);
}

function getUvDescription(value) {
  if (value <= 2) return "Low UV";
  if (value <= 5) return "Moderate UV";
  if (value <= 7) return "High UV";
  if (value <= 10) return "Very high UV";
  return "Extreme UV";
}

function renderForecast(days) {
  const forecastBox = document.getElementById("forecast");
  forecastBox.innerHTML = "";

  days.forEach((day, index) => {
    const date = new Date(`${day.date}T12:00:00`);
    const dayName = index === 0 ? "Today" : date.toLocaleDateString("en-US", { weekday: "long" });
    const card = document.createElement("article");
    card.className = "forecast-card";

    const icon = document.createElement("img");
    icon.src = `https:${day.day.condition.icon}`;
    icon.alt = day.day.condition.text;

    const info = document.createElement("div");
    info.className = "forecast-info";
    const name = document.createElement("strong");
    name.textContent = dayName;
    const condition = document.createElement("small");
    condition.textContent = day.day.condition.text;
    info.append(name, condition);

    const temps = document.createElement("div");
    temps.className = "forecast-temps";
    temps.innerHTML = `${temperature(day.day.maxtemp_c, day.day.maxtemp_f)}<small>${temperature(day.day.mintemp_c, day.day.mintemp_f)} low</small>`;

    card.append(icon, info, temps);
    forecastBox.appendChild(card);
  });
}

async function loadSuggestions(query) {
  if (query.trim().length < 2) {
    hideSuggestions();
    return;
  }

  try {
    const response = await fetch(weatherUrl("search", query));
    const cities = await response.json();

    if (!Array.isArray(cities) || !cities.length) {
      hideSuggestions();
      return;
    }

    suggestionsBox.innerHTML = "";
    cities.slice(0, 6).forEach((city) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "suggestion-item";
      option.setAttribute("role", "option");

      const pin = document.createElement("span");
      pin.className = "suggestion-pin";
      pin.textContent = "⌖";

      const label = document.createElement("span");
      label.textContent = city.name;
      const detail = document.createElement("small");
      detail.textContent = [city.region, city.country].filter(Boolean).join(", ");
      label.appendChild(detail);

      option.append(pin, label);
      option.addEventListener("click", () => {
        myinput.value = city.name;
        hideSuggestions();
        fetchWeather(`${city.name}, ${city.country}`);
      });
      suggestionsBox.appendChild(option);
    });
    suggestionsBox.hidden = false;
  } catch {
    hideSuggestions();
  }
}

btn.addEventListener("click", () => fetchWeather(myinput.value));
myinput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") fetchWeather(myinput.value);
  if (event.key === "Escape") hideSuggestions();
});
myinput.addEventListener("input", () => {
  clearTimeout(suggestionTimer);
  suggestionTimer = setTimeout(() => loadSuggestions(myinput.value), 300);
});
document.addEventListener("click", (event) => {
  if (!event.target.closest(".search-wrap")) hideSuggestions();
});

unitToggle.addEventListener("click", () => {
  isCelsius = !isCelsius;
  unitToggle.innerHTML = isCelsius ? "°C <span>/</span> °F" : "°F <span>/</span> °C";
  if (currentWeather && currentForecast) {
    // Re-render using the last fetched location data, without another API request.
    const query = selectedCity;
    fetchWeather(query);
  }
});

locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showStatus("Your browser does not support location detection.", "error");
    return;
  }

  showStatus("Finding your location...", "loading");
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      fetchWeather(`${latitude},${longitude}`);
    },
    () => showStatus("Location access was blocked. Search for a city instead.", "error"),
    { enableHighAccuracy: false, timeout: 10000 }
  );
});

// Load a useful default city when the page opens.
fetchWeather("Kolkata");
