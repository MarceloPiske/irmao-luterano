// features/admin/modules/dashboard.js
import { collection, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { db } from '../../../core/firebase-config.js';

/**
 * Função principal do módulo Dashboard.
 * @param {HTMLElement} container - O elemento <main> onde o conteúdo deve ser renderizado.
 */
export async function load(container) {
    container.innerHTML = `
        <div class="page-header"><h1>Dashboard</h1></div>
        <div class="dashboard-grid">
            <div class="stat-card"><div class="stat-value" id="stat-users">...</div><div class="stat-label">Usuários Totais</div></div>
            <div class="stat-card"><div class="stat-value" id="stat-posts">...</div><div class="stat-label">Artigos Publicados</div></div>
            <div class="stat-card"><div class="stat-value" id="stat-materiais">...</div><div class="stat-label">Itens na Biblioteca</div></div>
            <div class="stat-card"><div class="stat-value" id="stat-topics">...</div><div class="stat-label">Tópicos no Fórum</div></div>
        </div>
    `;

    // Busca as contagens
    try {
        const usersSnap = await getCountFromServer(collection(db, 'users'));
        document.getElementById('stat-users').textContent = usersSnap.data().count;
        
        const postsSnap = await getCountFromServer(collection(db, 'posts'));
        document.getElementById('stat-posts').textContent = postsSnap.data().count;

        const materiaisSnap = await getCountFromServer(collection(db, 'materiais'));
        document.getElementById('stat-materiais').textContent = materiaisSnap.data().count;
        
        const topicsSnap = await getCountFromServer(collection(db, 'forumTopicos'));
        document.getElementById('stat-topics').textContent = topicsSnap.data().count;
    } catch (e) {
        console.error("Erro ao carregar estatísticas:", e);
        container.innerHTML = 'Erro ao carregar estatísticas.';
    }
}