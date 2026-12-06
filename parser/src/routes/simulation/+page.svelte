<script lang="ts">
	import trainImage from '#lib/assets/train.png';
	class clock {
		name: string;
		value: number;
		constructor(name: string = 'c') {
			this.name = name;
			this.value = $state(0);
		}
		tick() {
			this.value += 1;
		}
		reset() {
			this.value = 0;
		}
		set(value: number) {
			this.value = value;
		}
	}
	let clockMode: 'auto' | 'manual' = $state('manual');
	let clocks: clock[] = $state([new clock('Skibidi')]);
	for (let i = 0; i < 5; i++) {
		clocks.push(new clock(`c${i}`));
	}
	$inspect(clocks, 'clocks');
	let autoTickInterval: number = $state(1000);
	$effect(() => {
		if (clockMode !== 'auto') return;
		if (!(autoTickInterval >= 1)) return; // guards against null, 0 and negatives

		const id = setInterval(() => {
			clocks.forEach((c) => c.tick());
		}, autoTickInterval);

		return () => clearInterval(id); // runs before each re-run and on destroy
	});

	class signal {
		name: string;
		value: boolean;
		constructor(name: string = 's') {
			this.name = name;
			this.value = $state(false);
		}
		set(value: boolean) {
			this.value = value;
		}
	}
</script>

<div class="clocks">
	<div class="clockModes">
		<button
			onclick={() => (clockMode = 'auto')}
			class="clockModeButton {clockMode === 'auto' ? 'active' : ''}"
		>
			Play
		</button>
		<button
			onclick={() => (clockMode = 'manual')}
			class="clockModeButton {clockMode === 'manual' ? 'active' : ''}"
		>
			Pause
		</button>
	</div>
	{#if clockMode === 'manual' || clockMode === 'auto'}
		<div class="manualControls">
			<button onclick={() => clocks.forEach((c) => c.tick())}>Tick All</button>
			<button onclick={() => clocks.forEach((c) => c.reset())}>Reset All</button>
		</div>
		<div class="autoControls">
			<input type="range" min="1" max="1000" bind:value={autoTickInterval} />
			<input type="number" min="1" bind:value={autoTickInterval} /> ms
		</div>
	{:else}
		<p>Invalid clock mode</p>
	{/if}
	{#each clocks as c}
		<div class="clock">{c.name}: {c.value}</div>
	{/each}
</div>
<div class="signals"></div>

<div id="visualize">
	<h2>Visualization</h2>
	<div id="train">
		<img src={trainImage} alt="Train" />
	</div>
	<div id="tracks">
		<svg class="tracks" width="100%" height="40" aria-hidden="true">
			<defs>
				<!-- one sleeper every 20px, repeated horizontally -->
				<pattern id="sleepers" width="20" height="40" patternUnits="userSpaceOnUse">
					<rect x="7" y="2" width="6" height="36" rx="1" fill="#6b4a2f" />
				</pattern>
			</defs>

			<!-- sleepers -->
			<rect x="0" y="0" width="100%" height="40" fill="url(#sleepers)" />

			<!-- rails (drawn on top of the sleepers) -->
			<line x1="0" y1="12" x2="100%" y2="12" stroke="#b8bcc4" stroke-width="3" />
			<line x1="0" y1="28" x2="100%" y2="28" stroke="#b8bcc4" stroke-width="3" />
		</svg>
	</div>
	<div id="schranke">
		<svg class="barrier" class:open viewBox="0 0 200 120" role="img">
			<defs>
				<!-- red/white warning stripes -->
				<pattern id="stripes" width="24" height="8" patternUnits="userSpaceOnUse">
					<rect width="24" height="8" fill="#fff" />
					<rect width="12" height="8" fill="#d62828" />
				</pattern>
			</defs>

			<!-- part 1: the arm (rotates around the pivot at 30,70) -->
			<g class="arm">
				<rect
					x="8"
					y="66"
					width="182"
					height="8"
					rx="2"
					fill="url(#stripes)"
					stroke="#333"
					stroke-width="1"
				/>
				<rect x="8" y="64" width="16" height="12" rx="2" fill="#444" />
				<!-- counterweight -->
			</g>

			<!-- part 2: the post (fixed) -->
			<rect
				x="18"
				y="64"
				width="24"
				height="48"
				rx="3"
				fill="#555"
				stroke="#333"
				stroke-width="1"
			/>
			<circle cx="30" cy="70" r="5" fill="#222" />
			<!-- pivot cap -->
		</svg>
	</div>
</div>

<style>
	.clocks {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.clockModes {
		display: flex;
		gap: 10px;
	}
	.clockModeButton {
		padding: 5px 10px;
		border: none;
		background-color: #2c2f36;
		color: white;
		cursor: pointer;
	}
	.clockModeButton.active {
		background-color: #4caf50;
	}
</style>
