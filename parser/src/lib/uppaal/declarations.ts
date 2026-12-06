import { evalExpr, parseExpr, type Value } from './expr';

export interface ChannelInfo {
	broadcast: boolean;
	urgent: boolean;
}

export interface Declarations {
	constants: Record<string, Value>;
	variables: Record<string, Value>; // initial values
	clocks: string[];
	channels: Record<string, ChannelInfo>;
}

export const parseDeclarations = (src: string, known: Record<string, Value> = {}): Declarations => {
	const result: Declarations = { constants: {}, variables: {}, clocks: [], channels: {} };
	const lookup = (name: string): Value => {
		const v = result.constants[name] ?? known[name];
		if (v === undefined) throw new Error(`Unknown constant ' ${name}' in declaration`);
		return v;
	};

	for (const raw of src.split(';')) {
		const stmt = raw.trim();
		if (!stmt) continue;

		// clock a, b
		let m = /^clock\s+([\s\S]+)$/.exec(stmt);
		if (m) {
			result.clocks.push(...m[1].split(',').map((s) => s.trim()));
			continue;
		}

		// [urgent] [broadcast] chan a, b
		m = /^((?:urgent\s+|broadcast\s+)*)chan\s+([\s\S]+)$/.exec(stmt);
		if (m) {
			const info: ChannelInfo = { urgent: /urgent/.test(m[1]), broadcast: /broadcast/.test(m[1]) };
			for (const name of m[2].split(',')) result.channels[name.trim()] = info;
			continue;
		}

		// [const] int|bool name [= expr], name2 [= expr] ...
		m = /^(const\s+)?(int|bool)(?:\s*\[[^\]]*\])?\s+([\s\S]+)$/.exec(stmt);
		if (m) {
			const isConst = !!m[1];
			for (const decl of m[3].split(',')) {
				// split at the FIRST '=' only (the initializer may contain '==')
				const eq = decl.indexOf('=');
				const name = (eq < 0 ? decl : decl.slice(0, eq)).trim();
				const init = eq < 0 ? '' : decl.slice(eq + 1).trim();
				const initial: Value = init
					? evalExpr(parseExpr(init), lookup)
					: m[2] === 'bool'
						? false
						: 0;
				(isConst ? result.constants : result.variables)[name] = initial;
			}
			continue;
		}

		throw new Error(`Unsupported declaration: "${stmt}"`);
	}
	return result;
};
