import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { CONTEXT, RAIZ } from './paths.js';

const SOURCES = [CONTEXT, path.join(RAIZ, 'src')];

function filesIn(dir) {
    return fs.readdirSync(dir, { withFileTypes: true })
        .flatMap(entry => {
            const full = path.join(dir, entry.name);
            return entry.isDirectory() ? filesIn(full) : [full];
        })
        .sort();
}

export function buildVersion(model) {
    const hash = crypto.createHash('sha256');
    hash.update(model ?? '');
    for (const file of SOURCES.flatMap(filesIn)) {
        hash.update(path.relative(RAIZ, file));
        hash.update(fs.readFileSync(file));
    }
return hash.digest('hex').slice(0, 12);
}