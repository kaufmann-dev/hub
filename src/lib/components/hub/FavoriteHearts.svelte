<script lang="ts">
	import { Heart } from '@lucide/svelte';

	/** Any CSS color. Favorites are pink without one. */
	let { color }: { color?: string } = $props();

	// Scattered evenly, smaller and fainter to the left, also behind the icons of the card. `right` and
	// `top` are the middle of a heart. `top` is a percentage so the hearts spread over taller cards too.
	const hearts = [
		{ right: 8, top: 22, size: 22, rotate: 14 },
		{ right: 30, top: 72, size: 24, rotate: -14 },
		{ right: 54, top: 20, size: 18, rotate: 10 },
		{ right: 70, top: 85, size: 16, rotate: -8 },
		{ right: 84, top: 42, size: 20, rotate: 14 },
		{ right: 108, top: 12, size: 14, rotate: -12 },
		{ right: 114, top: 78, size: 17, rotate: 10 },
		{ right: 136, top: 40, size: 14, rotate: -10 },
		{ right: 154, top: 88, size: 12, rotate: 12 },
		{ right: 164, top: 15, size: 11, rotate: -8 },
		{ right: 184, top: 58, size: 10, rotate: 10 },
		{ right: 204, top: 25, size: 8, rotate: -10 },
		{ right: 216, top: 80, size: 7, rotate: 8 }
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
				style="right: {heart.right - heart.size / 2}px; top: calc({heart.top}% - {heart.size /
					2}px); rotate: {heart.rotate}deg; opacity: {1 - heart.right / 400}"
			/>
		{/each}
	</span>
</span>
<span class="sr-only">Favorite</span>
