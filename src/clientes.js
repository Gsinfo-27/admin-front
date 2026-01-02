// ============================
// Variables globais
// ============================
let clients = [];
let filteredClients = [];
const base_url='http://localhost:8084'
// ============================
// DOMContentLoaded
// ============================
document.addEventListener('DOMContentLoaded', async function() {
    const url = `${base_url}/api/test-services/listar-todos`;

    try {
        const dados = await requisicao(url);
        loadData(dados || { cliente1: [], cliente2: [] });
    } catch (err) {
        console.error("Erro ao carregar clientes:", err);
        loadData({ cliente1: [], cliente2: [] });
    } finally {
        // Garantir que event listeners sempre são configurados
        setupEventListeners();
    }
});

// ============================
// Requisição à API
// ============================
async function requisicao(url) {
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error("Erro na requisição:", error);
        return { cliente1: [], cliente2: [] };
    }
}

// ============================
// Carregar dados na tabela
// ============================
function loadData(data) {
    clients = [];
    for (const [clientName, users] of Object.entries(data)) {
        users.forEach(u => u.client = clientName); // marca origem
        clients.push(...users);
    }

    filteredClients = [...clients];

    document.getElementById('loading').style.display = 'none';
    document.getElementById('clientsTable').style.display = 'table';

    updateStats();
    renderTable();
}

// ============================
// Atualizar estatísticas
// ============================
function updateStats() {
    const totalClients = clients.length;
    const activeClients = clients.filter(c => c.habilitar).length;
    const adminClients = clients.filter(c => c.role === 'ADMIN').length;

    const client1Count = clients.filter(c => c.client === 'cliente1').length;
    const client2Count = clients.filter(c => c.client === 'cliente2').length;

    document.getElementById('total-clients').textContent = totalClients;
    document.getElementById('active-clients').textContent = activeClients;
    document.getElementById('admin-clients').textContent = adminClients;

    // Se quiser mostrar contadores individuais, adicione elementos no HTML
    // document.getElementById('client1-count').textContent = client1Count;
    // document.getElementById('client2-count').textContent = client2Count;
}

// ============================
// Configurar event listeners
// ============================
function setupEventListeners() {
    const searchInput = document.getElementById('searchInput');
    const roleFilter = document.getElementById('roleFilter');
    const statusFilter = document.getElementById('statusFilter');
    const genderFilter = document.getElementById('genderFilter');

    const modalOverlay = document.getElementById('modalOverlay');
    const closeModalBtn = document.getElementById('closeModal');

    // Filtros
    searchInput.addEventListener('input', filterClients);
    roleFilter.addEventListener('change', filterClients);
    statusFilter.addEventListener('change', filterClients);
    genderFilter.addEventListener('change', filterClients);

    // Modal
    closeModalBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', function(e) {
        if (e.target === modalOverlay) closeModal();
    });

    // Tornar funções globais para botões
    window.viewClientDetails = viewClientDetails;
    window.editClient = editClient;
    window.deleteClient = deleteClient;
}

// ============================
// Filtrar clientes
// ============================
function filterClients() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const roleValue = document.getElementById('roleFilter').value;
    const statusValue = document.getElementById('statusFilter').value;
    const genderValue = document.getElementById('genderFilter').value;

    filteredClients = clients.filter(client => {
        const matchesSearch =
            client.nome.toLowerCase().includes(searchTerm) ||
            client.apelido.toLowerCase().includes(searchTerm) ||
            client.username.toLowerCase().includes(searchTerm) ||
            client.numeroDocumento.toLowerCase().includes(searchTerm);

        const matchesRole = roleValue === 'all' || client.role === roleValue;
        const matchesStatus = statusValue === 'all' ||
            (statusValue === 'active' && client.habilitar) ||
            (statusValue === 'inactive' && !client.habilitar);
        const matchesGender = genderValue === 'all' || client.sexo === genderValue;

        return matchesSearch && matchesRole && matchesStatus && matchesGender;
    });

    renderTable();
}

// ============================
// Renderizar tabela
// ============================
function renderTable() {
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '';

    if (filteredClients.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center; padding:50px; color:var(--gray);">
                    <i class="fas fa-user-slash" style="font-size:48px; display:block;"></i>
                    <h3>Nenhum cliente encontrado</h3>
                    <p>Tente ajustar os filtros de busca</p>
                </td>
            </tr>
        `;
        return;
    }

    filteredClients.forEach(client => {
        const row = document.createElement('tr');
        const initials = client.nome.charAt(0) + (client.apelido ? client.apelido.charAt(0) : '');
        const birthDate = new Date(client.nascimento);
        const formattedDate = birthDate.toLocaleDateString('pt-PT');
        const contactIcon = client.contactoTipo === 'TELEFONE' ? '<i class="fas fa-phone"></i>' : '<i class="fas fa-envelope"></i>';

        row.innerHTML = `
            <td>
                <div class="user-info">
                    <div class="user-avatar">${initials}</div>
                    <div class="user-name">
                        <h4>${client.nome} ${client.apelido}</h4>
                        <p>${client.sexo === 'M' ? 'Masculino' : 'Feminino'} • ${formattedDate}</p>
                        <small>Origem: ${client.client}</small>
                    </div>
                </div>
            </td>
            <td>${client.username}</td>
            <td>${client.tipoDocumento}: ${client.numeroDocumento}</td>
            <td><span class="role-badge ${client.role === 'ADMIN' ? 'role-admin' : 'role-caixa'}">${client.role}</span></td>
            <td>${contactIcon} ${client.contactoValor}</td>
            <td>
                <div class="status">
                    <div class="status-dot ${client.habilitar ? 'status-active' : 'status-inactive'}"></div>
                    <span>${client.habilitar ? 'Ativo' : 'Inativo'}</span>
                </div>
            </td>
            <td>
                <div class="actions">
                    <button class="action-btn action-view" onclick="viewClientDetails('${client.username}')" title="Ver detalhes">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn action-edit" onclick="editClient('${client.username}')" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn action-delete" onclick="deleteClient('${client.username}')" title="Excluir">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

// ============================
// Modal: Ver detalhes do cliente
// ============================
function viewClientDetails(username) {
    const client = clients.find(c => c.username === username);
    if (!client) return;

    const birthDate = new Date(client.nascimento);
    const formattedDate = birthDate.toLocaleDateString('pt-PT');
    const age = new Date().getFullYear() - birthDate.getFullYear();

    document.getElementById('modalTitle').textContent = `Detalhes: ${client.nome} ${client.apelido}`;
    document.getElementById('modalBody').innerHTML = `
        <div class="client-details">
            <div>
                <h4>Informações Pessoais</h4>
                <p><strong>Nome:</strong> ${client.nome} ${client.apelido}</p>
                <p><strong>Username:</strong> ${client.username}</p>
                <p><strong>Gênero:</strong> ${client.sexo === 'M' ? 'Masculino' : 'Feminino'}</p>
                <p><strong>Data de Nascimento:</strong> ${formattedDate} (${age} anos)</p>

                <h4>Documentação</h4>
                <p><strong>Tipo de Documento:</strong> ${client.tipoDocumento}</p>
                <p><strong>Número do Documento:</strong> ${client.numeroDocumento}</p>
            </div>
            <div>
                <h4>Contacto e Localização</h4>
                <p><strong>Tipo:</strong> ${client.contactoTipo}</p>
                <p><strong>Valor:</strong> ${client.contactoValor}</p>
                <p><strong>País:</strong> ${client.pais}</p>
                <p><strong>Local:</strong> ${client.local}</p>

                <h4>Configurações da Conta</h4>
                <p><strong>Cargo:</strong> ${client.role}</p>
                <p><strong>Status:</strong> ${client.habilitar ? 'Ativo' : 'Inativo'}</p>
                <p><strong>Senha (hash):</strong> ${client.senha.substring(0,20)}...</p>
            </div>
        </div>
    `;
    document.getElementById('modalOverlay').classList.add('active');
}

function closeModal() {
    document.getElementById('modalOverlay').classList.remove('active');
}

// ============================
// Editar e Excluir
// ============================
function editClient(username) {
    alert(`Editar cliente: ${username} (implementar formulário real)`);
}

function deleteClient(username) {
    if (!confirm(`Deseja excluir ${username}?`)) return;

    clients = clients.filter(c => c.username !== username);
    filteredClients = filteredClients.filter(c => c.username !== username);

    updateStats();
    renderTable();
    alert(`Cliente ${username} excluído com sucesso!`);
}
