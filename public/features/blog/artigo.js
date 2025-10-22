import { db, auth } from '../../core/firebase-config.js';
import { 
    doc, 
    getDoc, 
    collection, 
    query, 
    where, 
    orderBy, 
    addDoc,
    onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { createCommentElement } from '../../components/comment-item.js';
import { formatDate, showToast } from '../../core/ui.js';

const urlParams = new URLSearchParams(window.location.search);
const articleId = urlParams.get('id');

async function loadArticle() {
    const loading = document.getElementById('article-loading');
    const content = document.getElementById('article-content');
    
    if (!articleId) {
        loading.innerHTML = '<p>Artigo não encontrado.</p>';
        return;
    }
    
    try {
        const docRef = doc(db, 'posts', articleId);
        const docSnap = await getDoc(docRef);
        
        if (!docSnap.exists()) {
            loading.innerHTML = '<p>Artigo não encontrado.</p>';
            return;
        }
        
        const data = docSnap.data();
        
        document.getElementById('article-title').textContent = data.titulo;
        document.getElementById('article-author').textContent = data.autorNome || 'Autor';
        document.getElementById('article-date').textContent = formatDate(data.dataCriacao);
        document.getElementById('article-body').innerHTML = data.conteudoHTML || '';
        
        const wordCount = (data.conteudoHTML || '').split(/\\s+/).length;
        const wordsPerMinute = 200;
        const readingTime = Math.ceil(wordCount / wordsPerMinute);
        document.getElementById('reading-time').textContent = `Leitura de ${readingTime} min`;
        
        const imageEl = document.getElementById('article-image');
        if (data.imagemCapaUrl) {
            imageEl.src = data.imagemCapaUrl;
            imageEl.alt = data.titulo;
            imageEl.style.display = 'block';
        }
        
        loading.style.display = 'none';
        content.style.display = 'block';
        
        document.title = `${data.titulo} - Irmão Luterano`;
        
        loadComments();
    } catch (error) {
        console.error('Error loading article:', error);
        loading.innerHTML = '<p>Erro ao carregar artigo.</p>';
    }
}

function loadComments() {
    const commentsList = document.getElementById('comments-list');
    
    try {
        const q = query(
            collection(db, 'postComentarios'),
            where('postId', '==', articleId),
            orderBy('dataCriacao', 'asc')
        );
        
        onSnapshot(q, async (querySnapshot) => {
            if (querySnapshot.empty) {
                commentsList.innerHTML = '<p class="no-comments">Nenhum comentário ainda. Seja o primeiro a comentar!</p>';
                return;
            }
            
            commentsList.innerHTML = '';
            
            for (const doc of querySnapshot.docs) {
                const data = doc.data();
                const comment = await createCommentElement({
                    ...data,
                    data: data.dataCriacao,
                    texto: data.conteudo
                });
                commentsList.appendChild(comment);
            }
        });

    } catch (error) {
        console.error('Error loading comments:', error);
        commentsList.innerHTML = '<p>Erro ao carregar comentários.</p>';
    }
}

onAuthStateChanged(auth, (user) => {
    const commentForm = document.getElementById('comment-form');
    const loginPrompt = document.getElementById('login-prompt');
    
    if (user) {
        commentForm.style.display = 'block';
        loginPrompt.style.display = 'none';
    } else {
        commentForm.style.display = 'none';
        loginPrompt.style.display = 'block';
    }
});

document.getElementById('comment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const textInput = document.getElementById('comment-text');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const text = textInput.value;
    
    if (!auth.currentUser) {
        showToast('Você precisa estar logado para comentar.', 'error');
        return;
    }
    
    submitBtn.disabled = true;

    try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        const userData = userDoc.exists() ? userDoc.data() : {};

        await addDoc(collection(db, 'postComentarios'), {
            postId: articleId,
            autorId: auth.currentUser.uid,
            autorNome: userData.nomeExibicao || auth.currentUser.email.split('@')[0],
            autorFotoUrl: userData.fotoPerfilUrl || '',
            conteudo: text,
            dataCriacao: new Date()
        });
        
        textInput.value = '';
        showToast('Comentário enviado com sucesso!');
        // No need to call loadComments() manually, onSnapshot will handle it.
    } catch (error) {
        console.error('Error adding comment:', error);
        showToast('Erro ao enviar comentário. Tente novamente.', 'error');
    } finally {
        submitBtn.disabled = false;
    }
});

const focusBtn = document.getElementById('focus-mode-btn');
if (focusBtn) {
    focusBtn.addEventListener('click', () => {
        document.body.classList.toggle('focus-mode');
        if (document.body.classList.contains('focus-mode')) {
            focusBtn.textContent = 'Sair do Modo Foco';
        } else {
            focusBtn.textContent = 'Modo Foco';
        }
    });
}

loadArticle();