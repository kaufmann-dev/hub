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
		<!-- A mask, so that the logo follows the theme chosen in the app and not only the system's. -->
		<span
			aria-hidden="true"
			class="mb-5 block size-10 bg-primary"
			style:mask={`url("${logo}") center / contain no-repeat`}
		></span>
		<h1 class="mb-6 text-2xl font-semibold tracking-tight">Admin login</h1>

		{#if oidcError}
			<p class="mb-4 text-sm text-destructive">Sign-in failed. Please try again.</p>
		{/if}

		<Button href={resolve('auth/login')} class="w-full">Sign in with Pocket ID</Button>
	</div>
</div>
