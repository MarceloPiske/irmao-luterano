import { auth, db } from '../../../core/firebase-config.js';
import {
    collection, query, orderBy, getDocs, doc, updateDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { showToast } from '../../../core/ui.js';

export async function load(container) {
    container.innerHTML = `
        <div class="page-header"><h1>Gerenciar Usuários</h1></div>
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Nome</th>
                    <th>Email</th>
                    <th>Função</th>
                    <th>Ações</th>
                </tr>
            </thead>
            <tbody id="table-body">
                <tr><td colspan="4"><div class="loading-spinner"></div></td></tr>
            </tbody>
        </table>
    `;

    const tbody = document.getElementById('table-body');
    try {
        const q = query(collection(db, 'users'), orderBy('nomeExibicao', 'asc'));
        const querySnapshot = await getDocs(q);
        tbody.innerHTML = '';

        querySnapshot.forEach(docSnap => {
            const data = docSnap.data();
            const isCurrentUser = data.email === auth.currentUser.email;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${data.nomeExibicao}</td>
                <td>${data.email}</td>
                <td>
                    <select id="role-select-${docSnap.id}" ${isCurrentUser ? 'disabled' : ''}>
                        <option value="membro" ${data.funcao === 'membro' ? 'selected' : ''}>Membro</option>
                        <option value="moderador" ${data.funcao === 'moderador' ? 'selected' : ''}>Moderador</option>
                        <option value="admin" ${data.funcao === 'admin' ? 'selected' : ''}>Admin</option>
                    </select>
                </td>
                <td class="actions">
                    <button class="btn-primary btn-save-role" data-id="${docSnap.id}" ${isCurrentUser ? 'disabled' : ''}>
                        Salvar
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        tbody.querySelectorAll('.btn-save-role').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.dataset.id;
                const newRole = document.getElementById(`role-select-${id}`).value;
                try {
                    await updateDoc(doc(db, 'users', id), { funcao: newRole });
                    showToast('Função atualizada!', 'success');
                } catch (err) {
                    console.error(err);
                    showToast('Erro ao atualizar função.', 'error');
                }
            });
        });
    } catch (e) { 
        console.error(e);
        showToast('Erro ao carregar usuários', 'error');
        tbody.innerHTML = '<tr><td colspan="4">Erro ao carregar usuários.</td></tr>';
    }
}