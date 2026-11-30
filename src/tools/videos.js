import fs from 'fs';
import path from 'path';
import { CONTEXT } from '../paths.js';
import { buildIndex, rankSearch } from './search.js';

const MAX_RESULTS = 3;

export const videos = JSON.parse(fs.readFileSync(path.join(CONTEXT, 'videos.json'), 'utf-8'));
const index = buildIndex(videos, v => `${v.title} ${v.subject} ${v.keywords.join(' ')}`);

export const videoUrl = id => `https://www.youtube.com/watch?v=${id}`;

export function searchVideos({ search = '' }) {
    const found = rankSearch(index, search);
    if (!found) return 'Informe palavras-chave em "search".';
    if (!found.length) return 'Nenhum vídeo encontrado';

    return found.slice(0, MAX_RESULTS)
        .map(v => `Título: ${v.title}\nLink: ${videoUrl(v.id)}\nEnsina: ${v.subject}`)
        .join('\n\n');
}

export const toolVideos = {
    name: 'buscar_videos',
    description:
        'Busca vídeos tutoriais do canal da Soft Clever no YouTube. Use quando o cliente pedir um vídeo ' +
        'ou quando um vídeo puder ajudar a fazer algo no sistema (ex.: emitir NF-e, cadastrar cliente). ' +
        'Informe "search" com 1 a 3 palavras do assunto. Só indique vídeos que esta ferramenta devolver, com o link exato.',
    input_schema: {
        type: 'object',
        properties: {
            search: { type: 'string', description: 'Assunto do vídeo, ex.: "cancelar NF-e"' },
        },
        additionalProperties: false,
    },
};