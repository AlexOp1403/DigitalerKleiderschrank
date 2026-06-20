import * as Location from "expo-location";

import type { WeatherSnapshot } from "../types";

type OpenMeteoResponse = {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    precipitation?: number;
    rain?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    precipitation_probability?: number[];
    rain?: number[];
    weather_code?: number[];
  };
};

export async function getCurrentLocation() {
  const { status } = await Location.requestForegroundPermissionsAsync();

  if (status !== Location.PermissionStatus.GRANTED) {
    throw new Error("Standort wurde nicht erlaubt. Du kannst trotzdem wetterneutral ein Outfit erstellen.");
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced
  });

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude
  };
}

export async function fetchWeatherForLocation(latitude: number, longitude: number): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m",
    hourly: "temperature_2m,precipitation_probability,rain,weather_code",
    forecast_days: "1",
    timezone: "auto"
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`Wetter konnte nicht geladen werden (${response.status}).`);
  }

  const payload = (await response.json()) as OpenMeteoResponse;
  const current = payload.current;

  if (!current || typeof current.temperature_2m !== "number") {
    throw new Error("Wetterdaten waren unvollständig.");
  }

  const eveningTemperature = getEveningTemperature(payload.hourly);
  const rain = current.rain ?? current.precipitation ?? 0;
  const rainChance = getCurrentRainChance(payload.hourly);
  const apparentTemperature = current.apparent_temperature ?? current.temperature_2m;
  const windSpeed = current.wind_speed_10m ?? 0;
  const hints = buildWeatherHints({
    temperature: current.temperature_2m,
    apparentTemperature,
    rain,
    rainChance,
    windSpeed,
    eveningTemperature
  });

  return {
    latitude,
    longitude,
    temperature: round(current.temperature_2m),
    apparentTemperature: round(apparentTemperature),
    rain: round(rain),
    rainChance,
    weatherCode: current.weather_code ?? 0,
    windSpeed: round(windSpeed),
    eveningTemperature,
    generatedAt: new Date().toISOString(),
    hints,
    summary: describeWeather(current.weather_code ?? 0, rain, rainChance)
  };
}

export function buildWeatherOutfitPrompt(weather: WeatherSnapshot) {
  const evening = weather.eveningTemperature === null ? "keine Abendtemperatur verfügbar" : `abends ca. ${weather.eveningTemperature}°C`;
  const hints = weather.hints.length > 0 ? weather.hints.join(", ") : "keine besonderen Wetterhinweise";

  return [
    `Erstelle ein Outfit für heute: ${weather.temperature}°C, gefühlt ${weather.apparentTemperature}°C, ${weather.summary}, Regenchance ${weather.rainChance}%, Wind ${weather.windSpeed} km/h, ${evening}.`,
    `Berücksichtige diese Hinweise: ${hints}.`,
    "Nutze nur Kleidungsstücke aus dem gespeicherten Kleiderschrank."
  ].join(" ");
}

export function buildNeutralOutfitPrompt() {
  return "Erstelle ein stimmiges Outfit für heute. Nutze nur Kleidungsstücke aus dem gespeicherten Kleiderschrank.";
}

function getEveningTemperature(hourly: OpenMeteoResponse["hourly"]) {
  const times = hourly?.time ?? [];
  const temperatures = hourly?.temperature_2m ?? [];
  const eveningIndex = times.findIndex((time) => time.includes("T20:00"));
  const value = eveningIndex >= 0 ? temperatures[eveningIndex] : undefined;
  return typeof value === "number" ? round(value) : null;
}

function getCurrentRainChance(hourly: OpenMeteoResponse["hourly"]) {
  const probabilities = hourly?.precipitation_probability ?? [];
  const nowHour = new Date().getHours().toString().padStart(2, "0");
  const index = hourly?.time?.findIndex((time) => time.includes(`T${nowHour}:00`)) ?? -1;
  const value = index >= 0 ? probabilities[index] : probabilities[0];
  return typeof value === "number" ? Math.round(value) : 0;
}

function buildWeatherHints(input: {
  temperature: number;
  apparentTemperature: number;
  rain: number;
  rainChance: number;
  windSpeed: number;
  eveningTemperature: number | null;
}) {
  const hints: string[] = [];
  const eveningDrop =
    input.eveningTemperature !== null && input.temperature - input.eveningTemperature >= 4;

  if (input.rain > 0 || input.rainChance >= 35) hints.push("Regen möglich");
  if (eveningDrop) hints.push("Abends kühler");
  if (input.apparentTemperature >= 22) hints.push("Warm genug für leichte Teile");
  if (input.apparentTemperature <= 15 || eveningDrop || input.windSpeed >= 25) hints.push("Jacke sinnvoll");
  if (input.rain > 0 || input.rainChance >= 35) hints.push("Schuhe regenfest wählen");

  return hints;
}

function describeWeather(weatherCode: number, rain: number, rainChance: number) {
  if (rain > 0 || rainChance >= 50) return "Regen möglich";
  if (weatherCode === 0) return "klar";
  if ([1, 2, 3].includes(weatherCode)) return "wechselnd bewölkt";
  if ([45, 48].includes(weatherCode)) return "neblig";
  if (weatherCode >= 51 && weatherCode <= 67) return "Nieselregen";
  if (weatherCode >= 71 && weatherCode <= 77) return "Schnee möglich";
  if (weatherCode >= 80 && weatherCode <= 82) return "Schauer möglich";
  if (weatherCode >= 95) return "Gewitter möglich";
  return "mild";
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}
