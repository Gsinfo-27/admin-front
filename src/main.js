


        document.addEventListener('DOMContentLoaded', function() {
            // Sistema de Tema Único - Full Dark ou Full Light
            const themeToggle = document.getElementById('themeToggle');
            const themeIcon = themeToggle.querySelector('i');
            
            // Inicializar tema
            function initTheme() {
                const savedTheme = localStorage.getItem('dashboardTheme');
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                
                // Se não houver tema salvo, usar preferência do sistema
                if (!savedTheme) {
                    if (prefersDark) {
                        enableDarkMode();
                    } else {
                        enableLightMode();
                    }
                } else {
                    // Usar tema salvo
                    if (savedTheme === 'dark') {
                        enableDarkMode();
                    } else {
                        enableLightMode();
                    }
                }
            }


            

            
            function enableDarkMode() {
                document.body.classList.add('dark-theme');
                themeIcon.className = 'fas fa-sun';
                themeToggle.title = 'Alternar para tema claro';
                localStorage.setItem('dashboardTheme', 'dark');
            }
            
            function enableLightMode() {
                document.body.classList.remove('dark-theme');
                themeIcon.className = 'fas fa-moon';
                themeToggle.title = 'Alternar para tema escuro';
                localStorage.setItem('dashboardTheme', 'light');
            }
            
            function toggleTheme() {
                if (document.body.classList.contains('dark-theme')) {
                    enableLightMode();
                } else {
                    enableDarkMode();
                }
            }
            
            // Event listener para o botão de tema
            themeToggle.addEventListener('click', toggleTheme);
            
            // Menu toggle para mobile
            const menuToggle = document.getElementById('menuToggle');
            const sidebar = document.querySelector('.sidebar');
            
            if (menuToggle && sidebar) {
                menuToggle.addEventListener('click', function() {
                    sidebar.classList.toggle('active');
                });
                
                // Fechar menu ao clicar fora (mobile)
                document.addEventListener('click', function(event) {
                    if (window.innerWidth <= 1024 && 
                        !sidebar.contains(event.target) && 
                        !menuToggle.contains(event.target) &&
                        sidebar.classList.contains('active')) {
                        sidebar.classList.remove('active');
                    }
                });
            }
            
            // Notificações
            const notificationBtn = document.getElementById('notificationBtn');
            if (notificationBtn) {
                notificationBtn.addEventListener('click', function() {
                    showNotification('Você tem 3 notificações não lidas');
                    // Remover badge após clique
                    const badge = this.querySelector('.notification-badge');
                    if (badge) {
                        badge.style.opacity = '0';
                        setTimeout(() => badge.remove(), 300);
                    }
                });
            }
            
            // Sistema de navegação
            const navItems = document.querySelectorAll('.nav-item');
            navItems.forEach(item => {
                item.addEventListener('click', function(e) {
                    e.preventDefault();
                    
                    // Remover classe active de todos
                    navItems.forEach(nav => nav.classList.remove('active'));
                    
                    // Adicionar classe active ao item clicado
                    this.classList.add('active');
                    
                    // Fechar menu mobile se aberto
                    if (window.innerWidth <= 1024 && sidebar.classList.contains('active')) {
                        sidebar.classList.remove('active');
                    }
                    
                    // Simular mudança de conteúdo
                    const section = this.querySelector('.nav-label').textContent;
                    showNotification(`Carregando ${section}...`);
                });
            });
            
            // Cards de aplicativos
            const appCards = document.querySelectorAll('.app-card');
            appCards.forEach(card => {
                card.addEventListener('click', function() {
                    const appName = this.querySelector('.app-name').textContent;
                    showNotification(`Abrindo detalhes de "${appName}"`);
                    
                    // Adicionar efeito visual
                    appCards.forEach(c => c.style.borderColor = '');
                    this.style.borderColor = 'var(--primary-color)';
                });
            });
            
            // Cards de estatísticas
            const statCards = document.querySelectorAll('.stat-card');
            statCards.forEach((card, index) => {
                // Animar entrada
                setTimeout(() => {
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, index * 100);
                
                // Efeito de clique
                card.addEventListener('click', function() {
                    const title = this.querySelector('.stat-title').textContent;
                    showNotification(`Mostrando detalhes de ${title}`);
                });
            });
            
            // Sistema de notificações toast
            function showNotification(message) {
                // Remover notificação anterior se existir
                const existing = document.querySelector('.notification-toast');
                if (existing) existing.remove();
                
                // Criar notificação
                const toast = document.createElement('div');
                toast.className = 'notification-toast';
                toast.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <i class="fas fa-info-circle" style="color: var(--primary-color);"></i>
                        <span>${message}</span>
                    </div>
                `;
                
                // Estilos
                toast.style.cssText = `
                    position: fixed;
                    bottom: 20px;
                    right: 20px;
                    background-color: var(--card-background);
                    color: var(--text-primary);
                    padding: 1rem 1.5rem;
                    border-radius: var(--radius);
                    box-shadow: var(--shadow-lg);
                    z-index: 1000;
                    animation: slideInUp 0.3s ease;
                    border-left: 4px solid var(--primary-color);
                    max-width: 320px;
                `;
                
                document.body.appendChild(toast);
                
                // Adicionar animação se não existir
                if (!document.querySelector('#toast-animation')) {
                    const style = document.createElement('style');
                    style.id = 'toast-animation';
                    style.textContent = `
                        @keyframes slideInUp {
                            from { transform: translateY(100%); opacity: 0; }
                            to { transform: translateY(0); opacity: 1; }
                        }
                        @keyframes slideOutDown {
                            from { transform: translateY(0); opacity: 1; }
                            to { transform: translateY(100%); opacity: 0; }
                        }
                    `;
                    document.head.appendChild(style);
                }
                
                // Remover após 3 segundos
                setTimeout(() => {
                    toast.style.animation = 'slideOutDown 0.3s ease';
                    setTimeout(() => toast.remove(), 300);
                }, 3000);
            }
            
            // Inicializar
            initTheme();
            
            // Atualizar dados periodicamente (simulação)
            function updateStats() {
                // Simular atualização de dados
                setTimeout(() => {
                    const activeApps = document.querySelector('.stat-card.success .stat-value');
                    if (activeApps) {
                        const current = parseInt(activeApps.textContent);
                        const change = Math.random() > 0.5 ? 1 : -1;
                        if (current + change >= 0) {
                            activeApps.textContent = current + change;
                        }
                    }
                }, 10000);
            }
            
            // Atualizar a cada 10 segundos
            setInterval(updateStats, 10000);
            
            // Animações iniciais
            setTimeout(() => {
                document.body.style.opacity = '1';
            }, 100);
        });
