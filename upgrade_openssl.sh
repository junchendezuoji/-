#!/bin/bash
# 升级OpenSSL和Nginx以解决SSL兼容性问题

echo "=== 升级OpenSSL到最新版本 ==="

# 备份当前配置
cp /etc/nginx/conf.d/healthytomato.conf /etc/nginx/conf.d/healthytomato.conf.backup

# 更新系统包
yum update -y

# 安装最新OpenSSL（如果是CentOS 7可能需要从源码编译）
yum install -y openssl11 openssl11-devel

# 或者升级Nginx到最新版本（使用官方仓库）
cat > /etc/yum.repos.d/nginx.repo <<'EOF'
[nginx-stable]
name=nginx stable repo
baseurl=http://nginx.org/packages/centos/$releasever/$basearch/
gpgcheck=1
enabled=1
gpgkey=https://nginx.org/keys/nginx_signing.key
module_hotfixes=true
EOF

# 升级Nginx
yum update nginx -y

# 重启Nginx
systemctl restart nginx

echo "✅ 升级完成，请测试HTTPS连接"
