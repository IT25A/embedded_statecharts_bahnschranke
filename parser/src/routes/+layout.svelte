<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let error = $state<string | null>(null);
	let result = $state<unknown>(null);
	let parsing = $state(false);

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<nav>
	<ul>
		<li><a href="/">Load Model</a></li>
		<li><a href="/templates">Templates</a></li>
		<li><a href="/simulation">Simulation</a></li>
		<li><a href="/sim-debug">Debug</a></li>
	</ul>
</nav>

{@render children()}

<style>
	:global(body) {
		margin: 0;
		font-family: 'Consolas', 'Courier New', monospace;
		background-color: #191c22;
		color: white;
		/* display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center; */
	}
	:global(button) {
		font-family: 'Consolas', 'Courier New', monospace;
	}
	nav {
		background-color: #2c2f36;
		padding: 1rem;
	}
	nav ul {
		list-style: none;
		display: flex;
		gap: 1rem;
		margin: 0;
		padding: 0;
	}
	nav a {
		color: white;
		text-decoration: none;
	}
	nav a:hover {
		text-decoration: underline;
		text-shadow: 0 0 16px hsla(0, 0%, 100%, 0.4);
	}
</style>
