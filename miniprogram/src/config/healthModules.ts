// 健康监测模块配置
export interface HealthIndicator {
  key: string;
  label: string;
  unit: string;
  isCore: boolean; // 是否为核心指标
  normalRange?: {
    min: number;
    max: number;
  };
  description?: string;
}

export interface HealthModule {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  indicators: HealthIndicator[];
}

// 甲状腺健康监测模块
const thyroidModule: HealthModule = {
  id: "thyroid",
  name: "甲状腺健康监测",
  icon: "🔬",
  color: "#4CAF50",
  description: "监测甲状腺功能相关指标",
  indicators: [
    // 核心指标
    {
      key: "tsh",
      label: "TSH",
      unit: "mIU/L",
      isCore: true,
      normalRange: { min: 0.4, max: 4.0 },
      description: "促甲状腺激素",
    },
    {
      key: "ft3",
      label: "FT3",
      unit: "pmol/L",
      isCore: true,
      normalRange: { min: 2.3, max: 4.2 },
      description: "游离三碘甲状腺原氨酸",
    },
    {
      key: "ft4",
      label: "FT4",
      unit: "pmol/L",
      isCore: true,
      normalRange: { min: 9.0, max: 19.0 },
      description: "游离甲状腺素",
    },
    // 非核心指标
    {
      key: "t3",
      label: "T3",
      unit: "nmol/L",
      isCore: false,
      normalRange: { min: 1.2, max: 2.8 },
      description: "三碘甲状腺原氨酸",
    },
    {
      key: "t4",
      label: "T4",
      unit: "nmol/L",
      isCore: false,
      normalRange: { min: 58, max: 161 },
      description: "甲状腺素",
    },
    {
      key: "tgab",
      label: "TgAb",
      unit: "IU/mL",
      isCore: false,
      normalRange: { min: 0, max: 60 },
      description: "甲状腺球蛋白抗体",
    },
    {
      key: "tpoab",
      label: "TPOAb",
      unit: "IU/mL",
      isCore: false,
      normalRange: { min: 0, max: 35 },
      description: "甲状腺过氧化物酶抗体",
    },
    {
      key: "trab",
      label: "TRAb",
      unit: "IU/L",
      isCore: false,
      normalRange: { min: 0, max: 1.75 },
      description: "TSH受体抗体",
    },
    {
      key: "tg",
      label: "Tg",
      unit: "ng/mL",
      isCore: false,
      normalRange: { min: 1.4, max: 78 },
      description: "甲状腺球蛋白",
    },
  ],
};

// 血糖健康监测模块
const bloodSugarModule: HealthModule = {
  id: "bloodSugar",
  name: "血糖健康监测",
  icon: "🍭",
  color: "#FF9800",
  description: "监测血糖相关指标",
  indicators: [
    // 核心指标
    {
      key: "fastingGlucose",
      label: "空腹血糖",
      unit: "mmol/L",
      isCore: true,
      normalRange: { min: 3.9, max: 6.1 },
      description: "空腹血糖浓度",
    },
    {
      key: "hba1c",
      label: "HbA1c",
      unit: "%",
      isCore: true,
      normalRange: { min: 4.0, max: 6.0 },
      description: "糖化血红蛋白",
    },
    {
      key: "postprandialGlucose",
      label: "餐后2h血糖",
      unit: "mmol/L",
      isCore: false,
      normalRange: { min: 3.9, max: 7.8 },
      description: "餐后2小时血糖",
    },
    // 非核心指标
    {
      key: "insulinLevel",
      label: "胰岛素",
      unit: "mIU/L",
      isCore: false,
      normalRange: { min: 5, max: 25 },
      description: "空腹胰岛素",
    },
    {
      key: "cPeptide",
      label: "C肽",
      unit: "ng/mL",
      isCore: false,
      normalRange: { min: 1.1, max: 4.4 },
      description: "C肽水平",
    },
    {
      key: "fructosamine",
      label: "果糖胺",
      unit: "mmol/L",
      isCore: false,
      normalRange: { min: 205, max: 285 },
      description: "果糖胺水平",
    },
  ],
};

// 胆固醇健康监测模块
const cholesterolModule: HealthModule = {
  id: "cholesterol",
  name: "胆固醇健康监测",
  icon: "❤️",
  color: "#E91E63",
  description: "监测血脂胆固醇相关指标",
  indicators: [
    // 核心指标
    {
      key: "totalCholesterol",
      label: "总胆固醇",
      unit: "mmol/L",
      isCore: true,
      normalRange: { min: 3.6, max: 5.2 },
      description: "血清总胆固醇",
    },
    {
      key: "ldlCholesterol",
      label: "LDL胆固醇",
      unit: "mmol/L",
      isCore: true,
      normalRange: { min: 1.8, max: 3.4 },
      description: "低密度脂蛋白胆固醇",
    },
    {
      key: "hdlCholesterol",
      label: "HDL胆固醇",
      unit: "mmol/L",
      isCore: true,
      normalRange: { min: 1.0, max: 2.0 },
      description: "高密度脂蛋白胆固醇",
    },
    {
      key: "triglycerides",
      label: "甘油三酯",
      unit: "mmol/L",
      isCore: true,
      normalRange: { min: 0.45, max: 1.7 },
      description: "血清甘油三酯",
    },
    // 非核心指标
    {
      key: "apoprotein",
      label: "载脂蛋白",
      unit: "g/L",
      isCore: false,
      normalRange: { min: 1.0, max: 1.8 },
      description: "载脂蛋白水平",
    },
    // 非核心指标
    {
      key: "apoA1",
      label: "ApoA1",
      unit: "g/L",
      isCore: false,
      normalRange: { min: 1.0, max: 1.6 },
      description: "载脂蛋白A1",
    },
    {
      key: "apoB",
      label: "ApoB",
      unit: "g/L",
      isCore: false,
      normalRange: { min: 0.6, max: 1.1 },
      description: "载脂蛋白B",
    },
    {
      key: "lipoproteinA",
      label: "Lp(a)",
      unit: "mg/L",
      isCore: false,
      normalRange: { min: 0, max: 300 },
      description: "脂蛋白(a)",
    },
  ],
};

export const healthModules: HealthModule[] = [
  thyroidModule,
  bloodSugarModule,
  cholesterolModule,
];

// 根据模块ID获取模块配置
export const getModuleById = (moduleId: string): HealthModule | undefined => {
  return healthModules.find((module) => module.id === moduleId);
};

// 获取模块的核心指标
export const getCoreIndicators = (moduleId: string): HealthIndicator[] => {
  const module = getModuleById(moduleId);
  return module
    ? module.indicators.filter((indicator) => indicator.isCore)
    : [];
};

// 获取模块的非核心指标
export const getNonCoreIndicators = (moduleId: string): HealthIndicator[] => {
  const module = getModuleById(moduleId);
  return module
    ? module.indicators.filter((indicator) => !indicator.isCore)
    : [];
};

// 判断指标值是否正常
export const isIndicatorNormal = (
  moduleId: string,
  indicatorKey: string,
  value: number
): boolean => {
  const module = getModuleById(moduleId);
  if (!module) return true;

  const indicator = module.indicators.find((ind) => ind.key === indicatorKey);
  if (!indicator || !indicator.normalRange) return true;

  return (
    value >= indicator.normalRange.min && value <= indicator.normalRange.max
  );
};
