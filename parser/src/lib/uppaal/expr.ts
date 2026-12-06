export type Value = number | boolean;

export type Expr =
	| { type: 'num'; value: number }
	| { type: 'bool'; value: boolean }
	| { type: 'id'; name: string }
	| { type: 'unary'; op: '!' | '-'; arg: Expr }
	| { type: 'binary'; op: string; left: Expr; right: Expr };

export interface Assignment {
	target: string;
	expr: Expr;
}

type Token = { kind: 'num' | 'id' | 'op'; text: string };

// prettier-ignore
const OPERATORS = [ '&&', '||', '==', '!=', '<=', '>=', '<', '>', '+', '-', '*', '/', '%', '!', '(', ')' ];
const KEYWORDS: Record<string, string> = { and: '&&', or: '||', not: '!', imply: 'imply' };

const tokenize = (src: string): Token[] => {
	const tokens: Token[] = [];
	let i = 0;
	while (i < src.length) {
		const c = src[i];
		if (/\s/.test(c)) {
			i++;
			continue;
		}

		const num = /^\d+/.exec(src.slice(i));
		if (num) {
			tokens.push({ kind: 'num', text: num[0] });
			i += num[0].length;
			continue;
		}

		const id = /^[a-zA-Z_][a-zA-Z0-9_.]*/.exec(src.slice(i));
		if (id) {
			const kw = KEYWORDS[id[0]];
			tokens.push(kw ? { kind: 'op', text: kw } : { kind: 'id', text: id[0] });
			i += id[0].length;
			continue;
		}

		const op = OPERATORS.find((op) => src.startsWith(op, i));
		if (op) {
			tokens.push({ kind: 'op', text: op });
			i += op.length;
			continue;
		}

		throw new Error(`Unexpected character '${c}' in epxression "${src}" at position ${i}`);
	}
	return tokens;
};

// Binary operator levels from lowest to highest precedence
const LEVELS: string[][] = [
	['imply'],
	['||'],
	['&&'],
	['==', '!='],
	['<', '<=', '>', '>='],
	['+', '-'],
	['*', '/', '%']
];

export const parseExpr = (src: string): Expr => {
	const tokens = tokenize(src);
	let pos = 0;

	const peek = () => tokens[pos];
	const isOp = (...ops: string[]) => peek()?.kind === 'op' && ops.includes(peek().text);

	const parseLevel = (level: number): Expr => {
		if (level === LEVELS.length) return parseUnary();
		let left = parseLevel(level + 1);
		while (isOp(...LEVELS[level])) {
			const op = tokens[pos++].text;
			// 'imply' is right associative, all others are left-associative
			const right = op === 'imply' ? parseLevel(level) : parseLevel(level + 1);
			left = { type: 'binary', op, left, right };
		}
		return left;
	};

	const parseUnary = (): Expr => {
		if (isOp('!', '-')) {
			const op = tokens[pos++].text as '!' | '-';
			return { type: 'unary', op, arg: parseUnary() };
		}
		return parsePrimary();
	};

	const parsePrimary = (): Expr => {
		const t = tokens[pos++];
		if (!t) throw new Error(`Unexpected end of expression "${src}"`);
		if (t.kind === 'num') return { type: 'num', value: Number(t.text) };
		if (t.kind === 'id') {
			if (t.text === 'true') return { type: 'bool', value: true };
			if (t.text === 'false') return { type: 'bool', value: false };
			return { type: 'id', name: t.text };
		}
		if (t.text === '(') {
			const inner = parseLevel(0);
			if (!isOp(')')) throw new Error('Missing ")" in expression "${src}"');
			pos++;
			return inner;
		}
		throw new Error(`Unexpected '${t.text}' in expression "${src}"`);
	};

	const result = parseLevel(0);
	if (pos < tokens.length)
		throw new Error(`Unexpected '${tokens[pos].text}' in expression "${src}"`);
	return result;
};

export const evalExpr = (e: Expr, lookup: (name: string) => Value): Value => {
	switch (e.type) {
		case 'num':
		case 'bool':
			return e.value;
		case 'id':
			return lookup(e.name);
		case 'unary':
			const v = evalExpr(e.arg, lookup);
			return e.op === '!' ? !v : -Number(v);
		case 'binary':
			if (e.op === '&&') return !!evalExpr(e.left, lookup) && !!evalExpr(e.right, lookup);
			if (e.op === '||') return !!evalExpr(e.left, lookup) || !!evalExpr(e.right, lookup);
			if (e.op === 'imply') return !evalExpr(e.left, lookup) || !!evalExpr(e.right, lookup);

			const l = Number(evalExpr(e.left, lookup));
			const r = Number(evalExpr(e.right, lookup));
			// prettier-ignore
			switch (e.op) {
                case '==': return l === r;
                case '!=': return l !== r;
                case '<': return l < r;
                case '<=': return l <= r;
                case '>': return l > r;
                case '>=': return l >= r;
                case '+': return l + r;
                case '-': return l - r;
                case '*': return l * r;
                case '/': return Math.trunc(l / r); // UPPAAL: integer division
                case '%': return l % r;
            }
			throw new Error(`Unknown operator '${e.op}'`);
	}
};

const splitTopLevel = (src: string): string[] => {
	const parts: string[] = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < src.length; i++) {
		if (src[i] === '(') depth++;
		else if (src[i] === ')') depth--;
		else if (src[i] === ',' && depth === 0) {
			parts.push(src.slice(start, i));
			start = i + 1;
		}
	}
	parts.push(src.slice(start));
	return parts.map((p) => p.trim()).filter((p) => p.length > 0);
};

export const parseAssignments = (src: string): Assignment[] => {
	return splitTopLevel(src).map((part) => {
		const m = /^([A-Za-z_][A-Za-z0-9_.]*)\s*(?::=|=)(?!=)\s*([\s\S]+)$/.exec(part);
		if (!m) throw new Error(`Cannot parse assignment "${part}"`);
		return { target: m[1], expr: parseExpr(m[2]) };
	});
};
