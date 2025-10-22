import { auth, db, storage } from '../../core/firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
    doc, 
    getDoc, 
    updateDoc, 
    collection,
    query,
    where,
    orderBy,
    getDocs
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { 
    ref, 
    uploadBytes, 
    getDownloadURL 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';
import { showToast, formatDate } from '../../core/ui.js';

let currentUser = null;

function renderProfileData(user, userData) {
    document.getElementById('profile-avatar-img').src = userData.fotoPerfilUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.nomeExibicao)}&background=1a1a1a&color=fff&size=150`;
    document.getElementById('profile-display-name').textContent = userData.nomeExibicao || 'Usuário';
    document.getElementById('profile-email').textContent = user.email;
    document.getElementById('profile-bio').textContent = userData.biografia || 'Nenhuma biografia informada.';
    
    document.getElementById('edit-name').value = userData.nomeExibicao || '';
    document.getElementById('edit-bio').value = userData.biografia || '';
}

function toggleEditMode(editing) {
    document.getElementById('profile-view-mode').style.display = editing ? 'none' : 'block';
    document.getElementById('profile-edit-mode').style.display = editing ? 'block' : 'none';
}

async function loadUserActivity(userId, type) {
    const container = document.getElementById(`activity-${type}`);
    container.innerHTML = '<div class="loading-spinner"></div>';

    try {
        const collectionName = type === 'topics' ? 'forumTopicos' : 'forumRespostas';
        const q = query(
            collection(db, collectionName),
            where('autorId', '==', userId),
            orderBy('dataCriacao', 'desc')
        );

        const snapshot = await getDocs(q);
        container.innerHTML = '';

        if (snapshot.empty) {
            container.innerHTML = `<p>Nenhuma atividade encontrada.</p>`;
            return;
        }

        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            const item = document.createElement('div');
            item.className = 'activity-item';
            
            if (type === 'topics') {
                item.innerHTML = `
                    <div class="activity-item-title">${data.titulo}</div>
                    <div class="activity-item-meta">Criado em ${formatDate(data.dataCriacao)}</div>
                `;
                item.onclick = () => window.location.href = `topico.html?id=${docSnap.id}`;
            } else {
                 item.innerHTML = `
                    <div class="activity-item-title">"<em>${data.conteudo.substring(0, 100)}...</em>"</div>
                    <div class="activity-item-meta">Respondido em ${formatDate(data.dataCriacao)}</div>
                `;
                item.onclick = () => window.location.href = `topico.html?id=${data.topicoId}`;
            }
            container.appendChild(item);
        });

    } catch (error) {
        console.error(`Error loading user ${type}:`, error);
        container.innerHTML = `<p>Erro ao carregar atividades.</p>`;
    }
}

onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        const loadingEl = document.getElementById('profile-loading');
        const contentEl = document.getElementById('profile-content');
        
        try {
            const userDocRef = doc(db, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);
            
            if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                renderProfileData(user, userData);
                loadingEl.style.display = 'none';
                contentEl.style.display = 'grid';
                loadUserActivity(user.uid, 'topics'); // Load initial tab
            } else {
                // This case should ideally not happen for a logged-in user
                loadingEl.innerHTML = '<p>Usuário não encontrado.</p>';
            }
        } catch(error) {
            console.error("Error fetching user data:", error);
            loadingEl.innerHTML = '<p>Erro ao carregar perfil.</p>';
        }
    } else {
        window.location.href = 'index.html';
    }
});

// Edit mode toggle
document.getElementById('edit-profile-btn')?.addEventListener('click', () => toggleEditMode(true));
document.getElementById('cancel-edit-btn')?.addEventListener('click', () => toggleEditMode(false));

// Save profile changes
document.getElementById('profile-edit-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    const newName = document.getElementById('edit-name').value;
    const newBio = document.getElementById('edit-bio').value;

    try {
        const userDocRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userDocRef, {
            nomeExibicao: newName,
            biografia: newBio
        });

        // Re-render profile with new data
        const userDocSnap = await getDoc(userDocRef);
        renderProfileData(currentUser, userDocSnap.data());
        
        showToast('Perfil atualizado com sucesso!');
        toggleEditMode(false);
    } catch (error) {
        console.error('Error updating profile:', error);
        showToast('Erro ao atualizar perfil.', 'error');
    } finally {
        submitBtn.disabled = false;
    }
});

// Avatar Upload
document.getElementById('avatar-upload-input')?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file || !currentUser) return;
    
    showToast('Enviando imagem...');

    try {
        const storageRef = ref(storage, `profile_pictures/${currentUser.uid}/${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);

        const userDocRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userDocRef, {
            fotoPerfilUrl: downloadURL
        });
        
        document.getElementById('profile-avatar-img').src = downloadURL;
        showToast('Foto de perfil atualizada!', 'success');
    } catch (error) {
        console.error('Error uploading avatar:', error);
        showToast('Erro ao enviar imagem.', 'error');
    }
});

// Activity Tabs
document.querySelectorAll('.activity-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        const currentActiveTab = document.querySelector('.activity-tab.active');
        const currentActivePane = document.querySelector('.activity-pane.active');
        
        currentActiveTab.classList.remove('active');
        currentActivePane.classList.remove('active');
        
        tab.classList.add('active');
        const tabName = tab.dataset.tab;
        document.getElementById(`activity-${tabName}`).classList.add('active');
        
        // Load content if it's not already loaded
        if (!document.getElementById(`activity-${tabName}`).innerHTML.includes('activity-item')) {
            loadUserActivity(currentUser.uid, tabName);
        }
    });
});