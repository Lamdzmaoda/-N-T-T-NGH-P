const fs = require('fs');
const g = JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json', 'utf8'));
const srcType = {};
g.edges.filter(e => e.type === 'calls').forEach(e => { const t = e.source.split(':')[0]; srcType[t] = (srcType[t] || 0) + 1; });
console.log('calls edge source prefixes:', JSON.stringify(srcType));
const callers = ['controller/upload/UploadController.java','service/ai/AiService.java','service/auth/UserService.java','service/budget/BudgetService.java','service/categories/CategoryService.java','service/notification/NotificationService.java','service/analytics/AnalyticsService.java','service/debt/DebtLoanService.java','service/saving/SavingGoalService.java','service/transaction/TransactionService.java','service/wallet/WalletService.java'];
for (const c of callers) {
  const cn = g.nodes.filter(n => (n.type === 'class' || n.type === 'file') && String(n.filePath || '').endsWith(c));
  const outs = g.edges.filter(e => e.type === 'calls' && String(e.source).includes(c) && e.source.split(':')[0] !== 'function');
  console.log(c, '=> nodes:', cn.map(n => n.id.split(':')[0] + ':' + n.name).join(', '), '| calls-out:', outs.map(e => e.target.split(':').pop()).join(','));
}
