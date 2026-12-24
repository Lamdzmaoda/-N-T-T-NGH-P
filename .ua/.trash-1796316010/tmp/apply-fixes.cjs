const fs = require('fs');
const path = 'F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json';
const g = JSON.parse(fs.readFileSync(path, 'utf8'));

// ---------- sanity baselines ----------
const dupEdgeKeys = new Set();
let dupEdgeCount = 0;
g.edges.forEach(e => {
  const k = e.source + '||' + e.target + '||' + e.type;
  if (dupEdgeKeys.has(k)) dupEdgeCount++;
  dupEdgeKeys.add(k);
});
const ids = new Set(g.nodes.map(n => n.id));
const withEdges = new Set();
g.edges.forEach(e => { withEdges.add(e.source); withEdges.add(e.target); });
const orphans = g.nodes.filter(n => !withEdges.has(n.id)).map(n => n.id);
console.log('duplicate edge keys before:', dupEdgeCount);
console.log('orphan nodes before:', orphans.length, orphans.slice(0, 20));

// ---------- fix 1: recover missing function node getUserByContext ----------
const AUTH_FILE = 'Backend/src/main/java/org/example/backend/service/auth/AuthenticationService.java';
const AUTH_FN = 'function:' + AUTH_FILE + ':getUserByContext';
const AUTH_CLASS = 'class:' + AUTH_FILE + ':AuthenticationService';
const AUTH_FILE_NODE = 'file:' + AUTH_FILE;

if (!ids.has(AUTH_FN)) {
  g.nodes.push({
    id: AUTH_FN,
    type: 'function',
    name: 'getUserByContext',
    filePath: AUTH_FILE,
    lineRange: [137, 140],
    summary: 'Lấy User đang đăng nhập từ SecurityContextHolder: đọc username của Authentication hiện tại rồi tra userRepository.findByUsername, ném AppException(USER_NOT_EXISTED) nếu không tìm thấy.',
    tags: ['authentication', 'security-context', 'helper', 'user-context'],
    complexity: 'simple',
    languageNotes: 'Dùng Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()) để fail-fast khi request chưa được xác thực thay vì trả null.'
  });
  ids.add(AUTH_FN);
  console.log('added node', AUTH_FN);
}

// ---------- helper ----------
const edgeKeys = new Set(g.edges.map(e => e.source + '||' + e.target + '||' + e.type));
function addEdge(source, target, type, weight) {
  if (!ids.has(source)) { console.log('SKIP missing source', source); return false; }
  if (!ids.has(target)) { console.log('SKIP missing target', target); return false; }
  const k = source + '||' + target + '||' + type;
  if (edgeKeys.has(k)) { console.log('exists', k); return false; }
  g.edges.push({ source, target, type, direction: 'forward', weight });
  edgeKeys.add(k);
  return true;
}

let added = 0;

// ---------- fix 2: contains edge file -> new function (matches sibling methods) ----------
if (addEdge(AUTH_FILE_NODE, AUTH_FN, 'contains', 1.0)) added++;

// ---------- fix 3: restore the 5 dropped `calls` edges ----------
const callersRestored = [
  'Backend/src/main/java/org/example/backend/service/analytics/AnalyticsService.java',
  'Backend/src/main/java/org/example/backend/service/debt/DebtLoanService.java',
  'Backend/src/main/java/org/example/backend/service/saving/SavingGoalService.java',
  'Backend/src/main/java/org/example/backend/service/transaction/TransactionService.java',
  'Backend/src/main/java/org/example/backend/service/wallet/WalletService.java'
];
let callsRestored = 0;
for (const c of callersRestored) {
  if (addEdge('file:' + c, AUTH_FN, 'calls', 0.8)) callsRestored++;
}

// ---------- fix 3b: supplemental `calls` edges for verified callers omitted by their batches ----------
const callersSupplemental = [
  'Backend/src/main/java/org/example/backend/controller/upload/UploadController.java',
  'Backend/src/main/java/org/example/backend/service/ai/AiService.java',
  'Backend/src/main/java/org/example/backend/service/auth/UserService.java',
  'Backend/src/main/java/org/example/backend/service/budget/BudgetService.java',
  'Backend/src/main/java/org/example/backend/service/categories/CategoryService.java',
  'Backend/src/main/java/org/example/backend/service/notification/NotificationService.java'
];
let callsSupplemental = 0;
for (const c of callersSupplemental) {
  if (addEdge('file:' + c, AUTH_FN, 'calls', 0.8)) callsSupplemental++;
}

// ---------- fix 4: retarget the 4 path-mismatched `related` edges ----------
const relatedFixes = [
  ['service:Backend/compose.yaml', 'config:Backend/src/main/resources/application.yaml'],
  ['file:frontend/src/styles/auth/auth-fields.css', 'file:Frontend/src/components/auth/signin-form.tsx'],
  ['file:frontend/src/styles/auth/auth-fields.css', 'file:Frontend/src/components/auth/signup-form.tsx'],
  ['file:frontend/src/styles/auth/signup-form.css', 'file:Frontend/src/components/auth/signup-form.tsx']
];
let relatedRestored = 0;
for (const [s, t] of relatedFixes) {
  if (addEdge(s, t, 'related', 0.5)) relatedRestored++;
}

console.log('edges added: contains+1=' + 1, 'callsRestored=' + callsRestored, 'callsSupplemental=' + callsSupplemental, 'relatedRestored=' + relatedRestored);

// ---------- re-validate ----------
const ids2 = new Set(g.nodes.map(n => n.id));
const dangling = g.edges.filter(e => !ids2.has(e.source) || !ids2.has(e.target));
const dup2 = new Set(); let dupCount2 = 0;
g.edges.forEach(e => { const k = e.source + '||' + e.target + '||' + e.type; if (dup2.has(k)) dupCount2++; dup2.add(k); });
const withEdges2 = new Set(); g.edges.forEach(e => { withEdges2.add(e.source); withEdges2.add(e.target); });
const orphans2 = g.nodes.filter(n => !withEdges2.has(n.id));
console.log('AFTER -> nodes:', g.nodes.length, 'edges:', g.edges.length, 'dangling:', dangling.length, 'dupEdges:', dupCount2, 'orphans:', orphans2.length);
const fn = g.nodes.find(n => n.id === AUTH_FN);
console.log('new node fields:', Object.keys(fn).join(','));
console.log('contains edge count from auth class/file:', g.edges.filter(e => e.type === 'contains' && e.source.includes('AuthenticationService.java')).length);
console.log('calls into getUserByContext:', g.edges.filter(e => e.target === AUTH_FN).length);

// preserve the merge script's on-disk formatting: 2-space indent + CRLF
fs.writeFileSync(path, JSON.stringify(g, null, 2).replace(/\n/g, '\r\n'));
console.log('written', path);
