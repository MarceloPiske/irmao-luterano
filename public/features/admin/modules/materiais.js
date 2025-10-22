import { auth, db } from '../../../core/firebase-config.js';
import {
    collection, query, orderBy, getDocs, doc, getDoc,
    addDoc, updateDoc, deleteDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { showToast, formatDate } from '../../../core/ui.js';

let currentEditId = null;
const collectionName = 'materiais';

export async function load(container) {
    await showList(container);
}

async function showList(container) {
    container.innerHTML = `
        <div class="page-header">
            <h1>Materiais da Biblioteca</h1>
            <button id="btn-novo" class="btn-primary">
                <span class="material-icons">add</span>
                Criar Novo
            </button>
        </div>
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Título</th>
                    <th>Tipo</th>
                    <th>Data</th>
                    <th>Ações</th>
                </tr>
            </thead>
            <tbody id="table-body">
                <tr><td colspan="4"><div class="loading-spinner"></div></td></tr>
            </tbody>
        </table>
    `;

    document.getElementById('btn-novo').addEventListener('click', () => showForm(container));

    const tbody = document.getElementById('table-body');
    try {
        const q = query(collection(db, collectionName), orderBy('dataCriacao', 'desc'));
        const querySnapshot = await getDocs(q);
        tbody.innerHTML = '';

        if (querySnapshot.empty) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 2rem;">Nenhum item encontrado</td></tr>';
            return;
        }

        querySnapshot.forEach(docSnap => {
            const data = docSnap.data();
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${data.titulo || 'Sem título'}</td>
                <td><span class="badge">${data.tipo || 'N/A'}</span></td>
                <td>${formatDate(data.dataCriacao)}</td>
                <td class="actions">
                    <button class="btn-secondary btn-edit" data-id="${docSnap.id}"><span class="material-icons">edit</span></button>
                    <button class="btn-danger btn-delete" data-id="${docSnap.id}"><span class="material-icons">delete</span></button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        tbody.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => showForm(container, e.currentTarget.dataset.id));
        });
        tbody.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => deleteItem(e.currentTarget.dataset.id, container));
        });
    } catch (e) {
        console.error(e);
        showToast('Erro ao carregar dados', 'error');
        tbody.innerHTML = '<tr><td colspan="4">Erro ao carregar dados.</td></tr>';
    }
}

async function showForm(container, id = null) {
    currentEditId = id;
    let data = {};
    if (id) {
        try {
            const docSnap = await getDoc(doc(db, collectionName, id));
            if (docSnap.exists()) data = docSnap.data();
        } catch (error) {
            showToast('Erro ao carregar dados do material.', 'error');
            return;
        }
    }
    
    const tipos = ['Livro', 'Artigo', 'App', 'Site', 'Vídeo', 'Música'];
    const niveis = ['Iniciante', 'Intermediário', 'Avançado'];

    container.innerHTML = `
        <div class="page-header"><h1>${id ? 'Editar' : 'Novo'} Material</h1></div>
        <form id="admin-form" class="admin-form">
            <div class="form-group">
                <label>Título</label>
                <input type="text" id="form-titulo" value="${data.titulo || ''}" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Tipo de Material</label>
                    <select id="form-tipo" required>
                        ${tipos.map(t => `<option value="${t.toLowerCase()}" ${data.tipo === t.toLowerCase() ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Nível de Dificuldade</label>
                    <select id="form-nivel">
                         ${niveis.map(n => `<option value="${n.toLowerCase()}" ${data.nivel === n.toLowerCase() ? 'selected' : ''}>${n}</option>`).join('')}
                    </select>
                </div>
            </div>
             <div class="form-row">
                <div class="form-group">
                    <label>Autor / Criador</label>
                    <input type="text" id="form-autor" value="${data.autor || ''}">
                </div>
                <div class="form-group">
                    <label>Link Externo (URL)</label>
                    <input type="url" id="form-linkExterno" value="${data.linkExterno || ''}" placeholder="https://..." required>
                </div>
            </div>
             <div class="form-group">
                <label>URL da Imagem de Capa</label>
                <input type="url" id="form-imagemCapaUrl" value="${data.imagemCapaUrl || ''}" placeholder="https://...">
            </div>
            <div class="form-group">
                <label>Descrição Completa</label>
                <textarea id="form-descricao" rows="6">${data.descricao || ''}</textarea>
            </div>
            <div class="form-group">
                <label>Observações (visível publicamente)</label>
                <textarea id="form-observacoes" rows="3">${data.observacoes || ''}</textarea>
            </div>
            <div class="form-actions">
                <button type="submit" class="btn-primary"><span class="material-icons">save</span>Salvar</button>
                <button type="button" id="btn-cancelar" class="btn-secondary"><span class="material-icons">cancel</span>Cancelar</button>
            </div>
        </form>
    `;
    
    if (window.tinymce) {
        tinymce.init({
            selector: '#form-descricao',
            height: 400,
            menubar: false,
            plugins: 'lists link image code',
            toolbar: 'undo redo | formatselect | bold italic | alignleft aligncenter alignright | bullist numlist | link image | code'
        });
    }

    document.getElementById('btn-cancelar').addEventListener('click', () => showList(container));
    document.getElementById('admin-form').addEventListener('submit', (e) => saveItem(e, container));
}

async function saveItem(e, container) {
    e.preventDefault();
    
    const descricao = window.tinymce && tinymce.get('form-descricao')
        ? tinymce.get('form-descricao').getContent()
        : document.getElementById('form-descricao').value;

    const data = {
        titulo: document.getElementById('form-titulo').value,
        autor: document.getElementById('form-autor').value,
        linkExterno: document.getElementById('form-linkExterno').value,
        imagemCapaUrl: document.getElementById('form-imagemCapaUrl').value,
        descricao: descricao,
        tipo: document.getElementById('form-tipo').value,
        nivel: document.getElementById('form-nivel').value,
        observacoes: document.getElementById('form-observacoes').value,
    };

    try {
        if (currentEditId) {
            await updateDoc(doc(db, collectionName, currentEditId), { ...data, dataAtualizacao: serverTimestamp() });
            showToast('Item atualizado!', 'success');
        } else {
            const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
            const autorNome = userDoc.exists() ? userDoc.data().nomeExibicao : 'Admin';
            await addDoc(collection(db, collectionName), {
                ...data,
                autorId: auth.currentUser.uid,
                autorNome: autorNome,
                dataCriacao: serverTimestamp(),
                avgRating: 0,
                ratingCount: 0
            });
            showToast('Item criado!', 'success');
        }
        await showList(container);
    } catch (error) {
        console.error(error);
        showToast('Erro ao salvar.', 'error');
    }
}

async function deleteItem(id, container) {
    if (!confirm('Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita.')) return;
    try {
        await deleteDoc(doc(db, collectionName, id));
        showToast('Item excluído com sucesso!', 'success');
        await showList(container);
    } catch (error) {
        console.error('Erro ao excluir:', error);
        showToast('Erro ao excluir. Verifique as regras de segurança.', 'error');
    }
}