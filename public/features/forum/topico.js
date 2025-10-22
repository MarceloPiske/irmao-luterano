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
import { createReplyElement } from '../../components/comment-item.js';
import { formatDate, showToast } from '../../core/ui.js';

const urlParams = new URLSearchParams(window.location.search);
const topicId = urlParams.get('id');
let topicAuthorId = null;

async function loadTopic() {
    const loading = document.getElementById('topic-loading');
    const content = document.getElementById('topic-content');

    if (!topicId) {
        loading.innerHTML = '<p>Tópico não encontrado.</p>';
        return;
    }

    try {
        const docRef = doc(db, 'forumTopicos', topicId);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) {
            loading.innerHTML = '<p>Tópico não encontrado.</p>';
            return;
        }

        const data = docSnap.data();
        topicAuthorId = data.autorId; // Store topic author's ID

        document.getElementById('topic-title').textContent = data.titulo;
        document.getElementById('topic-author').textContent = data.autorNome || 'Usuário';
        document.getElementById('topic-date').textContent = formatDate(data.dataCriacao);
        document.getElementById('topic-body').textContent = data.conteudoInicial || '';

        loading.style.display = 'none';
        content.style.display = 'block';

        document.title = `${data.titulo} - Fórum - Irmão Luterano`;

        loadReplies();
    } catch (error) {
        console.error('Error loading topic:', error);
        loading.innerHTML = '<p>Erro ao carregar tópico.</p>';
    }
}

function loadReplies() {
    const repliesList = document.getElementById('replies-list');

    try {
        const q = query(
            collection(db, 'forumRespostas'),
            where('topicoId', '==', topicId),
            orderBy('dataCriacao', 'asc')
        );

        onSnapshot(q, async (querySnapshot) => {
            if (querySnapshot.empty) {
                repliesList.innerHTML = '<p class="no-replies">Nenhuma resposta ainda. Seja o primeiro a responder!</p>';
                return;
            }
        
            repliesList.innerHTML = '';
        
            for (const doc of querySnapshot.docs) {
                const data = doc.data();
                const reply = await createReplyElement(data);
                repliesList.appendChild(reply);
            }
        });

    } catch (error) {
        console.error('Error loading replies:', error);
        repliesList.innerHTML = '<p>Erro ao carregar respostas.</p>';
    }
}

onAuthStateChanged(auth, (user) => {
    const replyForm = document.getElementById('reply-form');
    const loginPrompt = document.getElementById('login-prompt-reply');

    if (user) {
        replyForm.style.display = 'block';
        loginPrompt.style.display = 'none';
    } else {
        replyForm.style.display = 'none';
        loginPrompt.style.display = 'block';
    }
});

document.getElementById('reply-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const textInput = document.getElementById('reply-text');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const text = textInput.value;

    if (!auth.currentUser) {
        showToast('Você precisa estar logado para responder.', 'error');
        return;
    }
    
    if (auth.currentUser.uid === topicAuthorId) {
        // Optional: prevent self-notification
    }

    submitBtn.disabled = true;

    try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        const userData = userDoc.exists() ? userDoc.data() : {};

        await addDoc(collection(db, 'forumRespostas'), {
            topicoId: topicId,
            autorId: auth.currentUser.uid,
            autorNome: userData.nomeExibicao || auth.currentUser.email.split('@')[0],
            autorFotoUrl: userData.fotoPerfilUrl || '',
            conteudo: text,
            dataCriacao: new Date()
        });

        // Create notification for topic author
        if (topicAuthorId && auth.currentUser.uid !== topicAuthorId) {
            await addDoc(collection(db, 'notificacoes'), {
                destinatarioId: topicAuthorId,
                remetenteId: auth.currentUser.uid,
                remetenteNome: userData.nomeExibicao || auth.currentUser.email.split('@')[0],
                tipo: 'resposta_topico',
                link: `/topico.html?id=${topicId}`,
                mensagem: `${userData.nomeExibicao || 'Alguém'} respondeu ao seu tópico.`,
                lida: false,
                dataCriacao: new Date()
            });
        }

        textInput.value = '';
        showToast('Resposta publicada com sucesso!');
        // No need to call loadReplies() manually, onSnapshot will handle it.
    } catch (error) {
        console.error('Error adding reply:', error);
        showToast('Erro ao enviar resposta. Tente novamente.', 'error');
    } finally {
        submitBtn.disabled = false;
    }
});

loadTopic();