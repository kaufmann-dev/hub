<script lang="ts">
	import { Heart } from '@lucide/svelte';

	// Scattered from the right edge, larger and denser there. `top` is a percentage so the hearts
	// spread over taller cards too.
	const hearts = [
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

<!-- Fills the nearest positioned parent, which needs `isolate` to keep the hearts above its background. -->
<div
	class="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] text-rose-500 opacity-15 dark:text-rose-400 dark:opacity-25"
	aria-hidden="true"
>
	{#each hearts as heart (heart.right)}
		<Heart
			size={heart.size}
			class="absolute fill-current stroke-none"
			style="right: {heart.right}px; top: {heart.top}%; rotate: {heart.rotate}deg; opacity: {1 -
				heart.right / 400}"
		/>
	{/each}
</div>
<span class="sr-only">Favorite</span>
