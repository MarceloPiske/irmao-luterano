import { auth, db } from '../../../core/firebase-config.js';
import {
    collection, query, orderBy, getDocs, doc, getDoc,
    addDoc, updateDoc, deleteDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { showToast, formatDate } from '../../../core/ui.js';

let currentEditId = null;
const collectionName = 'posts';
const moduleName = 'artigos';

export async function load(container) {
    await showList(container);
}

async function showList(container) {
    container.innerHTML = `
        <div class="page-header">
            <h1>Artigos</h1>
            <button id="btn-novo" class="btn-primary">
                <span class="material-icons">add</span>
                Criar Novo
            </button>
        </div>
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Título</th>
                    <th>Data</th>
                    <th>Ações</th>
                </tr>
            </thead>
            <tbody id="table-body">
                <tr><td colspan="3"><div class="loading-spinner"></div></td></tr>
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
            tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; padding: 2rem;">Nenhum item encontrado</td></tr>';
            return;
        }

        querySnapshot.forEach(docSnap => {
            const data = docSnap.data();
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${data.titulo || 'Sem título'}</td>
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
        tbody.innerHTML = '<tr><td colspan="3">Erro ao carregar dados.</td></tr>';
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
            showToast('Erro ao carregar dados do artigo.', 'error');
            return;
        }
    }

    container.innerHTML = `
        <div class="page-header"><h1>${id ? 'Editar' : 'Novo'} Artigo</h1></div>
        <form id="admin-form" class="admin-form">
            <div class="form-group">
                <label>Título</label>
                <input type="text" id="form-titulo" value="${data.titulo || ''}" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Subtítulo (Resumo)</label>
                    <input type="text" id="form-subtitulo" value="${data.subtitulo || ''}">
                </div>
                <div class="form-group">
                    <label>URL da Imagem da Capa</label>
                    <input type="url" id="form-imagemCapaUrl" value="${data.imagemCapaUrl || ''}" placeholder="https://...">
                </div>
            </div>
            <div class="form-group">
                <label>Conteúdo</label>
                <textarea id="editor-conteudo">${data.conteudoHTML || ''}</textarea>
            </div>
            <div class="form-actions">
                <button type="submit" class="btn-primary"><span class="material-icons">save</span>Salvar</button>
                <button type="button" id="btn-cancelar" class="btn-secondary"><span class="material-icons">cancel</span>Cancelar</button>
            </div>
        </form>
    `;

    if (window.tinymce) {
        tinymce.init({
            selector: '#editor-conteudo',
            height: 500,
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
    const conteudo = window.tinymce && tinymce.get('editor-conteudo')
        ? tinymce.get('editor-conteudo').getContent()
        : document.getElementById('editor-conteudo').value;

    const data = {
        titulo: document.getElementById('form-titulo').value,
        subtitulo: document.getElementById('form-subtitulo').value,
        imagemCapaUrl: document.getElementById('form-imagemCapaUrl').value,
        conteudoHTML: conteudo,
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
                destaque: false,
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