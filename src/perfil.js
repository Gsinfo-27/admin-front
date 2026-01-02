
const API_BASE_URL = 'http://localhost:8084/api/user'; // Substitua pelo seu backend

// Elementos do DOM
const themeToggle = document.getElementById('themeToggle');
const tabButtons = document.querySelectorAll('.tab-button');
const contentSections = document.querySelectorAll('.content-section');
const createUserModal = document.getElementById('createUserModal');
const editAvatarModal = document.getElementById('editAvatarModal');
const currentPasswordInput = document.getElementById('currentPassword');
const newPasswordInput = document.getElementById('newPassword');
const confirmPasswordInput = document.getElementById('confirmPassword');
const strengthFill = document.getElementById('strengthFill');
const strengthText = document.getElementById('strengthText');

// ID do usuário logado (substitua com lógica real)
const LOGGED_USER_ID = 'COLOQUE_O_ID_AQUI';
const LOGGED_USER_NAME = localStorage.getItem("usuario")

// =====================================
// Tema dark/light
// =====================================
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');
    const icon = themeToggle.querySelector('i');
    if (document.body.classList.contains('dark-theme')) {
        icon.className = 'fas fa-sun';
        localStorage.setItem('theme', 'dark');
    } else {
        icon.className = 'fas fa-moon';
        localStorage.setItem('theme', 'light');
    }
});
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
    document.body.classList.add('dark-theme');
    themeToggle.querySelector('i').className = 'fas fa-sun';
}

// =====================================
// Sistema de Tabs
// =====================================
tabButtons.forEach(button => {
    button.addEventListener('click', () => {
        const tabId = button.getAttribute('data-tab');
        tabButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        contentSections.forEach(section => {
            if (section.id === `${tabId}-tab`) {
                section.style.display = 'block';
                section.classList.add('fade-in');
            } else {
                section.style.display = 'none';
            }
        });
    });
});

// =====================================
// Abrir/Fechar Modais
// =====================================
document.getElementById('editAvatarBtn').addEventListener('click', () => editAvatarModal.classList.add('active'));
document.getElementById('createUserBtn').addEventListener('click', () => createUserModal.classList.add('active'));
document.getElementById('quickCreateUser').addEventListener('click', () => {
    tabButtons[1].click();
    setTimeout(() => createUserModal.classList.add('active'), 300);
});
document.getElementById('quickChangePassword').addEventListener('click', () => tabButtons[2].click());
document.getElementById('quickEditProfile').addEventListener('click', () => {
    tabButtons[0].click();
    editProfileMode();
});

document.querySelectorAll('.modal-close, .modal-overlay').forEach(el => {
    el.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay') ||
            e.target.classList.contains('modal-close') ||
            e.target.closest('.modal-close')) {
            createUserModal.classList.remove('active');
            editAvatarModal.classList.remove('active');
        }
    });
});

document.getElementById('cancelCreateUser').addEventListener('click', () => createUserModal.classList.remove('active'));
document.getElementById('cancelEditAvatar').addEventListener('click', () => editAvatarModal.classList.remove('active'));
document.getElementById('cancelPassword').addEventListener('click', () => {
    currentPasswordInput.value = '';
    newPasswordInput.value = '';
    confirmPasswordInput.value = '';
    strengthFill.style.width = '0%';
    strengthText.textContent = 'Digite sua senha';
});

// =====================================
// Força da senha
// =====================================
newPasswordInput.addEventListener('input', function () {
    const password = this.value;
    let strength = 0;
    let text = 'Digite sua senha';
    if (password.length > 0) {
        strength += 20;
        if (password.length >= 8) strength += 20;
        if (/[A-Z]/.test(password)) strength += 20;
        if (/[a-z]/.test(password)) strength += 20;
        if (/[0-9]/.test(password)) strength += 10;
        if (/[^A-Za-z0-9]/.test(password)) strength += 10;

        strengthFill.style.width = `${strength}%`;
        if (strength < 40) {
            strengthFill.style.backgroundColor = 'var(--danger-color)';
            text = 'Fraca';
        } else if (strength < 70) {
            strengthFill.style.backgroundColor = 'var(--warning-color)';
            text = 'Média';
        } else {
            strengthFill.style.backgroundColor = 'var(--secondary-color)';
            text = 'Forte';
        }
    } else {
        strengthFill.style.width = '0%';
    }
    strengthText.textContent = text;
});

// =====================================
// Carregar Perfil
// =====================================
async function loadProfile() {

    try {
        const response = await fetch(`${API_BASE_URL}/check-user?userName=${LOGGED_USER_NAME}`);

        // if (!response.ok) throw new Error('Erro ao buscar usuário');
        const person = await response.json();
        document.querySelector('.profile-name').textContent = person.name;
        document.querySelector('.profile-role').textContent = person.role;
    } catch (error) {
        console.error(error);
        alert('Não foi possível carregar os dados do usuário');
    }
}
loadProfile();

// =====================================
// Criar Usuário
// =====================================
document.getElementById('createUserForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const data = {
        name: document.getElementById('name-user').value,
        email: document.getElementById('user-email').value,
        lastName: document.getElementById('user-lastName').value,
        userName: document.getElementById('user-name').value,
        role: document.getElementById('user-role').value,
        senha: document.getElementById('user-password').value
    };

    try {
        const response = await fetch(`${API_BASE_URL}/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Erro ao criar usuário');
        alert('Usuário criado com sucesso!');
        createUserModal.classList.remove('active');
        this.reset();
        listUsers();
    } catch (error) {
        console.error(error);
        alert('Falha ao criar usuário.');
    }
});

/*

function users() {
   
        const usersTab = document.getElementById("users-tab");
        const usersList = usersTab.querySelector(".users-list");
        const createUserBtn = document.getElementById("createUserBtn");

        // Função para carregar usuários
        async function loadUsers() {
            try {
                const response = await fetch("/api/users"); // endpoint para pegar todos os usuários
                if (!response.ok) throw new Error("Falha ao carregar usuários");
                const users = await response.json();

                usersList.innerHTML = ""; // limpa lista antes de renderizar

                users.forEach(user => {
                    const userItem = document.createElement("div");
                    userItem.classList.add("user-item");

                    // Avatar (iniciais)
                    const initials = user.nome.split(" ").map(n => n[0]).join("").toUpperCase();
                    const avatar = `<div class="user-avatar">${initials}</div>`;

                    // Informações
                    const info = `
                    <div class="user-info">
                        <div class="user-name">${user.name}</div>
                        <div class="user-email">${user.email}</div>
                    </div>
                `;

                    // Papel
                    const roleColors = {
                        "ADMIN": "var(--primary-color)",
                        "USER": "var(--secondary-color)",
                      
                    };
                    const role = `<span class="user-role" style="background-color: ${roleColors[user.role] || "#777"};">${user.role}</span>`;

                    // Ações
                    const actions = `
                    <div class="user-actions">
                        <button class="user-action-btn edit" title="Editar">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="user-action-btn delete" title="Remover">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `;

                    userItem.innerHTML = avatar + info + role + actions;
                    usersList.appendChild(userItem);

                    // Eventos de edição e exclusão
                    userItem.querySelector(".edit").addEventListener("click", () => editUser(user));
                    userItem.querySelector(".delete").addEventListener("click", () => deleteUser(user.id));
                });
            } catch (err) {
                console.error(err);
                alert("Erro ao carregar usuários.");
            }
        }

        // Função para criar novo usuário
        createUserBtn.addEventListener("click", () => {
            const nome = prompt("Nome do usuário:");
            const email = prompt("Email:");
            const role = prompt("Papel (Admin, Gerente, Desenvolvedor):");

            if (nome && email && role) {
                fetch("/api/users", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ nome, email, role })
                })
                    .then(res => {
                        if (!res.ok) throw new Error("Erro ao criar usuário");
                        return res.json();
                    })
                    .then(() => loadUsers())
                    .catch(err => alert(err.message));
            }
        });

        // Função de edição
        async function editUser(user) {
            const nome = prompt("Editar nome:", user.nome);
            const email = prompt("Editar email:", user.email);
            const role = prompt("Editar papel (Admin, Gerente, Desenvolvedor):", user.role);

            if (nome && email && role) {
                try {
                    const response = await fetch(`/api/users/${user.id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ nome, email, role })
                    });
                    if (!response.ok) throw new Error("Erro ao atualizar usuário");
                    loadUsers();
                } catch (err) {
                    alert(err.message);
                }
            }
        }

        // Função de exclusão
        async function deleteUser(userId) {
            if (confirm("Deseja realmente remover este usuário?")) {
                try {
                    const response = await fetch(`/api/users/${userId}`, { method: "DELETE" });
                    if (!response.ok) throw new Error("Erro ao remover usuário");
                    loadUsers();
                } catch (err) {
                    alert(err.message);
                }
            }
        }

        // Inicializa
        loadUsers();

}
*/
// =====================================
// Listar Usuários
// =====================================
async function listUsers() {
    try {
        const response = await fetch(`${API_BASE_URL}/users`);


        const users = await response.json();

        const usersList = document.querySelector('.users-list');
        usersList.innerHTML = '';
        users.forEach(user => {
            const userDiv = document.createElement('div');
            userDiv.className = 'user-item';
            userDiv.innerHTML = `
               <div class="user-avatar">
  ${`${user.name?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()}
</div>
 
                <div class="user-info">
                    <div class="user-name">${user.name}</div>
                    <div class="user-email">${user.email}</div>
                </div>
                <span class="user-role">${user.role}</span>
                <div class="user-actions">
                    <button class="user-action-btn" title="Editar"><i class="fas fa-edit"></i></button>
                    <button class="user-action-btn delete" title="Remover"><i class="fas fa-trash"></i></button>
                </div>
            `;
            usersList.appendChild(userDiv);

            userDiv.querySelector('.delete').addEventListener('click', async () => {
                if (confirm(`Deseja remover ${user.nome}?`)) {
                    await deleteUser(user.id);
                }
            });
        });
    } catch (error) {
        console.error(error);
        alert('Falha ao carregar usuários.');
    }
}
async function deleteUser(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${id}`, { method: 'DELETE' });


        listUsers();
    } catch (error) {
        console.error(error);
        alert('Falha ao remover usuário.');
    }
}
//listUsers();

// =====================================
// Alterar Senha
// =====================================
document.getElementById('savePassword').addEventListener('click', async function () {
    const dto = {
        id: LOGGED_USER_ID,
        senhaAtual: currentPasswordInput.value,
        novaSenha: newPasswordInput.value
    };

    try {
        const response = await fetch(`${API_BASE_URL}/me/password`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dto)
        });
        if (!response.ok) throw new Error('Erro ao alterar senha');
        alert('Senha alterada com sucesso!');
        currentPasswordInput.value = '';
        newPasswordInput.value = '';
        confirmPasswordInput.value = '';
        strengthFill.style.width = '0%';
        strengthText.textContent = 'Digite sua senha';
    } catch (error) {
        console.error(error);
        alert('Falha ao alterar senha.');
    }
});

// =====================================
// Upload Avatar
// =====================================
document.getElementById('saveAvatar').addEventListener('click', async function () {
    const fileInput = document.getElementById('avatarUpload');
    if (!fileInput.files[0]) return alert('Selecione uma imagem');

    const formData = new FormData();
    formData.append('id', LOGGED_USER_ID);
    formData.append('file', fileInput.files[0]);

    try {
        const response = await fetch(`${API_BASE_URL}/upload-image`, {
            method: 'POST',
            body: formData
        });
        if (!response.ok) throw new Error('Erro ao enviar imagem');
        alert('Avatar atualizado com sucesso!');
        editAvatarModal.classList.remove('active');
    } catch (error) {
        console.error(error);
        alert('Falha ao atualizar avatar.');
    }
});

// =====================================
// Modo de edição de perfil
// =====================================
function editProfileMode() {
    const formGroups = document.querySelectorAll('#profile-tab .form-group');
    formGroups.forEach(group => {
        const currentValue = group.querySelector('.form-input').textContent;
        const label = group.querySelector('.form-label').textContent;
        group.innerHTML = `
            <label class="form-label">${label}</label>
            <input type="text" class="form-input" value="${currentValue.trim()}">
        `;
    });

    const editBtn = document.getElementById('editProfileBtn');
    editBtn.innerHTML = '<i class="fas fa-save"></i>Salvar Alterações';
    editBtn.removeEventListener('click', editProfileMode);
    editBtn.addEventListener('click', saveProfile);
}

function saveProfile() {

    location.reload();
}

document.addEventListener("DOMContentLoaded", async () => {
    const profileTab = document.getElementById("profile-tab");
    const editBtn = document.getElementById("editProfileBtn");

    await listUsers()
    // Função para carregar perfil do usuário
    async function loadUserProfile() {
        try {
            const response = await fetch(`${API_BASE_URL}/check-user?userName=${LOGGED_USER_NAME}`);


            if (!response.ok) throw new Error("Falha ao carregar perfil");

            const user = await response.json();

            // Preencher campos
            const fields = profileTab.querySelectorAll(".form-group .form-input");
            fields[0].textContent = user.name || "";
            fields[1].textContent = user.email || "";
            fields[2].textContent = user.lastName || "";
            fields[3].textContent = user.username || "";
            fields[4].textContent = user.role || "";
        } catch (err) {
            console.error(err);

        }
    }

    // Função para habilitar edição inline
    function enableEditing() {
        const fields = profileTab.querySelectorAll(".form-group .form-input");
        fields.forEach((field, index) => {
            const input = document.createElement("input");
            input.type = "text";
            input.value = field.textContent;
            input.style.width = "100%";
            field.textContent = "";
            field.appendChild(input);
        });

        editBtn.textContent = "Salvar Perfil";
        editBtn.removeEventListener("click", enableEditing);
        editBtn.addEventListener("click", saveProfile);
    }

    // Função para salvar perfil
    async function saveProfile() {
        const fields = profileTab.querySelectorAll(".form-group .form-input input");

        const updatedUser = {
            nome: fields[0].value,
            email: fields[1].value,
            apelido: fields[2].value,
            username: fields[3].value,
            nivel: fields[4].value
        };

        try {
            const response = await fetch("/api/user/me", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedUser)
            });

            if (!response.ok) throw new Error("Falha ao salvar perfil");

            alert("Perfil atualizado com sucesso!");
            loadUserProfile(); // Recarrega os campos
            editBtn.textContent = "Editar Perfil";
            editBtn.removeEventListener("click", saveProfile);
            editBtn.addEventListener("click", enableEditing);
        } catch (err) {
            console.error(err);
            alert("Erro ao salvar perfil.");
        }
    }

    // Inicializa
    loadUserProfile();
    editBtn.addEventListener("click", enableEditing);
});


// =====================================
// Botão voltar
// =====================================
document.querySelector('.back-button').addEventListener('click', function () {
    if (confirm('Tem certeza que deseja sair? As alterações não salvas serão perdidas.')) {
        window.history.back();
    }
});

