import { auth, db } from '../../core/firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { doc, updateDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { showToast } from '../../core/ui.js';

let currentUser = null;

onAuthStateChanged(auth, (user) => {
    const loadingEl = document.getElementById('loading-auth');
    const contentEl = document.querySelector('.completion-container');

    if (user) {
        currentUser = user;
        loadingEl.style.display = 'none';
        contentEl.style.display = 'block';
    } else {
        // Not logged in, redirect to home
        window.location.href = '/index.html';
    }
});

const completionForm = document.getElementById('completion-form');
completionForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) {
        showToast('Erro: usuário não autenticado.', 'error');
        return;
    }

    const denomination = document.getElementById('denomination-select').value;
    const errorEl = document.getElementById('completion-error');
    const submitBtn = e.target.querySelector('button[type="submit"]');

    if (!denomination) {
        errorEl.textContent = 'Por favor, selecione uma denominação.';
        return;
    }
    
    errorEl.textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Salvando...';

    try {
        const userDocRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userDocRef, {
            denominacao: denomination
        });

        // Redirect to homepage after successful update
        window.location.href = '/index.html';

    } catch (error) {
        console.error('Error updating profile:', error);
        errorEl.textContent = 'Ocorreu um erro ao salvar. Tente novamente.';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Concluir Cadastro';
    }
});