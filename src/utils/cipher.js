export const LL = ["G", "M", "J", "5", "E", "7", "C", "11", "H", "F", "P", "29", "D", "2", "T", "3", "U", "R", "S", "Q", "O", "Z", "Y", "N", "13", "A", "17", "W", "19", "B", "23", "X", "V", "L", "K", "I", "Ñ"];
export const XP = ["H", "V", "Ñ", "I", "P", "29", "R", "2", "W", "3", "O", "Y", "M", "U", "B", "J", "5", "L", "7", "G", "11", "C", "T", "S", "N", "13", "E", "17", "F", "19", "D", "23", "Q", "Z", "A", "X", "K"];

export const BIBASE_MATRIX = [
    ['X', '19', 'E', 'O', 'H', '29'],
    ['P', 'F', 'Q', 'U', 'W', '5'],
    ['7', 'R', 'N/Ñ', '13', 'S', 'Y'],
    ['17', 'B', 'Z', '2', '29', 'A'],
    ['M', '3', 'G', 'K', 'J', 'V'],
    ['C', 'I', 'D', 'T', 'L', '11']
];
export const BIBASE_KEYS = [5, 2, 4, 8, 9, 6];

export const TRIBASE_SUBGRID = [
    { d: 5, e: 5, c: 5, char: 'H' }, { d: 5, e: 5, c: 2, char: 'V' }, { d: 5, e: 5, c: 4, char: '29' },
    { d: 5, e: 2, c: 5, char: 'R' }, { d: 5, e: 2, c: 2, char: 'I' }, { d: 5, e: 2, c: 4, char: 'P' },
    { d: 5, e: 4, c: 5, char: '3' },  { d: 5, e: 4, c: 2, char: '2' },  { d: 5, e: 4, c: 4, char: 'W' },
    { d: 5, e: 5, c: 5, char: 'M' }, { d: 5, e: 5, c: 2, char: 'U' }, { d: 5, e: 5, c: 4, char: 'O' },
    { d: 4, e: 2, c: 5, char: 'Y' }, { d: 4, e: 2, c: 2, char: '5' },  { d: 4, e: 2, c: 4, char: 'B' },
    { d: 4, e: 4, c: 5, char: 'J' }, { d: 4, e: 4, c: 2, char: 'G' }, { d: 4, e: 4, c: 4, char: '11' },
    { d: 4, e: 5, c: 5, char: 'L' }, { d: 4, e: 5, c: 2, char: '7' },  { d: 4, e: 5, c: 4, char: 'S' },
    { d: 4, e: 2, c: 5, char: 'C' }, { d: 4, e: 2, c: 2, char: 'T' },  { d: 4, e: 2, c: 4, char: 'E' },
    { d: 2, e: 4, c: 5, char: '17' }, { d: 2, e: 4, c: 2, char: 'N/Ñ' },{ d: 2, e: 4, c: 4, char: '13' },
    { d: 2, e: 5, c: 5, char: 'D' }, { d: 2, e: 5, c: 2, char: 'F' },  { d: 2, e: 5, c: 4, char: '19' },
    { d: 2, e: 2, c: 5, char: 'Z' }, { d: 2, e: 2, c: 2, char: 'A' },  { d: 2, e: 2, c: 4, char: '23' },
    { d: 2, e: 4, c: 5, char: 'Q' }, { d: 2, e: 4, c: 2, char: 'K' },  { d: 2, e: 4, c: 4, char: 'X' }
];

function normalizeChar(c) {
    if (c === 'N' || c === 'Ñ') return 'N/Ñ';
    return String(c);
}

// 1. RIEL Implementation
export function encryptRiel(block) {
    const keys = [5, 2, 4, 8, 9, 6, 7, 5, 2];
    const offsets = [16, 26, 11, 19, 11, 16, 1, 33, 26];
    
    let subChars = [];
    for (let i = 0; i < 9; i++) {
        let pChar = String(block[i]);
        let pIdx = LL.indexOf(pChar);
        if (pIdx === -1) pIdx = 0;
        let cIdx = ((pIdx - keys[i] + offsets[i]) % 37 + 37) % 37;
        subChars.push(XP[cIdx]);
    }
    
    let transposed = [
        subChars[2], subChars[0], subChars[1], subChars[5], subChars[6], subChars[3], subChars[4],
        subChars[8], subChars[7]
    ];
    return transposed;
}

export function decryptRiel(block) {
    const keys = [5, 2, 4, 8, 9, 6, 7, 5, 2];
    const offsets = [16, 26, 11, 19, 11, 16, 1, 33, 26];
    
    let subChars = [
        block[1], block[2], block[0], block[5], block[6], block[3], block[4],
        block[8], block[7]
    ];
    
    let plain = [];
    for (let i = 0; i < 9; i++) {
        let cChar = String(subChars[i]);
        let cIdx = XP.indexOf(cChar);
        if (cIdx === -1) cIdx = 0;
        let pIdx = ((cIdx + keys[i] - offsets[i]) % 37 + 37) % 37;
        plain.push(LL[pIdx]);
    }
    return plain;
}

// 2. BIBASE Implementation
export function getBibaseCoords(char) {
    let norm = normalizeChar(char);
    for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
            if (BIBASE_MATRIX[r][c] === norm) {
                return { col: BIBASE_KEYS[c], row: BIBASE_KEYS[r] };
            }
        }
    }
    return { col: 5, row: 5 };
}

export function bibaseLookup(col, row) {
    let rIdx = BIBASE_KEYS.indexOf(row);
    let cIdx = BIBASE_KEYS.indexOf(col);
    if (rIdx === -1 || cIdx === -1) return 'X';
    return BIBASE_MATRIX[rIdx][cIdx];
}

export function encryptBibase(block) {
    let colCoords = block.map(c => getBibaseCoords(c).col);
    let rowCoords = block.map(c => getBibaseCoords(c).row);
    
    const keyPerm = [2, 0, 1, 5, 6, 3, 4];
    let transCol = keyPerm.map(i => colCoords[i]);
    let transRow = keyPerm.map(i => rowCoords[i]);
    
    let p = transCol.concat(transRow);
    
    const perm = [2, 0, 6, 4, 9, 3, 1, 10, 5, 8, 11, 7, 13, 12];
    let c = perm.map(i => p[i]);
    
    let cipherCol = c.slice(0, 7);
    let cipherRow = c.slice(7);
    
    let cipher = [];
    for (let i = 0; i < 7; i++) {
        cipher.push(bibaseLookup(cipherCol[i], cipherRow[i]));
    }
    return cipher;
}

export function decryptBibase(block) {
    let cCol = block.map(c => getBibaseCoords(c).col);
    let cRow = block.map(c => getBibaseCoords(c).row);
    
    let cConcat = cCol.concat(cRow);
    
    const invPerm = [1, 6, 0, 5, 3, 8, 2, 11, 9, 4, 7, 10, 13, 12];
    let pDec = invPerm.map(i => cConcat[i]);
    
    let tCol = pDec.slice(0, 7);
    let tRow = pDec.slice(7);
    
    const invKeyPerm = [1, 2, 0, 5, 6, 3, 4];
    let colDec = invKeyPerm.map(i => tCol[i]);
    let rowDec = invKeyPerm.map(i => tRow[i]);
    
    let plain = [];
    for (let i = 0; i < 7; i++) {
        plain.push(bibaseLookup(colDec[i], rowDec[i]));
    }
    return plain;
}

// 3. TRIBASE Implementation
export function getTribaseCoords(char) {
    let norm = normalizeChar(char);
    let matches = TRIBASE_SUBGRID.filter(x => x.char === norm);
    if (matches.length > 0) {
        if (norm === 'M') return { d: 5, e: 5, c: 5 };
        if (norm === 'O') return { d: 5, e: 5, c: 4 };
        if (norm === 'T') return { d: 4, e: 2, c: 2 };
        if (norm === 'X') return { d: 2, e: 4, c: 4 };
        return { d: matches[0].d, e: matches[0].e, c: matches[0].c };
    }
    return { d: 2, e: 4, c: 4 };
}

export function tribaseLookup(c, e, d, preferPlainLetters = true) {
    let matches = TRIBASE_SUBGRID.filter(x => x.c === c && x.e === e && x.d === d);
    if (matches.length === 0) return 'X';
    if (matches.length === 1) return matches[0].char;

    if (preferPlainLetters) {
        // Todos los pares de coordenadas ambiguas (primo vs. letra):
        if (c === 5 && e === 5 && d === 5) return 'M';    // H vs M  → M (texto plano)
        if (c === 4 && e === 5 && d === 5) return 'O';    // 29 vs O → O
        if (c === 2 && e === 5 && d === 5) return 'U';    // V vs U  → U (V es cifrado, U es plano)
        if (c === 5 && e === 2 && d === 4) return 'C';    // Y vs C  → C
        if (c === 2 && e === 2 && d === 4) return 'T';    // 5 vs T  → T
        if (c === 4 && e === 2 && d === 4) return 'E';    // B vs E  → E
        if (c === 5 && e === 4 && d === 2) return 'Q';    // 17 vs Q → Q
        if (c === 2 && e === 4 && d === 2) return 'N/Ñ'; // N/Ñ vs K → N/Ñ (letra, no K)
        if (c === 4 && e === 4 && d === 2) return 'X';    // 13 vs X → X (letra)
    }
    return matches[0].char;
}


export function encryptTribase(block) {
    let coords = block.map(c => getTribaseCoords(c));
    let cCoords = coords.map(x => x.c);
    let eCoords = coords.map(x => x.e);
    let dCoords = coords.map(x => x.d);
    
    let p = cCoords.concat(eCoords).concat(dCoords);
    
    let cipher = [];
    for (let i = 0; i < 7; i++) {
        let c = p[3 * i];
        let e = p[3 * i + 1];
        let d = p[3 * i + 2];
        
        if (c === 2 && e === 5 && d === 5) {
            cipher.push('V');
        } else if (c === 2 && e === 2 && d === 5) {
            cipher.push('I');
        } else {
            cipher.push(tribaseLookup(c, e, d, false));
        }
    }
    return cipher;
}

export function decryptTribase(block) {
    // Paso 1: obtener coords (c,e,d) de cada elemento cifrado
    let coords = block.map(cipher => {
        if (cipher === 'V') return { c: 2, e: 5, d: 5 };
        if (cipher === 'I') return { c: 2, e: 2, d: 5 };
        const norm = (cipher === 'N/Ñ') ? 'N/Ñ' : String(cipher);
        const match = TRIBASE_SUBGRID.find(x => x.char === norm);
        if (match) return { c: match.c, e: match.e, d: match.d };
        return { c: 2, e: 4, d: 4 };
    });

    // Paso 2: reconstruir el array p de 21 elementos que encryptTribase construyó.
    //   p = cCoords+eCoords+dCoords (3 bloques de 7 valores).
    //   encryptTribase cifró triplet i con (p[3i], p[3i+1], p[3i+2]).
    //   Por tanto coords[i] = (p[3i], p[3i+1], p[3i+2]), y reconstruimos:
    let pEnc = new Array(21);
    for (let i = 0; i < 7; i++) {
        pEnc[3 * i]     = coords[i].c;
        pEnc[3 * i + 1] = coords[i].e;
        pEnc[3 * i + 2] = coords[i].d;
    }

    // Paso 3: extraer los 3 bloques de coords del texto plano
    //   pEnc.slice(0,7)  = cCoords originales
    //   pEnc.slice(7,14) = eCoords originales
    //   pEnc.slice(14)   = dCoords originales
    let cDec = pEnc.slice(0, 7);
    let eDec = pEnc.slice(7, 14);
    let dDec = pEnc.slice(14, 21);

    // Paso 4: buscar cada letra plana
    let plain = [];
    for (let i = 0; i < 7; i++) {
        plain.push(tribaseLookup(cDec[i], eDec[i], dDec[i], true));
    }
    return plain;
}


// 4. Combined Cipher

export function encryptMessage(msg) {
    let cleaned = msg.toUpperCase().replace(/[^A-ZÑ0-9]/g, '');
    if (cleaned.length === 0) return '';
    
    while (cleaned.length % 25 !== 0) {
        cleaned += 'X';
    }
    
    let cipher = [];
    for (let offset = 0; offset < cleaned.length; offset += 25) {
        let block = cleaned.slice(offset, offset + 25).split('');
        
        let blockRiel = block.slice(0, 9);
        let blockBibase = block.slice(9, 16);
        let blockTribase = block.slice(16, 23);
        let blockPadding = block.slice(23, 25);
        
        let encRiel = encryptRiel(blockRiel);
        let encBibase = encryptBibase(blockBibase);
        let encTribase = encryptTribase(blockTribase);
        
        let encBlock = encRiel.concat(encBibase).concat(encTribase).concat(blockPadding);
        cipher = cipher.concat(encBlock);
    }
    return cipher.join('');
}

// Convierte 'N/Ñ' → 'N' en los resultados de descifrado (la matriz combina N y Ñ)
function denormalizeChar(c) {
    return c === 'N/Ñ' ? 'N' : c;
}

export function decryptMessage(cipherText) {
    if (!cipherText || cipherText.trim() === '') return '';

    // ── Paso 1: tokenizar el string en elementos del cifrado ──────────────────
    // Los primos multi-caracter ('29','11','13','17','19','23') y 'N/Ñ'
    // deben reconocerse ANTES de validar el largo, porque "13" es 1 elemento
    // aunque ocupe 2 caracteres en el string.
    const MULTI = ['N/Ñ', '29', '23', '19', '17', '13', '11'];  // orden: más largo primero

    let cipherArray = [];
    let i = 0;
    while (i < cipherText.length) {
        let matched = false;
        for (const tok of MULTI) {
            if (cipherText.startsWith(tok, i)) {
                cipherArray.push(tok);
                i += tok.length;
                matched = true;
                break;
            }
        }
        if (!matched) {
            cipherArray.push(cipherText[i]);
            i++;
        }
    }

    // ── Paso 2: validar que sea múltiplo de 25 DESPUÉS de tokenizar ───────────
    if (cipherArray.length === 0 || cipherArray.length % 25 !== 0) {
        return '';
    }

    // ── Paso 3: descifrar bloque a bloque ─────────────────────────────────────
    let plain = [];
    for (let offset = 0; offset < cipherArray.length; offset += 25) {
        let block = cipherArray.slice(offset, offset + 25);
        if (block.length < 25) break;

        let blockRiel    = block.slice(0, 9);
        let blockBibase  = block.slice(9, 16);
        let blockTribase = block.slice(16, 23);
        let blockPadding = block.slice(23, 25);

        let decRiel    = decryptRiel(blockRiel);
        let decBibase  = decryptBibase(blockBibase);
        let decTribase = decryptTribase(blockTribase);

        plain = plain.concat(decRiel, decBibase, decTribase, blockPadding);
    }
    return plain.map(denormalizeChar).join('').replace(/X+$/, '');
}
