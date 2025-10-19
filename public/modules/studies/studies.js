import { collection, query, where, orderBy, limit, startAfter, getDocs } from 'firebase/firestore';
import { helperUtils } from '../shared/helper-utils.js';

// Global variables for this module
let db;
let ITEMS_PER_PAGE;
let lastVisibleEstudo = null;

// Initialize estudos section
function initEstudosSection(firestoreDb, itemsPerPage) {
    db = firestoreDb;
    ITEMS_PER_PAGE = itemsPerPage;
    
    // Load initial estudos
    loadEstudos();
    
    // Add filter event listeners
    document.getElementById('tema-filter').addEventListener('change', function() {
        lastVisibleEstudo = null;
        loadEstudos();
    });
    
    document.getElementById('formato-filter').addEventListener('change', function() {
        lastVisibleEstudo = null;
        loadEstudos();
    });
}

// Load estudos with optional filters
async function loadEstudos(nextPage = false) {
    try {
        // Get filter values
        const temaFilter = document.getElementById('tema-filter').value;
        const formatoFilter = document.getElementById('formato-filter').value;
        
        // Create base query
        let estudosQuery = query(
            collection(db, "estudos"),
            orderBy("dateCreated", "desc"),
            limit(ITEMS_PER_PAGE)
        );
        
        // Add tema filter if not "todos"
        if (temaFilter !== 'todos') {
            estudosQuery = query(
                collection(db, "estudos"),
                where("tema", "==", temaFilter),
                orderBy("dateCreated", "desc"),
                limit(ITEMS_PER_PAGE)
            );
        }
        
        // Add pagination if requested
        if (nextPage && lastVisibleEstudo) {
            estudosQuery = query(
                collection(db, "estudos"),
                temaFilter !== 'todos' ? where("tema", "==", temaFilter) : null,
                orderBy("dateCreated", "desc"),
                startAfter(lastVisibleEstudo),
                limit(ITEMS_PER_PAGE)
            );
        }
        
        // Get the data
        const estudosSnapshot = await getDocs(estudosQuery);
        
        // Clear the grid if not loading next page
        if (!nextPage) {
            document.getElementById('estudos-grid').innerHTML = '';
        }
        
        // Check if we got any results
        if (estudosSnapshot.empty) {
            // If no results and not first page, show message
            if (nextPage) {
                // No more results
                return;
            } else {
                // No results for filter
                const noResults = document.createElement('div');
                noResults.className = 'no-results';
                noResults.innerHTML = '<p>Nenhum estudo encontrado com estes filtros.</p>';
                document.getElementById('estudos-grid').appendChild(noResults);
                return;
            }
        }
        
        // Process results
        estudosSnapshot.forEach((doc) => {
            const estudo = doc.data();
            
            // Filter by formato if needed
            if (formatoFilter !== 'todos' && estudo.formato !== formatoFilter) {
                return;
            }
            
            const estudoCard = document.createElement('div');
            estudoCard.className = 'estudo-card';
            estudoCard.innerHTML = `
                <div class="estudo-image" style="background-image: url('${estudo.imageUrl || 'default_study.jpg'}')"></div>
                <div class="estudo-content">
                    <span class="estudo-tema">${helperUtils.getTemaName(estudo.tema)}</span>
                    <h3 class="estudo-title">${estudo.title}</h3>
                    <p class="estudo-excerpt">${estudo.excerpt}</p>
                    <a href="#" class="btn btn-primary read-more" data-id="${doc.id}" data-type="estudo">Ler mais</a>
                </div>
            `;
            document.getElementById('estudos-grid').appendChild(estudoCard);
        });
        
        // Update pagination
        updateEstudosPagination(estudosSnapshot);
        
        // Update last visible
        lastVisibleEstudo = estudosSnapshot.docs[estudosSnapshot.docs.length - 1];
    } catch (error) {
        console.error("Error loading estudos:", error);
    }
}

// Update estudos pagination buttons
function updateEstudosPagination(snapshot) {
    const paginationElement = document.getElementById('estudos-pagination');
    paginationElement.innerHTML = '';
    
    // Add previous page button if not on first page
    if (lastVisibleEstudo && !snapshot.empty) {
        const prevButton = document.createElement('button');
        prevButton.className = 'pagination-btn';
        prevButton.innerHTML = '<i class="fas fa-chevron-left"></i>';
        prevButton.addEventListener('click', function() {
            // This is simplified - a proper implementation would need to track
            // previous pages or reload from the beginning
            lastVisibleEstudo = null;
            loadEstudos();
        });
        paginationElement.appendChild(prevButton);
    }
    
    // Add next page button if we have results
    if (!snapshot.empty && snapshot.size === ITEMS_PER_PAGE) {
        const nextButton = document.createElement('button');
        nextButton.className = 'pagination-btn';
        nextButton.innerHTML = '<i class="fas fa-chevron-right"></i>';
        nextButton.addEventListener('click', function() {
            loadEstudos(true);
        });
        paginationElement.appendChild(nextButton);
    }
}

export { initEstudosSection, loadEstudos };