// State
let users = [];
let currentPage = 'directory';
let isLoading = false;

// DOM Elements
const pages = document.querySelectorAll('.page');
const navButtons = document.querySelectorAll('.nav-btn');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const resultCount = document.getElementById('resultCount');
const userGrid = document.getElementById('userGrid');
const skeletonGrid = document.getElementById('skeletonGrid');
const statusPanel = document.getElementById('statusPanel');
const statusText = document.getElementById('statusText');
const retryBtn = document.getElementById('retryBtn');
const refreshBtn = document.getElementById('refreshBtn');
const companyGroups = document.getElementById('companyGroups');
const locationGroups = document.getElementById('locationGroups');
const companyCount = document.getElementById('companyCount');
const largestCompany = document.getElementById('largestCompany');
const avgPerCompany = document.getElementById('avgPerCompany');
const cityCount = document.getElementById('cityCount');
const locatedCount = document.getElementById('locatedCount');
const aboutLoaded = document.getElementById('aboutLoaded');
const detailBackdrop = document.getElementById('detailBackdrop');
const detailClose = document.getElementById('detailClose');

// Utility Functions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function getInitials(name) {
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function showPage(name) {
  currentPage = name;
  pages.forEach((page) => page.classList.toggle("active", page.id === name));
  navButtons.forEach((button) =>
    button.classList.toggle("active", button.dataset.page === name)
  );
  if (window.location.hash.slice(1) !== name) {
    window.location.hash = name;
  }
}

function groupBy(list, keyFor) {
  const groups = new Map();
  list.forEach((user) => {
    const key = keyFor(user) || "Unknown";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(user);
  });
  return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

// Render Functions
function renderGroups(container, groups, emptyLabel) {
  if (groups.length === 0) {
    container.innerHTML = `<p class="empty-state">${escapeHtml(emptyLabel)}</p>`;
    return;
  }

  container.innerHTML = groups
    .map(
      ([key, members]) => `
        <section class="group">
          <header class="group-head">
            <h3>${escapeHtml(key)}</h3>
            <span class="company-badge">${members.length} ${
              members.length === 1 ? "person" : "people"
            }</span>
          </header>
          <ul class="group-members">
            ${members
              .sort((a, b) => a.name.localeCompare(b.name))
              .map(
                (user) => `
                  <li class="group-member" tabindex="0" role="button"
                    data-id="${escapeHtml(user.id)}">
                    <span class="avatar small">${escapeHtml(
                      getInitials(user.name)
                    )}</span>
                    <span class="member-text">
                      <strong>${escapeHtml(user.name)}</strong>
                      <span class="muted">${escapeHtml(user.email)}</span>
                    </span>
                  </li>
                `
              )
              .join("")}
          </ul>
        </section>
      `
    )
    .join("");
}

function renderUsers() {
  const searchTerm = searchInput.value.toLowerCase();
  const sortBy = sortSelect.value;
  
  let filteredUsers = users.filter(user => {
    return user.name.toLowerCase().includes(searchTerm) ||
           user.username.toLowerCase().includes(searchTerm) ||
           user.email.toLowerCase().includes(searchTerm) ||
           (user.company?.name || '').toLowerCase().includes(searchTerm);
  });

  // Sort users
  filteredUsers.sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'name-desc':
        return b.name.localeCompare(a.name);
      case 'company':
        return (a.company?.name || '').localeCompare(b.company?.name || '');
      case 'city':
        return (a.address?.city || '').localeCompare(b.address?.city || '');
      default:
        return 0;
    }
  });

  resultCount.textContent = filteredUsers.length > 0 
    ? `Showing ${filteredUsers.length} of ${users.length} users`
    : 'No users found';

  if (filteredUsers.length === 0) {
    userGrid.innerHTML = `<p class="empty-state">No users match your search criteria.</p>`;
    return;
  }

  userGrid.innerHTML = filteredUsers
    .map(user => `
      <div class="user-card" tabindex="0" role="button" data-id="${user.id}">
        <div class="card-head">
          <div class="avatar">${getInitials(user.name)}</div>
          <div>
            <h3>${escapeHtml(user.name)}</h3>
            <p class="muted">@${escapeHtml(user.username)}</p>
          </div>
        </div>
        <ul class="card-meta">
          <li>
            <span>📧</span>
            <span>${escapeHtml(user.email)}</span>
          </li>
          <li>
            <span>🏢</span>
            <span>${escapeHtml(user.company?.name || 'No company')}</span>
          </li>
          <li>
            <span>📍</span>
            <span>${escapeHtml(user.address?.city || 'Unknown location')}</span>
          </li>
        </ul>
        <span class="company-badge">${escapeHtml(user.company?.name || 'Independent')}</span>
      </div>
    `)
    .join('');

  // Add click handlers to user cards
  userGrid.querySelectorAll('.user-card').forEach(card => {
    card.addEventListener('click', () => showUserDetail(parseInt(card.dataset.id)));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showUserDetail(parseInt(card.dataset.id));
      }
    });
  });
}

function renderCompanies() {
  const groups = groupBy(users, (user) => user.company?.name);
  renderGroups(companyGroups, groups, "No companies to show yet.");

  companyCount.textContent = groups.length;
  const biggest = groups.reduce(
    (best, group) => (group[1].length > (best?.[1].length || 0) ? group : best),
    null
  );
  largestCompany.textContent = biggest ? biggest[0] : "–";
  avgPerCompany.textContent = groups.length
    ? (users.length / groups.length).toFixed(1)
    : "0";

  // Add click handlers to group members
  companyGroups.querySelectorAll('.group-member').forEach(member => {
    member.addEventListener('click', () => showUserDetail(parseInt(member.dataset.id)));
    member.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showUserDetail(parseInt(member.dataset.id));
      }
    });
  });
}

function renderLocations() {
  const groups = groupBy(users, (user) => user.address?.city);
  renderGroups(locationGroups, groups, "No locations to show yet.");

  cityCount.textContent = groups.length;
  locatedCount.textContent = users.filter((user) => user.address?.city).length;

  // Add click handlers to group members
  locationGroups.querySelectorAll('.group-member').forEach(member => {
    member.addEventListener('click', () => showUserDetail(parseInt(member.dataset.id)));
    member.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showUserDetail(parseInt(member.dataset.id));
      }
    });
  });
}

function renderAll() {
  renderUsers();
  renderCompanies();
  renderLocations();
  aboutLoaded.textContent = users.length
    ? `${users.length} users loaded at ${new Date().toLocaleTimeString()}`
    : "Not loaded yet";
}

function showUserDetail(userId) {
  const user = users.find(u => u.id === userId);
  if (!user) return;

  document.getElementById('detailName').textContent = user.name;
  document.getElementById('detailUsername').textContent = `@${user.username}`;
  document.getElementById('detailAvatar').textContent = getInitials(user.name);

  const detailList = document.getElementById('detailList');
  detailList.innerHTML = `
    <div class="detail-row">
      <dt>Email</dt>
      <dd>${escapeHtml(user.email)}</dd>
    </div>
    <div class="detail-row">
      <dt>Phone</dt>
      <dd>${escapeHtml(user.phone)}</dd>
    </div>
    <div class="detail-row">
      <dt>Website</dt>
      <dd><a href="https://${user.website}" target="_blank" style="color: var(--accent);">${escapeHtml(user.website)}</a></dd>
    </div>
    <div class="detail-row">
      <dt>Company</dt>
      <dd>${escapeHtml(user.company?.name || 'N/A')}</dd>
    </div>
    <div class="detail-row">
      <dt>Company Catchphrase</dt>
      <dd>${escapeHtml(user.company?.catchphrase || 'N/A')}</dd>
    </div>
    <div class="detail-row">
      <dt>Address</dt>
      <dd>
        ${escapeHtml(user.address?.street || '')}<br>
        ${escapeHtml(user.address?.suite || '')}<br>
        ${escapeHtml(user.address?.city || '')}, ${escapeHtml(user.address?.zipcode || '')}
      </dd>
    </div>
  `;

  detailBackdrop.hidden = false;
  document.body.style.overflow = 'hidden';
}

function hideUserDetail() {
  detailBackdrop.hidden = true;
  document.body.style.overflow = '';
}

// Data Fetching
async function fetchUsers() {
  if (isLoading) return;
  
  isLoading = true;
  statusPanel.hidden = true;
  skeletonGrid.hidden = false;
  userGrid.hidden = true;
  refreshBtn.disabled = true;

  try {
    const response = await fetch('https://jsonplaceholder.typicode.com/users');
    if (!response.ok) throw new Error('Failed to fetch users');
    
    users = await response.json();
    renderAll();
    
    skeletonGrid.hidden = true;
    userGrid.hidden = false;
  } catch (error) {
    statusText.textContent = `Error: ${error.message}. Please try again.`;
    statusPanel.hidden = false;
    retryBtn.hidden = false;
    skeletonGrid.hidden = true;
  } finally {
    isLoading = false;
    refreshBtn.disabled = false;
  }
}

// Event Listeners
navButtons.forEach(button => {
  button.addEventListener('click', () => {
    const page = button.dataset.page;
    showPage(page);
  });
});

searchInput.addEventListener('input', renderUsers);
sortSelect.addEventListener('change', renderUsers);

refreshBtn.addEventListener('click', fetchUsers);
retryBtn.addEventListener('click', fetchUsers);

detailClose.addEventListener('click', hideUserDetail);
detailBackdrop.addEventListener('click', (e) => {
  if (e.target === detailBackdrop) hideUserDetail();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !detailBackdrop.hidden) {
    hideUserDetail();
  }
});

// Handle hash changes for navigation
window.addEventListener('hashchange', () => {
  const hash = window.location.hash.slice(1);
  if (hash && ['directory', 'companies', 'locations', 'about'].includes(hash)) {
    showPage(hash);
  }
});

// Initialize
function init() {
  // Set initial page from hash or default to directory
  const initialPage = window.location.hash.slice(1) || 'directory';
  showPage(initialPage);
  
  // Fetch initial data
  fetchUsers();
}

// Start the app
init();