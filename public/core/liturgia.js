// ===================================================================
// NOVA LÓGICA CENTRAL (Baseada no JSON)
// Adicione este bloco no TOPO do arquivo core/liturgia.js
// ===================================================================

/**
 * Mapeia a string de cor do JSON para o tema CSS correspondente em root.css.
 * @param {string} colorString - (ex: "Branco", "Roxo", "Vermelho")
 * @returns {object} - { cssClass, color }
 */
function mapColorToTheme(colorString) {
    const color = (colorString || '').toLowerCase();

    // Mapeia "Branco" ou "Dourado" para seu tema de Páscoa/Natal
    if (color.includes('branco') || color.includes('dourado')) {
        return { cssClass: 'theme-pascoa', color: '#D4AF37' }; 
    }
    // Mapeia "Roxo" ou "Azul" para seu tema de Advento/Quaresma
    if (color.includes('roxo') || color.includes('azul')) {
        return { cssClass: 'theme-advento', color: '#551A8B' };
    }
    // Mapeia "Vermelho" para seu tema de Pentecostes/Reforma
    if (color.includes('vermelho')) {
        return { cssClass: 'theme-pentecostes', color: '#B22222' };
    }
    // Mapeia "Rosa" para os domingos Gaudete/Laetare
    if (color.includes('rosa')) {
        return { cssClass: 'theme-advento third-sunday', color: '#d87093' };
    }
    // O padrão é Tempo Comum (Verde)
    return { cssClass: 'theme-comum', color: '#228B22' };
}

/**
 * Encontra a entrada do lecionário aplicável para a data de hoje.
 * @param {Date} today - A data de hoje (normalizada para meia-noite).
 * @param {object} lecionarios - O objeto JSON completo.
 * @returns {object|null} - A entrada do lecionário encontrada.
 */
function getLectionaryEntryForDate(today, lecionarios) {
    // Esta lógica de encontrar a "Série" (A, B, C) é movida de index.js
    let liturgicalYear = today.getFullYear();
    const adventStartDateApprox = new Date(today.getFullYear(), 10, 27);
    if (today < adventStartDateApprox) {
        liturgicalYear = today.getFullYear() - 1;
    }
    
    let serie;
    const yearMod10 = liturgicalYear % 10;
    if ([2, 5, 8].includes(yearMod10)) serie = "Serie A";
    else if ([0, 3, 6, 9].includes(yearMod10)) serie = "Serie B";
    else if ([1, 4, 7].includes(yearMod10)) serie = "Serie C";
    
    // ... (incluir fallbacks de 'serie' se necessário, como em index.js)
    
    let leiturasDoAno = lecionarios[serie];
    if (!leiturasDoAno) {
         // Tenta a Série B como fallback padrão se a lógica falhar
         leiturasDoAno = lecionarios["Serie B"] || [];
    }

    // Encontra a entrada *mais recente* no JSON que seja *anterior ou igual* a hoje.
    // Isso garante que a cor da semana seja mantida até o próximo domingo/festa.
    let currentEntry = null;
    for (const leitura of leiturasDoAno) {
        const [year, month, day] = leitura.data.split('-').map(Number);
        const leituraDate = new Date(Date.UTC(year, month - 1, day));
        
        if (leituraDate <= today) {
            currentEntry = leitura;
        } else {
            // Se a data da leitura for futura, paramos de procurar.
            break; 
        }
    }
    return currentEntry;
}

/**
 * Função principal e centralizada para obter todos os dados litúrgicos.
 * Busca no lecionarios.json primeiro, e usa o algoritmo de data como fallback.
 */
export async function getLiturgicalDataForToday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normaliza para meia-noite

    try {
        const response = await fetch('/lecionarios.json');
        if (!response.ok) throw new Error('lecionarios.json não encontrado');
        
        const lecionarios = await response.json();
        const lectionaryEntry = getLectionaryEntryForDate(today, lecionarios);

        if (lectionaryEntry && lectionaryEntry.cor_liturgica) {
            // SUCESSO: Cor encontrada no JSON
            const theme = mapColorToTheme(lectionaryEntry.cor_liturgica);
            return {
                theme: {
                    name: lectionaryEntry.temporada || lectionaryEntry.nome,
                    ...theme
                },
                readings: lectionaryEntry.leituras,
                entryName: lectionaryEntry.nome
            };
        }
    } catch (error) {
        console.warn('Não foi possível carregar lecionarios.json. Usando algoritmo de fallback.', error);
    }
    
    // FALLBACK: Se o JSON falhar ou não tiver a cor, usa o algoritmo antigo
    const fallbackSeason = getLiturgicalSeason(today); // Chama a função antiga
    return {
        theme: fallbackSeason,
        readings: null, // O algoritmo antigo não sabe as leituras
        entryName: fallbackSeason.name
    };
}
// Function to calculate the date of Easter for a given year
// Using the Meeus/Jones/Butcher algorithm
function getEaster(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
}

// Helper to add days to a date
function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

/**
 * Calcula as datas do Advento para um determinado ano.
 * @param {number} year - O ano civil (ex: 2025)
 * @returns {object} - Contém 'adventStart' e 'thirdSundayOfAdvent'
 */
function getAdventDates(year) {
    const christmas = new Date(year, 11, 25); // 25 de Dezembro
    const christmasDayOfWeek = christmas.getDay(); // 0=Domingo, 1=Segunda...
    
    // O 4º Domingo do Advento é o último domingo *antes* do Natal.
    // Se o Natal for um domingo, o 4º Dom. é 18/12. Se for segunda, é 24/12.
    // Subtrai o dia da semana (0-6) para chegar ao domingo anterior (ou o próprio dia se for dom.)
    let fourthSundayOfAdvent = addDays(christmas, -christmasDayOfWeek);
    // Se o Natal for um domingo (day=0), o cálculo acima o define como 25/12.
    // Corrigimos para que seja o domingo *anterior* (18/12).
    if (christmasDayOfWeek === 0) {
        fourthSundayOfAdvent = addDays(fourthSundayOfAdvent, -7);
    }
    
    // O 1º Domingo do Advento (adventStart) é 3 semanas (21 dias) antes do 4º Domingo.
    const adventStart = addDays(fourthSundayOfAdvent, -21);
    const thirdSundayOfAdvent = addDays(adventStart, 14); // Domingo Gaudete
    
    return { adventStart, thirdSundayOfAdvent };
}

/**
 * Retorna a estação litúrgica e a classe CSS para uma determinada data.
 * @param {Date} date - O objeto Date para o qual calcular a estação.
 * @returns {object} - { name, cssClass, color }
 */
export function getLiturgicalSeason(date) {
    
    // 1. Normaliza a data de entrada para a meia-noite (remove horas/minutos)
    // Isso evita erros de fuso horário e de "off-by-one"
    const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    const year = today.getFullYear();
    
    // 2. Calcula datas para o ANO ATUAL
    const easter = getEaster(year);
    const ashWednesday = addDays(easter, -46);
    const fourthSundayOfLent = addDays(ashWednesday, 25); // Domingo Laetare
    const pentecost = addDays(easter, 49);
    const trinitySunday = addDays(pentecost, 7);
    const christmas = new Date(year, 11, 25); // 25/12 deste ano
    const epiphany = new Date(year, 0, 6);   // 06/01 deste ano
    const { adventStart, thirdSundayOfAdvent } = getAdventDates(year);

    // 3. Calcula datas do ANO ANTERIOR (para checar o início do ano civil)
    const { 
        adventStart: adventStartLastYear, 
        thirdSundayOfAdvent: thirdSundayOfAdventLastYear 
    } = getAdventDates(year - 1);
    const christmasLastYear = new Date(year - 1, 11, 25); // 25/12 do ano passado
    
    // 4. Calcula data do PRÓXIMO ANO (para checar o fim do Natal)
    const epiphanyNextYear = new Date(year + 1, 0, 6); // 06/01 do próximo ano

    // --- 5. (NOVO) VERIFICA FESTIVAIS E DIAS ESPECIAIS (Overrides) ---
    // Estes têm prioridade sobre as estações normais.

    const month = today.getMonth(); // 0 = Jan, 9 = Outubro
    const day = today.getDate();   // 1-31

    // Dia da Reforma (31 de Outubro)
    if (month === 9 && day === 31) {
        return { name: 'Reforma', cssClass: 'theme-reforma', color: '#B22222' }; // Vermelho
    }
    // --- 6. VERIFICA AS DATAS NA ORDEM CRONOLÓGICA CORRETA ---
    
    // A. Ciclo do Advento/Natal do ANO PASSADO (Cobre Jan 1-5)
    if (today >= adventStartLastYear && today < christmasLastYear) {
         let cssClass = 'theme-advento';
         if(today >= thirdSundayOfAdventLastYear && today < addDays(thirdSundayOfAdventLastYear, 7)){
             cssClass += ' third-sunday'; // Gaudete
         }
        return { name: 'Advento', cssClass, color: '#551A8B' };
    }
    if (today >= christmasLastYear && today < epiphany) {
        return { name: 'Natal', cssClass: 'theme-natal', color: '#D4AF37' };
    }

    // B. Ciclo da Quaresma/Páscoa DESTE ANO
    if (today >= ashWednesday && today < easter) {
         let cssClass = 'theme-quaresma';
         if(today >= fourthSundayOfLent && today < addDays(fourthSundayOfLent, 7)){
             cssClass += ' fourth-sunday'; // Laetare
         }
        return { name: 'Quaresma', cssClass, color: '#551A8B' };
    }
    if (today >= easter && today < pentecost) {
        return { name: 'Páscoa', cssClass: 'theme-pascoa', color: '#D4AF37' };
    }
    if (today >= pentecost && today < trinitySunday) {
        return { name: 'Pentecostes', cssClass: 'theme-pentecostes', color: '#B22222' };
    }

    // C. Ciclo do Advento/Natal DESTE ANO (Cobre fim de Nov/Dez)
    if (today >= adventStart && today < christmas) {
        let cssClass = 'theme-advento';
        if(today >= thirdSundayOfAdvent && today < addDays(thirdSundayOfAdvent, 7)){
             cssClass += ' third-sunday'; // Gaudete
         }
        return { name: 'Advento', cssClass, color: '#551A8B' };
    }
    if (today >= christmas && today < epiphanyNextYear) {
        return { name: 'Natal', cssClass: 'theme-natal', color: '#D4AF37' };
    }
    
    // D. Se não for nada disso, é Tempo Comum
    return { name: 'Tempo Comum', cssClass: 'theme-comum', color: '#228B22' };
}

// Helper function to determine liturgical year series (A, B, C)
export function getLiturgicalYearSeries(date = new Date()) {
    let liturgicalYear = date.getFullYear();
    
    // The liturgical year starts with Advent (approximately end of November)
    // If we're before Advent, we're still in the previous liturgical year
    const adventStartDateApprox = new Date(date.getFullYear(), 10, 27); // Nov 27
    if (date < adventStartDateApprox) {
        liturgicalYear = date.getFullYear() - 1;
    }
    
    const yearMod10 = liturgicalYear % 10;
    
    if ([2, 5, 8].includes(yearMod10)) {
        return "Serie A";
    } else if ([0, 3, 6, 9].includes(yearMod10)) {
        return "Serie B";
    } else if ([1, 4, 7].includes(yearMod10)) {
        return "Serie C";
    }
    
    // Fallback
    return "Serie A";
}