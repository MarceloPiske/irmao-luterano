import { collection, query, where, orderBy, limit, startAfter, getDocs, doc, getDoc } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { helperUtils } from '../shared/helper-utils.js';
import { modalService } from '../shared/modal-service.js';

// Global variables for this module
let db;
let storage;
let ITEMS_PER_PAGE;
let lastVisibleAcervo = null;

// Initialize acervo section
function initAcervoSection(firestoreDb, firestoreStorage, itemsPerPage) {
    db = firestoreDb;
    storage = firestoreStorage;
    ITEMS_PER_PAGE = itemsPerPage;
    
    // Load initial acervo
    loadAcervo();
    
    // Add filter event listeners
    document.getElementById('acervo-autor-filter').addEventListener('change', function() {
        lastVisibleAcervo = null;
        loadAcervo();
    });
    
    document.getElementById('acervo-tipo-filter').addEventListener('change', function() {
        lastVisibleAcervo = null;
        loadAcervo();
    });
    
    document.getElementById('acervo-tema-filter').addEventListener('change', function() {
        lastVisibleAcervo = null;
        loadAcervo();
    });
}

// Load acervo with optional filters
async function loadAcervo(nextPage = false) {
    try {
        // Get filter values
        const autorFilter = document.getElementById('acervo-autor-filter').value;
        const tipoFilter = document.getElementById('acervo-tipo-filter').value;
        const temaFilter = document.getElementById('acervo-tema-filter').value;
        
        // Create base query
        let acervoQuery = query(
            collection(db, "acervo"),
            orderBy("dateAdded", "desc"),
            limit(ITEMS_PER_PAGE)
        );
        
        // Add filters if not "todos"
        if (autorFilter !== 'todos' || tipoFilter !== 'todos' || temaFilter !== 'todos') {
            const filters = [];
            
            if (autorFilter !== 'todos') {
                filters.push(where("author", "==", autorFilter));
            }
            
            if (tipoFilter !== 'todos') {
                filters.push(where("fileType", "==", tipoFilter));
            }
            
            if (temaFilter !== 'todos') {
                filters.push(where("tema", "==", temaFilter));
            }
            
            acervoQuery = query(
                collection(db, "acervo"),
                ...filters,
                orderBy("dateAdded", "desc"),
                limit(ITEMS_PER_PAGE)
            );
        }
        
        // Add pagination if requested
        if (nextPage && lastVisibleAcervo) {
            acervoQuery = query(
                collection(db, "acervo"),
                autorFilter !== 'todos' ? where("author", "==", autorFilter) : null,
                tipoFilter !== 'todos' ? where("fileType", "==", tipoFilter) : null,
                temaFilter !== 'todos' ? where("tema", "==", temaFilter) : null,
                orderBy("dateAdded", "desc"),
                startAfter(lastVisibleAcervo),
                limit(ITEMS_PER_PAGE)
            );
        }
        
        // Get the data
        const acervoSnapshot = await getDocs(acervoQuery);
        
        // Clear the grid if not loading next page
        if (!nextPage) {
            document.getElementById('acervo-grid').innerHTML = '';
        }
        
        // Check if we got any results
        if (acervoSnapshot.empty) {
            // If no results and not first page, show message
            if (nextPage) {
                // No more results
                return;
            } else {
                // No results for filter
                const noResults = document.createElement('div');
                noResults.className = 'no-results';
                noResults.innerHTML = '<p>Nenhum item encontrado no acervo com estes filtros.</p>';
                document.getElementById('acervo-grid').appendChild(noResults);
                return;
            }
        }
        
        // Process results
        acervoSnapshot.forEach((doc) => {
            const acervo = doc.data();
            const acervoCard = document.createElement('div');
            acervoCard.className = 'acervo-card';
            acervoCard.innerHTML = `
                <div class="acervo-type">
                    <i class="fas ${helperUtils.getFileIcon(acervo.fileType)}"></i>
                    <span>${helperUtils.getFileTypeName(acervo.fileType)}</span>
                </div>
                <h3 class="acervo-title">${acervo.title}</h3>
                <p class="acervo-author">${acervo.author}</p>
                <p class="acervo-description">${acervo.description}</p>
                <a href="#" class="acervo-download" data-id="${doc.id}">
                    <i class="fas fa-download"></i> Baixar
                </a>
            `;
            document.getElementById('acervo-grid').appendChild(acervoCard);
        });
        
        // Update pagination
        updateAcervoPagination(acervoSnapshot);
        
        // Update last visible
        lastVisibleAcervo = acervoSnapshot.docs[acervoSnapshot.docs.length - 1];
    } catch (error) {
        console.error("Error loading acervo:", error);
    }
}

// Update acervo pagination buttons
function updateAcervoPagination(snapshot) {
    const paginationElement = document.getElementById('acervo-pagination');
    paginationElement.innerHTML = '';
    
    // Add previous page button if not on first page
    if (lastVisibleAcervo && !snapshot.empty) {
        const prevButton = document.createElement('button');
        prevButton.className = 'pagination-btn';
        prevButton.innerHTML = '<i class="fas fa-chevron-left"></i>';
        prevButton.addEventListener('click', function() {
            // This is simplified - a proper implementation would need to track
            // previous pages or reload from the beginning
            lastVisibleAcervo = null;
            loadAcervo();
        });
        paginationElement.appendChild(prevButton);
    }
    
    // Add next page button if we have results
    if (!snapshot.empty && snapshot.size === ITEMS_PER_PAGE) {
        const nextButton = document.createElement('button');
        nextButton.className = 'pagination-btn';
        nextButton.innerHTML = '<i class="fas fa-chevron-right"></i>';
        nextButton.addEventListener('click', function() {
            loadAcervo(true);
        });
        paginationElement.appendChild(nextButton);
    }
}

// Download acervo item
async function downloadAcervoItem(id, firestoreDb, firestoreStorage) {
    try {
        const docRef = doc(firestoreDb, "acervo", id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            const data = docSnap.data();
            const fileRef = ref(firestoreStorage, data.filePath);
            
            // Get download URL
            const url = await getDownloadURL(fileRef);
            
            // Open in new tab
            window.open(url, '_blank');
        } else {
            console.error("Document does not exist");
        }
    } catch (error) {
        console.error("Error downloading acervo item:", error);
        modalService.openInfoModal('Erro', 'Ocorreu um erro ao baixar este arquivo. Por favor, tente novamente.');
    }
}

export { initAcervoSection, loadAcervo, downloadAcervoItem };