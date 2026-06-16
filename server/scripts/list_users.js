#!/usr/bin/env node

/**
 * 用户列表查看工具
 * 帮助管理员查看已有用户ID，用于Excel批量导入时填写用户ID
 */

const fs = require('fs');
const path = require('path');

// 数据文件路径
const DATA_FILE = path.join(__dirname, '../data/health_reports.json');

function listUsers() {
  console.log('🔍 查看系统中的用户列表...\n');
  
  try {
    // 读取健康数据
    let reports = [];
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      reports = JSON.parse(data);
    }
    
    if (reports.length === 0) {
      console.log('❌ 暂无数据，请先让用户登录小程序并上传一些数据');
      return;
    }
    
    // 统计用户信息
    const userStats = {};
    reports.forEach(report => {
      const userId = report.userId || report.user_id || 'unknown';
      if (!userStats[userId]) {
        userStats[userId] = {
          totalReports: 0,
          modules: new Set(),
          lastUpdate: null,
          firstUpdate: null
        };
      }
      
      userStats[userId].totalReports++;
      userStats[userId].modules.add(report.module);
      
      const reportDate = new Date(report.timestamp || report.created_at);
      if (!userStats[userId].lastUpdate || reportDate > userStats[userId].lastUpdate) {
        userStats[userId].lastUpdate = reportDate;
      }
      if (!userStats[userId].firstUpdate || reportDate < userStats[userId].firstUpdate) {
        userStats[userId].firstUpdate = reportDate;
      }
    });
    
    // 显示用户列表
    console.log('📊 用户统计信息：');
    console.log('=' * 60);
    
    Object.entries(userStats).forEach(([userId, stats], index) => {
      console.log(`\n👤 用户 ${index + 1}:`);
      console.log(`   用户ID: ${userId}`);
      console.log(`   数据条数: ${stats.totalReports}`);
      console.log(`   使用模块: ${Array.from(stats.modules).join(', ')}`);
      console.log(`   首次使用: ${stats.firstUpdate ? stats.firstUpdate.toLocaleDateString() : '未知'}`);
      console.log(`   最后更新: ${stats.lastUpdate ? stats.lastUpdate.toLocaleDateString() : '未知'}`);
      
      // 判断用户类型
      if (userId.startsWith('mock_')) {
        console.log(`   用户类型: 🧪 测试用户`);
      } else if (userId.length > 20) {
        console.log(`   用户类型: 📱 微信用户`);
      } else {
        console.log(`   用户类型: ❓ 其他用户`);
      }
    });
    
    console.log('\n' + '=' * 60);
    console.log(`📈 总计: ${Object.keys(userStats).length} 个用户，${reports.length} 条数据记录`);
    
    // 为导入提供建议
    console.log('\n💡 导入数据时的用户ID使用建议：');
    console.log('1. 为现有用户导入数据：复制上面显示的用户ID');
    console.log('2. 为新用户导入数据：');
    console.log('   - 测试用户：使用 mock_user_001, mock_user_002 等格式');
    console.log('   - 真实用户：请先让用户登录小程序，系统会自动生成openid');
    
  } catch (error) {
    console.error('❌ 读取用户数据失败:', error.message);
    process.exit(1);
  }
}

// 如果是直接运行这个脚本
if (require.main === module) {
  listUsers();
}

module.exports = { listUsers };
