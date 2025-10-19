// Helper utilities for shared functions
const helperUtils = {
    // Get tema name from id
    getTemaName(temaId) {
        const temas = {
            'justificacao': 'Justificação',
            'batismo': 'Batismo',
            'ceia': 'Ceia do Senhor',
            'santificacao': 'Santificação',
            'liturgia': 'Liturgia',
            'confissao': 'Confissão de pecados',
            'escritura': 'Escritura e Autoridade',
            'leis': 'Leis Civis e Vocação',
            'outros': 'Outros temas'
        };
        
        return temas[temaId] || temaId;
    },
    
    // Get formato name from id
    getFormatoName(formatoId) {
        const formatos = {
            'texto-curto': 'Texto curto',
            'texto-longo': 'Texto longo',
            'serie': 'Série semanal',
            'perguntas': 'Perguntas & Respostas'
        };
        
        return formatos[formatoId] || formatoId;
    },
    
    // Get nivel name from id
    getNivelName(nivelId) {
        const niveis = {
            'iniciantes': 'Iniciantes',
            'intermediarios': 'Intermediários',
            'avancados': 'Avançados',
            'complementares': 'Leituras complementares'
        };
        
        return niveis[nivelId] || nivelId;
    },
    
    // Get file icon from file type
    getFileIcon(fileType) {
        const icons = {
            'pdf': 'fa-file-pdf',
            'doc': 'fa-file-word',
            'audio': 'fa-file-audio',
            'video': 'fa-file-video',
            'image': 'fa-file-image',
            'slides': 'fa-file-powerpoint',
            'other': 'fa-file-alt'
        };
        
        return icons[fileType] || 'fa-file';
    },
    
    // Get file type name from file type
    getFileTypeName(fileType) {
        const types = {
            'pdf': 'PDF',
            'doc': 'Documento',
            'audio': 'Áudio',
            'video': 'Vídeo',
            'image': 'Imagem',
            'slides': 'Apresentação',
            'other': 'Arquivo'
        };
        
        return types[fileType] || 'Arquivo';
    }
};

export { helperUtils };