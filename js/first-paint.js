// Corre antes da primeira pintura, para a aparência escolhida não chegar atrasada. É um ficheiro à parte por causa da CSP.
// data-app tem de ser igual a id, em js/config.js; há um teste que confirma. O resto fica com js/core/theme.js.
try {
  const prefs = JSON.parse(localStorage.getItem(document.currentScript.dataset.app + ':prefs')) || {};
  for (const k of ['theme', 'mode', 'radius', 'text']) if (typeof prefs[k] === 'string') document.documentElement.dataset[k] = prefs[k];
} catch { /* Sem acesso ao que está guardado, fica a aparência de origem. */ }
