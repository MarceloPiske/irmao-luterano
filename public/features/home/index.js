import { db } from '../../core/firebase-config.js';
import { 
    collection, 
    query, 
    orderBy, 
    limit, 
    where, 
    getDocs 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { formatDate } from '../../core/ui.js';
import { getLiturgicalDataForToday } from '../../core/liturgia.js';

async function loadFeaturedArticle() {
    const container = document.getElementById('featured-article-content');
    try {
        const q = query(
            collection(db, 'posts'),
            where('destaque', '==', true),
            limit(1)
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            container.innerHTML = '<p>Nenhum artigo em destaque no momento.</p>';
            return;
        }

        const doc = querySnapshot.docs[0];
        const data = doc.data();
        const card = createFeaturedArticleCard(doc.id, data);
        container.innerHTML = '';
        container.appendChild(card);

    } catch (error) {
        console.error('Error loading featured article:', error);
        container.innerHTML = '<p>Erro ao carregar artigo em destaque.</p>';
    }
}

function createFeaturedArticleCard(id, data) {
    const card = document.createElement('div');
    card.className = 'featured-article-card';
    card.onclick = () => window.location.href = `artigo.html?id=${id}`;

    card.innerHTML = `
        ${data.imagemCapaUrl ? `<img src="${data.imagemCapaUrl}" alt="${data.titulo}" class="featured-article-image">` : ''}
        <div class="featured-article-card-content">
            <h3 class="featured-article-card-title">${data.titulo}</h3>
            <p class="featured-article-card-excerpt">${data.subtitulo || ''}</p>
            <div class="featured-article-card-meta">
                ${formatDate(data.dataCriacao)} • ${data.autorNome || 'Autor'}
            </div>
        </div>
    `;
    return card;
}

async function loadLectionary() {
    const container = document.getElementById('lectionary');
    
    try {
        // 1. Chama a mesma função central que o main.js usa
        const { readings, entryName } = await getLiturgicalDataForToday();
        
        // 2. Verifica se as leituras foram encontradas
        if (readings) {
            renderLectionary(container, { nome: entryName, leituras: readings });
        } else {
            // Isso acontece se o fallback for usado (ex: JSON falhou)
            container.innerHTML = '<p>Leituras para hoje não encontradas.</p>';
        }

    } catch (error) {
        console.error('Erro ao carregar o lecionário:', error);
        container.innerHTML = '<p>Não foi possível carregar as leituras do dia.</p>';
    }
}

function renderLectionary(container, data) {
    const { nome, leituras } = data;
    container.innerHTML = `
        <h4>${nome}</h4>
        <ul>
            ${leituras.primeira_leitura ? `<li>${leituras.primeira_leitura}</li>` : ''}
            ${leituras.salmo ? `<li>${leituras.salmo}</li>` : ''}
            ${leituras.epistola ? `<li>${leituras.epistola}</li>` : ''}
            ${leituras.evangelho ? `<li><strong>${leituras.evangelho}</strong></li>` : ''}
        </ul>
    `;
}

async function loadHotDiscussion() {
    const container = document.getElementById('hot-discussion');
    try {
        const q = query(
            collection(db, 'forumTopicos'),
            orderBy('ultimaAtividade', 'desc'),
            limit(1)
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            container.innerHTML = '<p>Nenhuma discussão ativa no momento.</p>';
            return;
        }

        const doc = querySnapshot.docs[0];
        const data = doc.data();
        const item = createDiscussionItem(doc.id, data);
        container.innerHTML = '';
        container.appendChild(item);

    } catch (error) {
        console.error('Error loading hot discussion:', error);
        container.innerHTML = '<p>Erro ao carregar discussão.</p>';
    }
}

async function loadLatestContentGrid() {
    const grid = document.getElementById('latest-content-grid');
    grid.innerHTML = '';

    try {
        const articlesQuery = query(collection(db, 'posts'), orderBy('dataCriacao', 'desc'), limit(3));
        const articlesSnap = await getDocs(articlesQuery);
        const articles = articlesSnap.docs.map(doc => ({ type: 'article', id: doc.id, data: doc.data() }));

        const topicsQuery = query(collection(db, 'forumTopicos'), orderBy('dataCriacao', 'desc'), limit(3));
        const topicsSnap = await getDocs(topicsQuery);
        const topics = topicsSnap.docs.map(doc => ({ type: 'topic', id: doc.id, data: doc.data() }));

        const combined = [...articles, ...topics]
            .sort((a, b) => b.data.dataCriacao.toDate() - a.data.dataCriacao.toDate())
            .slice(0, 6);

        if (combined.length === 0) {
            grid.innerHTML = '<p>Nenhum conteúdo disponível no momento.</p>';
            return;
        }

        combined.forEach(item => {
            let card;
            if (item.type === 'article') {
                card = createArticleCard(item.id, item.data);
            } else {
                card = createTopicCard(item.id, item.data);
            }
            grid.appendChild(card);
        });

    } catch (error) {
        console.error('Error loading content grid:', error);
        grid.innerHTML = '<p>Erro ao carregar conteúdo.</p>';
    }
}

function createArticleCard(id, data) {
    const card = document.createElement('div');
    card.className = 'content-card article-card';
    card.onclick = () => window.location.href = `artigo.html?id=${id}`;

    card.innerHTML = `
        <span class="card-type article">Artigo</span>
        ${data.imagemCapaUrl ? `<img src="${data.imagemCapaUrl}" alt="${data.titulo}" class="card-image">` : '<div class="card-image-placeholder"></div>'}
        <div class="card-content">
            <h3 class="card-title">${data.titulo}</h3>
            <div class="card-meta">
                ${data.autorNome || 'Autor'} • ${formatDate(data.dataCriacao)}
            </div>
        </div>
    `;
    return card;
}

function createTopicCard(id, data) {
    const card = document.createElement('div');
    card.className = 'content-card topic-card';
    card.onclick = () => window.location.href = `topico.html?id=${id}`;

    card.innerHTML = `
        <span class="card-type topic">Fórum</span>
        <div class="card-content">
            <h3 class="card-title">${data.titulo}</h3>
            <div class="card-meta">
                ${data.autorNome || 'Usuário'} • ${data.contagemRespostas || 0} respostas
            </div>
        </div>
    `;
    return card;
}

function createDiscussionItem(id, data) {
    const item = document.createElement('div');
    item.className = 'discussion-item-widget';
    item.onclick = () => window.location.href = `topico.html?id=${id}`;

    item.innerHTML = `
        <div class="discussion-title">${data.titulo}</div>
        <div class="discussion-meta">
            ${data.autorNome || 'Usuário'} • ${formatDate(data.dataCriacao)}
        </div>
    `;
    return item;
}

loadFeaturedArticle();
loadLectionary();
loadHotDiscussion();
loadLatestContentGrid();