#!/bin/bash
# 服务器SSL问题诊断和修复脚本
# 服务器地址: 8.163.42.121
# 域名: healthytomato.top

echo "========================================"
echo "   SSL/TLS 问题诊断与修复工具"
echo "========================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 步骤1: 系统信息检查
echo -e "${YELLOW}[步骤1] 检查系统信息${NC}"
echo "操作系统:"
cat /etc/os-release | grep PRETTY_NAME
echo ""
echo "当前OpenSSL版本:"
openssl version
echo ""

# 步骤2: 检查Nginx版本和配置
echo -e "${YELLOW}[步骤2] 检查Nginx配置${NC}"
nginx -v
echo ""
echo "检查443端口监听:"
netstat -tlnp | grep :443 || ss -tlnp | grep :443
echo ""

# 步骤3: 测试SSL证书
echo -e "${YELLOW}[步骤3] 测试SSL证书${NC}"
echo "证书有效期:"
echo | openssl s_client -connect healthytomato.top:443 -servername healthytomato.top 2>/dev/null | openssl x509 -noout -dates
echo ""
echo "证书颁发者:"
echo | openssl s_client -connect healthytomato.top:443 -servername healthytomato.top 2>/dev/null | openssl x509 -noout -issuer
echo ""

# 步骤4: 测试TLS协议支持
echo -e "${YELLOW}[步骤4] 测试TLS协议支持${NC}"
echo "测试TLS 1.2:"
timeout 5 openssl s_client -connect healthytomato.top:443 -tls1_2 -servername healthytomato.top </dev/null 2>&1 | grep -E "Protocol|Cipher" | head -2
echo ""
echo "测试TLS 1.3:"
timeout 5 openssl s_client -connect healthytomato.top:443 -tls1_3 -servername healthytomato.top </dev/null 2>&1 | grep -E "Protocol|Cipher" | head -2
echo ""

# 步骤5: 检查密码套件
echo -e "${YELLOW}[步骤5] 检查支持的密码套件${NC}"
timeout 5 openssl s_client -connect healthytomato.top:443 -servername healthytomato.top -cipher 'ECDHE-RSA-AES128-GCM-SHA256' </dev/null 2>&1 | grep "Cipher is"
echo ""

# 问题诊断
echo ""
echo "========================================"
echo -e "${YELLOW}   诊断结果${NC}"
echo "========================================"
echo ""

OPENSSL_VERSION=$(openssl version | awk '{print $2}')
echo "OpenSSL版本: $OPENSSL_VERSION"

if [[ "$OPENSSL_VERSION" == "1.1.1"* ]] && [[ "$OPENSSL_VERSION" < "1.1.1w" ]]; then
    echo -e "${RED}⚠️  OpenSSL版本过旧，建议升级到1.1.1w+或3.0+${NC}"
    echo -e "${YELLOW}   这可能导致与微信小程序的兼容性问题${NC}"
elif [[ "$OPENSSL_VERSION" == "1.0"* ]]; then
    echo -e "${RED}❌ OpenSSL版本太旧，必须升级！${NC}"
else
    echo -e "${GREEN}✅ OpenSSL版本满足要求${NC}"
fi

echo ""
echo "========================================"
echo -e "${YELLOW}   解决方案${NC}"
echo "========================================"
echo ""

echo "选择操作:"
echo "  1) 升级OpenSSL和Nginx (推荐)"
echo "  2) 仅优化Nginx SSL配置"
echo "  3) 查看详细诊断信息"
echo "  4) 退出"
echo ""
read -p "请输入选项 [1-4]: " choice

case $choice in
    1)
        echo ""
        echo -e "${GREEN}开始升级OpenSSL和Nginx...${NC}"
        
        # 检测系统类型
        if [ -f /etc/redhat-release ]; then
            # CentOS/RHEL
            echo "检测到CentOS/RHEL系统"
            
            # 备份配置
            cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup.$(date +%Y%m%d)
            [ -f /etc/nginx/conf.d/healthytomato.conf ] && cp /etc/nginx/conf.d/healthytomato.conf /etc/nginx/conf.d/healthytomato.conf.backup.$(date +%Y%m%d)
            
            # 更新系统
            yum update -y
            
            # 添加Nginx官方源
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
            
            # 对于OpenSSL，CentOS 7需要特殊处理
            if grep -q "CentOS Linux 7" /etc/redhat-release; then
                echo "CentOS 7需要安装openssl11"
                yum install -y openssl11 openssl11-libs
            else
                yum update openssl -y
            fi
            
        elif [ -f /etc/debian_version ]; then
            # Debian/Ubuntu
            echo "检测到Debian/Ubuntu系统"
            
            # 备份配置
            cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup.$(date +%Y%m%d)
            [ -f /etc/nginx/sites-available/healthytomato ] && cp /etc/nginx/sites-available/healthytomato /etc/nginx/sites-available/healthytomato.backup.$(date +%Y%m%d)
            
            apt-get update
            apt-get upgrade -y openssl nginx
        fi
        
        echo -e "${GREEN}✅ 升级完成${NC}"
        echo "新的OpenSSL版本:"
        openssl version
        echo ""
        echo "新的Nginx版本:"
        nginx -v
        echo ""
        
        # 测试配置
        echo "测试Nginx配置..."
        nginx -t
        
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}配置文件语法正确${NC}"
            read -p "是否重启Nginx服务? [y/N]: " restart
            if [[ "$restart" == "y" || "$restart" == "Y" ]]; then
                systemctl restart nginx
                echo -e "${GREEN}✅ Nginx已重启${NC}"
            fi
        else
            echo -e "${RED}❌ 配置文件有错误，请检查后再重启${NC}"
        fi
        ;;
        
    2)
        echo ""
        echo -e "${GREEN}优化Nginx SSL配置...${NC}"
        echo "请手动编辑Nginx配置文件，添加以下内容:"
        echo ""
        cat <<'EOF'
# 推荐的SSL配置（适配微信小程序）
server {
    listen 443 ssl http2;
    server_name healthytomato.top www.healthytomato.top;

    # SSL证书
    ssl_certificate /etc/nginx/cert/healthytomato.top.pem;
    ssl_certificate_key /etc/nginx/cert/healthytomato.top.key;
    
    # 协议版本 - 微信小程序要求
    ssl_protocols TLSv1.2 TLSv1.3;
    
    # 密码套件 - 优先使用兼容性好的套件
    ssl_ciphers 'ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-CHACHA20-POLY1305:ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384';
    ssl_prefer_server_ciphers off;
    
    # 禁用不安全的特性
    ssl_early_data off;
    
    # 性能优化
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    ssl_session_tickets on;
    ssl_buffer_size 4k;
    
    # OCSP Stapling
    ssl_stapling on;
    ssl_stapling_verify on;
    resolver 8.8.8.8 8.8.4.4 valid=300s;
    resolver_timeout 5s;
}
EOF
        echo ""
        echo "配置完成后执行:"
        echo "  nginx -t && systemctl reload nginx"
        ;;
        
    3)
        echo ""
        echo -e "${GREEN}生成详细诊断报告...${NC}"
        echo | openssl s_client -connect healthytomato.top:443 -servername healthytomato.top -showcerts 2>&1
        ;;
        
    4)
        echo "退出"
        exit 0
        ;;
        
    *)
        echo "无效选项"
        exit 1
        ;;
esac

echo ""
echo "========================================"
echo -e "${GREEN}   后续测试步骤${NC}"
echo "========================================"
echo ""
echo "1. 在线SSL测试:"
echo "   https://myssl.com/healthytomato.top"
echo ""
echo "2. 微信小程序测试:"
echo "   - 重新上传小程序代码"
echo "   - 在真机上测试接口请求"
echo ""
echo "3. curl测试:"
echo "   curl -v https://healthytomato.top/api/test"
echo ""
