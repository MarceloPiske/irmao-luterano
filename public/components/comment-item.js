import { formatDate } from '../core/ui.js';

export async function createCommentElement(data) {
    const comment = document.createElement('div');
    comment.className = 'comment';
    
    const autorNome = data.autorNome || 'Usuário';
    const fotoUrl = data.autorFotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(autorNome)}&background=1a1a1a&color=fff`;
    
    comment.innerHTML = `
        <img src="${fotoUrl}" alt="${autorNome}" class="comment-avatar">
        <div class="comment-content">
            <div class="comment-header">
                <span class="comment-author">${autorNome}</span>
                <span class="comment-date">${formatDate(data.data || data.dataCriacao)}</span>
            </div>
            <p class="comment-text">${data.texto || data.conteudo}</p>
        </div>
    `;
    
    return comment;
}

export async function createReplyElement(data) {
    const reply = document.createElement('div');
    reply.className = 'reply';
    
    const autorNome = data.autorNome || 'Usuário';
    const fotoUrl = data.autorFotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(autorNome)}&background=1a1a1a&color=fff`;
    
    reply.innerHTML = `
        <img src="${fotoUrl}" alt="${autorNome}" class="reply-avatar">
        <div class="reply-content">
            <div class="reply-header">
                <span class="reply-author">${autorNome}</span>
                <span class="reply-date">${formatDate(data.dataCriacao)}</span>
            </div>
            <p class="reply-text">${data.conteudo}</p>
        </div>
    `;
    
    return reply;
}

