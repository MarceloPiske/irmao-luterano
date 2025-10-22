export function createMaterialCard(id, data, onClick) {
    const typeIcons = {
        'livro': 'menu_book',
        'artigo': 'description',
        'video': 'play_circle',
        'curso': 'school',
        'app': 'phone_android',
        'site': 'language'
    };

    const typeLabels = {
        'livro': 'LIVRO',
        'artigo': 'ARTIGO',
        'video': 'VÍDEO',
        'curso': 'CURSO',
        'app': 'APP',
        'site': 'SITE'
    };

    const card = document.createElement('div');
    card.className = 'material-card';
    card.onclick = () => onClick(data);
    
    const typeIcon = typeIcons[data.tipo] || 'description';
    const typeLabel = typeLabels[data.tipo] || 'MATERIAL';
    
    const avgRating = data.avgRating ? `<span class="material-icons">star</span> ${data.avgRating.toFixed(1)}` : '';
    
    card.innerHTML = `
        <span class="material-type-badge">
            <span class="material-icons">${typeIcon}</span>
            ${typeLabel}
        </span>
        ${data.imagemCapaUrl ? 
            `<img src="${data.imagemCapaUrl}" alt="${data.titulo}" class="material-card-image">` : 
            `<div class="material-card-placeholder"><span class="material-icons">${typeIcon}</span></div>`
        }
        <div class="material-card-content">
            <h3 class="material-card-title">${data.titulo}</h3>
            ${data.autor ? `<p class="material-card-author">${data.autor}</p>` : ''}
            <p class="material-card-description">${data.descricaoBreve || ''}</p>
        </div>
        ${avgRating ? `<div class="material-card-rating">${avgRating}</div>` : ''}
    `;
    
    return card;
}

