// features/admin/modules/forum.js
import { db, auth } from '../../../core/firebase-config.js';
import { 
    collection, query, orderBy, getDocs, doc, 
    addDoc, updateDoc, deleteDoc, serverTimestamp, getDoc, limit
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { showToast, formatDate } from '../../../core/ui.js';

let currentEditId = null;
let allCategories = []; // Cache para categorias

/**
 * Função principal do módulo Fórum.
 * @param {HTMLElement} container - O elemento <main> onde o conteúdo deve ser renderizado.
 */
export async function load(container) {
    container.innerHTML = `
        <div class="page-header"><h1>Gerenciar Fórum</h1></div>
        <div class="admin-tabs">
            <button class="admin-tab-button active" data-tab="categories">Categorias</button>
            <button class="admin-tab-button" data-tab="topics">Moderar Tópicos</button>
            <button class="admin-tab-button" data-tab="replies">Moderar Respostas</button>
        </div>
        <div id="forum-tab-content">
            <div class="loading-spinner"></div>
        </div>
    `;

    // Cache das categorias para usar nos formulários
    await fetchCategories();

    // Adiciona listeners para as abas
    container.querySelectorAll('.admin-tab-button').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('.admin-tab-button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            loadTab(btn.dataset.tab);
        });
    });

    // Carrega a primeira aba
    loadTab('categories');
}

// ===================================
// FUNÇÕES DE ABA
// ===================================

async function loadTab(tab) {
    const container = document.getElementById('forum-tab-content');
    container.innerHTML = '<div class="loading-spinner"></div>';
    currentEditId = null; // Reseta o ID de edição ao trocar de aba

    switch (tab) {
        case 'categories':
            await loadCategoriesTab(container);
            break;
        case 'topics':
            await loadTopicsTab(container);
            break;
        case 'replies':
            await loadRepliesTab(container);
            break;
    }
}

async function fetchCategories() {
    allCategories = [];
    const q = query(collection(db, 'forumCategorias'), orderBy('order', 'asc'));
    const snapshot = await getDocs(q);
    snapshot.forEach(doc => allCategories.push({ id: doc.id, ...doc.data() }));
}

// ===================================
// ABA 1: GERENCIAR CATEGORIAS
// ===================================

async function loadCategoriesTab(container) {
    // Re-fetch para garantir dados atualizados
    await fetchCategories(); 

    // HTML para a lista de categorias
    let tableHtml = '<h3>Categorias Atuais</h3><table class="admin-table"><thead><tr><th>Ordem</th><th>Nome</th><th>Pai</th><th>Ações</th></tr></thead><tbody>';
    allCategories.forEach(cat => {
        const parent = allCategories.find(p => p.id === cat.parentCategory);
        tableHtml += `
            <tr>
                <td>${cat.order}</td>
                <td>${cat.nome}</td>
                <td>${parent ? parent.nome : 'N/A'}</td>
                <td class="actions">
                    <button class="btn-secondary btn-edit-cat" data-id="${cat.id}">Editar</button>
                    <button class="btn-danger btn-delete-cat" data-id="${cat.id}">Excluir</button>
                </td>
            </tr>
        `;
    });
    tableHtml += '</tbody></table>';

    // HTML para o formulário (Criar/Editar)
    let formHtml = `
        <form id="category-form" class="admin-form" style="margin-top: 2rem;">
            <h4 id="form-cat-title">Nova Categoria</h4>
            <div class="form-row">
                <div class="form-group">
                    <label>Nome</label>
                    <input type="text" id="form-cat-nome" required>
                </div>
                <div class="form-group">
                    <label>Ordem</label>
                    <input type="number" id="form-cat-order" value="0">
                </div>
            </div>
            <div class="form-group">
                <label>Descrição</label>
                <input type="text" id="form-cat-desc">
            </div>
            <div class="form-group">
                <label>Categoria Pai (para subcategorias)</label>
                <select id="form-cat-parent">
                    <option value="">Nenhuma (Categoria Principal)</option>
                    ${allCategories.map(cat => `<option value="${cat.id}">${cat.nome}</option>`).join('')}
                </select>
            </div>
            <div class="form-actions">
                <button type="submit" class="btn-primary">Salvar Categoria</button>
                <button type="button" id="btn-cancelar-cat" class="btn-secondary" style="display:none;">Cancelar Edição</button>
            </div>
        </form>
    `;

    container.innerHTML = tableHtml + formHtml;

    // Listeners
    document.getElementById('category-form').addEventListener('submit', saveCategory);
    document.getElementById('btn-cancelar-cat').addEventListener('click', resetCategoryForm);
    container.querySelectorAll('.btn-edit-cat').forEach(btn => btn.addEventListener('click', (e) => editCategory(e.target.dataset.id)));
    container.querySelectorAll('.btn-delete-cat').forEach(btn => btn.addEventListener('click', (e) => deleteCategory(e.target.dataset.id)));
}

function editCategory(id) {
    currentEditId = id;
    const cat = allCategories.find(c => c.id === id);
    if (!cat) return;

    document.getElementById('form-cat-title').textContent = 'Editar Categoria';
    document.getElementById('form-cat-nome').value = cat.nome;
    document.getElementById('form-cat-desc').value = cat.descricao || '';
    document.getElementById('form-cat-order').value = cat.order || 0;
    document.getElementById('form-cat-parent').value = cat.parentCategory || '';
    document.getElementById('btn-cancelar-cat').style.display = 'inline-block';
}

function resetCategoryForm() {
    currentEditId = null;
    document.getElementById('form-cat-title').textContent = 'Nova Categoria';
    document.getElementById('category-form').reset();
    document.getElementById('btn-cancelar-cat').style.display = 'none';
}

async function saveCategory(e) {
    e.preventDefault();
    const data = {
        nome: document.getElementById('form-cat-nome').value,
        descricao: document.getElementById('form-cat-desc').value,
        order: parseInt(document.getElementById('form-cat-order').value) || 0,
        parentCategory: document.getElementById('form-cat-parent').value || null
    };

    try {
        if (currentEditId) {
            await updateDoc(doc(db, 'forumCategorias', currentEditId), data);
            showToast('Categoria atualizada!', 'success');
        } else {
            await addDoc(collection(db, 'forumCategorias'), data);
            showToast('Categoria criada!', 'success');
        }
        resetCategoryForm();
        loadTab('categories'); // Recarrega a aba
    } catch (err) {
        showToast('Erro ao salvar.', 'error');
        console.error(err);
    }
}

async function deleteCategory(id) {
    if (!confirm('Excluir esta categoria? Tópicos dentro dela NÃO serão excluídos, mas ficarão órfãos. Você deve movê-los primeiro.')) return;
    try {
        await deleteDoc(doc(db, 'forumCategorias', id));
        showToast('Categoria excluída.', 'success');
        loadTab('categories');
    } catch (err) {
        showToast('Erro ao excluir.', 'error');
    }
}

// ===================================
// ABA 2: MODERAR TÓPICOS
// ===================================

async function loadTopicsTab(container) {
    container.innerHTML = `
        <h3>Todos os Tópicos</h3>
        <p>Ferramentas para organizar e moderar tópicos.</p>
        <table class="admin-table">
            <thead><tr><th>Tópico</th><th>Autor</th><th>Categoria</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody id="table-body"><div class="loading-spinner"></div></tbody>
        </table>
    `;

    try {
        const q = query(collection(db, 'forumTopicos'), orderBy('ultimaAtividade', 'desc'), limit(50)); // Paginado (ex: 50)
        const snapshot = await getDocs(q);
        const tbody = document.getElementById('table-body');
        tbody.innerHTML = '';

        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            const category = allCategories.find(c => c.id === data.categoriaId);
            const status = `
                ${data.isPinned ? '<span class="badge-pin">Fixo</span>' : ''}
                ${data.isLocked ? '<span class="badge-lock">Trancado</span>' : ''}
            `;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><a href="topico.html?id=${docSnap.id}" target="_blank">${data.titulo}</a></td>
                <td>${data.autorNome || 'N/A'}</td>
                <td>
                    <select id="move-cat-${docSnap.id}">
                        ${allCategories.map(cat => `<option value="${cat.id}" ${cat.id === data.categoriaId ? 'selected' : ''}>${cat.nome}</option>`).join('')}
                    </select>
                </td>
                <td>${status || 'Aberto'}</td>
                <td class="actions">
                    <button class="btn-secondary btn-move" data-id="${docSnap.id}">Mover</button>
                    <button class="btn-secondary btn-toggle-lock" data-id="${docSnap.id}">${data.isLocked ? 'Destrancar' : 'Trancar'}</button>
                    <button class="btn-secondary btn-toggle-pin" data-id="${docSnap.id}">${data.isPinned ? 'Desafixar' : 'Fixar'}</button>
                    <button class="btn-danger btn-delete-topic" data-id="${docSnap.id}">Excluir</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Listeners
        tbody.querySelectorAll('.btn-move').forEach(btn => btn.addEventListener('click', (e) => moveTopic(e.target.dataset.id)));
        tbody.querySelectorAll('.btn-toggle-lock').forEach(btn => btn.addEventListener('click', (e) => toggleTopic(e.target.dataset.id, 'isLocked')));
        tbody.querySelectorAll('.btn-toggle-pin').forEach(btn => btn.addEventListener('click', (e) => toggleTopic(e.target.dataset.id, 'isPinned')));
        tbody.querySelectorAll('.btn-delete-topic').forEach(btn => btn.addEventListener('click', (e) => deleteTopic(e.target.dataset.id)));

    } catch (err) {
        showToast('Erro ao carregar tópicos.', 'error');
        console.error(err);
    }
}

async function moveTopic(id) {
    const newCatId = document.getElementById(`move-cat-${id}`).value;
    try {
        await updateDoc(doc(db, 'forumTopicos', id), { categoriaId: newCatId });
        showToast('Tópico movido!', 'success');
    } catch (err) { showToast('Erro ao mover.', 'error'); }
}

async function toggleTopic(id, field) {
    try {
        const docRef = doc(db, 'forumTopicos', id);
        const docSnap = await getDoc(docRef);
        const currentValue = docSnap.data()[field] || false;
        await updateDoc(docRef, { [field]: !currentValue });
        showToast('Tópico atualizado!', 'success');
        loadTab('topics'); // Recarrega a aba
    } catch (err) { showToast('Erro ao atualizar.', 'error'); }
}

async function deleteTopic(id) {
    if (!confirm('Excluir este tópico? (Isso NÃO excluirá as respostas).')) return;
    try {
        await deleteDoc(doc(db, 'forumTopicos', id));
        showToast('Tópico excluído.', 'success');
        loadTab('topics');
    } catch (err) { showToast('Erro ao excluir.', 'error'); }
}


// ===================================
// ABA 3: MODERAR RESPOSTAS
// ===================================

async function loadRepliesTab(container) {
    container.innerHTML = `
        <h3>Últimas Respostas</h3>
        <p>Ferramentas para moderar spam ou conteúdo impróprio.</p>
        <table class="admin-table">
            <thead><tr><th>Resposta (trecho)</th><th>Autor</th><th>Tópico</th><th>Ações</th></tr></thead>
            <tbody id="table-body"><div class="loading-spinner"></div></tbody>
        </table>
    `;
    
    try {
        const q = query(collection(db, 'forumRespostas'), orderBy('dataCriacao', 'desc'), limit(50));
        const snapshot = await getDocs(q);
        const tbody = document.getElementById('table-body');
        tbody.innerHTML = '';

        // Otimização: Buscar todos os tópicos de uma vez (ou cachear)
        const topicSnap = await getDocs(collection(db, 'forumTopicos'));
        const topics = topicSnap.docs.reduce((acc, doc) => {
            acc[doc.id] = doc.data().titulo;
            return acc;
        }, {});

        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${data.conteudo.substring(0, 50)}...</td>
                <td>${data.autorNome || 'N/A'}</td>
                <td><a href="topico.html?id=${data.topicoId}" target="_blank">${topics[data.topicoId] || 'Tópico não encontrado'}</a></td>
                <td class="actions">
                    <button class="btn-danger btn-delete-reply" data-id="${docSnap.id}">Excluir</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
        
        tbody.querySelectorAll('.btn-delete-reply').forEach(btn => btn.addEventListener('click', async (e) => {
             if (!confirm('Excluir esta resposta?')) return;
             try {
                await deleteDoc(doc(db, 'forumRespostas', e.target.dataset.id));
                showToast('Resposta excluída.', 'success');
                loadTab('replies');
             } catch (err) { showToast('Erro ao excluir.', 'error'); }
        }));
    } catch (err) {
        showToast('Erro ao carregar respostas.', 'error');
        console.error(err);
    }
}