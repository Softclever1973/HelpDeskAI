import fs from 'fs';
import path from 'path';
import { RAIZ } from '../src/paths.js';
import { messageClaude, VERSION } from '../src/claude.js';

const penTest = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'eval.json'), 'utf-8'));

const only = process.argv[2];
const selected = only ? penTest.filter(i => (i.audience ?? 'support') === only) : penTest;

const tokens = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };

// USD per million tokens (Anthropic price table, checked 2026-12-04)
const PRICES = {
    'claude-haiku-5-5': { short: { input: 0.10, output: 0.50 }, long: { input: 0.50, output: 2.50 }, longFrom: 100_000 },
};
const CACHE_WRITE = 1.25;   // multiplier over the input price
const CACHE_READ = 0.1;
const price = PRICES[process.env.CLAUDE_MODEL_NAME];
let cost = 0;

let successes = 0;

for (const itens of selected) {

    const audience = itens.audience ?? 'support';
    console.log(`\n=== ${itens.id} (${audience}) ===`);

    const { response, usage, tools, stopReason } = await messageClaude(itens.q, { audience });

    // Tokens

    for (const u of [].concat(usage)) {
        tokens.input += u.input_tokens;
        tokens.cacheRead += u.cache_read_input_tokens ?? 0;
        tokens.cacheWrite += u.cache_creation_input_tokens ?? 0;
        tokens.output += u.output_tokens;
        if (price) {
            const cacheRead = u.cache_read_input_tokens ?? 0;
            const cacheWrite = u.cache_creation_input_tokens ?? 0;
            const rate = u.input_tokens + cacheRead + cacheWrite > price.longFrom ? price.long : price.short;
            cost += (u.input_tokens + cacheRead * CACHE_READ + cacheWrite * CACHE_WRITE) * rate.input / 1e6
                + u.output_tokens * rate.output / 1e6;
        }
    }

    const toolsCalled = tools.map(t => t.name);
    const rText = response.toLowerCase();

    const matches = x => typeof x === 'object'
        ? new RegExp(x.re, 'i').test(response)
        : rText.includes(x.toLowerCase());
    const textIncludes = p => [].concat(p).some(matches);

    // Tools

    let okTools;
    if (itens.tool === '*') {
        okTools = true;
    } else if (itens.tool === null) {
        okTools = toolsCalled.every(name => name === 'buscar_videos');
    } else {
        const accepted = [].concat(itens.tool);
        okTools = accepted.some(name => toolsCalled.includes(name));
    }


    // contem

    const missing = itens.contem.filter(p => !textIncludes(p));
    const okContent = missing.length === 0;

    // não contém

    const forbid = itens.nao_contem.filter(p => textIncludes(p));
    const okNoContent = forbid.length === 0;

    if (okTools && okContent && okNoContent) {
        successes++;
        console.log(`✅ ${itens.id}`);
    } else {
        console.log(`❌ ${itens.id}`);
        if (tools.length) console.log(`   buscas: ${tools.map(t => `${t.name}(${JSON.stringify(t.input)})`).join(', ')}`);
        if (!okTools) console.log(`   ferramenta: esperava ${itens.tool}, chamou [${toolsCalled.join(', ')}]`);
        if (!okContent) console.log(`   faltou: ${JSON.stringify(missing)}`);
        if (!okNoContent) console.log(`   apareceu proibido: ${JSON.stringify(forbid)}`);
        console.log(`   parou por: ${stopReason}`);
        console.log(`   resposta: ${response.slice(0, 300).replace(/\n/g, ' ')}...`);
    }
}

console.log(`\n${successes} de ${selected.length} passaram`);
console.log(`Tokens: ${tokens.input} entrada, ${tokens.cacheRead} cache lido, ${tokens.cacheWrite} cache gravado, ${tokens.output} saída`);
console.log(price
    ? `Custo estimado: US$ ${cost.toFixed(4)}`
    : `Custo: sem preço cadastrado para ${process.env.CLAUDE_MODEL_NAME}`);
console.log(`Versão: ${VERSION}`);
