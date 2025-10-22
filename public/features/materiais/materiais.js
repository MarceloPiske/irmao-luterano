import { db, auth } from '../../core/firebase-config.js';
import { 
    collection, 
    query, 
    where, 
    getDocs,
    doc,
    setDoc,
    getDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { createMaterialCard } from '../../components/material-card.js';
import { showSpinner, showToast, openAuthModal } from '../../core/ui.js';

let currentTypeFilter = 'todos';
let currentCategoryFilter = '';
let currentMaterialId = null;

const typeLabels = {
    'livro': 'LIVRO',
    'artigo': 'ARTIGO',
    'video': 'VÍDEO',
    'curso': 'CURSO',
    'app': 'APP',
    'site': 'SITE'
};

function createSkeletonCard() {
    const skeleton = document.createElement('div');
    skeleton.className = 'material-card-skeleton';
    skeleton.innerHTML = `
        <div class="skeleton-image"></div>
        <div class="skeleton-content">
            <div class="skeleton-line title"></div>
            <div class="skeleton-line short"></div>
            <div class="skeleton-line"></div>
            <div class="skeleton-line"></div>
        </div>
    `;
    return skeleton;
}

function showSkeletons(container) {
    container.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        container.appendChild(createSkeletonCard());
    }
}

function renderStars(container, rating) {
    container.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
        const star = document.createElement('span');
        star.className = 'star';
        if (i <= rating) {
            star.innerHTML = '★';
        } else if (i - 0.5 <= rating) {
            star.innerHTML = '✫';
        } else {
            star.innerHTML = '☆';
        }
        container.appendChild(star);
    }
}

async function openMaterialModal(data, materialId) {
    currentMaterialId = materialId;
    const modal = document.getElementById('material-modal');
    const typeLabel = typeLabels[data.tipo] || 'MATERIAL';
    const typeIcons = {
        'livro': 'menu_book',
        'artigo': 'description',
        'video': 'play_circle',
        'curso': 'school',
        'app': 'phone_android',
        'site': 'language'
    };
    const typeIcon = typeIcons[data.tipo] || 'description';

    document.getElementById('modal-type-badge').innerHTML = `<span class="material-icons">${typeIcon}</span>${typeLabel}`;
    document.getElementById('modal-title').textContent = data.titulo;
    document.getElementById('modal-author').textContent = data.autor || '';
    document.getElementById('modal-para-quem').textContent = data.paraQuem || 'Informação não disponível';
    document.getElementById('modal-contribuicao').textContent = data.principalContribuicao || 'Informação não disponível';
    document.getElementById('modal-dificuldade').textContent = data.nivelDificuldade || 'Não especificado';

    const modalImage = document.getElementById('modal-image');
    if (data.imagemCapaUrl) {
        modalImage.src = data.imagemCapaUrl;
        modalImage.alt = data.titulo;
        modalImage.style.display = 'block';
    } else {
        modalImage.style.display = 'none';
    }

    // Renderizar Links de Acesso
    const linksContainer = document.getElementById('modal-links-container');
    linksContainer.innerHTML = '';
    if (data.links && data.links.length > 0) {
        data.links.forEach(link => {
            const a = document.createElement('a');
            a.href = link.url;
            a.target = '_blank';
            a.className = 'btn-link-material';
            a.innerHTML = `<span class="material-icons">open_in_new</span>${link.plataforma}`;
            linksContainer.appendChild(a);
        });
    } else if (data.linkExterno) {
        // Fallback para materiais antigos
        const a = document.createElement('a');
        a.href = data.linkExterno;
        a.target = '_blank';
        a.className = 'btn-link-material';
        a.innerHTML = '<span class="material-icons">open_in_new</span>Acessar Material';
        linksContainer.appendChild(a);
    } else {
        linksContainer.innerHTML = '<p>Nenhum link de acesso cadastrado.</p>';
    }

    // Renderizar Avaliação Média
    const avgRating = data.avgRating || 0;
    const ratingCount = data.ratingCount || 0;
    document.getElementById('modal-avg-rating').textContent = avgRating.toFixed(1);
    document.getElementById('modal-rating-count').textContent = `(${ratingCount} ${ratingCount === 1 ? 'avaliação' : 'avaliações'})`;
    renderStars(document.getElementById('modal-avg-stars'), avgRating);

    // Verificar estado de login e voto do usuário
    checkUserRating();

    modal.classList.add('active');
}

function checkUserRating() {
    const userRatingSection = document.getElementById('user-rating-section');
    const userRatingPrompt = document.getElementById('user-rating-prompt');
    const starInputs = document.querySelectorAll('.stars-input input[type="radio"]');
    
    starInputs.forEach(input => {
        input.checked = false;
        input.disabled = false;
    });

    onAuthStateChanged(auth, async (user) => {
        if (user) {
            userRatingSection.style.display = 'block';
            userRatingPrompt.style.display = 'none';

            if (currentMaterialId) {
                const ratingDocRef = doc(db, 'materiais', currentMaterialId, 'avaliacoes', user.uid);
                const docSnap = await getDoc(ratingDocRef);

                if (docSnap.exists()) {
                    const userRating = docSnap.data().nota;
                    const starInput = document.getElementById(`star${userRating}`);
                    if (starInput) starInput.checked = true;
                }
            }
        } else {
            userRatingSection.style.display = 'block';
            userRatingPrompt.style.display = 'block';
            starInputs.forEach(input => input.disabled = true);
        }
    });
}

async function handleRatingSubmit(e) {
    if (!currentMaterialId || !auth.currentUser) {
        showToast('Você precisa estar logado para avaliar.', 'error');
        return;
    }

    const nota = parseInt(e.target.value);
    const userId = auth.currentUser.uid;
    const ratingDocRef = doc(db, 'materiais', currentMaterialId, 'avaliacoes', userId);

    try {
        await setDoc(ratingDocRef, {
            nota: nota,
            dataAvaliacao: new Date()
        });
        showToast('Obrigado pela sua avaliação!', 'success');
        
        // Recalcular a média (solução simplificada - idealmente usar Cloud Function)
        await recalculateAverage(currentMaterialId);
    } catch (error) {
        console.error("Erro ao salvar avaliação: ", error);
        showToast('Erro ao salvar sua avaliação. Tente novamente.', 'error');
    }
}

async function recalculateAverage(materialId) {
    try {
        const avaliacoesRef = collection(db, 'materiais', materialId, 'avaliacoes');
        const avaliacoesSnap = await getDocs(avaliacoesRef);
        
        if (avaliacoesSnap.empty) return;
        
        let totalNotas = 0;
        let count = 0;
        
        avaliacoesSnap.forEach(doc => {
            totalNotas += doc.data().nota;
            count++;
        });
        
        const avgRating = totalNotas / count;
        
        const materialRef = doc(db, 'materiais', materialId);
        await setDoc(materialRef, {
            avgRating: avgRating,
            ratingCount: count
        }, { merge: true });
        
        // Atualizar UI
        document.getElementById('modal-avg-rating').textContent = avgRating.toFixed(1);
        document.getElementById('modal-rating-count').textContent = `(${count} ${count === 1 ? 'avaliação' : 'avaliações'})`;
        renderStars(document.getElementById('modal-avg-stars'), avgRating);
        
    } catch (error) {
        console.error("Erro ao recalcular média:", error);
    }
}

async function loadMaterials() {
    const grid = document.getElementById('materials-grid');
    showSkeletons(grid);

    try {
        let q = collection(db, 'materiais');

        if (currentTypeFilter !== 'todos') {
            q = query(q, where('tipo', '==', currentTypeFilter));
        }

        if (currentCategoryFilter) {
            q = query(q, where('categorias', 'array-contains', currentCategoryFilter));
        }

        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            grid.innerHTML = '<p class="no-materials">Nenhum material encontrado com os filtros selecionados.</p>';
            return;
        }

        grid.innerHTML = '';

        querySnapshot.forEach(docSnapshot => {
            const data = docSnapshot.data();
            const card = createMaterialCard(docSnapshot.id, data, (data) => openMaterialModal(data, docSnapshot.id));
            grid.appendChild(card);
        });

    } catch (error) {
        console.error('Error loading materials:', error);
        grid.innerHTML = '<p>Erro ao carregar materiais.</p>';
    }
}

document.querySelectorAll('.filter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTypeFilter = btn.dataset.type;
        loadMaterials();
    });
});

document.getElementById('category-select')?.addEventListener('change', (e) => {
    currentCategoryFilter = e.target.value;
    loadMaterials();
});

document.querySelectorAll('#material-modal .modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById('material-modal').classList.remove('active');
    });
});

document.getElementById('material-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'material-modal') {
        document.getElementById('material-modal').classList.remove('active');
    }
});

// Adiciona o Event Listener para os botões de estrela
document.querySelectorAll('.stars-input input[type="radio"]').forEach(radio => {
    radio.addEventListener('change', handleRatingSubmit);
});

// Adiciona listener para o botão de login no prompt
document.querySelector('#user-rating-prompt button[data-auth="login"]')?.addEventListener('click', () => {
    openAuthModal('login');
});

loadMaterials();