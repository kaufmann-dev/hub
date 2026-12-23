import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import HomepageTest from './homepage-test.svelte';

vi.mock('#lib/favicon.js', () => ({
	faviconUrls: () => ({
		light: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
		dark: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>'
	})
}));

beforeEach(() => {
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => new Response(null, { status: 503 }))
	);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

describe('hub homepage markets', () => {
	it('renders single-session, split-session, and holiday-closed exchange cards', async () => {
		render(HomepageTest, {
			data: {
				websites: [],
				projects: [],
				cities: [],
				weatherByCity: {},
				markets: [
					{
						id: 1,
						supportedMarketId: 1,
						title: 'NYSE',
						city: 'New York',
						country: 'United States',
						timezone: 'America/New_York',
						currentStatus: 'open',
						countdownLabel: 'Closes in 2h 00m',
						nextTransitionKind: 'close',
						hoursLabel: '09:30-16:00',
						supplementalDetail: null,
						hidden: false,
						sortOrder: 0
					},
					{
						id: 2,
						supportedMarketId: 4,
						title: 'Tokyo Stock Exchange',
						city: 'Tokyo',
						country: 'Japan',
						timezone: 'Asia/Tokyo',
						currentStatus: 'closed',
						countdownLabel: 'Reopens in 0h 30m',
						nextTransitionKind: 'reopen',
						hoursLabel: '09:00-11:30 · 12:30-15:30',
						supplementalDetail: 'Midday break 11:30-12:30 local time.',
						hidden: false,
						sortOrder: 1
					},
					{
						id: 3,
						supportedMarketId: 8,
						title: 'Korea Exchange',
						city: 'Seoul',
						country: 'South Korea',
						timezone: 'Asia/Seoul',
						currentStatus: 'closed',
						countdownLabel: 'Opens in 23h 00m',
						nextTransitionKind: 'open',
						hoursLabel: '09:00-15:30',
						supplementalDetail: "Closed for New Year's Day.",
						hidden: false,
						sortOrder: 2
					}
				]
			}
		});

		await expect.element(page.getByText('NYSE')).toBeInTheDocument();
		await expect.element(page.getByText('New York, United States')).toBeInTheDocument();
		await expect.element(page.getByText('Closes in 2h 00m')).toBeInTheDocument();

		await expect
			.element(page.getByText('Tokyo Stock Exchange', { exact: true }))
			.toBeInTheDocument();
		await expect.element(page.getByText('09:00-11:30 · 12:30-15:30')).toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Schedule detail for Tokyo Stock Exchange' }))
			.toBeInTheDocument();

		await expect.element(page.getByText('Korea Exchange', { exact: true })).toBeInTheDocument();
		await expect.element(page.getByText('Opens in 23h 00m')).toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Schedule detail for Korea Exchange' }))
			.toBeInTheDocument();
	});
});

describe('hub homepage website availability', () => {
	it('renders cached states and updates an unchecked website after the background refresh', async () => {
		let finishRefresh: ((response: Response) => void) | undefined;
		vi.stubGlobal(
			'fetch',
			vi.fn(
				async () =>
					new Promise<Response>((resolve) => {
						finishRefresh = resolve;
					})
			)
		);

		const createdAt = new Date('2026-07-18T10:00:00Z');
		render(HomepageTest, {
			data: {
				websites: [
					{
						id: 1,
						title: 'Available site',
						url: 'https://available.example.com',
						description: null,
						kind: 'personal',
						hidden: false,
						sortOrder: 0,
						createdAt,
						updatedAt: createdAt,
						iconVersion: null,
						health: {
							state: 'healthy',
							statusCode: 200,
							failureKind: null,
							checkedAt: '2026-07-18T12:00:00.000Z'
						}
					},
					{
						id: 2,
						title: 'Unavailable site',
						url: 'https://unavailable.example.com',
						description: null,
						kind: 'personal',
						hidden: false,
						sortOrder: 1,
						createdAt,
						updatedAt: createdAt,
						iconVersion: null,
						health: {
							state: 'unhealthy',
							statusCode: 503,
							failureKind: 'http',
							checkedAt: '2026-07-18T12:01:00.000Z'
						}
					},
					{
						id: 3,
						title: 'Unchecked site',
						url: 'https://unchecked.example.com',
						description: null,
						kind: 'personal',
						hidden: false,
						sortOrder: 2,
						createdAt,
						updatedAt: createdAt,
						iconVersion: null,
						health: null
					},
					{
						id: 4,
						title: 'Third-party site',
						url: 'https://third-party.example.com',
						description: null,
						kind: 'third_party',
						hidden: false,
						sortOrder: 3,
						createdAt,
						updatedAt: createdAt,
						iconVersion: null,
						health: {
							state: 'unhealthy',
							statusCode: 403,
							failureKind: 'http',
							checkedAt: '2026-07-18T12:01:00.000Z'
						}
					}
				],
				projects: [],
				cities: [],
				weatherByCity: {},
				markets: []
			}
		});

		await expect
			.element(page.getByRole('button', { name: /Available — HTTP 200/ }))
			.toHaveAttribute('data-health-status', 'healthy');
		await expect
			.element(page.getByRole('button', { name: /Unavailable — HTTP 503/ }))
			.toHaveAttribute('data-health-status', 'unhealthy');
		await expect
			.element(page.getByRole('button', { name: 'Status not checked yet' }))
			.toHaveAttribute('data-health-status', 'unknown');
		expect(document.querySelectorAll('[data-health-status]')).toHaveLength(3);
		expect(
			document
				.querySelector<HTMLAnchorElement>('a[href="https://third-party.example.com"]')!
				.querySelector('[data-health-status]')
		).toBeNull();
		finishRefresh?.(
			new Response(
				JSON.stringify({
					healthByWebsiteId: {
						'3': {
							state: 'healthy',
							statusCode: 204,
							failureKind: null,
							checkedAt: '2026-07-18T12:02:00.000Z'
						}
					}
				}),
				{ status: 200, headers: { 'content-type': 'application/json' } }
			)
		);

		await expect
			.element(page.getByRole('button', { name: /Available — HTTP 204/ }))
			.toHaveAttribute('data-health-status', 'healthy');
		const refreshedDot = document.querySelector<HTMLElement>(
			'[data-health-status="healthy"][aria-label*="HTTP 204"]'
		)!;
		expect(refreshedDot.classList.contains('absolute')).toBe(true);
		expect(refreshedDot.parentElement?.lastElementChild).toBe(refreshedDot);
	});
});

describe('hub homepage project visibility', () => {
	it('labels each project card as public or private', async () => {
		const syncedAt = new Date('2026-07-18T10:00:00Z');
		const project = {
			fullName: '',
			url: '',
			description: null,
			homepage: null,
			language: 'TypeScript',
			stars: 0,
			topics: [],
			pushedAt: null,
			dependabotAlerts: null,
			archived: false,
			syncedAt,
			descriptionOverride: null,
			hidden: false,
			sortOrder: 0
		};
		render(HomepageTest, {
			data: {
				websites: [],
				projects: [
					{
						...project,
						id: 1,
						repoId: 1,
						name: 'secret-repo',
						fullName: 'example-user/secret-repo',
						url: 'https://github.com/example-user/secret-repo',
						private: true
					},
					{
						...project,
						id: 2,
						repoId: 2,
						name: 'open-repo',
						fullName: 'example-user/open-repo',
						url: 'https://github.com/example-user/open-repo',
						private: false
					}
				],
				cities: [],
				weatherByCity: {},
				markets: []
			}
		});

		await expect.element(page.getByText('secret-repo')).toBeInTheDocument();
		const cardFor = (url: string) =>
			document.querySelector<HTMLAnchorElement>(`a[href="${url}"]`)!.closest('li')!;

		const privateLabel = cardFor('https://github.com/example-user/secret-repo').querySelector(
			'[data-visibility]'
		);
		expect(privateLabel?.getAttribute('data-visibility')).toBe('private');
		expect(privateLabel?.textContent?.trim()).toBe('Private');

		const publicLabel = cardFor('https://github.com/example-user/open-repo').querySelector(
			'[data-visibility]'
		);
		expect(publicLabel?.getAttribute('data-visibility')).toBe('public');
		expect(publicLabel?.textContent?.trim()).toBe('Public');
	});
});

describe('hub homepage project filters', () => {
	it('filters project cards by visibility and status toggles', async () => {
		const syncedAt = new Date('2026-07-18T10:00:00Z');
		const project = (
			id: number,
			name: string,
			overrides: { private: boolean; archived: boolean; dependabotAlerts: boolean | null }
		) => ({
			id,
			repoId: id,
			name,
			fullName: `example-user/${name}`,
			url: `https://github.com/example-user/${name}`,
			description: null,
			homepage: null,
			language: 'TypeScript',
			stars: 0,
			topics: [],
			pushedAt: null,
			syncedAt,
			descriptionOverride: null,
			hidden: false,
			sortOrder: id,
			...overrides
		});
		render(HomepageTest, {
			data: {
				websites: [],
				projects: [
					project(1, 'private-on', { private: true, archived: false, dependabotAlerts: true }),
					project(2, 'public-off', { private: false, archived: false, dependabotAlerts: false }),
					project(3, 'public-archived', { private: false, archived: true, dependabotAlerts: null }),
					project(4, 'private-unknown', { private: true, archived: false, dependabotAlerts: null })
				],
				cities: [],
				weatherByCity: {},
				markets: []
			}
		});

		const visibleProjects = () =>
			Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="https://github.com/"]'))
				.map((a) => a.textContent?.trim())
				.sort();
		const toggle = (name: string) =>
			page
				.getByRole('group', { name: /^Filter by / })
				.getByRole('button', { name, exact: true })
				.click();

		await expect.element(page.getByText('private-on')).toBeInTheDocument();
		expect(visibleProjects()).toEqual(['private-on', 'private-unknown', 'public-off']);

		await toggle('Archived');
		await expect
			.poll(visibleProjects)
			.toEqual(['private-on', 'private-unknown', 'public-archived', 'public-off']);

		await toggle('Private');
		await expect.poll(visibleProjects).toEqual(['private-on', 'private-unknown']);

		await toggle('Dependabot alerts disabled');
		await expect.poll(visibleProjects).toEqual(['private-on']);

		await toggle('Private');
		await expect.poll(visibleProjects).toEqual(['private-on', 'public-archived']);

		await toggle('Dependabot alerts enabled');
		await expect.poll(visibleProjects).toEqual(['public-archived']);

		await toggle('Private');
		await expect
			.element(page.getByText('No projects match the current filters.'))
			.toBeInTheDocument();
		expect(visibleProjects()).toEqual([]);
	});
});

describe('hub homepage filter', () => {
	it('is focused by the shortcut of the platform, not by a slash', async () => {
		render(HomepageTest, {
			data: { websites: [], projects: [], cities: [], weatherByCity: {}, markets: [] }
		});
		const filter = page.getByRole('textbox', { name: 'Filter' });
		await expect.element(filter).toBeInTheDocument();

		await userEvent.keyboard('/');
		await expect.element(filter).not.toHaveFocus();

		const modifier = /mac/i.test(navigator.platform) ? 'Meta' : 'Control';
		await userEvent.keyboard(`{${modifier}>}k{/${modifier}}`);
		await expect.element(filter).toHaveFocus();
	});
});
