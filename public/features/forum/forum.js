import { db, auth } from '../../core/firebase-config.js';
import { 
    collection, 
    getDocs,
    query,
    where,
    orderBy,
    limit,
    addDoc,
    doc,
    getDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { formatDate } from '../../core/ui.js';

let categories = [];

async function loadForumCategories() {
    const container = document.getElementById('forum-categories');
    
    try {
        const categoriesSnapshot = await getDocs(collection(db, 'forumCategorias'));
        
        if (categoriesSnapshot.empty) {
            container.innerHTML = '<p>Nenhuma categoria disponível no momento.</p>';
            return;
        }
        
        container.innerHTML = '';
        categories = [];
        
        for (const categoryDoc of categoriesSnapshot.docs) {
            const categoryData = categoryDoc.data();
            categories.push({ id: categoryDoc.id, ...categoryData });
            
            const categorySection = document.createElement('div');
            categorySection.className = 'forum-category';
            
            const categoryHeader = document.createElement('div');
            categoryHeader.className = 'category-header';
            categoryHeader.innerHTML = `
                <h2>${categoryData.nome}</h2>
                <p>${categoryData.descricao || ''}</p>
            `;
            categorySection.appendChild(categoryHeader);
            
            const topicsContainer = document.createElement('div');
            topicsContainer.className = 'category-topics';
            
            const q = query(
                collection(db, 'forumTopicos'),
                where('categoriaId', '==', categoryDoc.id),
                orderBy('dataCriacao', 'desc'),
                limit(5)
            );
            
            const topicsSnapshot = await getDocs(q);
            
            if (topicsSnapshot.empty) {
                topicsContainer.innerHTML = '<p class="no-topics">Nenhum tópico nesta categoria ainda.</p>';
            } else {
                topicsSnapshot.forEach(topicDoc => {
                    const topicData = topicDoc.data();
                    const topicItem = createTopicItem(topicDoc.id, topicData);
                    topicsContainer.appendChild(topicItem);
                });
            }
            
            categorySection.appendChild(topicsContainer);
            container.appendChild(categorySection);
        }
        
        populateCategorySelect();
    } catch (error) {
        console.error('Error loading forum:', error);
        container.innerHTML = '<p>Erro ao carregar fórum.</p>';
    }
}

function createTopicItem(id, data) {
    const item = document.createElement('div');
    item.className = 'topic-item';
    item.onclick = () => window.location.href = `topico.html?id=${id}`;
    
    item.innerHTML = `
        <div class="topic-info">
            <h3 class="topic-title">${data.titulo}</h3>
            <div class="topic-meta">
                ${data.autorNome || 'Usuário'} • ${formatDate(data.dataCriacao)}
            </div>
        </div>
        <div class="topic-stats">
            <span>${data.contagemRespostas || 0} respostas</span>
        </div>
    `;
    
    return item;
}

function populateCategorySelect() {
    const select = document.getElementById('topic-category');
    select.innerHTML = '<option value="">Selecione uma categoria</option>';
    
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.nome;
        select.appendChild(option);
    });
}

onAuthStateChanged(auth, (user) => {
    const newTopicBtn = document.getElementById('new-topic-btn');
    if (user) {
        newTopicBtn.style.display = 'block';
    } else {
        newTopicBtn.style.display = 'none';
    }
});

document.getElementById('new-topic-btn')?.addEventListener('click', () => {
    document.getElementById('new-topic-modal').classList.add('active');
});

document.querySelectorAll('#new-topic-modal .modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById('new-topic-modal').classList.remove('active');
    });
});

document.getElementById('new-topic-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const categoryId = document.getElementById('topic-category').value;
    const title = document.getElementById('topic-title').value;
    const content = document.getElementById('topic-content').value;
    const errorEl = document.getElementById('topic-error');
    
    if (!auth.currentUser) {
        errorEl.textContent = 'Você precisa estar logado para criar um tópico.';
        return;
    }
    
    try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        const userData = userDoc.exists() ? userDoc.data() : {};
        
        await addDoc(collection(db, 'forumTopicos'), {
            categoriaId: categoryId,
            titulo: title,
            conteudoInicial: content,
            autorId: auth.currentUser.uid,
            autorNome: userData.nomeExibicao || auth.currentUser.email.split('@')[0],
            autorFotoUrl: userData.fotoPerfilUrl || '',
            dataCriacao: new Date(),
            ultimaAtividade: new Date(),
            contagemRespostas: 0
        });
        
        document.getElementById('new-topic-modal').classList.remove('active');
        document.getElementById('new-topic-form').reset();
        loadForumCategories();
    } catch (error) {
        console.error('Error creating topic:', error);
        errorEl.textContent = 'Erro ao criar tópico. Tente novamente.';
    }
});

loadForumCategories();