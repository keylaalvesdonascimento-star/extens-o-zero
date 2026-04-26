let allLeads = [];
let selectedLeadId = null;

const elements = {
    leadsList: document.getElementById('leads-list'),
    statTotal: document.getElementById('stat-total'),
    statParados: document.getElementById('stat-parados'),
    statFechados: document.getElementById('stat-fechados'),
    filterRegion: document.getElementById('filter-region'),
    moveStage: document.getElementById('move-stage'),
    btnCopyPhones: document.getElementById('btn-copy-phones'),
    btnAddLead: document.getElementById('btn-add-lead'),
    modalNewLead: document.getElementById('modal-new-lead'),
    btnSaveLead: document.getElementById('save-lead'),
    btnCancelLead: document.getElementById('cancel-lead')
};

const state = {
    period: 'hoje',
    tag: 'todos',
    region: 'todas'
};

// --- CORE ---

function init() {
    loadLeads();
    attachListeners();
}

function loadLeads() {
    chrome.storage.local.get(['leads'], (result) => {
        allLeads = result.leads || [];
        render();
    });
}

function attachListeners() {
    // Escuta mudanças de outros scripts (como do content.js)
    chrome.storage.onChanged.addListener((changes) => {
        if (changes.leads) {
            allLeads = changes.leads.newValue;
            render();
        }
    });

    // Filtros de período
    document.querySelectorAll('.period-filters button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.period-filters button').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.period = e.target.dataset.period;
            render();
        });
    });

    // Filtros de etiqueta
    document.querySelectorAll('.tag-filters button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tag-filters button').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.tag = e.target.dataset.tag;
            render();
        });
    });

    // Filtro de região
    elements.filterRegion.addEventListener('change', (e) => {
        state.region = e.target.value;
        render();
    });

    // Modal novo lead
    elements.btnAddLead.addEventListener('click', () => {
        elements.modalNewLead.style.display = 'block';
    });

    elements.btnCancelLead.addEventListener('click', () => {
        elements.modalNewLead.style.display = 'none';
        clearModal();
    });

    elements.btnSaveLead.addEventListener('click', () => {
        saveNewLead();
    });

    // Mover etapa
    elements.moveStage.addEventListener('change', (e) => {
        if (selectedLeadId) {
            updateLeadStage(selectedLeadId, e.target.value);
            elements.moveStage.value = "";
        } else {
            alert('Selecione um lead primeiro clicando no card.');
            elements.moveStage.value = "";
        }
    });

    // Copiar telefones
    elements.btnCopyPhones.addEventListener('click', () => {
        copyFilteredPhones();
    });
}

// --- LOGIC ---

function getFilteredLeads() {
    const now = new Date();
    
    return allLeads.filter(lead => {
        // Filtro período (baseado em dataEntrada)
        const entrada = new Date(lead.dataEntrada);
        const diffDays = (now - entrada) / (1000 * 60 * 60 * 24);
        
        let passPeriod = true;
        if (state.period === 'hoje' && diffDays > 1) passPeriod = false;
        if (state.period === 'semana' && diffDays > 7) passPeriod = false;
        if (state.period === 'mes' && diffDays > 31) passPeriod = false;

        // Filtro etiqueta
        let passTag = true;
        if (state.tag !== 'todos') {
            if (!lead.etiquetas.includes(state.tag)) passTag = false;
        }

        // Filtro região
        let passRegion = true;
        if (state.region !== 'todas') {
            if (lead.regiao !== state.region) passRegion = false;
        }

        return passPeriod && passTag && passRegion;
    });
}

function updateStats(filteredLeads) {
    const now = new Date();
    
    // Total
    elements.statTotal.innerText = filteredLeads.length;

    // Parados (2 ou mais dias sem interação)
    const parados = filteredLeads.filter(l => {
        const last = new Date(l.ultimaInteracao);
        const diff = (now - last) / (1000 * 60 * 60 * 24);
        return diff >= 2;
    }).length;
    elements.statParados.innerText = parados;

    // Fechados
    const fechados = filteredLeads.filter(l => l.etapa === 'fech').length;
    elements.statFechados.innerText = fechados;
}

function render() {
    const filteredLeads = getFilteredLeads();
    updateStats(filteredLeads);
    
    elements.leadsList.innerHTML = '';
    
    if (filteredLeads.length === 0) {
        elements.leadsList.innerHTML = '<div style="text-align:center; padding:20px; color:#667781; font-size:12px;">Nenhum lead encontrado</div>';
        return;
    }

    filteredLeads.forEach(lead => {
        const card = createLeadCard(lead);
        elements.leadsList.appendChild(card);
    });
}

function createLeadCard(lead) {
    const now = new Date();
    const last = new Date(lead.ultimaInteracao);
    const diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));
    
    let colorDot = 'dot-green';
    let labelTempo = 'Hoje';
    
    if (diffDays >= 3) {
        colorDot = 'dot-red';
        labelTempo = `${diffDays} dias`;
    } else if (diffDays >= 1) {
        colorDot = 'dot-yellow';
        labelTempo = `${diffDays} dia${diffDays > 1 ? 's' : ''}`;
    }

    const card = document.createElement('div');
    card.className = `lead-card ${selectedLeadId === lead.id ? 'selected' : ''}`;
    card.id = `card-${lead.id}`;
    
    const stageNames = {
        novo: 'Novo contato', atend: 'Em atendimento', inter: 'Interessado',
        docs: 'Enviou docs', aprov: 'Aprovado', fech: 'Fechado'
    };

    const tagNames = {
        urgente: 'Urgente', semresp: 'Sem resposta', docsok: 'Docs OK', semdoc: 'Sem docs'
    };

    card.innerHTML = `
        <div class="lead-name">${lead.nome}</div>
        <div class="lead-info">
            <span class="dot ${colorDot}"></span>
            <span>Sem resp: ${labelTempo}</span>
        </div>
        <div class="stage-badge stage-${lead.etapa}">${stageNames[lead.etapa]}</div>
        <div class="lead-tags">
            ${lead.etiquetas.map(t => `<span class="tag-badge tag-${t}">${tagNames[t] || t}</span>`).join('')}
        </div>
        <div class="lead-footer">
            <span>${lead.regiao}</span>
            <span>${lead.origem}</span>
        </div>
    `;

    card.addEventListener('click', () => {
        selectLead(lead.id);
    });

    return card;
}

function selectLead(id) {
    selectedLeadId = (selectedLeadId === id) ? null : id;
    render();
}

function saveNewLead() {
    const nome = document.getElementById('new-lead-name').value;
    const telefone = document.getElementById('new-lead-phone').value;
    const origem = document.getElementById('new-lead-origin').value;
    const regiao = document.getElementById('new-lead-region').value;

    if (!nome || !telefone || !origem || !regiao) {
        alert('Preencha todos os campos');
        return;
    }

    const now = new Date().toISOString();
    const newLead = {
        id: Date.now().toString(),
        nome,
        telefone,
        origem,
        regiao,
        etapa: 'novo',
        etiquetas: [],
        dataEntrada: now,
        ultimaInteracao: now
    };

    allLeads.unshift(newLead);
    chrome.storage.local.set({ leads: allLeads }, () => {
        elements.modalNewLead.style.display = 'none';
        clearModal();
        render();
    });
}

function clearModal() {
    document.getElementById('new-lead-name').value = '';
    document.getElementById('new-lead-phone').value = '';
    document.getElementById('new-lead-origin').value = '';
    document.getElementById('new-lead-region').value = '';
}

function updateLeadStage(id, newStage) {
    const index = allLeads.findIndex(l => l.id === id);
    if (index !== -1) {
        allLeads[index].etapa = newStage;
        allLeads[index].ultimaInteracao = new Date().toISOString();
        chrome.storage.local.set({ leads: allLeads }, () => {
            selectedLeadId = null;
            render();
        });
    }
}

function copyFilteredPhones() {
    const filtered = getFilteredLeads();
    const phones = filtered.map(l => l.telefone).join('\n');
    
    if (phones) {
        navigator.clipboard.writeText(phones).then(() => {
            alert(`${filtered.length} números copiados!`);
        });
    } else {
        alert('Nenhum número para copiar');
    }
}

init();
