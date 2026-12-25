<script lang="ts">
	import { Heart } from '@lucide/svelte';

	/** Any CSS color. Favorites are pink without one. */
	let { color }: { color?: string } = $props();

	// Scattered from the right edge, larger and denser there. `top` is a percentage so the hearts
	// spread over taller cards too. The first four leave out the status icons of the cards.
	const hearts = [
		{ right: -8, top: 62, size: 24, rotate: -12 },
		{ right: -6, top: 20, size: 14, rotate: 14 },
		{ right: 16, top: -6, size: 18, rotate: -10 },
		{ right: 24, top: 74, size: 16, rotate: 12 },
		{ right: 46, top: 9, size: 26, rotate: 12 },
		{ right: 76, top: 43, size: 22, rotate: -16 },
		{ right: 66, top: 78, size: 18, rotate: -8 },
		{ right: 98, top: 9, size: 18, rotate: -14 },
		{ right: 104, top: 69, size: 17, rotate: 14 },
		{ right: 132, top: 35, size: 15, rotate: 10 },
		{ right: 140, top: 74, size: 12, rotate: -12 },
		{ right: 152, top: 11, size: 12, rotate: 12 },
		{ right: 172, top: 52, size: 10, rotate: -10 },
		{ right: 190, top: 24, size: 8, rotate: 12 },
		{ right: 208, top: 70, size: 7, rotate: -8 }
	];
</script>

<!-- Tints the nearest positioned parent, which needs `isolate` to keep this above its background. The
     tint is transparent, so that the background still shows when it changes on hover. -->
<span
	class="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] text-favorite"
	style:color
	aria-hidden="true"
>
	<span class="absolute inset-0 bg-current opacity-6"></span>
	<span class="absolute inset-0 opacity-15 dark:opacity-25">
		{#each hearts as heart (heart.right)}
			<Heart
				size={heart.size}
				class="absolute fill-current stroke-none"
				style="right: {heart.right}px; top: {heart.top}%; rotate: {heart.rotate}deg; opacity: {1 -
					heart.right / 400}"
			/>
		{/each}
	</span>
</span>
<span class="sr-only">Favorite</span>
