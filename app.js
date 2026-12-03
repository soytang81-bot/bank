const STORAGE_KEY = 'ugopay_pal_frontend_v1';

const defaultState = {
  auth: {
    accountNumber: '099025707584',
    pin: '1234',
    loggedIn: false
  },
  user: {
    fullName: 'Chinedu Okafor',
    accountNumber: '099025707584',
    balance: 485250.00
  },
  card: {
    frozen: false,
    dailyLimit: 250000,
    onlineEnabled: true,
    posEnabled: true,
    intlEnabled: true
  },
  goals: [
    { id: 1, name: 'Awka Shop Expansion', saved: 680000, target: 1000000 },
    { id: 2, name: 'Emergency & Rent Reserve', saved: 225000, target: 500000 }
  ],
  transactions: [
    {
      id: 1001,
      title: 'Eke Awka POS Settlement',
      meta: 'Acct 099025707584 • Today, 09:42 AM',
      amount: 45000,
      type: 'credit',
      category: 'transfer',
      icon: '↙'
    },
    {
      id: 1002,
      title: 'SportyBet Wallet Top-Up',
      meta: 'ID: 099025707584 • Yesterday, 07:30 PM',
      amount: 5000,
      type: 'debit',
      category: 'betting',
      icon: '⚽'
    },
    {
      id: 1003,
      title: 'UgoSave Goal Deposit',
      meta: 'Awka Shop Expansion • Nov 28, 08:00 AM',
      amount: 20000,
      type: 'debit',
      category: 'goal',
      icon: '🎯'
    },
    {
      id: 1004,
      title: 'Transfer from Ngozi Eze (GTBank)',
      meta: 'NIP Instant • Nov 27, 03:20 PM',
      amount: 125000,
      type: 'credit',
      category: 'transfer',
      icon: '↙'
    }
  ]
};

let dbState = JSON.parse(JSON.stringify(defaultState));
let balanceHidden = false;
let cardRevealed = false;
let isUsdCard = false;
let currentFilter = 'all';

let pendingOtpAccount = '099025707584';
let activeOtpCode = '';

const mockRecipients = [
  'EMEKA NWOSU',
  'AMAKA OBI',
  'CHUKWUMA UDEH',
  'IFUNANYA OKONKWO',
  'SOLOMON ANAEKWE'
];

function formatNaira(amount) {
  return '₦' + Number(amount).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dbState));
  } catch (e) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      dbState = JSON.parse(raw);
    } else {
      saveState();
    }
  } catch (e) {
    dbState = JSON.parse(JSON.stringify(defaultState));
  }
}

function renderAllUI() {
  renderBalance();
  renderUserLabels();
  renderTransactions();
  renderGoalsUI();
  renderCardStateUI();
}

function renderUserLabels() {
  const name = dbState.user?.fullName || 'Chinedu Okafor';
  const acct = dbState.user?.accountNumber || '099025707584';
  const greeting = document.getElementById('dash-greeting');
  const chip = document.getElementById('dash-chip-name');
  const landingName = document.getElementById('landing-user-name');
  const landingAcct = document.getElementById('landing-acct');
  const landingBal = document.getElementById('landing-balance');
  const acctEl = document.getElementById('acct-number');

  if (greeting) greeting.textContent = `Hi, ${name.split(' ')[0]} 👋`;
  if (chip) chip.textContent = name;
  if (landingName) landingName.textContent = name;
  if (landingAcct) landingAcct.textContent = acct;
  if (landingBal) landingBal.textContent = formatNaira(dbState.user.balance);
  if (acctEl) acctEl.textContent = acct;
}

function toggleMobileMenu() {
  const nav = document.getElementById('nav-links');
  if (nav) nav.classList.toggle('open');
}

function renderBalance() {
  const el = document.getElementById('wallet-balance');
  if (!el) return;
  el.textContent = balanceHidden ? '₦••••••••' : formatNaira(dbState.user.balance);
}

function toggleBalanceVisibility() {
  balanceHidden = !balanceHidden;
  renderBalance();
}

function copyAccountNumber() {
  const acct = dbState.user.accountNumber || '099025707584';
  if (navigator.clipboard) navigator.clipboard.writeText(acct);
  showToast('Account number ' + acct + ' copied!');
}

function generateSixDigitOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function switchAuthMode(mode) {
  const loginForm = document.getElementById('login-form');
  const otpForm = document.getElementById('otp-form');
  const signupForm = document.getElementById('signup-form');
  const loginBtn = document.getElementById('tab-login-btn');
  const signupBtn = document.getElementById('tab-signup-btn');
  const heading = document.getElementById('auth-heading');
  if (!loginForm || !signupForm) return;

  if (otpForm) otpForm.style.display = 'none';

  if (mode === 'login') {
    loginForm.style.display = 'block';
    signupForm.style.display = 'none';
    loginBtn.classList.add('active');
    signupBtn.classList.remove('active');
    if (heading) heading.textContent = 'Log In to UgoPay Pal';
  } else {
    loginForm.style.display = 'none';
    signupForm.style.display = 'block';
    signupBtn.classList.add('active');
    loginBtn.classList.remove('active');
    if (heading) heading.textContent = 'Open Your UgoPay Pal Account';
  }
}

function showOtpStep(accountNumber, otpCode) {
  pendingOtpAccount = accountNumber;
  activeOtpCode = otpCode;

  const loginForm = document.getElementById('login-form');
  const otpForm = document.getElementById('otp-form');
  const modeTabs = document.getElementById('auth-mode-tabs');
  const heading = document.getElementById('auth-heading');
  const subtext = document.getElementById('auth-subtext');
  const targetAcct = document.getElementById('otp-target-acct');
  const demoHint = document.getElementById('otp-demo-code');
  const otpInput = document.getElementById('login-otp-input');

  if (loginForm) loginForm.style.display = 'none';
  if (modeTabs) modeTabs.style.display = 'none';
  if (otpForm) otpForm.style.display = 'block';
  if (heading) heading.textContent = 'Enter 6-Digit OTP';
  if (subtext) subtext.textContent = 'Step 2: Enter the 6-digit verification code to open your dashboard.';
  if (targetAcct) targetAcct.textContent = accountNumber;
  if (demoHint) demoHint.textContent = `Demo OTP Code: ${otpCode}`;
  if (otpInput) {
    otpInput.value = '';
    otpInput.focus();
  }
}

function backToPinStep() {
  const loginForm = document.getElementById('login-form');
  const otpForm = document.getElementById('otp-form');
  const modeTabs = document.getElementById('auth-mode-tabs');
  const heading = document.getElementById('auth-heading');
  if (otpForm) otpForm.style.display = 'none';
  if (loginForm) loginForm.style.display = 'block';
  if (modeTabs) modeTabs.style.display = 'flex';
  if (heading) heading.textContent = 'Log In to UgoPay Pal';
}

function handleLoginStepOne(e) {
  e.preventDefault();
  const acct = document.getElementById('login-account').value.trim();
  const pin = document.getElementById('login-pin').value.trim();

  if (!acct || !/^\d{4}$/.test(pin)) {
    showToast('Enter account number and a 4-digit PIN (try 1234).');
    return;
  }

  const savedPin = dbState.auth?.pin || '1234';
  if (pin !== savedPin && pin !== '1234') {
    showToast('Incorrect 4-digit PIN. Try 1234.');
    return;
  }

  const otp = generateSixDigitOtp();
  showToast('PIN verified! 6-digit OTP generated.');
  showOtpStep(acct, otp);
}

function handleOtpVerifySubmit(e) {
  e.preventDefault();
  const otpVal = document.getElementById('login-otp-input').value.trim();

  if (!/^\d{6}$/.test(otpVal)) {
    showToast('Please enter a valid 6-digit OTP.');
    return;
  }

  if (otpVal !== activeOtpCode) {
    showToast(`Incorrect OTP. Use ${activeOtpCode}.`);
    return;
  }

  dbState.user.accountNumber = pendingOtpAccount;
  dbState.auth = {
    accountNumber: pendingOtpAccount,
    pin: dbState.auth?.pin || '1234',
    loggedIn: true
  };
  saveState();
  showToast('6-digit OTP verified! Opening dashboard...');
  window.location.href = 'dashboard.html';
}

function handleResendOtp() {
  activeOtpCode = generateSixDigitOtp();
  const demoHint = document.getElementById('otp-demo-code');
  if (demoHint) demoHint.textContent = `Demo OTP Code: ${activeOtpCode}`;
  showToast('New 6-digit OTP generated.');
}

function handleSignupSubmit(e) {
  e.preventDefault();
  const fullName = document.getElementById('signup-name').value.trim();
  const phoneOrAccount = document.getElementById('signup-account').value.trim();
  const pin = document.getElementById('signup-pin').value.trim();

  if (!/^\d{4}$/.test(pin)) {
    showToast('PIN must be 4 digits.');
    return;
  }

  dbState.user.fullName = fullName;
  dbState.user.accountNumber = phoneOrAccount;
  dbState.auth = {
    accountNumber: phoneOrAccount,
    pin,
    loggedIn: true
  };
  saveState();
  showToast('Account created for ' + fullName + '!');
  window.location.href = 'dashboard.html';
}

function handleLogout() {
  if (dbState.auth) dbState.auth.loggedIn = false;
  saveState();
  showToast('Signed out of UgoPay Pal.');
  window.location.href = 'index.html';
}

function renderCardStateUI() {
  const visual = document.getElementById('virtual-card-visual');
  const badge = document.getElementById('card-status-badge');
  const btn = document.getElementById('freeze-btn');
  const limitInput = document.getElementById('daily-limit-input');
  if (limitInput && dbState.card) limitInput.value = dbState.card.dailyLimit;

  if (!visual || !dbState.card) return;
  if (dbState.card.frozen) {
    visual.classList.add('frozen');
    badge.textContent = 'FROZEN';
    badge.className = 'status-pill frozen';
    btn.textContent = '🔥 Unfreeze Card';
  } else {
    visual.classList.remove('frozen');
    badge.textContent = 'ACTIVE';
    badge.className = 'status-pill active';
    btn.textContent = '❄️ Freeze Card';
  }
}

function toggleCardDetails() {
  const numEl = document.getElementById('vc-number');
  const cvvEl = document.getElementById('vc-cvv');
  if (!numEl || !cvvEl) return;

  cardRevealed = !cardRevealed;
  if (isUsdCard) {
    numEl.textContent = cardRevealed ? '4532 8810 4920 3319' : '4532 •••• •••• 3319';
    cvvEl.textContent = cardRevealed ? '814' : '•••';
  } else {
    numEl.textContent = cardRevealed ? '5061 4490 2109 8842' : '5061 •••• •••• 8842';
    cvvEl.textContent = cardRevealed ? '739' : '•••';
  }
}

function toggleFreezeCard() {
  dbState.card.frozen = !dbState.card.frozen;
  saveState();
  renderCardStateUI();
  showToast(dbState.card.frozen ? 'Card frozen.' : 'Card reactivated.');
}

function switchCardType() {
  isUsdCard = !isUsdCard;
  cardRevealed = false;
  const titleEl = document.getElementById('card-title-label');
  const netEl = document.getElementById('vc-network');
  const numEl = document.getElementById('vc-number');
  const expEl = document.getElementById('vc-exp');
  const cvvEl = document.getElementById('vc-cvv');
  if (!titleEl) return;

  if (isUsdCard) {
    titleEl.textContent = 'UgoPay International USD Virtual Card';
    netEl.textContent = 'VISA • GLOBAL USD';
    numEl.textContent = '4532 •••• •••• 3319';
    expEl.textContent = '11/28';
    cvvEl.textContent = '•••';
  } else {
    titleEl.textContent = 'UgoPay Naira Verve Card';
    netEl.textContent = 'VERVE • CONTACTLESS';
    numEl.textContent = '5061 •••• •••• 8842';
    expEl.textContent = '09/29';
    cvvEl.textContent = '•••';
  }
}

function syncCardSettings() {
  dbState.card.onlineEnabled = Boolean(document.getElementById('chk-online')?.checked);
  dbState.card.posEnabled = Boolean(document.getElementById('chk-pos')?.checked);
  dbState.card.intlEnabled = Boolean(document.getElementById('chk-intl')?.checked);
  saveState();
  showToast('Card security preferences saved.');
}

function updateCardLimit(e) {
  e.preventDefault();
  const limit = Number(document.getElementById('daily-limit-input').value);
  dbState.card.dailyLimit = limit;
  saveState();
  showToast('Daily limit saved: ' + formatNaira(limit));
}

function simulateCardCharge() {
  if (dbState.card.frozen) return showToast('Card is currently frozen.');
  if (dbState.user.balance < 3500) return showToast('Insufficient balance.');
  dbState.user.balance -= 3500;
  dbState.transactions.unshift({
    id: Date.now(),
    title: 'Card Web Purchase (•••• 8842)',
    meta: 'Card Authorization • Just now',
    amount: 3500,
    type: 'debit',
    category: 'card',
    icon: '💳'
  });
  saveState();
  renderAllUI();
  showToast('Test card charge of ₦3,500.00 processed!');
}

function renderGoalsUI() {
  const g1PctEl = document.getElementById('goal-1-pct');
  const g2PctEl = document.getElementById('goal-2-pct');
  const totalSavedEl = document.getElementById('total-saved-display');
  if (!g1PctEl || !dbState.goals) return;

  const g1 = dbState.goals[0];
  const g2 = dbState.goals[1];
  const p1 = Math.min(100, Math.round((g1.saved / g1.target) * 100));
  const p2 = Math.min(100, Math.round((g2.saved / g2.target) * 100));

  g1PctEl.textContent = p1 + '%';
  document.getElementById('goal-1-bar').style.width = p1 + '%';
  document.getElementById('goal-1-amt').textContent =
    `₦${g1.saved.toLocaleString('en-NG')} / ₦${g1.target.toLocaleString('en-NG')}`;

  g2PctEl.textContent = p2 + '%';
  document.getElementById('goal-2-bar').style.width = p2 + '%';
  document.getElementById('goal-2-amt').textContent =
    `₦${g2.saved.toLocaleString('en-NG')} / ₦${g2.target.toLocaleString('en-NG')}`;

  if (totalSavedEl) {
    totalSavedEl.textContent = formatNaira(g1.saved + g2.saved);
  }
}

function handleDedicatedGoalTopUp(e) {
  e.preventDefault();
  const goalId = Number(document.getElementById('goal-select').value);
  const amount = Number(document.getElementById('goal-topup-amt').value);

  if (amount > dbState.user.balance) return showToast('Insufficient wallet balance.');
  const goal = dbState.goals.find(g => g.id === goalId) || dbState.goals[0];
  dbState.user.balance -= amount;
  goal.saved += amount;
  dbState.transactions.unshift({
    id: Date.now(),
    title: 'UgoSave Goal Top-Up',
    meta: `${goal.name} • Just now`,
    amount,
    type: 'debit',
    category: 'goal',
    icon: '🎯'
  });
  saveState();
  e.target.reset();
  renderAllUI();
  showToast(`Topped up ${goal.name} with ${formatNaira(amount)}!`);
}

function selectBetPlatform(name, btnEl) {
  const input = document.getElementById('bet-platform-input');
  if (input) input.value = name;
  document.querySelectorAll('.bet-chip').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
}

function handleBettingTopUp(e) {
  e.preventDefault();
  const platform = document.getElementById('bet-platform-input').value;
  const userId = document.getElementById('bet-user-id').value.trim();
  const amount = Number(document.getElementById('bet-amount').value);

  if (amount > dbState.user.balance) return showToast('Insufficient wallet balance.');
  dbState.user.balance -= amount;
  dbState.transactions.unshift({
    id: Date.now(),
    title: `${platform} Wallet Top-Up`,
    meta: `User ID: ${userId} • Just now`,
    amount,
    type: 'debit',
    category: 'betting',
    icon: '⚽'
  });
  saveState();
  document.getElementById('bet-amount').value = '';
  renderAllUI();
  showToast(`Funded ${platform} (${userId}) with ${formatNaira(amount)}!`);
}

function renderTransactions() {
  const listEl = document.getElementById('tx-list');
  if (!listEl || !dbState.transactions) return;

  const filtered = dbState.transactions.filter(tx =>
    currentFilter === 'all' ? true : tx.type === currentFilter
  );

  listEl.innerHTML = filtered.map(tx => `
    <div class="tx-row">
      <div class="tx-left">
        <div class="tx-icon">${tx.icon}</div>
        <div>
          <div class="tx-title">${tx.title}</div>
          <div class="tx-meta">${tx.meta}</div>
        </div>
      </div>
      <div class="${tx.type === 'credit' ? 'credit' : 'debit'}">
        ${tx.type === 'credit' ? '+' : '-'}${formatNaira(tx.amount)}
      </div>
    </div>
  `).join('');
}

function filterTransactions(type, btn) {
  currentFilter = type;
  document.querySelectorAll('.f-pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  renderTransactions();
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function closeModalOnBackdrop(event, id) {
  if (event.target.id === id) closeModal(id);
}

function lookupRecipientName() {
  const acct = document.getElementById('tx-acct').value.trim();
  const preview = document.getElementById('recipient-preview');
  if (!preview) return;
  if (acct.length >= 10 && /^\d+$/.test(acct)) {
    const idx = parseInt(acct.slice(-1), 10) % mockRecipients.length;
    preview.textContent = '✓ Verified: ' + mockRecipients[idx];
  } else {
    preview.textContent = '';
  }
}

function handleTransfer(e) {
  e.preventDefault();
  const bank = document.getElementById('tx-bank').value;
  const accountNumber = document.getElementById('tx-acct').value.trim();
  const amount = Number(document.getElementById('tx-amount').value);
  const note = document.getElementById('tx-note').value.trim();

  if (amount > dbState.user.balance) return showToast('Insufficient wallet balance.');
  const idx = parseInt(accountNumber.slice(-1), 10) % mockRecipients.length;
  const recipient = mockRecipients[idx];
  dbState.user.balance -= amount;
  dbState.transactions.unshift({
    id: Date.now(),
    title: `Transfer to ${recipient} (${bank})`,
    meta: `${note || 'NIP Instant'} • Just now`,
    amount,
    type: 'debit',
    category: 'transfer',
    icon: '↗'
  });
  saveState();
  e.target.reset();
  document.getElementById('recipient-preview').textContent = '';
  closeModal('transfer-modal');
  renderAllUI();
  showToast(`Sent ${formatNaira(amount)} to ${recipient}!`);
}

function handleFundWallet(e) {
  e.preventDefault();
  const source = document.getElementById('fund-source').value;
  const amount = Number(document.getElementById('fund-amount').value);

  dbState.user.balance += amount;
  dbState.transactions.unshift({
    id: Date.now(),
    title: source,
    meta: 'Acct 099025707584 • Just now',
    amount,
    type: 'credit',
    category: 'deposit',
    icon: '+'
  });
  saveState();
  e.target.reset();
  closeModal('fund-modal');
  renderAllUI();
  showToast(`Added ${formatNaira(amount)} to your wallet!`);
}

function handlePayBills(e) {
  e.preventDefault();
  const billType = document.getElementById('bill-type').value;
  const reference = document.getElementById('bill-ref').value.trim();
  const amount = Number(document.getElementById('bill-amount').value);

  if (amount > dbState.user.balance) return showToast('Insufficient wallet balance.');
  dbState.user.balance -= amount;
  dbState.transactions.unshift({
    id: Date.now(),
    title: billType,
    meta: `Ref: ${reference} • Just now`,
    amount,
    type: 'debit',
    category: 'bills',
    icon: '⚡'
  });
  saveState();
  e.target.reset();
  closeModal('bills-modal');
  renderAllUI();
  showToast(`${billType} paid (${formatNaira(amount)})!`);
}

function resetDemoDatabase() {
  dbState = JSON.parse(JSON.stringify(defaultState));
  saveState();
  renderAllUI();
  showToast('Demo data reset to initial state!');
}

function setInputVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  renderAllUI();
});
