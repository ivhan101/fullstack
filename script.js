const STORAGE_KEY = 'ipt_demo_v1';
let currentUser = null;

window.db = {
  accounts: [],
  departments: [],
  employees: [],
  requests: []
};

/*  Storage  */

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      Object.assign(db, JSON.parse(raw));
      return;
    } catch {}
  }

  db.accounts = [{
    first: 'Admin',
    last: 'User',
    email: 'admin@example.com',
    password: 'Password123!',
    role: 'admin',
    verified: true
  }];

  db.departments = [
    { id: 1, name: 'Engineering' },
    { id: 2, name: 'HR' }
  ];

  saveToStorage();
}

/* Helpers  */

function findAccount(email) {
  return db.accounts.find(a => a.email === email);
}

function navigateTo(hash) {
  location.hash = hash;
}

/*  Auth State  */

function setAuthState(isAuth, user) {
  document.body.classList.toggle('authenticated', isAuth);
  document.body.classList.toggle('not-authenticated', !isAuth);
  document.body.classList.toggle('is-admin', user?.role === 'admin');

  currentUser = user || null;
  document.getElementById('nav-username').textContent = user ? user.first : '';
}

/*  Routing  */

function handleRouting() {
  const hash = location.hash || '#/';
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  const routes = {
    '#/': 'home-page',
    '#/register': 'register-page',
    '#/verify-email': 'verify-email-page',
    '#/login': 'login-page',
    '#/profile': 'profile-page',
    '#/accounts': 'accounts-page',
    '#/departments': 'departments-page',
    '#/employees': 'employees-page',
    '#/requests': 'requests-page'
  };

  if (['#/profile', '#/requests'].includes(hash) && !currentUser)
    return navigateTo('#/login');

  if (['#/accounts', '#/departments', '#/employees'].includes(hash)
      && currentUser?.role !== 'admin')
    return navigateTo('#/');

  const page = document.getElementById(routes[hash]);
  if (page) page.classList.add('active');

  if (hash === '#/profile') renderProfile();
  if (hash === '#/accounts') renderAccounts();
  if (hash === '#/departments') renderDepartments();
  if (hash === '#/employees') renderEmployees();
  if (hash === '#/requests') renderRequests();
}

/* Registration  */

registerForm.addEventListener('submit', e => {
  e.preventDefault();
  if (findAccount(regEmail.value)) return alert('Email exists');

  db.accounts.push({
    first: regFn.value,
    last: regLn.value,
    email: regEmail.value,
    password: regPw.value,
    role: 'user',
    verified: false
  });

  // mark as pending verification by admin
  localStorage.last_registered_email = regEmail.value;
  saveToStorage();
  navigateTo('#/verify-email');
});

/*  Verification  */

function updateVerifyMsg() {
  const email = localStorage.last_registered_email;
  if (email) {
    verifyMsg.textContent = `Thanks — ${email} is pending admin verification. An administrator will verify your account before you can log in.`;
  } else {
    verifyMsg.textContent = `Your account is pending admin verification. An administrator will verify your account before you can log in.`;
  }
}

/*  Login / Logout  */

loginForm.addEventListener('submit', e => {
  e.preventDefault();
  const user = findAccount(loginEmail.value);
  if (!user || user.password !== loginPw.value || !user.verified) {
    loginError.textContent = 'Invalid credentials or not verified';
    return;
  }
  localStorage.auth_token = user.email;
  setAuthState(true, user);
  navigateTo('#/profile');
});

logoutBtn.addEventListener('click', e => {
  e.preventDefault();
  localStorage.removeItem('auth_token');
  setAuthState(false, null);
  navigateTo('#/');
});

/*  Rendering  */

function renderProfile() {
  profileBox.innerHTML = `
    <p><b>Name:</b> ${currentUser.first} ${currentUser.last}</p>
    <p><b>Email:</b> ${currentUser.email}</p>
    <p><b>Role:</b> ${currentUser.role}</p>
    <button class="btn btn-secondary" onclick="alert('Not implemented')">
      Edit Profile
    </button>
  `;
}

function renderAccounts() {
  const tbody = document.getElementById('accountsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (!db.accounts || db.accounts.length === 0) {
    tbody.innerHTML = '<tr id="noAccountsRow"><td colspan="5" class="text-center text-muted">No accounts.</td></tr>';
    return;
  }

  db.accounts.forEach((a, idx) => {
    const tr = document.createElement('tr');
    const name = `${a.first || ''} ${a.last || ''}`.trim();
    tr.innerHTML = `
      <td>${name}</td>
      <td>${a.email || ''}</td>
      <td>${a.role || ''}</td>
      <td>${a.verified ? '<span class="badge bg-success">Yes</span>' : '<span class="badge bg-secondary">No</span>'}</td>
      <td>
        ${(!a.verified && currentUser?.role === 'admin') ? '<button class="btn btn-sm btn-success me-1 verify-acc">Verify</button>' : ''}
        <button class="btn btn-sm btn-outline-primary me-1 edit-acc">Edit</button>
        <button class="btn btn-sm btn-outline-danger me-1 delete-acc">Delete</button>
      </td>
    `;

    tbody.appendChild(tr);
    tr.querySelector('.edit-acc').addEventListener('click', () => openAccountModal(a, idx));
    const verifyBtnEl = tr.querySelector('.verify-acc');
    if (verifyBtnEl) {
      verifyBtnEl.addEventListener('click', () => {
        if (!confirm(`Verify ${a.email}?`)) return;
        a.verified = true;
        saveToStorage();
        renderAccounts();
      });
    }
    tr.querySelector('.delete-acc').addEventListener('click', () => {
      if (!confirm('Delete account?')) return;
      db.accounts.splice(idx, 1);
      saveToStorage();
      renderAccounts();
    });
  });
}

/* Account Modal / CRUD  */

const accountModalEl = document.getElementById('accountModal');
const accountModal = accountModalEl ? new bootstrap.Modal(accountModalEl) : null;
const accountForm = document.getElementById('accountForm');

function openAccountModal(account, idx) {
  if (!accountForm) return;
  accountForm.dataset.editIndex = typeof idx === 'number' ? String(idx) : '';
  document.getElementById('accFirst').value = account?.first || '';
  document.getElementById('accLast').value = account?.last || '';
  document.getElementById('accEmail').value = account?.email || '';
  document.getElementById('accPassword').value = account?.password || '';
  document.getElementById('accRole').value = account?.role || 'User';
  document.getElementById('accVerified').checked = !!account?.verified;
  accountModal?.show();
}

if (accountForm) {
  accountForm.addEventListener('submit', e => {
    e.preventDefault();
    const idx = accountForm.dataset.editIndex ? Number(accountForm.dataset.editIndex) : -1;
    const acc = {
      first: document.getElementById('accFirst').value.trim(),
      last: document.getElementById('accLast').value.trim(),
      email: document.getElementById('accEmail').value.trim(),
      password: document.getElementById('accPassword').value,
      role: document.getElementById('accRole').value.toLowerCase(),
      verified: document.getElementById('accVerified').checked
    };

    // Simple uniqueness check
    const existing = db.accounts.find((a, i) => a.email === acc.email && i !== idx);
    if (existing) return alert('Email already exists');

    if (idx >= 0) db.accounts[idx] = acc; else db.accounts.push(acc);
    saveToStorage();
    accountModal?.hide();
    renderAccounts();
  });
}

/* Departments  */

function renderDepartments() {
  const tbody = document.getElementById('departmentsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (!db.departments || db.departments.length === 0) {
    tbody.innerHTML = '<tr id="noDepartmentsRow"><td colspan="3" class="text-center text-muted">No departments.</td></tr>';
    return;
  }

  db.departments.forEach((d, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${d.name}</td>
      <td>${d.description || ''}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1 edit-dept">Edit</button>
        <button class="btn btn-sm btn-outline-danger delete-dept">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
    tr.querySelector('.edit-dept').addEventListener('click', () => openDepartmentModal(d, idx));
    tr.querySelector('.delete-dept').addEventListener('click', () => {
      if (!confirm('Delete department?')) return;
      db.departments.splice(idx, 1);
      saveToStorage();
      renderDepartments();
      renderEmployees();
    });
  });
}

const departmentModalEl = document.getElementById('departmentModal');
const departmentModal = departmentModalEl ? new bootstrap.Modal(departmentModalEl) : null;
const departmentForm = document.getElementById('departmentForm');

function openDepartmentModal(dept, idx) {
  if (!departmentForm) return;
  departmentForm.dataset.editIndex = typeof idx === 'number' ? String(idx) : '';
  document.getElementById('deptName').value = dept?.name || '';
  document.getElementById('deptDesc').value = dept?.description || '';
  departmentModal?.show();
}

if (departmentForm) {
  departmentForm.addEventListener('submit', e => {
    e.preventDefault();
    const idx = departmentForm.dataset.editIndex ? Number(departmentForm.dataset.editIndex) : -1;
    const d = {
      id: idx >= 0 && db.departments[idx] ? db.departments[idx].id : (db.departments.reduce((m, r) => Math.max(m, r.id || 0), 0) + 1),
      name: document.getElementById('deptName').value.trim(),
      description: document.getElementById('deptDesc').value.trim()
    };
    if (idx >= 0) db.departments[idx] = d; else db.departments.push(d);
    saveToStorage();
    departmentModal?.hide();
    renderDepartments();
  });
}

/* Employees  */

function renderEmployees() {
  const tbody = document.getElementById('employeesTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (!db.employees || db.employees.length === 0) {
    tbody.innerHTML = '<tr id="noEmployeesRow"><td colspan="5" class="text-center text-muted">No employees.</td></tr>';
    return;
  }

  db.employees.forEach((e, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${e.id || ''}</td>
      <td>${e.name || ''}</td>
      <td>${e.position || ''}</td>
      <td>${e.department || ''}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1 edit-emp">Edit</button>
        <button class="btn btn-sm btn-outline-danger delete-emp">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
    tr.querySelector('.edit-emp').addEventListener('click', () => openEmployeeModal(e, idx));
    tr.querySelector('.delete-emp').addEventListener('click', () => {
      if (!confirm('Delete employee?')) return;
      db.employees.splice(idx, 1);
      saveToStorage();
      renderEmployees();
    });
  });
}

const employeeModalEl = document.getElementById('employeeModal');
const employeeModal = employeeModalEl ? new bootstrap.Modal(employeeModalEl) : null;
const employeeForm = document.getElementById('employeeForm');

function openEmployeeModal(emp, idx) {
  if (!employeeForm) return;
  employeeForm.dataset.editIndex = typeof idx === 'number' ? String(idx) : '';
  document.getElementById('empId').value = emp?.id || '';
  document.getElementById('empName').value = emp?.name || '';
  document.getElementById('empEmail').value = emp?.email || '';
  document.getElementById('empPosition').value = emp?.position || '';
  document.getElementById('empDept').value = emp?.department || '';
  document.getElementById('empHireDate').value = emp?.hireDate || '';
  employeeModal?.show();
}

if (employeeForm) {
  employeeForm.addEventListener('submit', e => {
    e.preventDefault();
    const idx = employeeForm.dataset.editIndex ? Number(employeeForm.dataset.editIndex) : -1;
    const ev = {
      id: document.getElementById('empId').value.trim() || String(Date.now()),
      name: document.getElementById('empName').value.trim(),
      email: document.getElementById('empEmail').value.trim(),
      position: document.getElementById('empPosition').value.trim(),
      department: document.getElementById('empDept').value,
      hireDate: document.getElementById('empHireDate').value
    };
    if (idx >= 0) db.employees[idx] = ev; else db.employees.push(ev);
    saveToStorage();
    employeeModal?.hide();
    renderEmployees();
  });
}

/* Requests  */

function renderRequests() {
  const container = document.getElementById('reqContent');
  if (!container) return;
  const my = db.requests.filter(r => r.user === currentUser?.email);
  if (!my || my.length === 0) {
    container.innerHTML = `
      <p class="text-muted">You have no requests yet.</p>
      <button id="createOneBtn" class="btn btn-success">Create One</button>
    `;
    document.getElementById('createOneBtn')?.addEventListener('click', () => document.getElementById('newRequestBtn')?.click());
    return;
  }

  container.innerHTML = my.map(r => `
    <div class="card mb-2">
      <div class="card-body">
        <h6>${r.type} <small class="text-muted">(${r.status || 'Pending'})</small></h6>
        <ul>${(r.items||[]).map(i=>`<li>${i}</li>`).join('')}</ul>
        <div class="text-muted small">Submitted: ${new Date(r.createdAt).toLocaleString()}</div>
      </div>
    </div>
  `).join('');
}

const requestModalEl = document.getElementById('requestModal');
const requestModal = requestModalEl ? new bootstrap.Modal(requestModalEl) : null;
const requestForm = document.getElementById('requestForm');

function addRequestItemRow(value) {
  const container = document.getElementById('requestItems');
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'input-group mb-2';
  row.innerHTML = `
    <input class="form-control req-item" value="${value || ''}" placeholder="Item description" />
    <button type="button" class="btn btn-outline-danger remove-item">✕</button>
  `;
  container.appendChild(row);
  row.querySelector('.remove-item').addEventListener('click', () => row.remove());
}

document.getElementById('addRequestItem')?.addEventListener('click', () => addRequestItemRow(''));

if (requestForm) {
  requestForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!currentUser) return alert('Login required');
    const type = document.getElementById('reqType').value;
    const items = Array.from(document.querySelectorAll('.req-item')).map(i => i.value).filter(Boolean);
    const r = { id: String(Date.now()), type, items, user: currentUser.email, status: 'Pending', createdAt: Date.now() };
    db.requests.push(r);
    saveToStorage();
    requestModal?.hide();
    navigateTo('#/requests');
  });
}

/* Initialization  */

function init() {
  loadFromStorage();
  const token = localStorage.auth_token;
  if (token) {
    const u = findAccount(token);
    if (u) setAuthState(true, u);
  }

  // Render current page
  handleRouting();

  window.addEventListener('hashchange', handleRouting);

  // Update verify message when showing verify page
  window.addEventListener('hashchange', () => {
    if (location.hash === '#/verify-email') updateVerifyMsg();
  });

  // Ensure modals/forms reset when opened
  document.getElementById('addAccountBtn')?.addEventListener('click', () => openAccountModal(null, -1));
  document.getElementById('addDeptBtn')?.addEventListener('click', () => openDepartmentModal(null, -1));
  document.getElementById('addEmployeeBtn')?.addEventListener('click', () => openEmployeeModal(null, -1));
  document.getElementById('newRequestBtn')?.addEventListener('click', () => {
    document.getElementById('reqType').value = 'Equipment';
    document.getElementById('requestItems').innerHTML = '';
    addRequestItemRow('');
  });

  // initial renders
  renderAccounts();
  renderDepartments();
  renderEmployees();
  renderRequests();
}

document.addEventListener('DOMContentLoaded', init);