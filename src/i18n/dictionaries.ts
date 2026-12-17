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
    firstStepsTitle: "Empieza en 2 pasos",
    firstStepsDesc:
      "Crea tu primera cuenta en Cartera (efectivo, débito o tarjeta) y después registra tu primer gasto o escanea un ticket.",
    firstStepsCta: "1. Abrir Cartera y crear cuenta",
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
    firstStepsTitle: "Get started in 2 steps",
    firstStepsDesc:
      "Create your first account in Wallet (cash, debit, or credit card), then log your first expense or scan a receipt.",
    firstStepsCta: "1. Open Wallet & create account",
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
};

const DICTIONARIES: Record<AppLocale, Dictionary> = {
  "es-MX": esMX,
  "en-MX": enMX,
};

export function getDictionary(locale: AppLocale): Dictionary {
  return DICTIONARIES[locale] ?? esMX;
}
