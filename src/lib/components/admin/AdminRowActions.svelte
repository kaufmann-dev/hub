<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { enhance } from '$app/forms';
	import { Eye, EyeOff, Heart, Pencil } from '@lucide/svelte';
	import { stayOnPage } from '#lib/admin/enhance.js';
	import { Button } from '#lib/components/ui/button/index.js';

	let {
		type,
		item,
		editHref
	}: {
		type: 'Website' | 'Project' | 'City' | 'Market';
		item: { id: number; favorite: boolean; hidden: boolean };
		editHref: string;
	} = $props();
</script>

<!-- The same three buttons on every row. Deleting is on the edit page, so that they fit on phones. -->
<form
	method="POST"
	action={`?/toggle${type}Favorite`}
	{@attach fromAction(enhance, () => stayOnPage)}
>
	<input type="hidden" name="id" value={item.id} />
	<input type="hidden" name="favorite" value={(!item.favorite).toString()} />
	<Button
		type="submit"
		variant="ghost"
		size="icon-sm"
		aria-label={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
	>
		<Heart class={item.favorite ? 'fill-current text-favorite' : undefined} />
	</Button>
</form>
<form
	method="POST"
	action={`?/toggle${type}Hidden`}
	{@attach fromAction(enhance, () => stayOnPage)}
>
	<input type="hidden" name="id" value={item.id} />
	<input type="hidden" name="hidden" value={(!item.hidden).toString()} />
	<Button type="submit" variant="ghost" size="icon-sm" aria-label={item.hidden ? 'Show' : 'Hide'}>
		{#if item.hidden}<EyeOff />{:else}<Eye />{/if}
	</Button>
</form>
<Button variant="ghost" size="icon-sm" href={editHref} aria-label="Edit"><Pencil /></Button>
