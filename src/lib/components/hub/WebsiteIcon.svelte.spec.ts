import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import WebsiteIcon from './WebsiteIcon.svelte';

const svg = (content: string) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20">${content}</svg>`)}`;
const rect = (fill: string, x = 0, width = 20) =>
	`<rect x="${x}" width="${width}" height="20" fill="${fill}"/>`;

/** The hues around the icon that is shown first, or an empty list if its end stays gray. */
async function hues(content: string): Promise<number[]> {
	render(WebsiteIcon, { lightSrc: svg(content), darkSrc: svg(content) });
	const image = document.querySelector('img')!;
	await expect.poll(() => image.complete).toBe(true);
	await new Promise(requestAnimationFrame);
	const background = image.parentElement!.style.backgroundImage;
	return [...background.matchAll(/ (\d+)\)/g)].map((match) => Number(match[1]));
}

describe('WebsiteIcon.svelte', () => {
	afterEach(() => {
		cleanup();
	});

	it('renders both static theme icons for CSS-controlled first paint', () => {
		const [lightSrc, darkSrc] = [svg(rect('red')), svg(rect('blue'))];
		render(WebsiteIcon, { lightSrc, darkSrc });

		const icons = [...document.querySelectorAll('img')];
		expect(icons).toHaveLength(2);
		expect(icons[0]).toHaveAttribute('src', lightSrc);
		expect(icons[0].parentElement).toHaveClass('flex', 'dark:hidden');
		expect(icons[1]).toHaveAttribute('src', darkSrc);
		expect(icons[1].parentElement).toHaveClass('hidden', 'dark:flex');
	});

	it('takes the hue of an icon with one color', async () => {
		expect(new Set(await hues(rect('#ff0000')))).toEqual(new Set([29]));
	});

	it('spreads the colors of an icon in the directions where they are', async () => {
		const around = await hues(rect('#ff0000', 0, 10) + rect('#0000ff', 10, 10));
		expect(around[3]).toBeGreaterThan(250); // right
		expect(around[3]).toBeLessThan(275);
		expect(around[9]).toBeGreaterThan(20); // left
		expect(around[9]).toBeLessThan(40);
	});

	it('tints a favorite card in the hue on the right of the icon', async () => {
		const src = svg(rect('#ff0000', 0, 10) + rect('#0000ff', 10, 10));
		render(WebsiteIcon, { lightSrc: src, darkSrc: src, favorite: true });
		const hearts = document.querySelector<HTMLElement>('.text-favorite')!;
		const hue = () => Number(/ (\d+)\)$/.exec(hearts.style.color)?.[1]);
		await expect.poll(hue).toBeGreaterThan(250);
		expect(hue()).toBeLessThan(275);
	});

	it('keeps the end of a black and white icon gray', async () => {
		expect(await hues(rect('#000000') + rect('#ffffff', 5, 5))).toEqual([]);
	});
});
