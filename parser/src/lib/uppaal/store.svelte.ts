import { parseUppaal } from './parser';
import type { Model } from './types';
import defaultXml from '#lib/assets/bahnuebergang.xml?raw';

class UppaalStore {
	// $state.raw: the model is always replaced with a whole, never mutated,
	// so we don't need Svelte to wrap it in deep reactive proxies
	model = $state.raw<Model | null>(parseUppaal(defaultXml));
	fileName = $state<string | null>(`bahnuebergang.xml (default)`);
	error = $state<string | null>(null);

	async load(file: File) {
		try {
			this.model = parseUppaal(await file.text());
			this.fileName = file.name;
			this.error = null;
		} catch (e) {
			this.model = null;
			this.fileName = null;
			this.error = e instanceof Error ? e.message : String(e);
		}
	}
}

// One shared instance of the whole app
export const uppaal = new UppaalStore();
