<script lang="ts">
	import { uppaal } from '#lib/uppaal/store.svelte.ts';

	let parsing = $state(false);

	async function onFileChange(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;

		parsing = true;
		await uppaal.load(file);
		parsing = false;
	}

	function downloadJson() {
		const dataStr = JSON.stringify(uppaal.model, null, 2);
		const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

		const exportFileDefaultName = 'uppaal_output.json';

		const linkElement = document.createElement('a');
		linkElement.setAttribute('href', dataUri);
		linkElement.setAttribute('download', exportFileDefaultName);
		linkElement.click();
	}
</script>

<header></header>
<div id="fileInputContainer">
	<h1>Uppaal Parser</h1>
	<input type="file" id="fileInput" accept=".xml, text/xml" onchange={onFileChange} />
</div>
<div class="buttonContainer">
	{#if uppaal.model}
		<button onclick={() => console.log(uppaal.model)}>Log Result</button>
		<button onclick={downloadJson} disabled={!uppaal.model}> Download JSON </button>
	{/if}
</div>
<hr />
{#if parsing}
	<p role="alert">Parsing...</p>
{:else if uppaal.error}
	<p style="color: red;">Error: {uppaal.error}</p>
{:else if uppaal.model}
	<div class="fileContainer">
		<h2>{uppaal.fileName}</h2>
		<pre>{JSON.stringify(uppaal.model, null, 2)}</pre>
	</div>
{/if}

<style>
	.buttonContainer {
		display: flex;
		gap: 10px;
		margin-top: 15px;
	}
</style>
