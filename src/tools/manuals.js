import fs from 'fs';
import path from 'path';
import { CONTEXT } from '../paths.js';
import { buildIndex, rankSearch } from './search.js';

const MAX_RESULTS = 2;
const NOTICE = 'Material de uma versão anterior do sistema: telas e caminhos podem ter mudado.';

const sections = JSON.parse(fs.readFileSync(path.join(CONTEXT, 'manuais_2015.json'), 'utf-8'));
const textOf = s => `${s.title} ${s.keywords}`;      // the full text would make every long section match

const INDEXES = {
    client: buildIndex(sections.filter(s => s.audience === 'all'), textOf),
    support: buildIndex(sections, textOf),
};

const FORMAT = {
    client: s => `## ${s.title}\n${s.clientText ?? s.text}`,     // clientText: no parameter numbers
    support: s => `## ${s.title} (p. ${s.page})\n${s.text}`,
};

export function searchManuals({ search = '' }, audience = 'support') {
    const found = rankSearch(INDEXES[audience], search);
    if (!found) return 'Informe palavras-chave em "search".';
    if (!found.length) return 'Nenhuma seção encontrada';
    return `${NOTICE}\n\n${found.slice(0, MAX_RESULTS).map(FORMAT[audience]).join('\n\n')}`;
}

export const toolManuals = {
    name: 'buscar_manual',
    description:
        'Busca no manual antigo do Sírius (2015) módulos que a base atual não cobre: financeiro (contas a pagar e a receber, ' +
        'cheques, movimentação bancária, fechamento diário), vendas (balcão, liberação e expedição, romaneio, consulta), ' +
        'nota de serviço, produção, beneficiamento, campos dos cadastros. Use só quando a base não cobrir a dúvida. ' +
        'Informe "search" com 1 a 3 palavras do assunto, de preferência o nome do módulo (ex.: "contas a pagar baixa", "cheques emitidos").',
    input_schema: {
        type: 'object',
        properties: { search: { type: 'string', description: 'Assunto, ex.: "romaneio de entrega"' } },
        additionalProperties: false,
    },
};