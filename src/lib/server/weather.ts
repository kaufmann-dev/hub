import type { City } from './db/schema';
import { weatherCodeToInfo, type WeatherIconKey } from '#lib/weather-codes.js';

export interface CityWeather {
	temperature: number;
	unit: string;
	label: string;
	icon: WeatherIconKey;
}

interface CacheEntry {
	expiresAt: number;
	value: CityWeather | null;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
/** Pause after a failed request, so an outage does not slow down every page load. */
const RETRY_MS = 60 * 1000;
const cache = new Map<string, CacheEntry>();

/**
 * Current weather for a city from Open-Meteo (no API key). Cached in-process for
 * ~15 minutes per location. Best-effort: a failure returns the last known weather,
 * or null so the UI can simply omit it.
 */
export async function getWeather(
	c: Pick<City, 'id' | 'latitude' | 'longitude'>
): Promise<CityWeather | null> {
	const key = `${c.latitude},${c.longitude}`;
	const cached = cache.get(key);
	if (cached && Date.now() < cached.expiresAt) return cached.value;

	const url = new URL('https://api.open-meteo.com/v1/forecast');
	url.searchParams.set('latitude', String(c.latitude));
	url.searchParams.set('longitude', String(c.longitude));
	url.searchParams.set('current', 'temperature_2m,weather_code');
	url.searchParams.set('timezone', 'auto');

	try {
		console.log(
			`[Weather] Fetching for city ${c.id} (${c.latitude}, ${c.longitude}): ${url.toString()}`
		);
		const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
		if (res.ok) {
			const data = (await res.json()) as {
				current?: { temperature_2m?: number; weather_code?: number };
				current_units?: { temperature_2m?: string };
			};
			const temp = data.current?.temperature_2m;
			const code = data.current?.weather_code;
			if (typeof temp === 'number' && typeof code === 'number') {
				const info = weatherCodeToInfo(code);
				const value: CityWeather = {
					temperature: Math.round(temp),
					unit: data.current_units?.temperature_2m ?? '°C',
					label: info.label,
					icon: info.icon
				};
				console.log(
					`[Weather] Successfully fetched for city ${c.id}: ${value.temperature}${value.unit}, ${value.label}`
				);
				cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
				return value;
			} else {
				console.warn(
					`[Weather] City ${c.id} response missing temp or code. Data:`,
					JSON.stringify(data)
				);
			}
		} else {
			console.error(
				`[Weather] Fetch failed for city ${c.id} with status ${res.status}: ${res.statusText}`
			);
		}
	} catch (err) {
		console.error(`[Weather] Error fetching for city ${c.id}:`, err);
	}

	const value = cached?.value ?? null;
	cache.set(key, { expiresAt: Date.now() + RETRY_MS, value });
	return value;
}
