<script lang="ts">
	import { ExternalLink } from '@lucide/svelte';
	import { logoColors } from '#lib/logo-colors.js';
	import FavoriteHearts from '#lib/components/hub/FavoriteHearts.svelte';

	let {
		lightSrc,
		darkSrc,
		favorite = false
	}: { lightSrc: string; darkSrc: string; favorite?: boolean } = $props();
	let failed = $state.raw<string[]>([]);
	let colors = $state.raw<Record<string, string | null>>({});

	/** The color of a favorite card: the hue of its icon on the side that faces the card, or gray. */
	function favoriteColor(src: string): string {
		const hues = colors[src]?.match(/\d+(?=\))/g);
		// The hues go clockwise from the top in equal steps, and the first is repeated at the end.
		const hue = hues?.[Math.round((hues.length - 1) / 4)];
		return hue ? `oklch(var(--favorite-tone) ${hue})` : 'var(--favorite-gray)';
	}
</script>

<!-- The icon on the colored end of its card. Each theme has its own, because the icons can differ.
     A favorite tints the whole card, which has to be positioned and isolated. -->
{#snippet end(src: string, visibility: string)}
	<span
		class={[
			'min-h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted group-hover:[--logo-lightness:var(--logo-lightness-hover)]',
			visibility
		]}
		style:background-image={colors[src]}
	>
		{#if favorite}<FavoriteHearts color={favoriteColor(src)} />{/if}
		{#if failed.includes(src)}
			<ExternalLink class="size-5 text-muted-foreground" />
		{:else}
			<img
				{src}
				alt=""
				class="size-5 rounded"
				loading="lazy"
				onload={(event) => {
					colors = { ...colors, [src]: logoColors(event.currentTarget as HTMLImageElement) };
				}}
				onerror={() => (failed = [...failed, src])}
			/>
		{/if}
	</span>
{/snippet}

{@render end(lightSrc, 'flex dark:hidden')}
{@render end(darkSrc, 'hidden dark:flex')}
