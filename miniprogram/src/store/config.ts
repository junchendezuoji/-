import { defineStore } from "pinia";

interface UserConfig {
  selectedModule: string; // 当前选择的健康监测模块
  hasSelectedModule: boolean; // 是否完成首次模块选择
  modules: {
    [moduleId: string]: {
      enabled: boolean;
      lastRecordDate?: string;
    };
  };
}

export const useConfigStore = defineStore("config", {
  state: (): UserConfig => ({
    selectedModule: "thyroid", // 默认甲状腺模块
    hasSelectedModule: false,
    modules: {
      thyroid: { enabled: true },
      bloodSugar: { enabled: false },
      cholesterol: { enabled: false },
    },
  }),

  getters: {
    // 获取当前选择的模块
    currentModule: (state) => state.selectedModule,

    // 获取启用的模块列表
    enabledModules: (state) => {
      return Object.keys(state.modules).filter(
        (moduleId) => state.modules[moduleId].enabled
      );
    },

    // 检查模块是否启用
    isModuleEnabled: (state) => {
      return (moduleId: string) => state.modules[moduleId]?.enabled || false;
    },
  },

  actions: {
    // 设置当前选择的模块
    setCurrentModule(moduleId: string) {
      this.selectedModule = moduleId;
      this.hasSelectedModule = true;
      // 自动启用选择的模块
      if (!this.modules[moduleId]) {
        this.modules[moduleId] = { enabled: true };
      } else {
        this.modules[moduleId].enabled = true;
      }
      this.saveToStorage();
    },

    // 启用/禁用模块
    toggleModule(moduleId: string, enabled: boolean) {
      if (!this.modules[moduleId]) {
        this.modules[moduleId] = { enabled };
      } else {
        this.modules[moduleId].enabled = enabled;
      }

      // 如果禁用的是当前选择的模块，切换到第一个启用的模块
      if (!enabled && this.selectedModule === moduleId) {
        const enabledModules = this.enabledModules;
        if (enabledModules.length > 0) {
          this.selectedModule = enabledModules[0];
        }
      }

      this.saveToStorage();
    },

    // 记录模块的最后记录日期
    setModuleLastRecordDate(moduleId: string, date: string) {
      if (!this.modules[moduleId]) {
        this.modules[moduleId] = { enabled: true };
      }
      this.modules[moduleId].lastRecordDate = date;
      this.saveToStorage();
    },

    // 检查今天是否已有记录
    hasTodayRecord(moduleId: string): boolean {
      const today = new Date().toISOString().split("T")[0];
      return this.modules[moduleId]?.lastRecordDate === today;
    },

    // 保存到本地存储
    saveToStorage() {
      uni.setStorageSync("userConfig", {
        selectedModule: this.selectedModule,
        hasSelectedModule: this.hasSelectedModule,
        modules: this.modules,
      });
    },

    // 从本地存储加载
    loadFromStorage() {
      try {
        const saved = uni.getStorageSync("userConfig");
        if (saved) {
          this.selectedModule = saved.selectedModule || "thyroid";
          this.hasSelectedModule = Boolean(saved.hasSelectedModule);
          this.modules = {
            thyroid: { enabled: true },
            bloodSugar: { enabled: false },
            cholesterol: { enabled: false },
            ...saved.modules,
          };
        } else {
          this.hasSelectedModule = false;
        }
      } catch (error) {
        console.error("加载用户配置失败:", error);
      }
    },

    // 重置配置
    resetConfig() {
      this.selectedModule = "thyroid";
      this.hasSelectedModule = false;
      this.modules = {
        thyroid: { enabled: true },
        bloodSugar: { enabled: false },
        cholesterol: { enabled: false },
      };
      this.saveToStorage();
    },
  },
});
