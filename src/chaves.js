// ============================
// Configurações do Sistema
// ============================
const API_BASE_URL= "https://administracao.onrender.com";
const API_KEYS_ENDPOINT = `${API_BASE_URL}/api/keys`;

// ============================
// Sistema de Emails
// ============================
class EmailSystem {
    constructor() {
        this.emails = JSON.parse(localStorage.getItem('keymaster_emails') || '[]');
        this.currentTab = 'inbox';
        this.init();
        this.API_ENDPOINT = `${API_BASE_URL}/api/sms/send-email`;
    }

    init() {
        this.loadEmails();
        this.setupEventListeners();
    }

    loadEmails() {
        const emailList = document.getElementById('emailList');
        if (!emailList) return;

        const filteredEmails = this.emails.filter(email => email.tab === this.currentTab);
        
        if (filteredEmails.length === 0) {
            emailList.innerHTML = `
                <div style="padding: 40px; text-align: center; color: var(--text-tertiary); display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1;">
                    <i class="fas fa-inbox" style="font-size: 48px; margin-bottom: 16px; opacity: 0.3;"></i>
                    <div style="font-size: 14px; font-weight: 500;">Nenhum email em ${this.getTabName(this.currentTab)}</div>
                    <div style="font-size: 12px; margin-top: 4px;">${this.currentTab === 'inbox' ? 'Novos emails aparecerão aqui' : 'Tente uma aba diferente'}</div>
                </div>
            `;
            return;
        }
        
        emailList.innerHTML = filteredEmails.map(email => `
            <div class="email-item ${email.read ? '' : 'unread'}" data-id="${email.id}">
                <div class="email-sender">
                    <span>${email.sender}</span>
                    <span class="email-time">${this.formatTime(email.timestamp)}</span>
                </div>
                <div class="email-subject">${email.subject}</div>
                <div class="email-preview">${email.preview}</div>
                <div class="email-time">${this.formatDate(email.timestamp)}</div>
            </div>
        `).join('');
        
        document.querySelectorAll('.email-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const emailId = item.dataset.id;
                this.openEmail(emailId);
            });
        });
    }

    openEmail(emailId) {
        const email = this.emails.find(e => e.id == emailId);
        if (!email) return;
        
        email.read = true;
        this.saveEmails();
        
        const modalTitle = document.getElementById('modalTitle');
        const modalSender = document.getElementById('modalSender');
        const modalDate = document.getElementById('modalDate');
        const modalContent = document.getElementById('modalContent');
        
        if (modalTitle) modalTitle.textContent = email.subject;
        if (modalSender) modalSender.textContent = `De: ${email.sender}`;
        if (modalDate) modalDate.textContent = `Data: ${this.formatFullDate(email.timestamp)}`;
        if (modalContent) modalContent.textContent = email.content;
        
        const emailModalOverlay = document.getElementById('emailModalOverlay');
        const emailModal = document.getElementById('emailModal');
        if (emailModalOverlay) emailModalOverlay.classList.add('show');
        if (emailModal) emailModal.classList.add('show');
        
        this.loadEmails();
    }

    openComposeModal(to = '', subject = '', message = '', activationCode = '') {
        const composeTo = document.getElementById('composeTo');
        const composeSubject = document.getElementById('composeSubject');
        const composeMessage = document.getElementById('composeMessage');
        const composeActivationCode = document.getElementById('composeActivationCode');
        
        if (composeTo) composeTo.value = to;
        if (composeSubject) composeSubject.value = subject;
        if (composeMessage) composeMessage.value = message;
        if (composeActivationCode) composeActivationCode.value = activationCode;
        
        const composeModalOverlay = document.getElementById('composeModalOverlay');
        const composeModal = document.getElementById('composeModal');
        
        if (composeModalOverlay) composeModalOverlay.classList.add('show');
        if (composeModal) composeModal.classList.add('show');
        
        if (composeTo) composeTo.focus();
    }


async sendEmail() {
    const composeTo = document.getElementById('composeTo');
    const composeSubject = document.getElementById('composeSubject');
    const composeMessage = document.getElementById('composeMessage');
    const composeActivationCode = document.getElementById('composeActivationCode');
    
    if (!composeTo || !composeSubject || !composeMessage) return;
    
    const to = composeTo.value.trim();
    const subject = composeSubject.value.trim();
    const message = composeMessage.value.trim();
    const activationCode = composeActivationCode ? composeActivationCode.value.trim() : '';
    
    if (!to || !subject || !message) {
        showNotification('Erro', 'Por favor, preencha todos os campos obrigatórios', 'error');
        return;
    }
    
    if (!this.isValidEmail(to)) {
        showNotification('Erro', 'Por favor, insira um endereço de email válido', 'error');
        return;
    }
    
    // Mostrar notificação de envio
    showNotification('Enviando', 'Enviando email...', 'info');
    
    try {
        const emailData = {
            sendTo: to,
            subject: subject,
            activationCode: message // Mensagem vai no activationCode
        };
        
     
        // Usa o método postToApi atualizado
        const result = await this.postToApi(emailData);
       
        // Verifica se foi 202 Accepted
        const wasAccepted = result.statusCode === 202 || result.status === 'accepted';
        
        // Mensagem baseada no status
        let successMessage = `Email enviado para ${to} com sucesso`;
        if (wasAccepted) {
            successMessage = `Email aceito para processamento (${to})`;
        }
        
        // Adicionar email aos enviados localmente
        const newEmail = {
            id: Date.now(),
            sender: "tridonjoseacacio@gmail.com",
            recipient: to,
            subject: subject,
            preview: message.substring(0, 100) + (message.length > 100 ? '...' : ''),
            content: message,
            activationCode: activationCode,
            timestamp: new Date().toISOString(),
            read: true,
            tab: "sent",
            apiResponse: result,
            status: wasAccepted ? 'processing' : 'sent'
        };
        
        this.emails.push(newEmail);
        this.saveEmails();
        this.closeComposeModal();
        this.switchTab('sent');
        
        // Notificação apropriada
        showNotification(
            wasAccepted ? 'Email Aceito' : 'Email Enviado', 
            successMessage, 
            'success'
        );
        
    } catch (error) {
        console.error('Erro ao enviar email:', error);
        
        // Adicionar como rascunho em caso de erro
        const draft = {
            id: Date.now(),
            sender: "tridonjoseacacio@gmail.com",
            recipient: to,
            subject: subject,
            preview: message.substring(0, 100) + (message.length > 100 ? '...' : ''),
            content: message,
            activationCode: activationCode,
            timestamp: new Date().toISOString(),
            read: true,
            tab: "drafts",
            error: error.message,
            status: 'failed'
        };
        
        this.emails.push(draft);
        this.saveEmails();
        this.closeComposeModal();
        this.switchTab('drafts');
        
        showNotification('Erro no Envio', `Falha ao enviar: ${error.message}. Email salvo como rascunho.`, 'error');
    }
}


async postToApi(emailData) {
    const response = await fetch(this.API_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailData)
    });
    
    // Lê o corpo UMA VEZ
    const rawResponse = await response.text();
    
    // Tenta parsear JSON
    let parsedResponse;
    try {
        parsedResponse = JSON.parse(rawResponse);
    } catch {
        parsedResponse = rawResponse;
    }
    
    const status = response.status;
    
    // Log para debug
    console.log('Status:', status);
    console.log('Resposta:', parsedResponse);
    
    // Trata diferentes status
    if (status === 202) {
        return {
            status: 'accepted',
            statusCode: 202,
            message: 'Email aceito para processamento',
            raw: parsedResponse
        };
    }
    
    if (status >= 200 && status < 300) {
        return {
            status: 'success',
            statusCode: status,
            ...(typeof parsedResponse === 'object' 
                ? parsedResponse 
                : { message: parsedResponse })
        };
    }
    
    // Erro
    let errorMsg = `Erro ${status}`;
    if (parsedResponse) {
        if (typeof parsedResponse === 'string') {
            errorMsg += `: ${parsedResponse}`;
        } else if (parsedResponse.message) {
            errorMsg += `: ${parsedResponse.message}`;
        }
    }
    
    throw new Error(errorMsg);
}

    saveDraft() {
        const composeTo = document.getElementById('composeTo');
        const composeSubject = document.getElementById('composeSubject');
        const composeMessage = document.getElementById('composeMessage');
        const composeActivationCode = document.getElementById('composeActivationCode');
        
        if (!composeTo || !composeSubject || !composeMessage) return;
        
        const to = composeTo.value.trim();
        const subject = composeSubject.value.trim();
        const message = composeMessage.value.trim();
        const activationCode = composeActivationCode ? composeActivationCode.value.trim() : '';
        
        const draft = {
            id: Date.now(),
            sender: "me@admin.com",
            recipient: to || "sem destinatário",
            subject: subject || "Novo Rascunho",
            preview: message ? (message.substring(0, 100) + (message.length > 100 ? '...' : '')) : "Rascunho vazio...",
            content: message,
            activationCode: activationCode,
            timestamp: new Date().toISOString(),
            read: true,
            tab: "drafts"
        };
        
        this.emails.push(draft);
        this.saveEmails();
        this.closeComposeModal();
        this.switchTab('drafts');
        
        showNotification('Rascunho Salvo', 'Rascunho salvo com sucesso', 'success');
    }

    switchTab(tabName) {
        this.currentTab = tabName;
        
        document.querySelectorAll('.email-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });
        
        this.loadEmails();
    }

    getTabName(tab) {
        const names = {
            'inbox': 'Caixa de Entrada',
            'sent': 'Enviados',
            'drafts': 'Rascunhos'
        };
        return names[tab] || tab;
    }

    formatTime(timestamp) {
        try {
            const date = new Date(timestamp);
            return date.toLocaleTimeString('pt-BR', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
        } catch (e) {
            return '';
        }
    }

    formatDate(timestamp) {
        try {
            const date = new Date(timestamp);
            const today = new Date();
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            
            if (date.toDateString() === today.toDateString()) {
                return 'Hoje';
            } else if (date.toDateString() === yesterday.toDateString()) {
                return 'Ontem';
            } else {
                return date.toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                });
            }
        } catch (e) {
            return '';
        }
    }

    formatFullDate(timestamp) {
        try {
            const date = new Date(timestamp);
            return date.toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return '';
        }
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    saveEmails() {
        localStorage.setItem('keymaster_emails', JSON.stringify(this.emails));
    }

    closeViewModal() {
        const emailModalOverlay = document.getElementById('emailModalOverlay');
        const emailModal = document.getElementById('emailModal');
        if (emailModalOverlay) emailModalOverlay.classList.remove('show');
        if (emailModal) emailModal.classList.remove('show');
    }

    closeComposeModal() {
        const composeModalOverlay = document.getElementById('composeModalOverlay');
        const composeModal = document.getElementById('composeModal');
        const composeForm = document.getElementById('composeForm');
        
        if (composeModalOverlay) composeModalOverlay.classList.remove('show');
        if (composeModal) composeModal.classList.remove('show');
        if (composeForm) composeForm.reset();
    }

    setupEventListeners() {
        document.querySelectorAll('.email-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;
                this.switchTab(tabName);
            });
        });

        const composeEmailBtn = document.getElementById('composeEmail');
        if (composeEmailBtn) {
            composeEmailBtn.addEventListener('click', () => {
                this.openComposeModal();
            });
        }

        const composeForm = document.getElementById('composeForm');
        if (composeForm) {
            composeForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.sendEmail();
            });
        }

        const saveDraftBtn = document.getElementById('saveDraftBtn');
        if (saveDraftBtn) {
            saveDraftBtn.addEventListener('click', () => {
                this.saveDraft();
            });
        }

        const cancelComposeBtn = document.getElementById('cancelComposeBtn');
        if (cancelComposeBtn) {
            cancelComposeBtn.addEventListener('click', () => {
                this.closeComposeModal();
            });
        }

        const modalClose = document.getElementById('modalClose');
        if (modalClose) {
            modalClose.addEventListener('click', () => {
                this.closeViewModal();
            });
        }

        const composeModalClose = document.getElementById('composeModalClose');
        if (composeModalClose) {
            composeModalClose.addEventListener('click', () => {
                this.closeComposeModal();
            });
        }

        const emailModalOverlay = document.getElementById('emailModalOverlay');
        if (emailModalOverlay) {
            emailModalOverlay.addEventListener('click', (e) => {
                if (e.target === emailModalOverlay) {
                    this.closeViewModal();
                }
            });
        }

        const composeModalOverlay = document.getElementById('composeModalOverlay');
        if (composeModalOverlay) {
            composeModalOverlay.addEventListener('click', (e) => {
                if (e.target === composeModalOverlay) {
                    this.closeComposeModal();
                }
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (emailModalOverlay && emailModalOverlay.classList.contains('show')) {
                    this.closeViewModal();
                }
                if (composeModalOverlay && composeModalOverlay.classList.contains('show')) {
                    this.closeComposeModal();
                }
            }
        });

        if (this.emails.length === 0) {
            this.loadSampleEmails();
        }
    }

    loadSampleEmails() {
        
        
        this.emails =[];
        this.saveEmails();
        this.loadEmails();
    }
}

// Função auxiliar para mostrar notificações (se ainda não existir)
function showNotification(title, message, type = 'info') {
    console.log(`[${type.toUpperCase()}] ${title}: ${message}`);
    
    // Se você tiver um sistema de notificações, use-o aqui
    // Exemplo básico:
    alert(`${title}: ${message}`);
}

// Inicializar o sistema de email quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    window.emailSystem = new EmailSystem();
});
// ============================
// Sistema de Notificações
// ============================
function showNotification(title, message, type = 'success') {
    const notification = document.getElementById('notification');
    const notificationTitle = document.getElementById('notificationTitle');
    const notificationMessage = document.getElementById('notificationMessage');
    
    if (!notification || !notificationTitle || !notificationMessage) return;
    
    notificationTitle.textContent = title;
    notificationMessage.textContent = message;
    notification.className = `notification ${type}`;
    
    const notificationIcon = notification.querySelector('.notification-icon i');
    if (notificationIcon) {
        if (type === 'success') {
            notificationIcon.className = 'fas fa-check';
        } else if (type === 'error') {
            notificationIcon.className = 'fas fa-times';
        } else if (type === 'warning') {
            notificationIcon.className = 'fas fa-exclamation-triangle';
        } else {
            notificationIcon.className = 'fas fa-info-circle';
        }
    }
    
    notification.classList.add('show');
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 4000);
}

// ============================
// Sistema de Tema
// ============================
class ThemeManager {
    constructor() {
        this.theme = localStorage.getItem('theme') || 'light';
        this.init();
    }

    init() {
        this.applyTheme();
        this.setupEventListeners();
    }

    applyTheme() {
        const themeToggle = document.getElementById('themeToggle');
        if (!themeToggle) return;
        
        if (this.theme === 'light') {
            document.body.classList.remove('theme-dark');
            document.body.classList.add('theme-light');
            themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        } else {
            document.body.classList.remove('theme-light');
            document.body.classList.add('theme-dark');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        }
    }

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', this.theme);
        this.applyTheme();
        
        const themeText = this.theme === 'dark' ? 'Escuro' : 'Claro';
        showNotification('Tema Alterado', `Modo ${themeText} ativado`, 'success');
    }

    setupEventListeners() {
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                this.toggleTheme();
            });
        }
    }
}

// ============================
// Sistema de Gerenciamento de API Keys
// ============================
class ApiKeyManagementSystem {
    constructor() {
        this.keys = [];
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.searchTerm = '';
        this.statusFilter = '';
        this.totalItems = 0;
        this.init();
    }

    async init() {
        await this.fetchKeys();
        this.setupEventListeners();
        this.startAutoRefresh();
    }

    async fetchKeys() {
        try {
            const response = await fetch(API_KEYS_ENDPOINT);
            
            if (!response.ok) {
                throw new Error(`Erro ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            
            // Verificar se a resposta é um array
            if (Array.isArray(data)) {
                this.keys = data;
                this.totalItems = data.length;
            } else if (data.content && Array.isArray(data.content)) {
                // Se for paginado
                this.keys = data.content;
                this.totalItems = data.totalElements || data.content.length;
            } else {
                // Se for um único objeto
                this.keys = data ? [data] : [];
                this.totalItems = this.keys.length;
            }
            
            this.updateStats();
            this.renderTable();
            
            return true;
        } catch (error) {
            console.error('Erro ao buscar chaves:', error);
            
            // Tentar usar dados de fallback da API local
            try {
                const fallbackResponse = await fetch(`${API_KEYS_ENDPOINT}/all`);
                if (fallbackResponse.ok) {
                    const fallbackData = await fallbackResponse.json();
                    this.keys = Array.isArray(fallbackData) ? fallbackData : [];
                    this.totalItems = this.keys.length;
                    this.updateStats();
                    this.renderTable();
                    return true;
                }
            } catch (fallbackError) {
                console.error('Erro no fallback:', fallbackError);
            }
            
            showNotification('Erro', 'Falha ao carregar chaves da API', 'error');
            return false;
        }
    }

    async createKey(keyData) {

        console.log(keyData)
        try {
            const response = await fetch(API_KEYS_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(keyData)
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Erro ${response.status}: ${errorText}`);
            }

            const newKey = await response.json();
            
            // Atualizar a lista imediatamente
            this.keys.unshift(newKey);
            this.totalItems++;
            
            // Atualizar estatísticas e tabela
            this.updateStats();
            this.renderTable();
            
            return newKey;
        } catch (error) {
            console.error('Erro ao criar chave:', error);
            throw error;
        }
    }

    async toggleKeyStatus(keygen, activate) {
        try {
            const response = await fetch(`${API_KEYS_ENDPOINT}/${keygen}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ status: activate })
            });

            if (!response.ok) {
                throw new Error(`Erro ${response.status}`);
            }

            const updatedKey = await response.json();
            
            // Atualizar localmente
            const keyIndex = this.keys.findIndex(k => k.keygen === keygen);
            if (keyIndex !== -1) {
                this.keys[keyIndex] = updatedKey;
            } else {
                this.keys.unshift(updatedKey);
                this.totalItems++;
            }
            
            this.updateStats();
            this.renderTable();
            
            return true;
        } catch (error) {
            console.error('Erro ao atualizar status:', error);
            throw error;
        }
    }

    async deleteKey(keygen) {
        try {
            const response = await fetch(`${API_KEYS_ENDPOINT}/${keygen}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error(`Erro ${response.status}`);
            }

            // Remover localmente
            const keyIndex = this.keys.findIndex(k => k.keygen === keygen);
            if (keyIndex !== -1) {
                this.keys.splice(keyIndex, 1);
                this.totalItems--;
            }
            
            this.updateStats();
            this.renderTable();
            
            return true;
        } catch (error) {
            console.error('Erro ao deletar chave:', error);
            throw error;
        }
    }

    async validateKey(keygen) {
        try {
            const response = await fetch(`${API_KEYS_ENDPOINT}/${keygen}`);
            
            if (response.status === 404) {
                return { valid: false, message: 'Chave não encontrada' };
            }
            
            if (!response.ok) {
                throw new Error(`Erro ${response.status}`);
            }

            const keyData = await response.json();
            return { 
                valid: true, 
                data: keyData,
                message: keyData.status ? 'Chave ativa e válida' : 'Chave encontrada mas está inativa'
            };
        } catch (error) {
            console.error('Erro ao validar chave:', error);
            return { valid: false, message: 'Erro ao validar chave' };
        }
    }

    updateStats() {
        const total = this.totalItems;
        const active = this.keys.filter(k => k.status === true).length;
        const inactive = this.keys.filter(k => k.status === false).length;

        const totalKeysEl = document.getElementById('totalKeys');
        const activeKeysEl = document.getElementById('activeKeys');
        const inactiveKeysEl = document.getElementById('inactiveKeys');

        if (totalKeysEl) {
            totalKeysEl.textContent = total;
            totalKeysEl.parentElement.classList.add('stat-updated');
            setTimeout(() => totalKeysEl.parentElement.classList.remove('stat-updated'), 500);
        }
        
        if (activeKeysEl) {
            activeKeysEl.textContent = active;
            activeKeysEl.parentElement.classList.add('stat-updated');
            setTimeout(() => activeKeysEl.parentElement.classList.remove('stat-updated'), 500);
        }
        
        if (inactiveKeysEl) {
            inactiveKeysEl.textContent = inactive;
            inactiveKeysEl.parentElement.classList.add('stat-updated');
            setTimeout(() => inactiveKeysEl.parentElement.classList.remove('stat-updated'), 500);
        }

        // Atualizar também as estatísticas no header
        const statValues = document.querySelectorAll('.stat-value');
        if (statValues.length >= 3) {
            statValues[0].textContent = total;
            statValues[1].textContent = active;
            statValues[2].textContent = inactive;
        }
    }

    formatDate(dateString) {
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return dateString || 'Data não disponível';
        }
    }

    renderTable() {
        const tableBody = document.getElementById('keysTableBody');
        if (!tableBody) return;
        
        // Filtrar chaves se necessário
        let filteredKeys = this.keys;
        
        if (this.statusFilter) {
            const filterActive = this.statusFilter === 'active';
            filteredKeys = this.keys.filter(key => key.status === filterActive);
        }
        
        if (this.searchTerm) {
            const searchLower = this.searchTerm.toLowerCase();
            filteredKeys = filteredKeys.filter(key => 
                key.keygen.toLowerCase().includes(searchLower) ||
                key.cliente.toLowerCase().includes(searchLower) ||
                key.endpoint.toLowerCase().includes(searchLower)
            );
        }
        
        if (filteredKeys.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                        <i class="fas fa-search" style="font-size: 24px; margin-bottom: 10px; display: block;"></i>
                        ${this.searchTerm || this.statusFilter ? 'Nenhuma chave encontrada com os filtros aplicados' : 'Nenhuma chave cadastrada'}
                    </td>
                </tr>
            `;
        } else {
            tableBody.innerHTML = filteredKeys.map(key => `
                <tr>
                    <td class="key-cell">${key.keygen || 'N/A'}</td>
                    <td>${key.cliente || 'N/A'}</td>
                    <td>${key.endpoint || 'N/A'}</td>
                    <td>
                        <span class="status-badge ${key.status ? 'status-active' : 'status-inactive'}">
                            <i class="fas fa-circle"></i> ${key.status ? 'Ativa' : 'Inativa'}
                        </span>
                    </td>
                    <td>${this.formatDate(key.dateTime || key.createdAt || key.timestamp)}</td>
                    <td>
                        <button class="action-btn toggle-status" title="${key.status ? 'Desativar' : 'Ativar'}" data-key="${key.keygen}" data-status="${key.status}">
                            <i class="fas fa-power-off"></i>
                        </button>
                        <button class="action-btn copy-key" title="Copiar" data-key="${key.keygen}">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button class="action-btn validate-key" title="Validar" data-key="${key.keygen}">
                            <i class="fas fa-search"></i>
                        </button>
                        <button class="action-btn delete-key" title="Excluir" data-key="${key.keygen}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        }

        // Adicionar animação de atualização
        tableBody.classList.add('table-updated');
        setTimeout(() => tableBody.classList.remove('table-updated'), 300);
    }

    setupEventListeners() {
        // Filtros
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', async (e) => {
                this.searchTerm = e.target.value;
                await this.fetchKeys();
            });
        }

        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', async (e) => {
                this.statusFilter = e.target.value;
                await this.fetchKeys();
            });
        }

        const refreshTable = document.getElementById('refreshTable');
        if (refreshTable) {
            refreshTable.addEventListener('click', async () => {
                await this.fetchKeys();
                showNotification('Tabela Atualizada', 'Dados atualizados com sucesso', 'success');
            });
        }

        // Delegar eventos da tabela
        const keysTableBody = document.getElementById('keysTableBody');
        if (keysTableBody) {
            keysTableBody.addEventListener('click', async (e) => {
                const target = e.target.closest('button');
                if (!target) return;

                const keygen = target.dataset.key;
                if (!keygen) return;
                
                if (target.classList.contains('toggle-status')) {
                    const currentStatus = target.dataset.status === 'true';
                    const newStatus = !currentStatus;
                    
                    try {
                        target.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                        target.disabled = true;
                        
                        const success = await this.toggleKeyStatus(keygen, newStatus);
                        
                        if (success) {
                            showNotification(
                                `Chave ${newStatus ? 'Ativada' : 'Desativada'}`,
                                `Status da chave atualizado com sucesso`,
                                'success'
                            );
                        }
                    } catch (error) {
                        showNotification('Erro', 'Falha ao atualizar status da chave', 'error');
                    } finally {
                        target.innerHTML = '<i class="fas fa-power-off"></i>';
                        target.disabled = false;
                    }
                } else if (target.classList.contains('copy-key')) {
                    navigator.clipboard.writeText(keygen).then(() => {
                        showNotification('Copiado!', 'Chave copiada para a área de transferência', 'success');
                    });
                } else if (target.classList.contains('validate-key')) {
                    const validateKeyInput = document.getElementById('validateKey');
                    if (validateKeyInput) {
                        validateKeyInput.value = keygen;
                        validateKeyInput.focus();
                        showNotification('Chave Inserida', 'Chave copiada para o campo de validação', 'info');
                    }
                } else if (target.classList.contains('delete-key')) {
                    if (confirm('Tem certeza que deseja excluir esta chave? Esta ação não pode ser desfeita.')) {
                        try {
                            target.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                            target.disabled = true;
                            
                            await this.deleteKey(keygen);
                            showNotification('Chave Excluída', 'Chave removida do sistema com sucesso', 'success');
                        } catch (error) {
                            showNotification('Erro', 'Falha ao excluir chave', 'error');
                        } finally {
                            target.innerHTML = '<i class="fas fa-trash"></i>';
                            target.disabled = false;
                        }
                    }
                }
            });
        }

        // Criação de nova chave
        4
        const createKeyBtn = document.getElementById('createKeyBtn');
        if (createKeyBtn) {
            createKeyBtn.addEventListener('click', async () => {
                const clienteInput = document.getElementById('cliente');
                const endpointInput = document.getElementById('endpoint');
                const idUserInput = document.getElementById('idUser');
                
                if (!clienteInput || !endpointInput) return;
                
                const cliente = clienteInput.value.trim();
                const endpoint = endpointInput.value.trim();
                const idUser = idUserInput ? idUserInput.value.trim() : '';
                
                if (!cliente || !endpoint) {
                    showNotification('Erro', 'Por favor, preencha o nome do cliente e o endpoint', 'error');
                    return;
                }
                
                const btn = createKeyBtn;
                const originalText = btn.innerHTML;
                
                try {
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Gerando...';
                    btn.disabled = true;
                    
                    const keyData = {
                        cliente,
                        endpoint,
                        idUser: idUser || null
                    };
                    
                    const newKey = await this.createKey(keyData);
                    
                    // Mostrar a chave gerada
                    const newKeyValue = document.getElementById('newKeyValue');
                    const newKeyDisplay = document.getElementById('newKeyDisplay');
                    if (newKeyValue) newKeyValue.textContent = newKey.keygen;
                    if (newKeyDisplay) newKeyDisplay.classList.add('show');
                    
                    // Preencher campo de ativação com a nova chave
                    const keygenInput = document.getElementById('keygen');
                    if (keygenInput) keygenInput.value = newKey.keygen;
                    
                    showNotification('API Key Criada!', `Chave gerada com sucesso para ${cliente}`, 'success');
                    
                    // Scroll suave para a chave gerada
                    if (newKeyDisplay) {
                        newKeyDisplay.scrollIntoView({ 
                            behavior: 'smooth',
                            block: 'center'
                        });
                    }
                    
                    // Limpar campos
                    clienteInput.value = '';
                    endpointInput.value = '';
                    if (idUserInput) idUserInput.value = '';
                    
                } catch (error) {
                    showNotification('Erro', `Falha ao criar chave: ${error.message}`, 'error');
                } finally {
                    btn.innerHTML = originalText;
                    btn.disabled = false;
                }
            });
        }

        // Ativar/Desativar chave
        const toggleKeyBtn = document.getElementById('toggleKeyBtn');
        if (toggleKeyBtn) {
            toggleKeyBtn.addEventListener('click', async () => {
                const keygenInput = document.getElementById('keygen');
                const actionSelect = document.getElementById('action');
                
                if (!keygenInput || !actionSelect) return;
                
                const keygen = keygenInput.value.trim();
                const action = actionSelect.value;
                
                if (!keygen) {
                    showNotification('Erro', 'Por favor, insira uma chave', 'error');
                    return;
                }
                
                const btn = toggleKeyBtn;
                const originalText = btn.innerHTML;
                const activate = action === 'activate';
                
                try {
                    btn.innerHTML = activate 
                        ? '<i class="fas fa-spinner fa-spin"></i> Ativando...' 
                        : '<i class="fas fa-spinner fa-spin"></i> Desativando...';
                    btn.disabled = true;
                    
                    const success = await this.toggleKeyStatus(keygen, activate);
                    
                    const toggleResponse = document.getElementById('toggleResponse');
                    let resultHTML;
                    if (success) {
                        resultHTML = `
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div style="width: 12px; height: 12px; background: #10b981; border-radius: 50%;"></div>
                                <div>
                                    <strong style="color: #10b981;">Sucesso!</strong><br>
                                    Chave ${activate ? 'ativada' : 'desativada'} com sucesso
                                </div>
                            </div>
                        `;
                        showNotification(
                            `Chave ${activate ? 'Ativada' : 'Desativada'}`,
                            `Status da chave atualizado com sucesso`,
                            'success'
                        );
                    } else {
                        resultHTML = `
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div style="width: 12px; height: 12px; background: #ef4444; border-radius: 50%;"></div>
                                <div>
                                    <strong style="color: #ef4444;">Erro!</strong><br>
                                    Chave não encontrada no sistema
                                </div>
                            </div>
                        `;
                        showNotification('Erro', 'Chave não encontrada no sistema', 'error');
                    }
                    
                    if (toggleResponse) toggleResponse.innerHTML = resultHTML;
                    
                } catch (error) {
                    const toggleResponse = document.getElementById('toggleResponse');
                    if (toggleResponse) {
                        toggleResponse.innerHTML = `
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div style="width: 12px; height: 12px; background: #ef4444; border-radius: 50%;"></div>
                                <div>
                                    <strong style="color: #ef4444;">Erro!</strong><br>
                                    Falha ao atualizar status da chave
                                </div>
                            </div>
                        `;
                    }
                    showNotification('Erro', 'Falha ao atualizar status da chave', 'error');
                } finally {
                    btn.innerHTML = originalText;
                    btn.disabled = false;
                }
            });
        }

        // Validar chave
        const validateKeyBtn = document.getElementById('validateKeyBtn');
        if (validateKeyBtn) {
            validateKeyBtn.addEventListener('click', async () => {
                const validateKeyInput = document.getElementById('validateKey');
                if (!validateKeyInput) return;
                
                const keygen = validateKeyInput.value.trim();
                
                if (!keygen) {
                    showNotification('Erro', 'Por favor, insira uma chave para validação', 'error');
                    return;
                }
                
                const btn = validateKeyBtn;
                const originalText = btn.innerHTML;
                
                try {
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Validando...';
                    btn.disabled = true;
                    
                    const result = await this.validateKey(keygen);
                    
                    const validationResult = document.getElementById('validationResult');
                    let resultHTML;
                    if (result.valid && result.data) {
                        const key = result.data;
                        resultHTML = `
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                                <div style="width: 12px; height: 12px; background: #10b981; border-radius: 50%;"></div>
                                <div>
                                    <strong style="color: #10b981;">API Key Válida!</strong><br>
                                    Status: ${key.status ? 'Ativa' : 'Inativa'}
                                </div>
                            </div>
                            <div style="background: var(--bg-secondary); padding: 12px; border-radius: 8px; margin-top: 10px;">
                                <strong style="color: var(--text-primary);">Detalhes:</strong><br>
                                <div style="margin-top: 8px;">
                                    <div><strong>Cliente:</strong> ${key.cliente || 'N/A'}</div>
                                    <div><strong>Endpoint:</strong> <code style="color: #60a5fa;">${key.endpoint || 'N/A'}</code></div>
                                    <div><strong>Criação:</strong> ${this.formatDate(key.dateTime)}</div>
                                    <div><strong>ID Usuário:</strong> ${key.idUser || 'Não informado'}</div>
                                </div>
                            </div>
                        `;
                        showNotification('Validação Bem-sucedida', result.message, 'success');
                    } else {
                        resultHTML = `
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div style="width: 12px; height: 12px; background: #ef4444; border-radius: 50%;"></div>
                                <div>
                                    <strong style="color: #ef4444;">API Key Inválida!</strong><br>
                                    ${result.message}
                                </div>
                            </div>
                            <div style="background: rgba(239, 68, 68, 0.1); padding: 12px; border-radius: 8px; margin-top: 10px; border-left: 4px solid #ef4444;">
                                <strong style="color: var(--text-primary);">Ação:</strong><br>
                                <span style="color: #fca5a5;">Verifique se a chave está correta e se foi cadastrada no sistema.</span>
                            </div>
                        `;
                        showNotification('Validação Falhou', result.message, 'error');
                    }
                    
                    if (validationResult) validationResult.innerHTML = resultHTML;
                    
                } catch (error) {
                    const validationResult = document.getElementById('validationResult');
                    if (validationResult) {
                        validationResult.innerHTML = `
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div style="width: 12px; height: 12px; background: #ef4444; border-radius: 50%;"></div>
                                <div>
                                    <strong style="color: #ef4444;">Erro na Validação!</strong><br>
                                    Falha ao conectar com o servidor
                                </div>
                            </div>
                        `;
                    }
                    showNotification('Erro', 'Falha ao validar chave', 'error');
                } finally {
                    btn.innerHTML = originalText;
                    btn.disabled = false;
                }
            });
        }
    }

    startAutoRefresh() {
        // Atualizar automaticamente a cada 30 segundos
        setInterval(async () => {
            await this.fetchKeys();
        }, 30000);
    }
}

// Função para copiar chave
function copyKey() {
    const keyValue = document.getElementById('newKeyValue');
    if (!keyValue) return;
    
    navigator.clipboard.writeText(keyValue.textContent).then(() => {
        showNotification('Copiado!', 'Chave copiada para a área de transferência', 'success');
    });
}

// Inicialização do sistema
document.addEventListener('DOMContentLoaded', async () => {
    // Inicializar tema
    const themeManager = new ThemeManager();
    
    // Inicializar sistema de emails
    const emailSystem = new EmailSystem();
    
    // Inicializar sistema de chaves
    window.apiKeySystem = new ApiKeyManagementSystem();
    
    // Preencher campos com exemplo após carregar
    setTimeout(async () => {
        await window.apiKeySystem.fetchKeys();
        if (window.apiKeySystem.keys.length > 0) {
            const keygenInput = document.getElementById('keygen');
            const validateKeyInput = document.getElementById('validateKey');
            
            if (keygenInput) keygenInput.value = window.apiKeySystem.keys[0].keygen;
            if (validateKeyInput) validateKeyInput.value = window.apiKeySystem.keys[0].keygen;
        }
    }, 1000);

    // Notificação inicial
    setTimeout(() => {
        showNotification('Bem-vindo!', 'GSInfo carregado com sucesso', 'success');
    }, 500);
    
    // Adicionar hover animations
    document.querySelectorAll('.stat-card, .module-card').forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-4px)';
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0)';
        });
    });
    
    // Search functionality
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            if (window.apiKeySystem) {
                window.apiKeySystem.searchTerm = searchTerm;
                window.apiKeySystem.fetchKeys();
            }
        });
    }
});

// Adicionar estilos CSS para animações
const style = document.createElement('style');
style.textContent = `
    .stat-updated {
        animation: pulse 0.5s ease-in-out;
    }
    
    .table-updated tr {
        animation: fadeIn 0.3s ease-in-out;
    }
    
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
    }
    
    @keyframes fadeIn {
        from { opacity: 0.5; transform: translateY(-5px); }
        to { opacity: 1; transform: translateY(0); }
    }
    
    .fa-spinner {
        animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;
document.head.appendChild(style);