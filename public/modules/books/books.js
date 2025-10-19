import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { helperUtils } from '../shared/helper-utils.js';

// Global variables for this module
let db;

// Initialize leituras section
function initLeiturasSection(firestoreDb) {
    db = firestoreDb;
    
    // Load initial nivel (iniciantes)
    loadLeituras('iniciantes');
    
    // Add tab event listeners
    document.querySelectorAll('.nivel-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const nivel = this.dataset.nivel;
            
            // Update active tab
            document.querySelectorAll('.nivel-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            // Hide all content
            document.querySelectorAll('.nivel-content').forEach(content => {
                content.classList.add('hidden');
            });
            
            // Show selected content
            const contentElement = document.getElementById(`leituras-${nivel}`);
            contentElement.classList.remove('hidden');
            
            // Load data if empty
            if (contentElement.querySelector('.leituras-grid').children.length === 0) {
                loadLeituras(nivel);
            }
        });
    });
}

// Load leituras for a specific nivel
async function loadLeituras(nivel) {
    try {
        const leiturasQuery = query(
            collection(db, "leituras"),
            where("nivel", "==", nivel),
            orderBy("title")
        );
        
        const leiturasSnapshot = await getDocs(leiturasQuery);
        
        // Get or create the grid
        let gridElement = document.querySelector(`#leituras-${nivel} .leituras-grid`);
        
        if (!gridElement) {
            gridElement = document.createElement('div');
            gridElement.className = 'leituras-grid';
            document.getElementById(`leituras-${nivel}`).appendChild(gridElement);
        } else {
            gridElement.innerHTML = '';
        }
        
        if (leiturasSnapshot.empty) {
            const noResults = document.createElement('div');
            noResults.className = 'no-results';
            noResults.innerHTML = '<p>Nenhuma leitura encontrada nesta categoria.</p>';
            gridElement.appendChild(noResults);
            return;
        }
        
        leiturasSnapshot.forEach((doc) => {
            const livro = doc.data();
            const livroCard = document.createElement('div');
            livroCard.className = 'livro-card';
            livroCard.innerHTML = `
                <div class="livro-cover" style="background-image: url('${livro.coverUrl}')"></div>
                <div class="livro-content">
                    <h3 class="livro-title">${livro.title}</h3>
                    <p class="livro-author">${livro.author}</p>
                    <div class="livro-actions">
                        <a href="#" class="read-more" data-id="${doc.id}" data-type="livro">Ver detalhes</a>
                        ${livro.purchaseUrl ? `<a href="${livro.purchaseUrl}" target="_blank" class="btn btn-secondary btn-sm">Adquirir</a>` : ''}
                    </div>
                </div>
            `;
            gridElement.appendChild(livroCard);
        });
    } catch (error) {
        console.error(`Error loading leituras for nivel ${nivel}:`, error);
    }
}

export { initLeiturasSection, loadLeituras };