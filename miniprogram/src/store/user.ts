import { defineStore } from "pinia";
import request from "@/utils/request";

interface UserInfo {
  id: string;
  nickName: string;
  avatarUrl: string;
  gender: number; // 0: 未知, 1: 男, 2: 女
  age?: number;
  phone?: string;
  email?: string;
  height?: number; // cm
  weight?: number; // kg
  medicalHistory?: string;
  allergies?: string;
}

interface UserProfile {
  basicInfo: UserInfo;
  preferences: {
    reminderEnabled: boolean;
    reminderTime: string;
    dataSync: boolean;
    privacyMode: boolean;
  };
  statistics: {
    totalReports: number;
    lastCheckDate: string;
    averageScore: number;
  };
}

export const useUserStore = defineStore("user", {
  state: () => ({
    userInfo: null as UserInfo | null,
    profile: null as UserProfile | null,
    isLoggedIn: false,
    loading: false,
    // 假数据
    mockUser: {
      id: "default", // 修改为与数据库一致的ID
      nickName: "健康小助手",
      avatarUrl:
        "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0", // 示例微信头像
      gender: 1,
      age: 28,
      phone: "138****1234",
      email: "user@example.com",
      height: 170,
      weight: 65,
      medicalHistory: "无重大疾病史",
      allergies: "暂无已知过敏源",
    } as UserInfo,
    mockProfile: {
      basicInfo: {} as UserInfo,
      preferences: {
        reminderEnabled: true,
        reminderTime: "09:00",
        dataSync: true,
        privacyMode: false,
      },
      statistics: {
        totalReports: 12,
        lastCheckDate: "2024-12-28",
        averageScore: 85,
      },
    } as UserProfile,
  }),

  getters: {
    // 获取用户显示名称
    displayName(): string {
      if (!this.userInfo) return "未登录用户";
      return this.userInfo.nickName || "用户";
    },

    // 获取用户头像
    avatar(): string {
      if (!this.userInfo || !this.userInfo.avatarUrl) {
        return ""; // 暂时移除默认头像
      }
      return this.userInfo.avatarUrl;
    },

    // 获取性别显示
    genderText(): string {
      if (!this.userInfo) return "未设置";
      switch (this.userInfo.gender) {
        case 1:
          return "男";
        case 2:
          return "女";
        default:
          return "未设置";
      }
    },

    // 计算BMI
    bmi(): number | null {
      if (!this.userInfo?.height || !this.userInfo?.weight) return null;
      const heightInM = this.userInfo.height / 100;
      return (
        Math.round((this.userInfo.weight / (heightInM * heightInM)) * 10) / 10
      );
    },

    // BMI状态
    bmiStatus(): string {
      const bmiValue = this.bmi;
      if (!bmiValue) return "数据不足";

      if (bmiValue < 18.5) return "偏瘦";
      if (bmiValue < 24) return "正常";
      if (bmiValue < 28) return "偏胖";
      return "肥胖";
    },

    // 用户统计信息
    userStats(): {
      totalReports: number;
      lastCheckDate: string;
      averageScore: number;
    } {
      return (
        this.profile?.statistics || {
          totalReports: 0,
          lastCheckDate: "暂无",
          averageScore: 0,
        }
      );
    },
  },

  actions: {
    // 获取当前用户ID
    getCurrentUserId(): string {
      // 优先使用真实的openid
      const openid = uni.getStorageSync("openid");
      if (openid && openid.startsWith("mock_")) {
        // 如果是模拟的openid，也要使用，确保用户数据一致性
        return openid;
      } else if (openid) {
        // 真实的微信openid
        return openid;
      }

      if (this.userInfo?.id && this.userInfo.id !== "default") {
        return this.userInfo.id;
      }

      // 最后fallback到设备ID（未登录用户）
      let deviceId = uni.getStorageSync("deviceUserId");
      if (!deviceId) {
        deviceId = `device_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;
        uni.setStorageSync("deviceUserId", deviceId);
      }

      return deviceId;
    },

    // 初始化用户数据
    initUserData() {
      console.log("初始化用户数据");
      this.userInfo = this.mockUser;
      this.mockProfile.basicInfo = this.mockUser;
      this.profile = this.mockProfile;
      this.isLoggedIn = true;

      // 立即获取统计数据
      this.getUserStatistics();
    },

    // 微信小程序登录
    async login() {
      this.loading = true;
      try {
        // 1. 获取微信登录码
        const loginRes = await uni.login();
        if (!loginRes.code) {
          throw new Error("获取微信登录码失败");
        }

        console.log("获取到微信code:", loginRes.code);

        // 发送code到后端获取session_key和openid
        const response = (await request.post("/api/auth/wxLogin", {
          code: loginRes.code,
        })) as any;

        console.log("微信登录响应:", response);

        if (response.success) {
          // 保存token和用户基本信息
          uni.setStorageSync("token", response.data.token);
          uni.setStorageSync("openid", response.data.userInfo.openid);
          uni.setStorageSync("loginTime", Date.now().toString());

          // 保存用户信息到本地存储
          uni.setStorageSync(
            "userNickname",
            response.data.userInfo.nickname || "微信用户"
          );
          uni.setStorageSync(
            "userAvatar",
            response.data.userInfo.avatarUrl || ""
          );
          uni.setStorageSync("userGender", response.data.userInfo.gender || 0);

          // 初始化用户信息
          this.userInfo = {
            id: response.data.userInfo.openid,
            nickName: response.data.userInfo.nickname || "微信用户",
            avatarUrl: response.data.userInfo.avatarUrl || "",
            gender: response.data.userInfo.gender || 0,
            phone: "",
            email: "",
          };

          // 初始化profile
          this.profile = {
            basicInfo: this.userInfo,
            preferences: {
              reminderEnabled: true,
              reminderTime: "09:00",
              dataSync: true,
              privacyMode: false,
            },
            statistics: {
              totalReports: 0,
              lastCheckDate: "暂无",
              averageScore: 0,
            },
          };

          this.isLoggedIn = true;

          // 获取统计数据
          await this.getUserStatistics();

          return { success: true, userInfo: this.userInfo };
        } else {
          throw new Error(response.message || "登录失败");
        }
      } catch (error) {
        console.error("登录失败:", error);
        // ⚠️ 不要在登录失败时设置登录状态，保持游客模式
        // 这样用户可以继续浏览示例数据
        uni.showToast({
          title: '登录失败，请重试',
          icon: 'none',
          duration: 2000
        });
        
        return { success: false, error: error instanceof Error ? error.message : '登录失败' };
      } finally {
        this.loading = false;
      }
    },

    // 获取微信用户信息（新版API）
    async getWeChatUserInfo() {
      try {
        // 注意：微信已废弃 getUserProfile API
        // 现在需要通过页面组件分别获取头像和昵称
        console.log(
          "提示：请在页面中使用 button open-type='chooseAvatar' 和 input type='nickname' 来获取用户信息"
        );

        // 这里只是更新现有用户信息，实际的头像昵称获取需要在页面组件中完成
        if (this.userInfo) {
          return { success: true, userInfo: this.userInfo };
        }

        return { success: false, error: "请使用页面组件获取用户头像和昵称" };
      } catch (error) {
        console.error("获取微信用户信息失败:", error);
        return { success: false, error };
      }
    },

    // 更新用户头像（通过页面组件调用）
    async updateUserAvatar(avatarUrl: string) {
      if (this.userInfo) {
        this.userInfo.avatarUrl = avatarUrl;
        await this.syncUserInfoToServer();
        return { success: true };
      }
      return { success: false, error: "用户未登录" };
    },

    // 更新用户昵称（通过页面组件调用）
    async updateUserNickName(nickName: string) {
      if (this.userInfo) {
        this.userInfo.nickName = nickName;
        await this.syncUserInfoToServer();
        return { success: true };
      }
      return { success: false, error: "用户未登录" };
    }, // 获取用户信息
    async getUserInfo() {
      this.loading = true;
      try {
        // 暂时使用假数据
        this.initUserData();

        // 真实API调用
        // const response = await request.get<UserProfile>("/api/user/profile");
        // this.profile = response;
        // this.userInfo = response.basicInfo;
      } catch (error) {
        console.error("获取用户信息失败:", error);
        this.initUserData();
      } finally {
        this.loading = false;
      }
    },

    // 更新用户信息
    async updateUserInfo(updates: Partial<UserInfo>) {
      this.loading = true;
      try {
        if (this.userInfo) {
          // 更新本地数据
          this.userInfo = { ...this.userInfo, ...updates };

          if (this.profile) {
            this.profile.basicInfo = this.userInfo;
          }
        }

        // 真实API调用
        // await request.put("/api/user/profile", updates);

        return { success: true };
      } catch (error) {
        console.error("更新用户信息失败:", error);
        return { success: false, error };
      } finally {
        this.loading = false;
      }
    },

    // 更新用户偏好设置
    async updatePreferences(preferences: Partial<UserProfile["preferences"]>) {
      try {
        if (this.profile) {
          this.profile.preferences = {
            ...this.profile.preferences,
            ...preferences,
          };
        }

        // 真实API调用
        // await request.put("/api/user/preferences", preferences);

        return { success: true };
      } catch (error) {
        console.error("更新偏好设置失败:", error);
        return { success: false, error };
      }
    },

    // 获取用户授权信息
    async getUserProfile() {
      try {
        const res = await uni.getUserProfile({
          desc: "用于完善用户资料",
        });

        if (res.userInfo) {
          await this.updateUserInfo({
            id: this.userInfo?.id || "user001",
            nickName: res.userInfo.nickName,
            avatarUrl: res.userInfo.avatarUrl,
            gender: (res.userInfo as any).gender || 0,
          });
        }

        return { success: true, userInfo: res.userInfo };
      } catch (error) {
        console.error("获取用户授权失败:", error);
        return { success: false, error };
      }
    },

    // 退出登录
    async logout() {
      try {
        this.userInfo = null;
        this.profile = null;
        this.isLoggedIn = false;

        // 清除本地存储
        uni.removeStorageSync("token");

        // 调用后端退出接口
        // await request.post("/api/auth/logout");

        return { success: true };
      } catch (error) {
        console.error("退出登录失败:", error);
        return { success: false, error };
      }
    },

    // 设置提醒
    async setReminder(enabled: boolean, time?: string) {
      try {
        const preferences = {
          reminderEnabled: enabled,
          ...(time && { reminderTime: time }),
        };

        await this.updatePreferences(preferences);

        if (enabled && time) {
          // 设置本地通知（需要用户授权）
          // 这里可以集成微信小程序的定时提醒功能
        }

        return { success: true };
      } catch (error) {
        console.error("设置提醒失败:", error);
        return { success: false, error };
      }
    },

    // 检查登录状态
    checkLoginStatus() {
      const token = uni.getStorageSync("token");
      const openid = uni.getStorageSync("openid");
      const loginTime = uni.getStorageSync("loginTime");

      console.log('检查登录状态:', { token: !!token, openid, loginTime });

      if (token && openid && loginTime) {
        // 检查登录是否过期（7天）
        const now = Date.now();
        const loginTimestamp = parseInt(loginTime);
        const sevenDays = 7 * 24 * 60 * 60 * 1000;

        if (now - loginTimestamp < sevenDays) {
          // 登录未过期，恢复用户状态
          this.isLoggedIn = true;
          console.log('登录状态有效，用户已登录');
          // 不要在这里调用 getUserInfo，避免在首页游客模式时改变登录状态
          // 如果需要用户信息，由调用方决定是否获取
        } else {
          // 登录已过期，清除状态
          console.log('登录已过期，清除状态');
          this.logout();
        }
      } else {
        // 没有登录凭证，确保是游客模式
        console.log('未找到登录凭证，保持游客模式');
        this.isLoggedIn = false;
      }
    },

    // 获取手机号
    async getPhoneNumber(code: string) {
      try {
        // 注释掉接口调用，使用本地mock
        // const response = (await request.post("/api/auth/getPhoneNumber", {
        //   code,
        // })) as any;

        // Mock手机号响应
        const response = {
          success: true,
          data: {
            phoneNumber: `138${Math.floor(Math.random() * 100000000)
              .toString()
              .padStart(8, "0")}`,
          },
          message: "获取手机号成功（本地模拟）",
        };

        if (response.success) {
          // 更新用户信息
          if (this.userInfo) {
            this.userInfo.phone = response.data.phoneNumber;
            await this.syncUserInfoToServer();
          }
          return { success: true, phoneNumber: response.data.phoneNumber };
        } else {
          throw new Error(response.message || "获取手机号失败");
        }
      } catch (error) {
        console.error("获取手机号失败:", error);
        return { success: false, error };
      }
    },

    // 更新统计信息
    updateStats(newReport: boolean = false) {
      if (this.profile?.statistics) {
        if (newReport) {
          this.profile.statistics.totalReports += 1;
          this.profile.statistics.lastCheckDate = new Date()
            .toISOString()
            .split("T")[0];
        }
      }
    },

    // 同步用户信息到服务端
    async syncUserInfoToServer() {
      if (!this.userInfo) return { success: false, message: "无用户信息" };
      try {
        // 注释掉接口调用，使用本地mock
        // const res = (await request.post(
        //   "/api/user/update",
        //   this.userInfo
        // )) as any;

        // Mock同步响应
        const res = {
          success: true,
          data: this.userInfo,
          message: "用户信息已同步（本地模拟）",
        };

        if (res.success) {
          console.log("用户信息同步成功（本地模拟）:", res.data);
          return { success: true, data: res.data };
        } else {
          return { success: false, message: res.message };
        }
      } catch (error) {
        console.error("同步用户信息失败:", error);
        return { success: false, error };
      }
    },

    // 获取用户统计数据
    async getUserStatistics() {
      console.log("开始获取用户统计数据", {
        isLoggedIn: this.isLoggedIn,
        userInfo: this.userInfo,
      });

      if (!this.isLoggedIn || !this.userInfo) {
        console.log("用户未登录或无用户信息，跳过统计获取");
        return;
      }

      try {
        console.log("请求用户统计，userId:", this.userInfo.id);

        // 注释掉接口调用，使用本地mock数据
        // const response = (await request.get("/api/user/statistics", {
        //   userId: this.userInfo.id,
        // })) as any;

        // Mock统计数据响应
        const response = {
          success: true,
          data: {
            totalReports: 5,
            lastCheckDate: new Date().toISOString().split("T")[0],
            averageScore: 85,
          },
          message: "获取统计信息成功（本地模拟）",
        };

        console.log("模拟统计数据响应:", response);

        if (response.success && this.profile) {
          this.profile.statistics = response.data;
          console.log("统计数据更新成功:", this.profile.statistics);
        } else {
          console.error("统计数据响应失败:", response);
          // 使用模拟数据进行测试
          if (this.profile) {
            this.profile.statistics = {
              totalReports: 9,
              lastCheckDate: "2025-07-03",
              averageScore: 71,
            };
            console.log("使用模拟统计数据:", this.profile.statistics);
          }
        }
      } catch (error) {
        console.error("获取用户统计失败:", error);
        // 使用模拟数据进行测试
        if (this.profile) {
          this.profile.statistics = {
            totalReports: 9,
            lastCheckDate: "2025-07-03",
            averageScore: 71,
          };
          console.log("使用模拟统计数据:", this.profile.statistics);
        }
      }
    },
  },
});
