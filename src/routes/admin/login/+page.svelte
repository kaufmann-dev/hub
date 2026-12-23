<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import logo from '#lib/assets/favicon.svg';
	import { Button } from '#lib/components/ui/button/index.js';

	const oidcError = $derived(page.url.searchParams.get('error') === 'oidc');
</script>

<svelte:head><title>Admin · Login</title></svelte:head>

<div class="flex min-h-svh items-center justify-center bg-background px-4 text-foreground">
	<div class="w-full max-w-80">
		<img src={logo} alt="" class="mb-5 size-10" />
		<h1 class="mb-6 text-2xl font-semibold tracking-tight">Admin login</h1>

		{#if oidcError}
			<p class="mb-4 text-sm text-destructive">Sign-in failed. Please try again.</p>
		{/if}

		<Button href={resolve('auth/login')} class="w-full">Sign in with Pocket ID</Button>
	</div>
</div>
