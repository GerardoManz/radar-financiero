export const APP_LOCALES = ["es-MX", "en-MX"] as const;
export type AppLocale = (typeof APP_LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = "es-MX";
export const LOCALE_COOKIE_NAME = "rf_locale";

export function isAppLocale(value: unknown): value is AppLocale {
  return value === "es-MX" || value === "en-MX";
}

export function resolveAppLocale(value: string | null | undefined): AppLocale {
  if (!value) return DEFAULT_LOCALE;
  const normalized = value.trim().toLowerCase();
  if (normalized === "en-mx" || normalized === "en" || normalized.startsWith("en-")) {
    return "en-MX";
  }
  return "es-MX";
}

export type StoryStepCopy = {
  id: string;
  badge: string;
  title: string;
  points: [string, string];
  takeaway: string;
};

export type Dictionary = {
  common: {
    languageLabel: string;
    spanishMx: string;
    englishMx: string;
    back: string;
    close: string;
    signOut: string;
    signOutAria: string;
    save: string;
    saving: string;
    privacy: string;
    privacyHidden: string;
    privacyShowTitle: string;
    privacyHideTitle: string;
    guideButton: string;
    guideTitle: string;
    guideSubtitle: string;
  };
  shell: {
    tagline: string;
    newExpense: string;
    settings: string;
    settingsAria: string;
    mainNavAria: string;
    mobileNavAria: string;
    goOverviewAria: string;
    nav: {
      overview: { label: string; hint: string };
      wallet: { label: string; hint: string };
      activity: { label: string; hint: string };
      analysis: { label: string; hint: string };
    };
    routes: {
      overview: { title: string; subtitle: string };
      accounts: { title: string; subtitle: string };
      operations: { title: string; subtitle: string };
      analytics: { title: string; subtitle: string };
      radar: { title: string; subtitle: string };
      settings: { title: string; subtitle: string };
      fallback: { title: string; subtitle: string };
    };
    quickSheet: {
      dialogAria: string;
      openAria: string;
      title: string;
      quickTitle: string;
      quickDesc: string;
      scanTitle: string;
      scanDesc: string;
      antTitle: string;
      antDesc: string;
      msiTitle: string;
      msiDesc: string;
      payCardTitle: string;
      payCardDesc: string;
      transferTitle: string;
      transferDesc: string;
    };
  };
  home: {
    alreadyHaveAccount: string;
    viewGuide: string;
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    accessBadge: string;
    serviceOnline: string;
    localMode: string;
    accessTitle: string;
    accessSubtitle: string;
    registerTitle: string;
    registerDesc: string;
    registerCta: string;
    loginTitle: string;
    loginDesc: string;
    loginCta: string;
    replayStory: string;
  };
  story: {
    progressAria: string;
    pause: string;
    play: string;
    replay: string;
    prev: string;
    next: string;
    finish: string;
    skip: string;
    steps: [StoryStepCopy, StoryStepCopy, StoryStepCopy, StoryStepCopy, StoryStepCopy];
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    loginError: string;
    loginSubmit: string;
    loginSubmitting: string;
    noAccount: string;
    createHere: string;
    registerTitle: string;
    registerSubtitle: string;
    signUpClosedTitle: string;
    signUpClosedDesc: string;
    goToLogin: string;
    nameLabel: string;
    namePlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    passwordsMismatch: string;
    registerSubmit: string;
    registerSubmitting: string;
    nameMinError: string;
    passwordMinError: string;
    registerFallbackError: string;
    strengthEmpty: string;
    strengthStrong: string;
    strengthSolid: string;
    strengthAcceptable: string;
    strengthRemainingPrefix: string;
    strengthRemainingSuffix: string;
  };
  settings: {
    profileTitle: string;
    profileSubtitle: string;
    visibleName: string;
    accountEmail: string;
    timezone: string;
    antThreshold: string;
    currentLabel: string;
    savePreferences: string;
    saving: string;
    passwordTitle: string;
    passwordSubtitle: string;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
    strengthLabel: string;
    strengthWeak: string;
    strengthGood: string;
    strengthStrong: string;
    updatePassword: string;
    updating: string;
    passwordMinError: string;
    passwordMismatchError: string;
    passwordUpdated: string;
    passwordFallbackError: string;
    passwordNetworkError: string;
    sessionsTitle: string;
    sessionsPrefix: string;
    activeSessionSingular: string;
    activeSessionPlural: string;
    sessionsSuffix: string;
    revokeOthers: string;
    revoking: string;
    backupJson: string;
    backupCsv: string;
    appearanceTitle: string;
    languageTitle: string;
    languageNote: string;
    visualTheme: string;
    connectivity: string;
    online: string;
    offline: string;
    offlinePending: string;
    movementSingular: string;
    movementPlural: string;
    installButton: string;
    installHint: string;
    installAccepted: string;
    installDismissed: string;
  };
  dashboard: {
    firstStepsTitle: string;
    firstStepsDesc: string;
    firstStepsCta: string;
    watchTutorialCta: string;
    quickGuideStep1: string;
    quickGuideStep2: string;
    quickGuideStep3: string;
    cashDebit: string;
    incomeLabel: string;
    creditDebt: string;
    msiInstallmentSingular: string;
    msiInstallmentPlural: string;
    consumption: string;
    movementSingular: string;
    movementPlural: string;
    budgetAlertExceeded: string;
    budgetAlertWarning: string;
    budgetAlertSubtitle: string;
    budgetAlertCta: string;
    budgetOf: string;
    newExpense: string;
    scanReceipt: string;
    dailyLeaks: string;
    msiPurchase: string;
    payCard: string;
    spendingTitle: string;
    spendingHasData: string;
    spendingEmptySub: string;
    viewCharts: string;
    spendingEmptyNote: string;
    tryCharts: string;
    walletTitle: string;
    activeAccountSingular: string;
    activeAccountPlural: string;
    openWallet: string;
    noAccountsNote: string;
    liquidGroup: string;
    cardsGroup: string;
    controlTitle: string;
    controlSubtitle: string;
    billsTitle: string;
    billsActiveSuffix: string;
    billsEmpty: string;
    antTitle: string;
    antDetectedSuffix: string;
    antEmpty: string;
    analysisTitle: string;
    analysisSubtitle: string;
    accountTypes: {
      CASH: string;
      CHECKING: string;
      SAVINGS: string;
      CREDIT_CARD: string;
      INVESTMENT: string;
    };
  };
  wallet: {
    tabCash: string;
    tabCards: string;
    tabBills: string;
    cashTitle: string;
    cashSubtitle: string;
    newAccount: string;
    closeForm: string;
    cashEmptyTitle: string;
    cashEmptyDesc: string;
    cardsTitle: string;
    cardsSubtitle: string;
    msiPurchase: string;
    payCard: string;
    addCard: string;
    cardsEmptyTitle: string;
    cardsEmptyDesc: string;
    addFirstCard: string;
    archivedToggle: string;
    subsTitle: string;
    subsSubtitle: string;
    newSub: string;
    paidNotice: string;
    viewHistory: string;
    activeTab: string;
    canceledTab: string;
    activeEmpty: string;
    canceledEmpty: string;
    payToday: string;
    payingToday: string;
    pause: string;
    resume: string;
    adjustPrice: string;
    cancel: string;
    statusActive: string;
    statusPaused: string;
    statusCanceled: string;
    perMonth: string;
    perYear: string;
  };
  activity: {
    tabCapture: string;
    tabHistory: string;
    tabAnt: string;
    viewInHistory: string;
    historyNoticePrefix: string;
    historyNoticeSuffix: string;
    openHistory: string;
    msiBannerPrefix: string;
    msiPlanSingular: string;
    msiPlanPlural: string;
    msiBannerSuffix: string;
    viewInWallet: string;
    explorerActive: string;
    explorerCanceled: string;
    explorerActiveDesc: string;
    explorerCanceledDesc: string;
    searchPlaceholder: string;
    filters: string;
    clear: string;
    allMonths: string;
    allAccounts: string;
    allTypes: string;
    typePurchase: string;
    typeIncome: string;
    typeTransfer: string;
    typeCardPayment: string;
    typeRefund: string;
    typeReversal: string;
    showingPrefix: string;
    showingOf: string;
    showingSuffix: string;
    loadedOfPrefix: string;
    loadedOfSuffix: string;
    emptyActive: string;
    emptyCanceled: string;
    emptyFiltered: string;
    loadMore: string;
    loadingMore: string;
    remainingLabel: string;
  };
  analysis: {
    tabCharts: string;
    tabForecast: string;
    tabSimulator: string;
    tabGoals: string;
    cashFlowTitle: string;
    cashFlowNote: string;
    netSpendTitle: string;
    netSpendNote: string;
    cardDebtTitle: string;
    cardDebtNote: string;
    incomeTitle: string;
    incomeNote: string;
    monthlyTitle: string;
    monthlySubtitle: string;
    categoriesTitle: string;
    categoriesSubtitle: string;
    oxygenTitle: string;
    oxygenSubtitle: string;
    estimatedIncome: string;
    cutoffTitle: string;
    cutoffSubtitle: string;
    cutoffEmpty: string;
    waitRecommended: string;
    goodMoment: string;
    goalsTitle: string;
    goalsSubtitle: string;
    newGoal: string;
    hide: string;
    budgetsTitle: string;
    budgetsSubtitle: string;
    newBudget: string;
    exportTitle: string;
    exportDesc: string;
    downloadCsv: string;
    backupJson: string;
    closeTitle: string;
    closeDesc: string;
    closeMonth: string;
    closing: string;
    noClosesYet: string;
  };
  tutorials: {
    dialogAria: string;
    prev: string;
    next: string;
    done: string;
    stepOfPrefix: string;
    stepOfMid: string;
    stepAriaPrefix: string;
    play: string;
    pause: string;
    replay: string;
    autoPlayHint: string;
    topics: {
      resumen: { label: string; steps: [{ title: string; text: string; tip: string }, { title: string; text: string; tip: string }, { title: string; text: string; tip: string }] };
      cartera: { label: string; steps: [{ title: string; text: string; tip: string }, { title: string; text: string; tip: string }, { title: string; text: string; tip: string }] };
      actividad: { label: string; steps: [{ title: string; text: string; tip: string }, { title: string; text: string; tip: string }, { title: string; text: string; tip: string }] };
      analisis: { label: string; steps: [{ title: string; text: string; tip: string }, { title: string; text: string; tip: string }, { title: string; text: string; tip: string }] };
    };
  };
  accountsUi: {
    formTitle: string;
    formSubtitle: string;
    selectBankBelow: string;
    defaultCardTitle: string;
    cutoffLabel: string;
    dueLabel: string;
    limitLabel: string;
    undefinedLimit: string;
    accountTypeLabel: string;
    accountNameLabel: string;
    lastFourRequired: string;
    lastFourOptional: string;
    lastFourLabel: string;
    optionalPlaceholder: string;
    openingDebtLabel: string;
    openingBalanceLabel: string;
    cardDetailsLegend: string;
    statementDayLabel: string;
    paymentDueDayLabel: string;
    creditLimitLabel: string;
    saveCardButton: string;
    saveAccountButton: string;
    archivedBadge: string;
    currentBalance: string;
    initialBalance: string;
    limitPrefix: string;
    editButton: string;
    archiveButton: string;
    editHeading: string;
    nameLabel: string;
    typeLabel: string;
    saveChanges: string;
    cancel: string;
    archiveConfirmTitle: string;
    archiveConfirmDesc: string;
    archiving: string;
    confirmArchive: string;
    types: {
      CASH: string;
      CHECKING: string;
      SAVINGS: string;
      CREDIT_CARD: string;
      INVESTMENT: string;
    };
  };
  captureTabs: {
    sectionAria: string;
    basic: string;
    ticket: string;
    msi: string;
    transfer: string;
    payment: string;
    csv: string;
    hideFormPrefix: string;
    openFormPrefix: string;
  };
  antPanel: {
    catalogTitle: string;
    catalogSubtitlePrefix: string;
    createCustom: string;
    groupAll: string;
    groupDrinks: string;
    groupFood: string;
    groupMobility: string;
    groupImpulse: string;
    customBadge: string;
    selectedBadge: string;
    customHeading: string;
    customizeHeading: string;
    whatLabel: string;
    whatPlaceholder: string;
    costLabel: string;
    weeklyFreqLabel: string;
    lessWeeklyAria: string;
    moreWeeklyAria: string;
    perWeekSuffix: string;
    weekCol: string;
    monthCol: string;
    yearCol: string;
    paidWithLabel: string;
    firstCreatePrefix: string;
    createAccountLink: string;
    firstCreateSuffix: string;
    savingExpense: string;
    saveTodayButton: string;
    detectedHeading: string;
    perMonthSuffix: string;
    errConcept: string;
    errAmount: string;
    errAccount: string;
  };
  radarUi: {
    realBadge: string;
    simBadge: string;
    realDescPrefix: string;
    simDesc: string;
    yourDataTab: string;
    simTab: string;
    activeMonthly: string;
    activeItemSingular: string;
    activeItemPlural: string;
    projected12m: string;
    annualizedNote: string;
    savingsIfPaused: string;
    restore: string;
    pausedSuffix: string;
    allTab: string;
    emptyTitle: string;
    emptyDesc: string;
    openSimulator: string;
    recordReal: string;
    costPerUseTitle: string;
    chooseService: string;
    usageQuestion: string;
    usageDaily: string;
    usageFrequent: string;
    usageOccasional: string;
    usageRare: string;
    costPerUseLabel: string;
    lifeHoursTitle: string;
    lifeHoursDesc: string;
    hourlyWageLabel: string;
    hoursPerYear: string;
    hoursSaved: string;
    pausedLabel: string;
    monthlyCost: string;
    monthlyEquivalent: string;
    perYear: string;
    ofActiveTotal: string;
    pausedInSim: string;
    details: string;
    statusLabel: string;
    tagLabel: string;
    nextCharge: string;
    recordInActivity: string;
    categories: {
      music: string;
      streaming: string;
      ai: string;
      essentials: string;
      ant: string;
    };
  };
  charts: {
    income: string;
    netSpend: string;
    cardPayments: string;
    bars: string;
    curve: string;
    visibleSeriesAria: string;
    monthlyEmptyTitle: string;
    monthlyEmptyDesc: string;
    viewDemo: string;
    demoBanner: string;
    hideDemo: string;
    monthDetailPrefix: string;
    monthDetailHint: string;
    diffLabel: string;
    monthlyTableSummary: string;
    colMonth: string;
    categoryEmptyTitle: string;
    categoryEmptyDesc: string;
    categoryDemoBanner: string;
    tapCategoryHint: string;
    categoryTableSummary: string;
    colCategory: string;
    colAmount: string;
    colShare: string;
    msiSeries: string;
    fixedSeries: string;
    freeCashSeries: string;
    projectionPrefix: string;
    fixedMonthLabel: string;
    committedLabel: string;
    estimatedFreeLabel: string;
    oxygenTableSummary: string;
    colCommitted: string;
  };
  opForms: {
    selectAccount: string;
    selectCard: string;
    conceptLabel: string;
    amountLabel: string;
    dateLabel: string;
    accountLabel: string;
    opTitle: string;
    opSubtitle: string;
    purchaseOption: string;
    incomeOption: string;
    quickShortcuts: string;
    purchasePlaceholder: string;
    incomePlaceholder: string;
    saveOperation: string;
    msiTitle: string;
    msiSubtitle: string;
    msiWhereQuestion: string;
    msiOtherStore: string;
    msiCustomStoreLabel: string;
    msiCustomStorePlaceholder: string;
    msiTermLabel: string;
    msiWhatLabel: string;
    msiWhatPlaceholder: string;
    msiSavedAs: string;
    msiTotalLabel: string;
    msiCardLabel: string;
    msiDateLabel: string;
    msiExactInstallments: string;
    msiFirstLabel: string;
    msiRestLabel: string;
    msiPerMonth: string;
    msiSaving: string;
    msiSavePrefix: string;
    msiSaveMid: string;
    transferTitle: string;
    transferSubtitle: string;
    transferDefaultConcept: string;
    transferFromLabel: string;
    transferToLabel: string;
    transferSaving: string;
    transferSave: string;
    paymentTitle: string;
    paymentSubtitle: string;
    paymentDefaultConcept: string;
    paymentFromLabel: string;
    paymentCardLabel: string;
    paymentFifoLabel: string;
    paymentSaving: string;
    paymentSave: string;
  };
};

export const esMX: Dictionary = {
  common: {
    languageLabel: "Idioma",
    spanishMx: "Español (México)",
    englishMx: "English (Mexico)",
    back: "Volver",
    close: "Cerrar",
    signOut: "Salir",
    signOutAria: "Cerrar sesión",
    save: "Guardar",
    saving: "Guardando…",
    privacy: "Privacidad",
    privacyHidden: "Oculto",
    privacyShowTitle: "Mostrar importes",
    privacyHideTitle: "Modo privacidad (difuminar importes)",
    guideButton: "Guía",
    guideTitle: "Guía rápida interactiva",
    guideSubtitle: "Aprende a usar cada sección en menos de un minuto",
  },
  shell: {
    tagline: "Finanzas personales",
    newExpense: "Nuevo gasto",
    settings: "Ajustes",
    settingsAria: "Ajustes y cuenta",
    mainNavAria: "Navegación principal",
    mobileNavAria: "Navegación móvil",
    goOverviewAria: "Ir al resumen",
    nav: {
      overview: { label: "Resumen", hint: "Efectivo, deuda y consumo" },
      wallet: { label: "Cartera", hint: "Bancos, tarjetas, MSI y fijos" },
      activity: { label: "Actividad", hint: "Movimientos, tickets y hormiga" },
      analysis: { label: "Análisis", hint: "Gráficas, metas y simulador" },
    },
    routes: {
      overview: {
        title: "Resumen",
        subtitle: "Tu dinero separado por efectivo, tarjetas y consumo",
      },
      accounts: {
        title: "Cartera",
        subtitle: "Efectivo, bancos, tarjetas de crédito, MSI y servicios fijos",
      },
      operations: {
        title: "Actividad",
        subtitle: "Registra gastos o tickets, consulta tu historial limpio y anota gastos hormiga",
      },
      analytics: {
        title: "Análisis",
        subtitle: "Gráficas, fechas de corte, metas, cierres de mes y simulador de ahorro",
      },
      radar: {
        title: "Suscripciones y gastos hormiga",
        subtitle: "Anota fugas cotidianas, administra suscripciones fijas y simula ahorros",
      },
      settings: {
        title: "Ajustes y seguridad",
        subtitle: "Preferencias personales, contraseña, sesiones y respaldo",
      },
      fallback: {
        title: "Radar Financiero",
        subtitle: "Finanzas personales en México",
      },
    },
    quickSheet: {
      dialogAria: "Registrar movimiento",
      openAria: "Registrar movimiento",
      title: "¿Qué quieres registrar?",
      quickTitle: "Gasto rápido en 2 segundos",
      quickDesc: "Escribe «Gasolina 850» o «Agua 250» y listo",
      scanTitle: "Escanear ticket",
      scanDesc: "Foto de súper, gas o CFE",
      antTitle: "Gasto hormiga",
      antDesc: "20 gastos diarios MX",
      msiTitle: "Compra a MSI",
      msiDesc: "Amazon, ML, Liverpool…",
      payCardTitle: "Pagar tarjeta",
      payCardDesc: "Abona deuda y cuotas MSI",
      transferTitle: "Transferencia entre tus cuentas",
      transferDesc: "Mueve saldo sin alterar tu consumo",
    },
  },
  home: {
    alreadyHaveAccount: "Ya tengo cuenta",
    viewGuide: "Ver guía",
    heroBadge: "Explicación animada paso a paso · Avanza sola o a tu ritmo",
    heroTitle: "Entiende cómo organizar tu dinero en 5 pasos sencillos",
    heroSubtitle:
      "Primero te mostramos cómo funciona con ejemplos cotidianos. Al terminar pasamos al apartado para crear tu cuenta o iniciar sesión.",
    accessBadge: "100% privado · Sin pedir claves de tu banco",
    serviceOnline: "Servicio activo",
    localMode: "Modo local",
    accessTitle: "¿Listo para llevar tus cuentas claras?",
    accessSubtitle:
      "Elige una opción para entrar. Si es tu primera vez, crear tu cuenta toma menos de medio minuto.",
    registerTitle: "Crear cuenta nueva",
    registerDesc:
      "Soy nuevo aquí y quiero empezar a registrar mis cuentas y gastos desde cero.",
    registerCta: "Registrarme gratis",
    loginTitle: "Iniciar sesión",
    loginDesc: "Ya tengo mi correo y contraseña registrados en Radar Financiero.",
    loginCta: "Entrar a mi cuenta",
    replayStory: "Volver a ver la explicación animada paso a paso",
  },
  story: {
    progressAria: "Progreso de la explicación",
    pause: "Pausar",
    play: "Reanudar",
    replay: "Repetir",
    prev: "Anterior",
    next: "Siguiente",
    finish: "Ir a crear cuenta o entrar",
    skip: "Saltar al acceso",
    steps: [
      {
        id: "intro",
        badge: "Paso 1 de 5 · ¿De qué trata?",
        title: "Tu dinero separado en 3 partes simples",
        points: [
          "Ves cuánto efectivo y débito tienes realmente libre hoy.",
          "Separa lo que debes en tarjetas de lo que has gastado en el mes.",
        ],
        takeaway: "Sin palabras complicadas: lo que tienes, lo que debes y lo que gastaste.",
      },
      {
        id: "banks",
        badge: "Paso 2 de 5 · Tu cartera",
        title: "Tus bancos de México, efectivo y tarjetas",
        points: [
          "Elige entre los 15 bancos más comunes (BBVA, Nu, Banorte, Santander y más) o efectivo.",
          "Controla tus días de corte y cuántas cuotas llevas en compras a MSI.",
        ],
        takeaway: "Sin pedirte contraseñas bancarias ni números completos de tarjeta.",
      },
      {
        id: "ant",
        badge: "Paso 3 de 5 · Gastos hormiga",
        title: "Detecta los gastos chiquitos del día a día",
        points: [
          "Café, OXXO, tacos o envíos parecen poco hoy, pero juntos suman miles al mes.",
          "Toca cualquiera de los 20 gastos cotidianos para anotarlo en un segundo.",
        ],
        takeaway: "Ver cuánto suman al mes y al año te muestra de inmediato dónde ahorrar.",
      },
      {
        id: "fixed",
        badge: "Paso 4 de 5 · Gastos fijos",
        title: "Recibos del hogar y suscripciones al día",
        points: [
          "Registra luz (CFE), agua, gas, internet o apps en pago semanal, quincenal, mensual, bimestral o anual.",
          "Simula cuánto dinero recuperas al año si pausas lo que casi no usas.",
        ],
        takeaway: "Ningún recibo ni renovación te vuelve a tomar desprevenido.",
      },
      {
        id: "ticket",
        badge: "Paso 5 de 5 · Foto y gráficas",
        title: "Escanea tus tickets y mira gráficas vivas",
        points: [
          "Tómale foto al ticket del súper, gasolina o luz y la app llena el total y la fecha.",
          "Tus gastos se ordenan solos en gráficas dinámicas fáciles de entender.",
        ],
        takeaway: "Tus fotos se leen dentro de tu propio teléfono (100% privado).",
      },
    ],
  },
  auth: {
    loginTitle: "Iniciar sesión",
    loginSubtitle: "Entra con tu correo y contraseña para consultar tus cuentas y movimientos.",
    emailLabel: "Correo electrónico",
    emailPlaceholder: "tu@correo.com",
    passwordLabel: "Contraseña",
    passwordPlaceholder: "Mínimo 12 caracteres",
    showPassword: "Mostrar contraseña",
    hidePassword: "Ocultar contraseña",
    loginError: "Correo o contraseña incorrectos. Revisa tus datos e intenta de nuevo.",
    loginSubmit: "Entrar",
    loginSubmitting: "Entrando…",
    noAccount: "¿Todavía no tienes cuenta?",
    createHere: "Crear una aquí",
    registerTitle: "Crear cuenta",
    registerSubtitle:
      "Tus datos son privados y nunca te pediremos contraseñas de tu banco ni números completos de tarjeta.",
    signUpClosedTitle: "Registro cerrado en este entorno",
    signUpClosedDesc:
      "Por seguridad, el alta pública está desactivada. Inicia sesión con una cuenta existente o usa el comando de alta local.",
    goToLogin: "Ir a iniciar sesión",
    nameLabel: "Tu nombre",
    namePlaceholder: "Ej. Gerardo",
    confirmPasswordLabel: "Confirmar contraseña",
    confirmPasswordPlaceholder: "Repite tu contraseña",
    passwordsMismatch: "Las contraseñas todavía no coinciden.",
    registerSubmit: "Crear cuenta y entrar",
    registerSubmitting: "Creando cuenta…",
    nameMinError: "Escribe tu nombre (mínimo 2 caracteres).",
    passwordMinError: "Tu contraseña debe tener al menos 12 caracteres.",
    registerFallbackError:
      "No fue posible crear la cuenta. Revisa si el correo ya está registrado.",
    strengthEmpty: "Mínimo 12 caracteres",
    strengthStrong: "Contraseña fuerte",
    strengthSolid: "Contraseña sólida",
    strengthAcceptable: "Aceptable (agrega números o símbolos)",
    strengthRemainingPrefix: "Faltan",
    strengthRemainingSuffix: "caracteres",
  },
  settings: {
    profileTitle: "Perfil y gasto hormiga",
    profileSubtitle:
      "Ajusta tu nombre, zona horaria y el tope para marcar gastos hormiga automáticamente.",
    visibleName: "Nombre visible",
    accountEmail: "Correo de cuenta",
    timezone: "Zona horaria",
    antThreshold: "Tope de gasto hormiga (MXN)",
    currentLabel: "Actual:",
    savePreferences: "Guardar preferencias",
    saving: "Guardando…",
    passwordTitle: "Cambiar contraseña",
    passwordSubtitle:
      "Usa al menos 12 caracteres. Al cambiarla se cerrarán las sesiones en otros dispositivos.",
    currentPassword: "Contraseña actual",
    newPassword: "Nueva contraseña (mín. 12 caracteres)",
    confirmNewPassword: "Confirmar nueva contraseña",
    strengthLabel: "Fortaleza:",
    strengthWeak: "Débil (mín. 12 caracteres)",
    strengthGood: "Buena",
    strengthStrong: "Fuerte",
    updatePassword: "Actualizar contraseña",
    updating: "Actualizando…",
    passwordMinError: "La nueva contraseña debe tener al menos 12 caracteres.",
    passwordMismatchError: "Las contraseñas nuevas no coinciden.",
    passwordUpdated: "Contraseña actualizada y sesiones en otros dispositivos cerradas.",
    passwordFallbackError:
      "No se pudo actualizar la contraseña. Verifica tu clave actual.",
    passwordNetworkError: "Error de conexión al cambiar contraseña.",
    sessionsTitle: "Sesiones y respaldo",
    sessionsPrefix: "Tienes",
    activeSessionSingular: "sesión activa",
    activeSessionPlural: "sesiones activas",
    sessionsSuffix: "en tu cuenta.",
    revokeOthers: "Cerrar otras sesiones",
    revoking: "Cerrando…",
    backupJson: "Respaldo JSON",
    backupCsv: "Respaldo CSV",
    appearanceTitle: "Idioma, apariencia y app móvil",
    languageTitle: "Idioma (formato México · MXN)",
    languageNote: "Conserva MXN, bancos de México, MSI y tu zona horaria.",
    visualTheme: "Tema visual",
    connectivity: "Conectividad",
    online: "En línea",
    offline: "Sin red",
    offlinePending: "Pendientes offline",
    movementSingular: "movimiento",
    movementPlural: "movimientos",
    installButton: "Instalar Radar Financiero en este dispositivo",
    installHint:
      "En iPhone/Safari toca Compartir → Agregar a pantalla de inicio. En Android/Chrome bajo HTTPS aparece el botón de instalación directa.",
    installAccepted: "Radar Financiero se está instalando en tu dispositivo.",
    installDismissed: "Instalación cancelada. Puedes volver a intentarlo cuando gustes.",
  },
  dashboard: {
    firstStepsTitle: "Empieza en 3 pasos sencillos",
    firstStepsDesc:
      "Si es tu primera vez aquí, mira el tutorial animado de 1 minuto o crea tu primera cuenta en Cartera.",
    firstStepsCta: "1. Crear mi primera cuenta",
    watchTutorialCta: "Ver tutorial animado (1 min)",
    quickGuideStep1: "1. Agrega tu efectivo, banco o tarjeta en Cartera",
    quickGuideStep2: "2. Anota un gasto rápido o tómale foto a un ticket",
    quickGuideStep3: "3. Revisa tus gráficas y gastos hormiga automáticos",
    cashDebit: "Efectivo y débito",
    incomeLabel: "Ingresos:",
    creditDebt: "Deuda TDC",
    msiInstallmentSingular: "cuota MSI",
    msiInstallmentPlural: "cuotas MSI",
    consumption: "Consumo",
    movementSingular: "movimiento",
    movementPlural: "movimientos",
    budgetAlertExceeded: "Atención: tienes presupuestos en el límite o excedidos",
    budgetAlertWarning: "Aviso: te estás acercando al límite de tu presupuesto",
    budgetAlertSubtitle: "Seguimiento automático de tu consumo neto del mes",
    budgetAlertCta: "Revisar presupuestos",
    budgetOf: "de",
    newExpense: "Nuevo gasto",
    scanReceipt: "Escanear ticket",
    dailyLeaks: "Hormiga",
    msiPurchase: "Compra MSI",
    payCard: "Pagar TDC",
    spendingTitle: "Panorama visual de tus gastos",
    spendingHasData: "Principales rubros donde se ha ido tu dinero",
    spendingEmptySub: "Aquí verás tus gráficas dinámicas conforme registres gastos",
    viewCharts: "Ver gráficas interactivas",
    spendingEmptyNote:
      "Aún no tienes compras registradas. Puedes explorar las gráficas interactivas de ejemplo en Análisis.",
    tryCharts: "Probar gráficas →",
    walletTitle: "Tu cartera por tipo",
    activeAccountSingular: "cuenta activa",
    activeAccountPlural: "cuentas activas",
    openWallet: "Abrir cartera",
    noAccountsNote:
      "Aún no has agregado cuentas. Elige entre los 15 bancos de México o efectivo en Cartera.",
    liquidGroup: "Efectivo, débito y ahorro",
    cardsGroup: "Tarjetas de crédito",
    controlTitle: "Control y seguimiento",
    controlSubtitle: "Todo organizado sin perderte entre menús.",
    billsTitle: "Fijos y suscripciones",
    billsActiveSuffix: "activos (CFE, agua, internet, apps)",
    billsEmpty: "CFE, agua, gas, internet, plan celular y apps",
    antTitle: "Gastos hormiga",
    antDetectedSuffix: "conceptos detectados · catálogo de 20 gastos MX",
    antEmpty: "Anota café, OXXO, tacos o transporte en 1 clic",
    analysisTitle: "Análisis y simulador",
    analysisSubtitle: "Gráficas, metas, cortes de tarjeta y ahorro anual",
    accountTypes: {
      CASH: "Efectivo",
      CHECKING: "Débito / Banco",
      SAVINGS: "Ahorro",
      CREDIT_CARD: "Tarjeta de crédito",
      INVESTMENT: "Inversión",
    },
  },
  wallet: {
    tabCash: "Efectivo y débito",
    tabCards: "Tarjetas y MSI",
    tabBills: "Fijos y suscripciones",
    cashTitle: "Efectivo, débito, ahorro e inversión",
    cashSubtitle: "Dinero líquido disponible en tus cuentas.",
    newAccount: "Nueva cuenta",
    closeForm: "Cerrar formulario",
    cashEmptyTitle: "Aún no tienes cuentas de efectivo o débito",
    cashEmptyDesc: "Agrega tu cartera de efectivo o cuenta bancaria para llevar tu flujo real.",
    cardsTitle: "Tarjetas de crédito y compras a MSI",
    cardsSubtitle: "Límites, días de corte/pago y mensualidades activas.",
    msiPurchase: "Compra a MSI",
    payCard: "Pagar tarjeta",
    addCard: "Agregar tarjeta",
    cardsEmptyTitle: "Aún no has registrado tarjetas de crédito",
    cardsEmptyDesc:
      "Agrega tu tarjeta (solo los últimos 4 dígitos) para controlar fecha de corte, límite y compras a MSI.",
    addFirstCard: "Agregar mi primera tarjeta",
    archivedToggle: "Ver cuentas archivadas",
    subsTitle: "Tus suscripciones y servicios fijos",
    subsSubtitle: "Registra pagos en 1 clic, o administra renovaciones, pausas y cambios de precio.",
    newSub: "Nueva suscripción",
    paidNotice: "Pago registrado en tu cuenta y próxima fecha de cobro actualizada automáticamente.",
    viewHistory: "Ver en historial →",
    activeTab: "Vigentes",
    canceledTab: "Historial canceladas",
    activeEmpty: "No tienes suscripciones vigentes en este momento.",
    canceledEmpty:
      "Aquí aparecerán aparte las suscripciones o servicios que canceles, sin saturar tu lista principal.",
    payToday: "Registrar pago hoy",
    payingToday: "Registrando…",
    pause: "Pausar",
    resume: "Reanudar",
    adjustPrice: "Ajustar precio",
    cancel: "Cancelar",
    statusActive: "Activa",
    statusPaused: "Pausada",
    statusCanceled: "Cancelada",
    perMonth: "Al mes:",
    perYear: "Al año:",
  },
  activity: {
    tabCapture: "Registrar",
    tabHistory: "Historial",
    tabAnt: "Hormiga",
    viewInHistory: "Ver en Historial",
    historyNoticePrefix: "Tus operaciones realizadas están guardadas aparte en",
    historyNoticeSuffix: "para mantener limpia esta pantalla.",
    openHistory: "Abrir historial",
    msiBannerPrefix: "Tienes",
    msiPlanSingular: "plan activo",
    msiPlanPlural: "planes activos",
    msiBannerSuffix: "a MSI",
    viewInWallet: "Ver en Cartera →",
    explorerActive: "Vigentes",
    explorerCanceled: "Canceladas y reversos",
    explorerActiveDesc: "Solo operaciones activas que cuentan en tus saldos.",
    explorerCanceledDesc:
      "Respaldo de operaciones canceladas o corregidas, separadas para no saturar tu lista.",
    searchPlaceholder: "Buscar por comercio, categoría o cuenta…",
    filters: "Filtros",
    clear: "Limpiar",
    allMonths: "Todos los meses",
    allAccounts: "Todas las cuentas",
    allTypes: "Todos los tipos",
    typePurchase: "Compras",
    typeIncome: "Ingresos",
    typeTransfer: "Transferencias",
    typeCardPayment: "Pagos tarjeta",
    typeRefund: "Devoluciones",
    typeReversal: "Reversos",
    showingPrefix: "Mostrando",
    showingOf: "de",
    showingSuffix: "en este apartado",
    loadedOfPrefix: "Cargados",
    loadedOfSuffix: "movimientos totales",
    emptyActive: "Todavía no tienes operaciones vigentes registradas.",
    emptyCanceled:
      "No tienes operaciones canceladas ni reversos. Cuando canceles una operación, se guardará aquí aparte sin saturar tu lista principal.",
    emptyFiltered: "Ningún movimiento coincide con los filtros actuales.",
    loadMore: "Cargar más movimientos",
    loadingMore: "Cargando movimientos anteriores…",
    remainingLabel: "restantes",
  },
  analysis: {
    tabCharts: "Gráficas",
    tabForecast: "Pronóstico y cortes",
    tabSimulator: "Simulador",
    tabGoals: "Metas y cierre",
    cashFlowTitle: "Flujo en efectivo y banco",
    cashFlowNote: "Efectivo, débito, ahorro e inversión",
    netSpendTitle: "Gasto neto",
    netSpendNote: "Compras reales menos devoluciones",
    cardDebtTitle: "Deuda en tarjetas",
    cardDebtNote: "Saldo por pagar en crédito",
    incomeTitle: "Ingresos acumulados",
    incomeNote: "Entradas registradas en tu historial",
    monthlyTitle: "Comparativo mensual: Ingresos vs. Gastos",
    monthlySubtitle:
      "Cambia entre barras o curva de tendencia y toca cualquier mes para ver su desglose exacto.",
    categoriesTitle: "¿En qué categorías se va tu dinero?",
    categoriesSubtitle:
      "Toca cualquier rubro de la lista o del anillo para inspeccionar su monto y porcentaje.",
    oxygenTitle: "Tu dinero libre en los próximos 6 meses",
    oxygenSubtitle:
      "Calcula cuánto te queda libre después de cuotas MSI y pagos fijos (semanales, quincenales, mensuales o bimestrales).",
    estimatedIncome: "Ingreso mensual estimado:",
    cutoffTitle: "Semáforo de tarjetas: ¿conviene comprar hoy?",
    cutoffSubtitle:
      "Según el día de corte de cada tarjeta, te avisa si hoy tienes más días para pagar o si conviene esperar unos días.",
    cutoffEmpty:
      "Agrega una tarjeta de crédito en Cartera → Tarjetas y MSI con su día de corte y día de pago para activar este semáforo.",
    waitRecommended: "Conviene esperar",
    goodMoment: "Buen momento",
    goalsTitle: "Metas de ahorro",
    goalsSubtitle: "Sigue tus objetivos paso a paso",
    newGoal: "Nueva meta",
    hide: "Ocultar",
    budgetsTitle: "Presupuestos mensuales",
    budgetsSubtitle: "Cruce en vivo contra tu gasto neto del mes (aviso al 80% y alerta al 100%)",
    newBudget: "Nuevo",
    exportTitle: "Respaldo y exportación",
    exportDesc:
      "Descarga todas tus cuentas, movimientos, suscripciones, planes MSI, metas y presupuestos listos para Excel / Google Sheets (CSV) o respaldo completo (JSON).",
    downloadCsv: "Descargar para Excel (CSV)",
    backupJson: "Respaldo JSON",
    closeTitle: "Cierre de mes",
    closeDesc:
      "Cuando termines de revisar un mes, ciérralo aquí para guardar su fotografía fija y evitar cambios accidentales.",
    closeMonth: "Cerrar mes",
    closing: "Cerrando…",
    noClosesYet: "Todavía no hay cierres registrados.",
  },
  tutorials: {
    dialogAria: "Tutoriales interactivos",
    prev: "Anterior",
    next: "Siguiente",
    done: "¡Entendido!",
    stepOfPrefix: "Paso",
    stepOfMid: "de",
    stepAriaPrefix: "Paso",
    play: "Reproducir",
    pause: "Pausar",
    replay: "Repetir",
    autoPlayHint: "Avanza solo paso a paso · puedes pausar cuando quieras",
    topics: {
      resumen: {
        label: "Resumen",
        steps: [
          {
            title: "1. Tu dinero separado en 3 cajas",
            text: "Arriba siempre ves por separado tu Efectivo/Débito libre, tu Deuda en tarjetas y tu Consumo real.",
            tip: "Toca cualquiera de las 3 tarjetas para ir directo a su detalle.",
          },
          {
            title: "2. Acciones rápidas a la mano",
            text: "Usa «Nuevo gasto» o «Escanear ticket» para anotar al momento sin buscar entre menús.",
            tip: "En celular también tienes el botón verde central (+) siempre visible.",
          },
          {
            title: "3. Panorama visual inmediato",
            text: "Tus rubros principales se dibujan con barras animadas desde la pantalla principal.",
            tip: "Toca cualquier barra para abrir las gráficas completas.",
          },
        ],
      },
      cartera: {
        label: "Cartera y fijos",
        steps: [
          {
            title: "1. Elige entre los 15 bancos de México",
            text: "Registra tu efectivo o cuentas de BBVA, Nu, Banorte, Santander, Banamex y más con su logo.",
            tip: "Nunca pedimos contraseñas bancarias ni números completos.",
          },
          {
            title: "2. Tarjetas de crédito y MSI juntos",
            text: "En la pestaña «Tarjetas y MSI» controlas fechas de corte, límite y cuántas mensualidades llevas pagadas.",
            tip: "Un pago a tarjeta baja tu deuda sin duplicar tu gasto.",
          },
          {
            title: "3. Recibos fijos con 7 frecuencias",
            text: "En «Fijos y suscripciones» anota CFE, agua, internet o apps en pago semanal, quincenal, mensual, bimestral o anual.",
            tip: "Si cancelas una suscripción, pasa aparte a «Historial canceladas».",
          },
        ],
      },
      actividad: {
        label: "Gastos y tickets",
        steps: [
          {
            title: "1. Registrar separado del Historial",
            text: "La pestaña «Registrar» está limpia para capturar; todo lo guardado vive aparte en «Historial».",
            tip: "Así la pantalla nunca se satura aunque tengas cientos de gastos.",
          },
          {
            title: "2. Foto a tus tickets en 2 segundos",
            text: "Toma foto al recibo del súper, gasolina o CFE y el lector privado llena comercio, fecha y monto.",
            tip: "La foto se procesa dentro de tu teléfono sin enviarse a terceros.",
          },
          {
            title: "3. Cancelados aparte y Gastos hormiga",
            text: "Si cancelas un movimiento se mueve a «Canceladas y reversos». En «Hormiga» anotas antojos diarios en 1 toque.",
            tip: "Tienes 20 gastos cotidianos mexicanos listos o puedes crear el tuyo.",
          },
        ],
      },
      analisis: {
        label: "Gráficas",
        steps: [
          {
            title: "1. Gráficas dinámicas e interactivas",
            text: "Alterna entre Barras y Curva de tendencia, enciende o apaga series y toca cualquier mes o anillo.",
            tip: "Si aún no tienes datos, toca «Ver ejemplo interactivo» para probarlas.",
          },
          {
            title: "2. Pronóstico a 6 meses y semáforo TDC",
            text: "En «Pronóstico y cortes» ves cuánto te quedará libre cada mes y si hoy conviene comprar con tarjeta.",
            tip: "Comprar justo después de tu día de corte te da hasta ~50 días para pagar.",
          },
          {
            title: "3. Simulador, metas y cierre mensual",
            text: "En «Simulador» apaga gastos para ver tu ahorro anual, y en «Metas y cierre» descarga tu Excel (CSV).",
            tip: "Cada apartado tiene su propia pestaña para que todo sea simple.",
          },
        ],
      },
    },
  },
  accountsUi: {
    formTitle: "Agregar nueva cuenta",
    formSubtitle: "Elige tu banco y registra dónde guardas o gastas tu dinero. Nunca pedimos números completos de tarjeta.",
    selectBankBelow: "Selecciona tu banco abajo",
    defaultCardTitle: "Mi Tarjeta de Crédito",
    cutoffLabel: "Corte:",
    dueLabel: "Pago:",
    limitLabel: "Límite:",
    undefinedLimit: "Sin definir",
    accountTypeLabel: "Tipo de cuenta",
    accountNameLabel: "Nombre de la cuenta",
    lastFourRequired: "Últimos 4 dígitos (requerido)",
    lastFourOptional: "Últimos 4 dígitos (opcional)",
    lastFourLabel: "Últimos 4 dígitos",
    optionalPlaceholder: "Opcional",
    openingDebtLabel: "Deuda o saldo inicial (MXN)",
    openingBalanceLabel: "Saldo inicial (MXN)",
    cardDetailsLegend: "Datos de tu tarjeta",
    statementDayLabel: "Día de corte (1-31)",
    paymentDueDayLabel: "Día límite de pago (1-31)",
    creditLimitLabel: "Límite de crédito (MXN)",
    saveCardButton: "Guardar tarjeta de crédito",
    saveAccountButton: "Guardar cuenta",
    archivedBadge: "Archivada",
    currentBalance: "Saldo actual",
    initialBalance: "Saldo inicial:",
    limitPrefix: "Límite:",
    editButton: "Editar",
    archiveButton: "Archivar",
    editHeading: "Editar cuenta y banco",
    nameLabel: "Nombre",
    typeLabel: "Tipo",
    saveChanges: "Guardar cambios",
    cancel: "Cancelar",
    archiveConfirmTitle: "¿Archivar esta cuenta?",
    archiveConfirmDesc: "Conserva todo su historial, pero deja de aceptar movimientos y cambios nuevos.",
    archiving: "Archivando…",
    confirmArchive: "Sí, archivar",
    types: {
      CASH: "Efectivo",
      CHECKING: "Cuenta de débito / nómina",
      SAVINGS: "Ahorro",
      CREDIT_CARD: "Tarjeta de crédito",
      INVESTMENT: "Inversión",
    },
  },
  captureTabs: {
    sectionAria: "Captura de operaciones",
    basic: "Compra / Ingreso",
    ticket: "Escanear ticket",
    msi: "Compra MSI",
    transfer: "Transferencia",
    payment: "Pagar tarjeta",
    csv: "Importar CSV",
    hideFormPrefix: "Ocultar formulario",
    openFormPrefix: "Abrir formulario",
  },
  antPanel: {
    catalogTitle: "Catálogo de gastos hormiga",
    catalogSubtitlePrefix: "Toca uno para registrarlo hoy o ver cuánto suma al año. Tope actual:",
    createCustom: "Crear otro gasto hormiga",
    groupAll: "Todos (20)",
    groupDrinks: "Bebidas y café",
    groupFood: "Comida y antojos",
    groupMobility: "Traslados y envíos",
    groupImpulse: "Compras rápidas",
    customBadge: "Nuevo gasto hormiga personalizado",
    selectedBadge: "Gasto seleccionado",
    customHeading: "Escribe tu gasto y guárdalo",
    customizeHeading: "Personaliza y guarda",
    whatLabel: "¿En qué gastaste?",
    whatPlaceholder: "Ej. Elote, café de máquina, estacionamiento…",
    costLabel: "Cuánto costó (MXN)",
    weeklyFreqLabel: "Veces por semana",
    lessWeeklyAria: "Menos veces por semana",
    moreWeeklyAria: "Más veces por semana",
    perWeekSuffix: "× / sem",
    weekCol: "Semana",
    monthCol: "Al mes",
    yearCol: "Al año",
    paidWithLabel: "¿Con qué cuenta lo pagaste hoy?",
    firstCreatePrefix: "Primero",
    createAccountLink: "crea una cuenta",
    firstCreateSuffix: "para guardar gastos reales.",
    savingExpense: "Guardando gasto…",
    saveTodayButton: "Guardar este gasto hoy",
    detectedHeading: "Gastos hormiga detectados en tu historial",
    perMonthSuffix: "/mes",
    errConcept: "Escribe en qué fue el gasto (mínimo 2 letras).",
    errAmount: "Ingresa un importe válido, por ejemplo 45 o 65.50.",
    errAccount: "Primero crea o selecciona una cuenta.",
  },
  radarUi: {
    realBadge: "Tus datos reales",
    simBadge: "Simulador de ahorro",
    realDescPrefix: "Revisa tus suscripciones y compras cotidianas. Tope de gasto hormiga actual:",
    simDesc: "Enciende o pausa servicios de música, streaming, IA y gastos cotidianos para calcular cuánto ahorrarías al año sin modificar tus datos.",
    yourDataTab: "Tus datos",
    simTab: "Simulador de ahorro",
    activeMonthly: "Carga mensual activa",
    activeItemSingular: "concepto activo",
    activeItemPlural: "conceptos activos",
    projected12m: "Costo proyectado a 12 meses",
    annualizedNote: "Total anualizado en MXN",
    savingsIfPaused: "Ahorro si pausas",
    restore: "Restaurar",
    pausedSuffix: "pausados",
    allTab: "Todo",
    emptyTitle: "Aún no hay registros en esta categoría",
    emptyDesc: "Registra un movimiento real o cambia al Simulador de ahorro para probar escenarios.",
    openSimulator: "Abrir simulador",
    recordReal: "Registrar movimiento real",
    costPerUseTitle: "Costo real por cada uso",
    chooseService: "Elegir servicio",
    usageQuestion: "¿Cuántas veces al mes lo usas?",
    usageDaily: "Diario (30×)",
    usageFrequent: "Frecuente (12×)",
    usageOccasional: "Ocasional (4×)",
    usageRare: "Casi nulo (2×)",
    costPerUseLabel: "Costo por uso",
    lifeHoursTitle: "Equivalente en horas de trabajo",
    lifeHoursDesc: "Descubre cuántas horas trabajadas al año representan tus suscripciones y hábitos.",
    hourlyWageLabel: "Tu ingreso estimado por hora (MXN)",
    hoursPerYear: "Horas al año",
    hoursSaved: "Horas recuperadas",
    pausedLabel: "pausados",
    monthlyCost: "Costo mensual",
    monthlyEquivalent: "Equivalente mensual",
    perYear: "Al año",
    ofActiveTotal: "% del total activo",
    pausedInSim: "Pausado en simulación",
    details: "Detalles",
    statusLabel: "Estado",
    tagLabel: "Etiqueta",
    nextCharge: "Próximo cobro:",
    recordInActivity: "Registrar cargo real en Movimientos",
    categories: {
      music: "Música",
      streaming: "Streaming",
      ai: "IA y apps",
      essentials: "Servicios",
      ant: "Hormiga",
    },
  },
  charts: {
    income: "Ingresos",
    netSpend: "Gasto neto",
    cardPayments: "Pagos tarjeta",
    bars: "Barras",
    curve: "Curva",
    visibleSeriesAria: "Series visibles",
    monthlyEmptyTitle: "Aún no hay meses registrados para graficar",
    monthlyEmptyDesc: "Cuando guardes tus primeros ingresos o gastos se dibujarán aquí. Si quieres ver cómo funciona, activa el ejemplo interactivo.",
    viewDemo: "Ver ejemplo interactivo",
    demoBanner: "Modo ejemplo interactivo (no son tus datos reales)",
    hideDemo: "Ocultar ejemplo",
    monthDetailPrefix: "Detalle de",
    monthDetailHint: "(toca una barra o elige mes):",
    diffLabel: "Diferencia (Ingreso − Gasto)",
    monthlyTableSummary: "Ver tabla de datos mensual",
    colMonth: "Mes",
    categoryEmptyTitle: "Tus categorías de gasto aparecerán aquí",
    categoryEmptyDesc: "Cada compra se clasifica sola (despensa, servicios, transporte, hormiga). Prueba el ejemplo para verlo en acción.",
    categoryDemoBanner: "Ejemplo interactivo de categorías",
    tapCategoryHint: "Toca un rubro para resaltarlo en el anillo:",
    categoryTableSummary: "Ver tabla de datos por categoría",
    colCategory: "Categoría",
    colAmount: "Monto",
    colShare: "Participación",
    msiSeries: "Cuotas MSI",
    fixedSeries: "Fijos y suscripciones",
    freeCashSeries: "Dinero libre",
    projectionPrefix: "Proyección de",
    fixedMonthLabel: "Fijos del mes",
    committedLabel: "Total comprometido",
    estimatedFreeLabel: "Libre estimado",
    oxygenTableSummary: "Ver tabla de proyección a 6 meses",
    colCommitted: "Comprometido",
  },
  opForms: {
    selectAccount: "Selecciona una cuenta",
    selectCard: "Selecciona una tarjeta",
    conceptLabel: "Concepto",
    amountLabel: "Importe (MXN)",
    dateLabel: "Fecha",
    accountLabel: "Cuenta",
    opTitle: "Registrar gasto o ingreso",
    opSubtitle: "El comercio y la categoría se clasifican automáticamente al guardar.",
    purchaseOption: "Compra / Gasto",
    incomeOption: "Ingreso",
    quickShortcuts: "Atajos cotidianos:",
    purchasePlaceholder: "Ej. Supermercado, Gasolina",
    incomePlaceholder: "Ej. Nómina",
    saveOperation: "Guardar movimiento",
    msiTitle: "Compra a meses sin intereses (MSI)",
    msiSubtitle: "Elige la tienda, el plazo y tu tarjeta; calculamos cada mensualidad al centavo.",
    msiWhereQuestion: "¿Dónde compraste a MSI?",
    msiOtherStore: "Otra tienda",
    msiCustomStoreLabel: "Nombre de la empresa o tienda",
    msiCustomStorePlaceholder: "Ej. Costco, Palacio de Hierro, Apple Store, Coppel",
    msiTermLabel: "Plazo (meses)",
    msiWhatLabel: "¿Qué compraste? (opcional)",
    msiWhatPlaceholder: "Ej. Pantalla 55\", Laptop, Llantas",
    msiSavedAs: "Se guardará como:",
    msiTotalLabel: "Importe total (MXN)",
    msiCardLabel: "Tarjeta de crédito",
    msiDateLabel: "Fecha de compra",
    msiExactInstallments: "cuotas mensuales exactas",
    msiFirstLabel: "primeras",
    msiRestLabel: "resto",
    msiPerMonth: "/ mes",
    msiSaving: "Guardando MSI…",
    msiSavePrefix: "Guardar en",
    msiSaveMid: "a",
    transferTitle: "Transferir entre tus cuentas",
    transferSubtitle: "Mueve dinero entre efectivo, débito o ahorro sin contarlo como gasto.",
    transferDefaultConcept: "Transferencia propia",
    transferFromLabel: "Cuenta origen",
    transferToLabel: "Cuenta destino",
    transferSaving: "Transfiriendo…",
    transferSave: "Guardar transferencia",
    paymentTitle: "Pagar tarjeta de crédito",
    paymentSubtitle: "Reduce tu deuda y tu saldo bancario sin duplicar consumo.",
    paymentDefaultConcept: "Pago de tarjeta",
    paymentFromLabel: "Pagar desde",
    paymentCardLabel: "Tarjeta a pagar",
    paymentFifoLabel: "Aplicar automáticamente a las cuotas MSI pendientes más próximas (orden FIFO)",
    paymentSaving: "Guardando pago…",
    paymentSave: "Registrar pago",
  },
};

export const enMX: Dictionary = {
  common: {
    languageLabel: "Language",
    spanishMx: "Español (México)",
    englishMx: "English (Mexico)",
    back: "Back",
    close: "Close",
    signOut: "Sign out",
    signOutAria: "Sign out",
    save: "Save",
    saving: "Saving…",
    privacy: "Privacy",
    privacyHidden: "Hidden",
    privacyShowTitle: "Show amounts",
    privacyHideTitle: "Privacy mode (blur amounts)",
    guideButton: "Guide",
    guideTitle: "Interactive quick guide",
    guideSubtitle: "Learn each section in under a minute",
  },
  shell: {
    tagline: "Personal finance · MX",
    newExpense: "New expense",
    settings: "Settings",
    settingsAria: "Settings and account",
    mainNavAria: "Main navigation",
    mobileNavAria: "Mobile navigation",
    goOverviewAria: "Go to overview",
    nav: {
      overview: { label: "Overview", hint: "Cash, debt & spending" },
      wallet: { label: "Wallet", hint: "MX banks, cards, MSI & bills" },
      activity: { label: "Activity", hint: "Ledger, receipts & micro-spends" },
      analysis: { label: "Insights", hint: "Charts, goals & simulator" },
    },
    routes: {
      overview: {
        title: "Overview",
        subtitle: "Your MXN money separated by cash, credit cards, and real spending",
      },
      accounts: {
        title: "Wallet",
        subtitle: "Cash, Mexican banks, credit cards, MSI plans, and recurring bills",
      },
      operations: {
        title: "Activity",
        subtitle: "Log expenses or scan receipts, browse your clean ledger, and track daily leaks",
      },
      analytics: {
        title: "Insights",
        subtitle: "Dynamic charts, card cutoff dates, budgets, monthly closes, and savings simulator",
      },
      radar: {
        title: "Subscriptions & daily leaks",
        subtitle: "Log small daily expenses, manage fixed bills, and simulate annual savings",
      },
      settings: {
        title: "Settings & security",
        subtitle: "Personal preferences, language, password, sessions, and backups",
      },
      fallback: {
        title: "Radar Financiero",
        subtitle: "Personal finance for Mexico (MXN)",
      },
    },
    quickSheet: {
      dialogAria: "Record transaction",
      openAria: "Record transaction",
      title: "What would you like to record?",
      quickTitle: "2-second quick expense",
      quickDesc: "Type “Gas 850” or “CFE 650” and save instantly",
      scanTitle: "Scan receipt",
      scanDesc: "Grocery, gas, or CFE photo",
      antTitle: "Small daily spends",
      antDesc: "20 common MX daily items",
      msiTitle: "MSI purchase",
      msiDesc: "Amazon, ML, Liverpool…",
      payCardTitle: "Pay credit card",
      payCardDesc: "Reduce debt & MSI dues",
      transferTitle: "Transfer between your accounts",
      transferDesc: "Move cash without inflating spending",
    },
  },
  home: {
    alreadyHaveAccount: "I already have an account",
    viewGuide: "View guide",
    heroBadge: "Step-by-step animated guide · Auto-plays or at your own pace",
    heroTitle: "Organize your money in Mexico in 5 simple steps",
    heroSubtitle:
      "First, see how it works with everyday MXN examples. When you finish, move cleanly to create your account or sign in.",
    accessBadge: "100% private · Never asks for bank passwords",
    serviceOnline: "Service active",
    localMode: "Local mode",
    accessTitle: "Ready for crystal-clear personal finances?",
    accessSubtitle:
      "Pick an option to continue. If it's your first time, creating an account takes under 30 seconds.",
    registerTitle: "Create a new account",
    registerDesc:
      "I'm new here and want to start tracking my accounts, cards, and MXN expenses from scratch.",
    registerCta: "Sign up free",
    loginTitle: "Sign in",
    loginDesc: "I already have an email and password registered in Radar Financiero.",
    loginCta: "Enter my account",
    replayStory: "Replay the step-by-step animated guide",
  },
  story: {
    progressAria: "Guide progress",
    pause: "Pause",
    play: "Resume",
    replay: "Replay",
    prev: "Previous",
    next: "Next",
    finish: "Continue to sign up or sign in",
    skip: "Skip to access",
    steps: [
      {
        id: "intro",
        badge: "Step 1 of 5 · What is it?",
        title: "Your money split into 3 clear buckets",
        points: [
          "See how much cash and debit balance you truly have available today.",
          "Keep credit card debt separate from your actual monthly spending.",
        ],
        takeaway: "No accounting jargon: what you have, what you owe, and what you spent.",
      },
      {
        id: "banks",
        badge: "Step 2 of 5 · Your wallet",
        title: "Your Mexican banks, cash, and credit cards",
        points: [
          "Pick from Mexico's 15 most common banks (BBVA, Nu, Banorte, Santander, and more) or cash.",
          "Track statement cutoff dates and remaining installments on MSI purchases.",
        ],
        takeaway: "Never asks for banking logins or full credit card numbers.",
      },
      {
        id: "ant",
        badge: "Step 3 of 5 · Small daily leaks",
        title: "Spot small everyday expenses before they add up",
        points: [
          "Coffee, OXXO, tacos, or delivery fees feel tiny today, but add up to thousands each month.",
          "Tap any of the 20 everyday MX presets to log it in one second.",
        ],
        takeaway: "Seeing monthly and yearly totals instantly reveals where you can save.",
      },
      {
        id: "fixed",
        badge: "Step 4 of 5 · Fixed bills",
        title: "Household bills and subscriptions under control",
        points: [
          "Track CFE power, water, gas, internet, or apps on weekly, biweekly, monthly, bimonthly, or annual schedules.",
          "Simulate how much MXN you save per year by pausing services you barely use.",
        ],
        takeaway: "No bill or renewal catches you off guard again.",
      },
      {
        id: "ticket",
        badge: "Step 5 of 5 · Receipts & charts",
        title: "Scan receipts and explore live charts",
        points: [
          "Snap a photo of a grocery, gas, or CFE receipt to prefill the total and date.",
          "Your spending organizes itself into clear, interactive charts.",
        ],
        takeaway: "Receipt photos are processed locally on your device (100% private).",
      },
    ],
  },
  auth: {
    loginTitle: "Sign in",
    loginSubtitle: "Enter your email and password to view your accounts and transactions.",
    emailLabel: "Email address",
    emailPlaceholder: "you@email.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Minimum 12 characters",
    showPassword: "Show password",
    hidePassword: "Hide password",
    loginError: "Incorrect email or password. Check your credentials and try again.",
    loginSubmit: "Sign in",
    loginSubmitting: "Signing in…",
    noAccount: "Don't have an account yet?",
    createHere: "Create one here",
    registerTitle: "Create account",
    registerSubtitle:
      "Your data stays private — we never ask for bank passwords or full credit card numbers.",
    signUpClosedTitle: "Public registration is closed here",
    signUpClosedDesc:
      "For security, public sign-ups are disabled in this environment. Sign in with an existing account or use the local bootstrap command.",
    goToLogin: "Go to sign in",
    nameLabel: "Your name",
    namePlaceholder: "e.g. Gerardo",
    confirmPasswordLabel: "Confirm password",
    confirmPasswordPlaceholder: "Re-enter your password",
    passwordsMismatch: "Passwords do not match yet.",
    registerSubmit: "Create account & continue",
    registerSubmitting: "Creating account…",
    nameMinError: "Enter your name (at least 2 characters).",
    passwordMinError: "Your password must be at least 12 characters long.",
    registerFallbackError:
      "Could not create the account. Check if this email is already registered.",
    strengthEmpty: "Minimum 12 characters",
    strengthStrong: "Strong password",
    strengthSolid: "Solid password",
    strengthAcceptable: "Acceptable (add numbers or symbols)",
    strengthRemainingPrefix: "Needs",
    strengthRemainingSuffix: "more characters",
  },
  settings: {
    profileTitle: "Profile & daily-leak threshold",
    profileSubtitle:
      "Adjust your display name, Mexico timezone, and the MXN threshold for small daily expenses.",
    visibleName: "Display name",
    accountEmail: "Account email",
    timezone: "Timezone",
    antThreshold: "Small-expense threshold (MXN)",
    currentLabel: "Current:",
    savePreferences: "Save preferences",
    saving: "Saving…",
    passwordTitle: "Change password",
    passwordSubtitle:
      "Use at least 12 characters. Updating it will sign out all other devices.",
    currentPassword: "Current password",
    newPassword: "New password (min. 12 characters)",
    confirmNewPassword: "Confirm new password",
    strengthLabel: "Strength:",
    strengthWeak: "Weak (min. 12 characters)",
    strengthGood: "Good",
    strengthStrong: "Strong",
    updatePassword: "Update password",
    updating: "Updating…",
    passwordMinError: "Your new password must be at least 12 characters long.",
    passwordMismatchError: "The new passwords do not match.",
    passwordUpdated: "Password updated and other device sessions revoked.",
    passwordFallbackError:
      "Could not update password. Verify your current password.",
    passwordNetworkError: "Connection error while updating password.",
    sessionsTitle: "Sessions & backups",
    sessionsPrefix: "You have",
    activeSessionSingular: "active session",
    activeSessionPlural: "active sessions",
    sessionsSuffix: "on your account.",
    revokeOthers: "Sign out other sessions",
    revoking: "Revoking…",
    backupJson: "JSON Backup",
    backupCsv: "CSV Backup",
    appearanceTitle: "Language, appearance & mobile app",
    languageTitle: "Language (Mexico format · MXN)",
    languageNote: "Keeps MXN currency, Mexican banks, MSI plans, and Mexico timezones.",
    visualTheme: "Visual theme",
    connectivity: "Connectivity",
    online: "Online",
    offline: "Offline",
    offlinePending: "Offline queue",
    movementSingular: "item",
    movementPlural: "items",
    installButton: "Install Radar Financiero on this device",
    installHint:
      "On iPhone/Safari tap Share → Add to Home Screen. On Android/Chrome over HTTPS, the direct install button appears here.",
    installAccepted: "Radar Financiero is installing on your device.",
    installDismissed: "Installation canceled. You can try again anytime.",
  },
  dashboard: {
    firstStepsTitle: "Get started in 3 simple steps",
    firstStepsDesc:
      "New here? Watch the 1-minute animated walkthrough or create your first account inside Wallet.",
    firstStepsCta: "1. Create my first account",
    watchTutorialCta: "Watch animated guide (1 min)",
    quickGuideStep1: "1. Add your cash, Mexican bank, or card in Wallet",
    quickGuideStep2: "2. Log a quick expense or snap a receipt photo",
    quickGuideStep3: "3. Check your live charts and daily-leak tracker",
    cashDebit: "Cash & debit",
    incomeLabel: "Income:",
    creditDebt: "Credit debt",
    msiInstallmentSingular: "MSI installment",
    msiInstallmentPlural: "MSI installments",
    consumption: "Spending",
    movementSingular: "transaction",
    movementPlural: "transactions",
    budgetAlertExceeded: "Heads up: one or more monthly budgets are at or over limit",
    budgetAlertWarning: "Notice: you are getting close to your monthly budget limit",
    budgetAlertSubtitle: "Live tracking against your net monthly spending",
    budgetAlertCta: "Review budgets",
    budgetOf: "of",
    newExpense: "New expense",
    scanReceipt: "Scan receipt",
    dailyLeaks: "Daily leaks",
    msiPurchase: "MSI purchase",
    payCard: "Pay card",
    spendingTitle: "Visual spending breakdown",
    spendingHasData: "Top categories where your money went",
    spendingEmptySub: "Your live charts will appear here as you log expenses",
    viewCharts: "Open interactive charts",
    spendingEmptyNote:
      "No purchases recorded yet. You can explore the interactive sample charts in Insights.",
    tryCharts: "Try charts →",
    walletTitle: "Your wallet by type",
    activeAccountSingular: "active account",
    activeAccountPlural: "active accounts",
    openWallet: "Open wallet",
    noAccountsNote:
      "No accounts added yet. Pick from Mexico's 15 top banks or cash inside Wallet.",
    liquidGroup: "Cash, debit & savings",
    cardsGroup: "Credit cards",
    controlTitle: "Tracking & control",
    controlSubtitle: "Everything organized without digging through menus.",
    billsTitle: "Fixed bills & subscriptions",
    billsActiveSuffix: "active (CFE, water, internet, apps)",
    billsEmpty: "CFE, water, gas, internet, mobile plan & apps",
    antTitle: "Small daily leaks",
    antDetectedSuffix: "detected items · 20 everyday MX presets",
    antEmpty: "Log coffee, OXXO, tacos, or rides in 1 tap",
    analysisTitle: "Insights & simulator",
    analysisSubtitle: "Charts, goals, card cutoffs, and annual savings",
    accountTypes: {
      CASH: "Cash",
      CHECKING: "Debit / Bank",
      SAVINGS: "Savings",
      CREDIT_CARD: "Credit card",
      INVESTMENT: "Investment",
    },
  },
  wallet: {
    tabCash: "Cash & debit",
    tabCards: "Cards & MSI",
    tabBills: "Bills & subs",
    cashTitle: "Cash, debit, savings & investment",
    cashSubtitle: "Liquid MXN balance available across your accounts.",
    newAccount: "New account",
    closeForm: "Close form",
    cashEmptyTitle: "No cash or debit accounts yet",
    cashEmptyDesc: "Add your cash wallet or Mexican bank account to track real cash flow.",
    cardsTitle: "Credit cards & MSI purchases",
    cardsSubtitle: "Credit limits, cutoff/due dates, and active installments.",
    msiPurchase: "MSI purchase",
    payCard: "Pay card",
    addCard: "Add card",
    cardsEmptyTitle: "No credit cards added yet",
    cardsEmptyDesc:
      "Add your card (last 4 digits only) to track statement cutoffs, credit limits, and MSI plans.",
    addFirstCard: "Add my first card",
    archivedToggle: "View archived accounts",
    subsTitle: "Subscriptions & fixed bills",
    subsSubtitle: "Log payments in 1 click, or manage renewals, pauses, and price changes.",
    newSub: "New subscription",
    paidNotice: "Payment logged on your linked account and next charge date updated automatically.",
    viewHistory: "View in history →",
    activeTab: "Active",
    canceledTab: "Canceled history",
    activeEmpty: "You have no active subscriptions right now.",
    canceledEmpty:
      "Canceled bills and subscriptions stay separated here so your active list stays clean.",
    payToday: "Log payment today",
    payingToday: "Logging…",
    pause: "Pause",
    resume: "Resume",
    adjustPrice: "Adjust price",
    cancel: "Cancel",
    statusActive: "Active",
    statusPaused: "Paused",
    statusCanceled: "Canceled",
    perMonth: "Monthly:",
    perYear: "Yearly:",
  },
  activity: {
    tabCapture: "Record",
    tabHistory: "History",
    tabAnt: "Daily leaks",
    viewInHistory: "View in History",
    historyNoticePrefix: "Completed transactions live separately in",
    historyNoticeSuffix: "to keep this capture screen clutter-free.",
    openHistory: "Open history",
    msiBannerPrefix: "You have",
    msiPlanSingular: "active MSI plan",
    msiPlanPlural: "active MSI plans",
    msiBannerSuffix: "in progress",
    viewInWallet: "View in Wallet →",
    explorerActive: "Active",
    explorerCanceled: "Canceled & reversals",
    explorerActiveDesc: "Active posted transactions that count toward your balances.",
    explorerCanceledDesc:
      "Audit trail of canceled or corrected transactions, kept separate from your main list.",
    searchPlaceholder: "Search by merchant, category, or account…",
    filters: "Filters",
    clear: "Clear",
    allMonths: "All months",
    allAccounts: "All accounts",
    allTypes: "All types",
    typePurchase: "Purchases",
    typeIncome: "Income",
    typeTransfer: "Transfers",
    typeCardPayment: "Card payments",
    typeRefund: "Refunds",
    typeReversal: "Reversals",
    showingPrefix: "Showing",
    showingOf: "of",
    showingSuffix: "in this section",
    loadedOfPrefix: "Loaded",
    loadedOfSuffix: "total transactions",
    emptyActive: "No active transactions recorded yet.",
    emptyCanceled:
      "No canceled transactions or reversals. Whenever you cancel a transaction, it moves here cleanly.",
    emptyFiltered: "No transactions match the current filters.",
    loadMore: "Load older transactions",
    loadingMore: "Loading older transactions…",
    remainingLabel: "remaining",
  },
  analysis: {
    tabCharts: "Charts",
    tabForecast: "Forecast & cutoffs",
    tabSimulator: "Simulator",
    tabGoals: "Goals & close",
    cashFlowTitle: "Cash & bank flow",
    cashFlowNote: "Cash, debit, savings & investment",
    netSpendTitle: "Net spending",
    netSpendNote: "Real purchases minus refunds",
    cardDebtTitle: "Credit card debt",
    cardDebtNote: "Balance owed across cards",
    incomeTitle: "Total income",
    incomeNote: "Recorded incoming funds",
    monthlyTitle: "Monthly comparison: Income vs. Spending",
    monthlySubtitle:
      "Switch between bars or trend curve and tap any month to inspect its exact breakdown.",
    categoriesTitle: "Where is your money going?",
    categoriesSubtitle:
      "Tap any category in the list or ring to inspect its MXN total and share.",
    oxygenTitle: "Your free cash over the next 6 months",
    oxygenSubtitle:
      "Calculates what remains free after MSI installments and fixed bills (weekly, biweekly, monthly, or bimonthly).",
    estimatedIncome: "Estimated monthly income:",
    cutoffTitle: "Card traffic light: good day to buy?",
    cutoffSubtitle:
      "Uses each card's statement cutoff day to tell you if buying today maximizes interest-free days.",
    cutoffEmpty:
      "Add a credit card in Wallet → Cards & MSI with its statement cutoff and payment due day to enable this indicator.",
    waitRecommended: "Better to wait",
    goodMoment: "Good timing",
    goalsTitle: "Savings goals",
    goalsSubtitle: "Track your targets step by step",
    newGoal: "New goal",
    hide: "Hide",
    budgetsTitle: "Monthly budgets",
    budgetsSubtitle: "Live tracking against net monthly spending (80% warning & 100% alert)",
    newBudget: "New",
    exportTitle: "Backup & export",
    exportDesc:
      "Download all your accounts, transactions, subscriptions, MSI plans, goals, and budgets ready for Excel / Google Sheets (CSV) or full backup (JSON).",
    downloadCsv: "Download for Excel (CSV)",
    backupJson: "JSON Backup",
    closeTitle: "Monthly close",
    closeDesc:
      "Once you finish reviewing a month, lock its snapshot here to prevent accidental edits.",
    closeMonth: "Close month",
    closing: "Closing…",
    noClosesYet: "No monthly closes recorded yet.",
  },
  tutorials: {
    dialogAria: "Interactive tutorials",
    prev: "Previous",
    next: "Next",
    done: "Got it!",
    stepOfPrefix: "Step",
    stepOfMid: "of",
    stepAriaPrefix: "Step",
    play: "Play",
    pause: "Pause",
    replay: "Replay",
    autoPlayHint: "Auto-advances step by step · pause anytime",
    topics: {
      resumen: {
        label: "Overview",
        steps: [
          {
            title: "1. Your money split into 3 buckets",
            text: "At the top you always see available Cash/Debit, Credit Card Debt, and Real Spending separately.",
            tip: "Tap any of the 3 cards to jump straight into its detail.",
          },
          {
            title: "2. Quick actions right at hand",
            text: "Use “New expense” or “Scan receipt” to record on the spot without hunting through menus.",
            tip: "On mobile, the central green (+) button is always reachable.",
          },
          {
            title: "3. Instant visual breakdown",
            text: "Your top spending categories animate right on your home overview.",
            tip: "Tap any bar to open the full interactive charts.",
          },
        ],
      },
      cartera: {
        label: "Wallet & bills",
        steps: [
          {
            title: "1. Pick from 15 Mexican banks",
            text: "Add cash or accounts from BBVA, Nu, Banorte, Santander, Banamex, and more with their bank logo.",
            tip: "We never ask for bank passwords or full card numbers.",
          },
          {
            title: "2. Credit cards & MSI plans together",
            text: "Inside “Cards & MSI” track statement cutoff dates, credit limits, and paid installments.",
            tip: "Paying a credit card lowers debt without double-counting your spending.",
          },
          {
            title: "3. Fixed bills with 7 MX frequencies",
            text: "Track CFE power, water, internet, or apps on weekly, biweekly, monthly, bimonthly, or annual schedules.",
            tip: "Canceled subscriptions move cleanly to “Canceled history”.",
          },
        ],
      },
      actividad: {
        label: "Expenses & receipts",
        steps: [
          {
            title: "1. Capture separated from History",
            text: "The “Record” tab stays uncluttered for fast entry; saved items live separately in “History”.",
            tip: "Your screen stays clean even with hundreds of transactions.",
          },
          {
            title: "2. Snap receipts in 2 seconds",
            text: "Take a photo of a grocery, gas, or CFE receipt and the private reader prefills merchant, date, and amount.",
            tip: "Photos are processed locally on your device and never sent to third parties.",
          },
          {
            title: "3. Clean cancellations & Daily leaks",
            text: "Canceled entries move to “Canceled & reversals”. In “Daily leaks” log small everyday spends in 1 tap.",
            tip: "20 common Mexican daily presets are ready, or create your own.",
          },
        ],
      },
      analisis: {
        label: "Charts",
        steps: [
          {
            title: "1. Dynamic interactive charts",
            text: "Switch between Bars and Trend Curve, toggle series on/off, and tap any month or donut slice.",
            tip: "No data yet? Tap “View interactive demo” to explore them.",
          },
          {
            title: "2. 6-month forecast & card traffic light",
            text: "In “Forecast & cutoffs” see projected free cash each month and whether today is a smart day to swipe your card.",
            tip: "Buying right after your cutoff day gives you up to ~50 days to pay.",
          },
          {
            title: "3. Simulator, goals & monthly close",
            text: "Toggle bills off in “Simulator” to see annual savings, and export Excel (CSV) in “Goals & close”.",
            tip: "Each tool has its own tab so everything stays simple.",
          },
        ],
      },
    },
  },
  accountsUi: {
    formTitle: "Add new account",
    formSubtitle: "Pick your bank and log where you keep or spend your MXN. We never ask for full card numbers.",
    selectBankBelow: "Select your bank below",
    defaultCardTitle: "My Credit Card",
    cutoffLabel: "Cutoff:",
    dueLabel: "Due:",
    limitLabel: "Limit:",
    undefinedLimit: "Not set",
    accountTypeLabel: "Account type",
    accountNameLabel: "Account name",
    lastFourRequired: "Last 4 digits (required)",
    lastFourOptional: "Last 4 digits (optional)",
    lastFourLabel: "Last 4 digits",
    optionalPlaceholder: "Optional",
    openingDebtLabel: "Opening debt or balance (MXN)",
    openingBalanceLabel: "Opening balance (MXN)",
    cardDetailsLegend: "Credit card details",
    statementDayLabel: "Statement cutoff day (1-31)",
    paymentDueDayLabel: "Payment due day (1-31)",
    creditLimitLabel: "Credit limit (MXN)",
    saveCardButton: "Save credit card",
    saveAccountButton: "Save account",
    archivedBadge: "Archived",
    currentBalance: "Current balance",
    initialBalance: "Opening:",
    limitPrefix: "Limit:",
    editButton: "Edit",
    archiveButton: "Archive",
    editHeading: "Edit account & bank",
    nameLabel: "Name",
    typeLabel: "Type",
    saveChanges: "Save changes",
    cancel: "Cancel",
    archiveConfirmTitle: "Archive this account?",
    archiveConfirmDesc: "Keeps its full history intact, but stops accepting new transactions or edits.",
    archiving: "Archiving…",
    confirmArchive: "Yes, archive",
    types: {
      CASH: "Cash",
      CHECKING: "Debit / Payroll account",
      SAVINGS: "Savings",
      CREDIT_CARD: "Credit card",
      INVESTMENT: "Investment",
    },
  },
  captureTabs: {
    sectionAria: "Transaction capture",
    basic: "Expense / Income",
    ticket: "Scan receipt",
    msi: "MSI purchase",
    transfer: "Transfer",
    payment: "Pay card",
    csv: "Import CSV",
    hideFormPrefix: "Hide form",
    openFormPrefix: "Open form",
  },
  antPanel: {
    catalogTitle: "Small daily leaks catalog",
    catalogSubtitlePrefix: "Tap one to log it today or project its yearly impact. Current threshold:",
    createCustom: "Create custom leak",
    groupAll: "All (20)",
    groupDrinks: "Drinks & coffee",
    groupFood: "Food & snacks",
    groupMobility: "Rides & delivery",
    groupImpulse: "Quick buys",
    customBadge: "New custom daily expense",
    selectedBadge: "Selected expense",
    customHeading: "Type your expense and save",
    customizeHeading: "Customize & save",
    whatLabel: "What did you spend on?",
    whatPlaceholder: "e.g. Street snack, vending coffee, parking…",
    costLabel: "Amount (MXN)",
    weeklyFreqLabel: "Times per week",
    lessWeeklyAria: "Fewer times per week",
    moreWeeklyAria: "More times per week",
    perWeekSuffix: "× / wk",
    weekCol: "Weekly",
    monthCol: "Monthly",
    yearCol: "Yearly",
    paidWithLabel: "Which account paid for it today?",
    firstCreatePrefix: "First",
    createAccountLink: "create an account",
    firstCreateSuffix: "to record real expenses.",
    savingExpense: "Saving expense…",
    saveTodayButton: "Save this expense today",
    detectedHeading: "Daily leaks detected in your history",
    perMonthSuffix: "/mo",
    errConcept: "Enter what you spent on (at least 2 characters).",
    errAmount: "Enter a valid MXN amount, such as 45 or 65.50.",
    errAccount: "Create or select an account first.",
  },
  radarUi: {
    realBadge: "Your real data",
    simBadge: "Savings simulator",
    realDescPrefix: "Review your subscriptions and everyday purchases. Current small-expense threshold:",
    simDesc: "Toggle music, streaming, AI, and everyday expenses on or off to calculate annual MXN savings without modifying your real data.",
    yourDataTab: "Your data",
    simTab: "Savings simulator",
    activeMonthly: "Active monthly load",
    activeItemSingular: "active item",
    activeItemPlural: "active items",
    projected12m: "Projected 12-month cost",
    annualizedNote: "Annualized total in MXN",
    savingsIfPaused: "Savings if paused",
    restore: "Reset",
    pausedSuffix: "paused",
    allTab: "All",
    emptyTitle: "No items in this category yet",
    emptyDesc: "Log a real transaction or switch to the Savings simulator to test scenarios.",
    openSimulator: "Open simulator",
    recordReal: "Log real transaction",
    costPerUseTitle: "Real cost per use",
    chooseService: "Choose service",
    usageQuestion: "How many times a month do you use it?",
    usageDaily: "Daily (30×)",
    usageFrequent: "Frequent (12×)",
    usageOccasional: "Occasional (4×)",
    usageRare: "Rarely (2×)",
    costPerUseLabel: "Cost per use",
    lifeHoursTitle: "Work-hours equivalent",
    lifeHoursDesc: "See how many hours of work per year your subscriptions and habits represent.",
    hourlyWageLabel: "Your estimated hourly income (MXN)",
    hoursPerYear: "Hours per year",
    hoursSaved: "Hours saved",
    pausedLabel: "paused",
    monthlyCost: "Monthly cost",
    monthlyEquivalent: "Monthly equivalent",
    perYear: "Per year",
    ofActiveTotal: "% of active total",
    pausedInSim: "Paused in simulation",
    details: "Details",
    statusLabel: "Status",
    tagLabel: "Tag",
    nextCharge: "Next charge:",
    recordInActivity: "Log real charge in Activity",
    categories: {
      music: "Music",
      streaming: "Streaming",
      ai: "AI & apps",
      essentials: "Utilities",
      ant: "Daily leaks",
    },
  },
  charts: {
    income: "Income",
    netSpend: "Net spending",
    cardPayments: "Card payments",
    bars: "Bars",
    curve: "Curve",
    visibleSeriesAria: "Visible series",
    monthlyEmptyTitle: "No recorded months to chart yet",
    monthlyEmptyDesc: "Once you log income or expenses, they will appear here. Want to preview how it works? Enable the interactive demo.",
    viewDemo: "View interactive demo",
    demoBanner: "Interactive demo mode (not your real data)",
    hideDemo: "Hide demo",
    monthDetailPrefix: "Breakdown for",
    monthDetailHint: "(tap a bar or pick a month):",
    diffLabel: "Difference (Income − Spend)",
    monthlyTableSummary: "View monthly data table",
    colMonth: "Month",
    categoryEmptyTitle: "Your spending categories will appear here",
    categoryEmptyDesc: "Every purchase is categorized automatically (groceries, utilities, transport, daily leaks). Try the interactive demo.",
    categoryDemoBanner: "Interactive category demo",
    tapCategoryHint: "Tap a category to highlight it on the ring:",
    categoryTableSummary: "View category data table",
    colCategory: "Category",
    colAmount: "Amount",
    colShare: "Share",
    msiSeries: "MSI installments",
    fixedSeries: "Fixed bills & subs",
    freeCashSeries: "Free cash",
    projectionPrefix: "Forecast for",
    fixedMonthLabel: "Monthly fixed",
    committedLabel: "Total committed",
    estimatedFreeLabel: "Estimated free",
    oxygenTableSummary: "View 6-month forecast table",
    colCommitted: "Committed",
  },
  opForms: {
    selectAccount: "Select an account",
    selectCard: "Select a credit card",
    conceptLabel: "Description",
    amountLabel: "Amount (MXN)",
    dateLabel: "Date",
    accountLabel: "Account",
    opTitle: "Record expense or income",
    opSubtitle: "Merchant and category are classified automatically when you save.",
    purchaseOption: "Expense / Purchase",
    incomeOption: "Income",
    quickShortcuts: "Everyday shortcuts:",
    purchasePlaceholder: "e.g. Groceries, Gas",
    incomePlaceholder: "e.g. Payroll",
    saveOperation: "Save transaction",
    msiTitle: "Interest-free installments (MSI)",
    msiSubtitle: "Pick the store, term, and credit card; each monthly installment is split to the exact cent.",
    msiWhereQuestion: "Where did you buy on MSI?",
    msiOtherStore: "Other store",
    msiCustomStoreLabel: "Store or merchant name",
    msiCustomStorePlaceholder: "e.g. Costco, Palacio de Hierro, Apple Store, Coppel",
    msiTermLabel: "Term (months)",
    msiWhatLabel: "What did you buy? (optional)",
    msiWhatPlaceholder: "e.g. 55\" TV, Laptop, Tires",
    msiSavedAs: "Will be saved as:",
    msiTotalLabel: "Total amount (MXN)",
    msiCardLabel: "Credit card",
    msiDateLabel: "Purchase date",
    msiExactInstallments: "exact monthly installments",
    msiFirstLabel: "first",
    msiRestLabel: "rest",
    msiPerMonth: "/ mo",
    msiSaving: "Saving MSI…",
    msiSavePrefix: "Save at",
    msiSaveMid: "for",
    transferTitle: "Transfer between your accounts",
    transferSubtitle: "Move money between cash, debit, or savings without counting it as spending.",
    transferDefaultConcept: "Own transfer",
    transferFromLabel: "From account",
    transferToLabel: "To account",
    transferSaving: "Transferring…",
    transferSave: "Save transfer",
    paymentTitle: "Pay credit card",
    paymentSubtitle: "Reduces your card debt and bank balance without double-counting spending.",
    paymentDefaultConcept: "Credit card payment",
    paymentFromLabel: "Pay from",
    paymentCardLabel: "Card to pay",
    paymentFifoLabel: "Automatically apply to the earliest pending MSI installments (FIFO order)",
    paymentSaving: "Saving payment…",
    paymentSave: "Record payment",
  },
};

const DICTIONARIES: Record<AppLocale, Dictionary> = {
  "es-MX": esMX,
  "en-MX": enMX,
};

export function getDictionary(locale: AppLocale): Dictionary {
  return DICTIONARIES[locale] ?? esMX;
}
