class AuthService {
  constructor() {
    this.baseUrl = 'https://administracao.onrender.com';
    this.tokenKey = 'authToken';
    this.roleToPage = {
      ROLE_ADMIN: "data",
    };
  }

  // Método para mostrar loading sutil
  showLoading() {
    const sp = document.getElementById('spiner');
    if (sp) {
      sp.innerHTML = '<div class="spinner-holo"></div>';
    }
  }

  hideLoading() {
    const sp = document.getElementById('spiner');
    if (sp) {
      sp.innerHTML = '';
    }
  }

  async login(username, password) {
    this.showLoading(); // LIGA O LOADING

    const url = `${this.baseUrl}/api/user/login`;
    const user = await this.sessao(username);

    const dto = { userName: username, password: password, role: user.role };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto)
      });


      if (!response.ok) {


        this.showError("Usuário ou senha inválidos!");
        this.hideLoading();
        clear();
        return;
      }

      const data = await response.json();

      if (!data.token) {
        this.showError("Token inválido!");
        this.hideLoading();

        return;
      }

      localStorage.setItem(this.tokenKey, data.token);
      const decoded = this.parseJwt(data.token);

      localStorage.setItem("usuario", dto.userName);
      localStorage.setItem("acessoCadastro", this.acessoLogin(decoded.role));

      await this.sessao(decoded.sub);

      window.location.href = `./dashboard.html`;

    } catch (error) {
      this.showError("Erro ao conectar com o servidor!");
    }

    this.hideLoading(); // DESLIGA O LOADING NO FINAL
  }


  clear() {
    const username = document.getElementById("username");
    const password = document.getElementById("password");
    username.value = ""
    password.value = ""
  }

  async sessao(usuario) {
    let url = `${this.baseUrl}/api/user/check-user?userName=${usuario}`;
    return await this.requisicao(url);
  }

  parseJwt(token) {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;

    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload);
  }

  telas(role) {
    return this.roleToPage[role] || null;
  }

  acessoLogin(role) {
    return role === "ROLE_ADMIN";
  }

  async requisicao(url) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) throw new Error();

      return await response.json();
    } catch (error) {
      console.error("Erro:", error);
    }
  }

  showError(msg) {
   
    let element = document.getElementById("info")
    element.innerText = msg;
    element.style.color = "Red";
    element.style.marginTop = "10px";
    
  }

  initLogin() {
    const form = document.getElementById("login-form");
    const loginBtn = document.getElementById("login-btn");
    const sair = document.getElementById("fechar");



    sair.addEventListener("click", async (e) => {
      e.preventDefault();
      localStorage.clear();
      window.location.href = "./index.html";
    })

    loginBtn.addEventListener("click", async (e) => {
      e.preventDefault();

      const username = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value.trim();

      if (!username || !password) {
        this.showError("Preencha todos os campos!");
        return;
      }

      await this.login(username, password);
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const auth = new AuthService();
  auth.initLogin();
});