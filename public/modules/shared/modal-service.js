import { doc, getDoc } from 'firebase/firestore';
import { helperUtils } from './helper-utils.js';

// Modal service singleton
const modalService = {
    modalContainer: null,
    modalContent: null,
    modalClose: null,
    db: null,
    
    init() {
        this.modalContainer = document.getElementById('modal-container');
        this.modalContent = document.getElementById('modal-content');
        this.modalClose = document.querySelector('.modal-close');
        
        // Add event listeners
        this.modalClose.addEventListener('click', () => {
            this.closeModal();
        });
        
        // Close modal when clicking outside
        this.modalContainer.addEventListener('click', (event) => {
            if (event.target === this.modalContainer) {
                this.closeModal();
            }
        });
        
        // Close modal with Escape key
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && this.modalContainer.classList.contains('active')) {
                this.closeModal();
            }
        });
    },
    
    // Open content modal (estudo or livro)
    async openContentModal(id, type, firestoreDb) {
        this.db = firestoreDb;
        
        try {
            let docRef;
            
            if (type === 'estudo') {
                docRef = doc(this.db, "estudos", id);
            } else if (type === 'livro') {
                docRef = doc(this.db, "leituras", id);
            } else {
                console.error("Invalid content type");
                return;
            }
            
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
                const data = docSnap.data();
                
                if (type === 'estudo') {
                    this.modalContent.innerHTML = `
                        <h2>${data.title}</h2>
                        <div class="modal-meta">
                            <span class="modal-tema">${helperUtils.getTemaName(data.tema)}</span>
                            <span class="modal-formato">${helperUtils.getFormatoName(data.formato)}</span>
                        </div>
                        <div class="modal-image" style="background-image: url('${data.imageUrl || 'default_study.jpg'}')"></div>
                        <div class="modal-body">
                            ${data.content}
                        </div>
                        <div class="modal-references">
                            <h4>Referências</h4>
                            <ul>
                                ${data.references ? data.references.map(ref => `<li>${ref}</li>`).join('') : '<li>Nenhuma referência adicional.</li>'}
                            </ul>
                        </div>
                    `;
                } else if (type === 'livro') {
                    this.modalContent.innerHTML = `
                        <div class="modal-book">
                            <div class="modal-book-cover" style="background-image: url('${data.coverUrl}')"></div>
                            <div class="modal-book-details">
                                <h2>${data.title}</h2>
                                <p class="modal-book-author">${data.author}</p>
                                <div class="modal-book-info">
                                    <p><strong>Editora:</strong> ${data.publisher}</p>
                                    <p><strong>Ano:</strong> ${data.year}</p>
                                    <p><strong>Páginas:</strong> ${data.pages}</p>
                                    <p><strong>Nível:</strong> ${helperUtils.getNivelName(data.nivel)}</p>
                                </div>
                                <div class="modal-book-description">
                                    <h4>Sobre o livro</h4>
                                    <p>${data.description}</p>
                                </div>
                                ${data.quotes ? `
                                    <div class="modal-book-quotes">
                                        <h4>Citações Marcantes</h4>
                                        <ul>
                                            ${data.quotes.map(quote => `<li>"${quote}"</li>`).join('')}
                                        </ul>
                                    </div>
                                ` : ''}
                                ${data.purchaseUrl ? `
                                    <div class="modal-book-purchase">
                                        <a href="${data.purchaseUrl}" target="_blank" class="btn btn-primary">Adquirir este livro</a>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }
                
                // Open modal
                this.modalContainer.classList.add('active');
            } else {
                console.error("Document does not exist");
            }
        } catch (error) {
            console.error("Error opening content modal:", error);
        }
    },
    
    // Open info modal (generic information)
    openInfoModal(title, message) {
        this.modalContent.innerHTML = `
            <h2>${title}</h2>
            <div class="modal-body">
                <p>${message}</p>
            </div>
        `;
        
        // Open modal
        this.modalContainer.classList.add('active');
    },
    
    // Close modal
    closeModal() {
        this.modalContainer.classList.remove('active');
    }
};

export { modalService };