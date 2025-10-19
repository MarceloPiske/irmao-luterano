import { collection, addDoc } from 'firebase/firestore';
import { modalService } from '../shared/modal-service.js';

// Global variables for this module
let db;

// Initialize Contact Form
function initContactForm(firestoreDb) {
    db = firestoreDb;
    
    const contactForm = document.getElementById('contato-form');
    
    contactForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        
        // Get form values
        const nome = document.getElementById('nome').value;
        const email = document.getElementById('email').value;
        const tipoMensagem = document.getElementById('tipo-mensagem').value;
        const mensagem = document.getElementById('mensagem').value;
        
        try {
            // Add message to Firebase
            await addDoc(collection(db, "mensagens"), {
                nome: nome || "Anônimo",
                email: email || null,
                tipo: tipoMensagem,
                mensagem: mensagem,
                dateCreated: new Date(),
                lido: false
            });
            
            // Show success message
            modalService.openInfoModal('Mensagem Enviada', 'Sua mensagem foi enviada com sucesso. Obrigado pelo contato!');
            
            // Reset form
            contactForm.reset();
        } catch (error) {
            console.error("Error sending message:", error);
            modalService.openInfoModal('Erro', 'Ocorreu um erro ao enviar sua mensagem. Por favor, tente novamente.');
        }
    });
}

export { initContactForm };