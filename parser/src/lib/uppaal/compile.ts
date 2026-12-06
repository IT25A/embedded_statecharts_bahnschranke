import { parseDeclarations, type ChannelInfo } from './declarations';
import { parseAssignments, parseExpr, type Assignment, type Expr, type Value } from './expr';
import type { Model, Location } from './types';

export interface CompiledTransition {
	index: number; // position in template.transitions (handy for the UI)
	sourceId: string;
	targetId: string;
	guard?: Expr;
	sync?: { channel: string; dir: '!' | '?' };
	updates: Assignment[];
}

export interface CompiledLocation {
	id: string;
	name: string;
	kind: Location['kind'];
	invariant?: Expr;
}

export interface CompiledProcess {
	name: string;
	constants: Record<string, Value>; // global + local constants
	locals: Set<string>; // name of local clocks and variables
	locations: Map<string, CompiledLocation>;
	initId: string;
	outgoing: Map<string, CompiledTransition[]>; // by source location id
}

export interface CompiledModel {
	processes: CompiledProcess[]; // in the order of the `system` line
	channels: Record<string, ChannelInfo>;
	initialVars: Record<string, Value>;
	initialClocks: Record<string, number>;
}

// Add the place where it happened to an error message
function at<T>(context: string, fn: () => T): T {
	try {
		return fn();
	} catch (e) {
		throw new Error(`${context}: ${e instanceof Error ? e.message : String(e)}`);
	}
}

// "system A, B, C;" -> ["A", "B", "C"]
function parseSystem(src: string): string[] {
	const m = /^\s*system\s+([^;]+);?\s*$/.exec(src);
	if (!m) throw new Error(`Unsupported system declaration: "${src}"`);
	return m[1].split(',').map((s) => s.trim());
}

export function compileModel(model: Model): CompiledModel {
	const global = parseDeclarations(model.declaration);
	const channels: Record<string, ChannelInfo> = { ...global.channels };
	const initialVars: Record<string, Value> = { ...global.variables };
	const initialClocks: Record<string, number> = {};
	for (const c of global.clocks) initialClocks[c] = 0;

	const processes = parseSystem(model.system).map((name): CompiledProcess => {
		const tpl = model.templates.find((t) => t.name === name);
		if (!tpl) throw new Error(`system: unknown template '${name}'`);

		const decl = at(`Template ${name}`, () => parseDeclarations(tpl.declaration, global.constants));
		Object.assign(channels, decl.channels);

		// Local clocks/variables get a qualified key ("Zug.x") so templates can't clash
		for (const c of decl.clocks) initialClocks[`${name}.${c}`] = 0;
		for (const [v, init] of Object.entries(decl.variables)) initialVars[`${name}.${v}`] = init;

		const locations = new Map<string, CompiledLocation>();
		for (const l of tpl.locations) {
			const inv = l.labels?.[0]?.text; // only invariants are stored in location labels
			locations.set(l.id, {
				id: l.id,
				name: l.name,
				kind: l.kind,
				invariant: inv ? at(`${name}.${l.name} invariant`, () => parseExpr(inv)) : undefined
			});
		}

		const outgoing = new Map<string, CompiledTransition[]>();
		tpl.transitions.forEach((t, index) => {
			const label = (kind: string) => t.labels?.find((l) => l.kind === kind)?.text;
			const where = `${name} transition ${t.sourceId}->${t.targetId}`;

			const guard = label('guard');
			const syncText = label('synchronisation');
			const update = label('assignment');

			let sync: CompiledTransition['sync'];
			if (syncText) {
				const m = /^([A-Za-z_]\w*)\s*([!?])$/.exec(syncText);
				if (!m) throw new Error(`${where}: unsupported synchronisation "${syncText}"`);
				sync = { channel: m[1], dir: m[2] as '!' | '?' };
				if (!(sync.channel in channels))
					throw new Error(`${where}: unknown channel '${sync.channel}'`);
			}

			const compiled: CompiledTransition = {
				index,
				sourceId: t.sourceId,
				targetId: t.targetId,
				guard: guard ? at(`${where} guard`, () => parseExpr(guard)) : undefined,
				sync,
				updates: update ? at(`${where} assignment`, () => parseAssignments(update)) : []
			};
			const list = outgoing.get(t.sourceId) ?? [];
			list.push(compiled);
			outgoing.set(t.sourceId, list);
		});

		return {
			name,
			constants: { ...global.constants, ...decl.constants },
			locals: new Set([...decl.clocks, ...Object.keys(decl.variables)]),
			locations,
			initId: tpl.initId,
			outgoing
		};
	});

	return { processes, channels, initialVars, initialClocks };
}
