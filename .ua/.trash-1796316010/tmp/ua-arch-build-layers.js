#!/usr/bin/env node
'use strict';
const fs = require('fs');
const deep = JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/tmp/ua-arch-deep.json', 'utf8'));
const inp = JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/tmp/ua-arch-input.json', 'utf8'));
const graph = JSON.parse(fs.readFileSync('F:/DOANTOTNGHIEP/.ua/intermediate/assembled-graph.json', 'utf8'));

const members = deep.groupMembers;

const plan = [
  {
    id: 'layer:backend-api',
    name: 'Lớp API Backend',
    description: 'Lớp tiếp nhận HTTP/WebSocket của Spring Boot: các REST controller (transaction, wallet, budget, saving, debt, user, auth...), cấu hình bảo mật JWT/OAuth2 và WebSocket STOMP, các bean tích hợp AI/Cloudinary và điểm khởi động BackendApplication.',
    groups: ['be:controller', 'be:config', 'be:configuration', 'be:BackendApplication.java']
  },
  {
    id: 'layer:backend-service',
    name: 'Lớp Nghiệp vụ Backend',
    description: 'Toàn bộ logic nghiệp vụ tài chính cá nhân: service xử lý giao dịch, ngân sách, mục tiêu tiết kiệm, công nợ và báo cáo, kèm validator tùy biến, sự kiện BudgetAlertListener, client Google OAuth2 và bộ xử lý ngoại lệ toàn cục.',
    groups: ['be:service', 'be:validator', 'be:event', 'be:client', 'be:exception']
  },
  {
    id: 'layer:backend-data',
    name: 'Lớp Dữ liệu & Truy cập DB',
    description: 'Tầng lưu trữ JPA trên MySQL: entity ánh xạ bảng (User, Transaction, Wallet, Budget, SavingGoal, DebtLoan...), Spring Data repository cho truy vấn và mapper chuyển đổi hai chiều giữa entity với DTO.',
    groups: ['be:entity', 'be:repository', 'be:mapper']
  },
  {
    id: 'layer:backend-contract',
    name: 'Lớp Hợp đồng Dữ liệu (DTO/Enum)',
    description: 'Hợp đồng dữ liệu dùng chung giữa các tầng Backend: DTO request/response cho mọi endpoint, enum nghiệp vụ (TransactionType, WalletType, SavingGoalStatus, DebtLoanStatus...) và hằng số mặc định (CategoryDefault, PredefinedRole).',
    groups: ['be:dto', 'be:enums', 'be:constrant']
  },
  {
    id: 'layer:frontend-shell',
    name: 'Lớp Khung ứng dụng Frontend',
    description: 'Điểm vào và định tuyến của SPA React 19: App.tsx và main.tsx, theme gốc index.css, cùng các trang cấp cao (User, Admin, auth) lắp ghép layout với các cụm component tính năng.',
    groups: ['fe:pages', 'fe:root']
  },
  {
    id: 'layer:frontend-features',
    name: 'Lớp Component Tính năng',
    description: 'Các cụm component giao diện theo tính năng của MoniQ: admin, transaction, wallet, budget, savings, debt/AI chat, category, profile, auth, dashboard cùng sidebar/layout điều hướng và các nav item dùng chung.',
    groups: [
      'fe:components/admin', 'fe:components/ai', 'fe:components/auth', 'fe:components/transaction',
      'fe:components/dashboard', 'fe:components/sidebar', 'fe:components/savings', 'fe:components/wallet',
      'fe:components/budget', 'fe:components/layout', 'fe:components/profile', 'fe:components/category',
      'fe:components/app-sidebar.tsx', 'fe:components/nav-main.tsx', 'fe:components/nav-projects.tsx',
      'fe:components/nav-user.tsx', 'fe:components/team-switcher.tsx'
    ]
  },
  {
    id: 'layer:frontend-ui-kit',
    name: 'Bộ UI Kit & Theme',
    description: 'Thư viện UI nền tảng dựng trên shadcn/Base UI (button, dialog, table, chart, form, sidebar...) và các file CSS theme riêng cho auth/budget, được mọi component tính năng tái sử dụng.',
    groups: ['fe:components/ui', 'fe:styles']
  },
  {
    id: 'layer:frontend-state',
    name: 'Lớp Trạng thái & Gọi API',
    description: 'Lớp dữ liệu phía client: Zustand store giữ trạng thái phiên và dữ liệu, service gọi REST API qua axios, custom hook cho WebSocket và ví giao dịch, tiện ích xử lý lỗi/format và định nghĩa TypeScript type dùng chung.',
    groups: ['fe:services', 'fe:stores', 'fe:types', 'fe:lib', 'fe:hooks']
  },
  {
    id: 'layer:infrastructure',
    name: 'Hạ tầng, Cấu hình & CI/CD',
    description: 'Hạ tầng vận hành và cấu hình build của monorepo: Dockerfile đa tầng và compose (MySQL) cho Backend, workflow GitHub Actions deploy, pom.xml cùng Maven wrapper, application.yaml/application-prod.yaml, package.json/tsconfig/vite/oxlint của Frontend, kèm README và smoke test khởi động.',
    groups: ['be:infra-root', 'be:resources', 'be:test', 'ci', 'fe:root-config']
  }
];

// ---- build + verify ----
const graphIds = new Set(graph.nodes.map(n => n.id));
const inputIds = new Set(inp.fileNodes.map(n => n.id));
const used = new Set();
const out = [];
const errors = [];

for (const p of plan) {
  const ids = [];
  for (const g of p.groups) {
    if (!members[g]) { errors.push(`missing group ${g} in ${p.id}`); continue; }
    for (const id of members[g]) ids.push(id);
  }
  for (const id of ids) {
    if (used.has(id)) errors.push(`duplicate ${id} (${p.id})`);
    used.add(id);
    if (!inputIds.has(id)) errors.push(`unknown id ${id}`);
    if (!graphIds.has(id)) errors.push(`id not in graph ${id}`);
  }
  out.push({ id: p.id, name: p.name, description: p.description, nodeIds: ids });
}

// every input node assigned?
for (const id of inputIds) if (!used.has(id)) errors.push(`UNASSIGNED ${id}`);

const total = out.reduce((s, l) => s + l.nodeIds.length, 0);
console.log('layers:', out.length);
out.forEach(l => console.log(`  ${l.id}: ${l.nodeIds.length}`));
console.log('total nodeIds:', total, '| input nodes:', inputIds.size);
console.log('errors:', errors.length ? errors : 'none');

fs.writeFileSync('F:/DOANTOTNGHIEP/.ua/tmp/layers.draft.json', JSON.stringify(out, null, 2));
if (errors.length) process.exit(1);
process.exit(0);
