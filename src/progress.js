// Chaves compatíveis com os perfis anteriores. A retomada nunca libera fases.
const CampaignProgress = (() => {
  const order = ['dam','facility','runway','surface1','bunker1','silo','frigate','surface2','bunker2','statue'];
  const difficulties = ['AGENT','SECRET_AGENT','00_AGENT'];
  const resumeKey = 'ge007_resume';
  function seconds(value) {
    if (typeof value !== 'string' || !/^(?:\d+:[0-5]\d|\d+)(?:\.\d+)?$/.test(value)) return null;
    const parts = value.split(':').map(Number);
    const time = parts.length === 2 ? parts[0]*60 + parts[1] : parts[0];
    return Number.isFinite(time) && time > 0 ? time : null;
  }
  function available(id) {
    const index = order.indexOf(id);
    if (index < 3) return index >= 0;
    try {
      if (localStorage.getItem('ge007_'+id+'_unlocked') === '1') return true;
      return difficulties.some(diff =>
        seconds(localStorage.getItem('ge007_'+order[index-1]+'_best_'+diff)) !== null);
    } catch { return false; }
  }
  function remember(id, difficulty, completed = false) {
    const next = completed && order[order.indexOf(id)+1];
    try { localStorage.setItem(resumeKey, JSON.stringify({id:next || id,difficulty})); }
    catch { /* Os módulos de missão mantêm o desbloqueio nesta sessão. */ }
  }
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(resumeKey));
      if (saved && available(saved.id) && difficulties.includes(saved.difficulty)) return saved;
    } catch { /* Perfil indisponível ou incompleto. */ }
    return null;
  }
  return {seconds,available,remember,read};
})();
