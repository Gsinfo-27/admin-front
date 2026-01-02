// Configurações do sistema
const CONFIG = {
    // DEFINA SUA CHAVE PRÉ-DEFINIDA AQUI
    PREDEFINED_KEY: "Bikel",
    API_BASE_URL: "https://administracao.onrender.com", // Ajuste para sua URL da API
    API_ENDPOINT: "/api/user/create"
};

// Elementos da DOM
const activationScreen = document.getElementById('activation-screen');
const registrationScreen = document.getElementById('registration-screen');
const activationForm = document.getElementById('activation-form');
const registrationForm = document.getElementById('registration-form');
const activationMessage = document.getElementById('activation-message');
const registrationMessage = document.getElementById('registration-message');
const backToActivationBtn = document.getElementById('back-to-activation');

// Função para mostrar mensagens
function showMessage(element, message, type = 'info') {
    element.textContent = message;
    element.className = `message ${type}`;
    element.style.display = 'block';
    
    // Auto-esconder mensagens de sucesso após 5 segundos
    if (type === 'success') {
        setTimeout(() => {
            element.style.display = 'none';
        }, 5000);
    }
}

// Função para mudar de tela
function showScreen(screen) {
    activationScreen.classList.remove('active');
    registrationScreen.classList.remove('active');
    screen.classList.add('active');
}

// Validação da chave de ativação
function validateActivationKey(key) {
    return key === CONFIG.PREDEFINED_KEY;
}

// Função para fazer a requisição à API
async function registerUser(userData) {
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}${CONFIG.API_ENDPOINT}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData)
        });

        if (response.ok) {
            const result = await response;
           return result;
        } else {
            return { 
                success: false, 
                error: `Erro no servidor: ${response.status}` 
            };
        }
    } catch (error) {
        return { 
            success: false, 
            error: `Erro de conexão: ${error.message}` 
        };
    }
}

// Event Listeners
activationForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const activationKey = document.getElementById('activation-key').value.trim();
    
    if (!activationKey) {
        showMessage(activationMessage, 'Por favor, insira a chave de ativação', 'error');
        return;
    }
    
    if (validateActivationKey(activationKey)) {
        showMessage(activationMessage, 'Sistema ativado com sucesso!', 'success');
        setTimeout(() => {
            showScreen(registrationScreen);
        }, 1000);
    } else {
        showMessage(activationMessage, 'Chave de ativação inválida!', 'error');
    }
});

registrationForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Validar senhas
    const senha = document.getElementById('user-password').value;
    const confirmarSenha = document.getElementById('confirm-password').value;
    
    if (senha !== confirmarSenha) {
        showMessage(registrationMessage, 'As senhas não coincidem!', 'error');
        return;
    }
    
    // Coletar dados do formulário
    const formData = new FormData(registrationForm);
    const userData = {
        name: document.getElementById('name-user').value,
        email: document.getElementById('user-email').value,
        lastName: document.getElementById('user-lastName').value,
        userName: document.getElementById('user-name').value,
        role: document.getElementById('user-role').value,
        senha: document.getElementById('user-password').value
     
    };


    // Remover campos vazios
    Object.keys(userData).forEach(key => {
        if (userData[key] === '' || userData[key] === null) {
            delete userData[key];
        }
    });
    
    // Mostrar loading
    const submitBtn = registrationForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Registrando...';
    submitBtn.disabled = true;
    
    try {
       const result = await registerUser(userData);
        
        if (result.ok) {
            showMessage(registrationMessage, 'Usuário registrado com sucesso!', 'success');
            registrationForm.reset();
            
            // Voltar para tela de ativação após 3 segundos
            setTimeout(() => {
                showScreen(activationScreen);
                activationForm.reset();
                activationMessage.style.display = 'none';
            }, 3000);
        } else {
            showMessage(registrationMessage, result.error, 'error');
        }
    } catch (error) {
        showMessage(registrationMessage, 'Erro inesperado: ' + error.message, 'error');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

backToActivationBtn.addEventListener('click', function() {
    showScreen(activationScreen);
    registrationMessage.style.display = 'none';
});

// Validação em tempo real das senhas
document.getElementById('confirmarSenha').addEventListener('input', function() {
    const senha = document.getElementById('user-password').value;
    const confirmarSenha = this.value;
    const confirmarSenhaGroup = this.closest('.form-group');
    
    if (confirmarSenha && senha !== confirmarSenha) {
        confirmarSenhaGroup.style.border = '2px solid #dc3545';
        confirmarSenhaGroup.style.borderRadius = '8px';
    } else {
        confirmarSenhaGroup.style.border = 'none';
    }
});

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    showScreen(activationScreen);
    console.log('Sistema de ativação inicializado');
    console.log('Configure a chave pré-definida no arquivo script.js');
});

