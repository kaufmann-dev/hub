import { afterEach, describe, expect, it, vi } from 'vitest';
import { getWeather } from './weather';

describe('getWeather', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.useRealTimers();
	});

	it('fetches and maps current weather for a city', async () => {
		const fetchMock = vi.fn(async (_input: URL | RequestInfo, _init?: RequestInit) => {
			return new Response(
				JSON.stringify({
					current: {
						temperature_2m: 21.6,
						weather_code: 0
					},
					current_units: {
						temperature_2m: '°C'
					}
				})
			);
		});
		vi.stubGlobal('fetch', fetchMock);

		const result = await getWeather({
			id: 1001,
			latitude: 48.2082,
			longitude: 16.3738
		});

		expect(result).toEqual({
			temperature: 22,
			unit: '°C',
			label: 'Clear',
			icon: 'sun'
		});
		expect(fetchMock).toHaveBeenCalledOnce();
		const [url] = fetchMock.mock.calls[0];
		expect(url).toBeInstanceOf(URL);
		const requestUrl = url as URL;
		expect(requestUrl.searchParams.get('latitude')).toBe('48.2082');
		expect(requestUrl.searchParams.get('longitude')).toBe('16.3738');
	});

	it('caches by location, so a moved city gets its new weather', async () => {
		const fetchMock = vi.fn(async (input: URL | RequestInfo) => {
			const temperature = Number((input as URL).searchParams.get('latitude'));
			return Response.json({ current: { temperature_2m: temperature, weather_code: 0 } });
		});
		vi.stubGlobal('fetch', fetchMock);

		expect(await getWeather({ id: 1002, latitude: 20, longitude: 1 })).toMatchObject({
			temperature: 20
		});
		expect(await getWeather({ id: 1002, latitude: 30, longitude: 1 })).toMatchObject({
			temperature: 30
		});
	});

	it('pauses after a failure and then tries again', async () => {
		vi.useFakeTimers();
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const fetchMock = vi.fn(async () => {
			throw new Error('network down');
		});
		vi.stubGlobal('fetch', fetchMock);
		const city = { id: 1003, latitude: 40, longitude: 1 };

		expect(await getWeather(city)).toBeNull();
		expect(await getWeather(city)).toBeNull();
		expect(fetchMock).toHaveBeenCalledOnce();

		vi.advanceTimersByTime(60_000);
		await getWeather(city);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});
});
