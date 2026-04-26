// Aguarda o WhatsApp carregar para inserir o botão
function init() {
  if (document.getElementById('funil-floating-button')) return;

  // Criar botão flutuante
  const button = document.createElement('div');
  button.id = 'funil-floating-button';
  button.innerHTML = 'F'; // Letra F de Funil
  button.style.backgroundColor = '#075e54';
  button.style.color = 'white';
  button.style.width = '50px';
  button.style.height = '50px';
  button.style.borderRadius = '50%';
  button.style.position = 'fixed';
  button.style.bottom = '20px';
  button.style.right = '20px';
  button.style.display = 'flex';
  button.style.alignItems = 'center';
  button.style.justifyContent = 'center';
  button.style.cursor = 'pointer';
  button.style.zIndex = '9999';
  button.style.boxShadow = '0 2px 10px rgba(0,0,0,0.3)';
  button.style.fontSize = '24px';
  button.style.fontWeight = 'bold';
  button.title = 'Abrir Funil';

  document.body.appendChild(button);

  // Criar container do painel (iframe)
  const panelContainer = document.createElement('div');
  panelContainer.id = 'funil-panel-container';
  panelContainer.style.position = 'fixed';
  panelContainer.style.top = '0';
  panelContainer.style.right = '-260px'; // Começa fechado
  panelContainer.style.width = '260px';
  panelContainer.style.height = '100%';
  panelContainer.style.zIndex = '9998';
  panelContainer.style.transition = 'right 0.3s ease';
  panelContainer.style.backgroundColor = 'white';
  panelContainer.style.boxShadow = '-2px 0 5px rgba(0,0,0,0.1)';

  const iframe = document.createElement('iframe');
  iframe.src = chrome.runtime.getURL('panel.html');
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = 'none';
  
  panelContainer.appendChild(iframe);
  document.body.appendChild(panelContainer);

  let isOpen = false;

  button.addEventListener('click', () => {
    isOpen = !isOpen;
    if (isOpen) {
      panelContainer.style.right = '0';
      // Ajusta o layout do WhatsApp se necessário
      document.body.style.width = 'calc(100% - 260px)';
    } else {
      panelContainer.style.right = '-260px';
      document.body.style.width = '100%';
    }
  });
}

// Observa mudanças no DOM para garantir que o botão apareça
const observer = new MutationObserver(() => {
  if (document.querySelector('#app')) {
    init();
  }
});

observer.observe(document.body, { childList: true, subtree: true });

// Carga inicial de dados de exemplo se o storage estiver vazio
chrome.storage.local.get(['leads'], (result) => {
  if (!result.leads) {
    const hoje = new Date().toISOString();
    const ontem = new Date(Date.now() - 86400000).toISOString();
    const tresDias = new Date(Date.now() - 259200000).toISOString();
    const doisDias = new Date(Date.now() - 172800000).toISOString();
    const oitoDias = new Date(Date.now() - 691200000).toISOString();
    const dozeDias = new Date(Date.now() - 1036800000).toISOString();
    const vinteDias = new Date(Date.now() - 1728000000).toISOString();

    const initialLeads = [
      { id: '1', nome: 'Carlos M.', telefone: '(85) 99201-3344', origem: 'OLX', regiao: 'Caucaia', etapa: 'novo', etiquetas: ['semdoc'], dataEntrada: hoje, ultimaInteracao: hoje },
      { id: '2', nome: 'Ana Lima', telefone: '(85) 98877-1122', origem: 'Instagram', regiao: 'Messejana', etapa: 'novo', etiquetas: ['urgente'], dataEntrada: ontem, ultimaInteracao: ontem },
      { id: '3', nome: 'João P.', telefone: '(85) 99345-6677', origem: 'Indicação', regiao: 'Horizonte', etapa: 'atend', etiquetas: ['semresp'], dataEntrada: tresDias, ultimaInteracao: tresDias },
      { id: '4', nome: 'Fernanda R.', telefone: '(85) 98812-9900', origem: 'Instagram', regiao: 'Caucaia', etapa: 'atend', etiquetas: ['docsok'], dataEntrada: doisDias, ultimaInteracao: doisDias },
      { id: '5', nome: 'Marcos S.', telefone: '(85) 99001-5566', origem: 'OLX', regiao: 'Messejana', etapa: 'inter', etiquetas: ['urgente', 'semdoc'], dataEntrada: hoje, ultimaInteracao: hoje },
      { id: '6', nome: 'Patrícia A.', telefone: '(85) 98733-2211', origem: 'Indicação', regiao: 'Horizonte', etapa: 'docs', etiquetas: ['docsok'], dataEntrada: oitoDias, ultimaInteracao: oitoDias },
      { id: '7', nome: 'Rodrigo T.', telefone: '(85) 99500-8877', origem: 'Instagram', regiao: 'Caucaia', etapa: 'aprov', etiquetas: ['docsok'], dataEntrada: dozeDias, ultimaInteracao: dozeDias },
      { id: '8', nome: 'Juliana C.', telefone: '(85) 98900-4433', origem: 'OLX', regiao: 'Messejana', etapa: 'fech', etiquetas: ['docsok'], dataEntrada: vinteDias, ultimaInteracao: vinteDias }
    ];
    chrome.storage.local.set({ leads: initialLeads });
  }
});
