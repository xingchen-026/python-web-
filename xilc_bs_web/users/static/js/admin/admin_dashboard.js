// 页面加载时检查URL锚点
document.addEventListener('DOMContentLoaded', function() {
    // 获取URL锚点
    const hash = window.location.hash.substring(1);
    
    // 如果有锚点，显示对应的内容区域
    if (hash) {
        // 移除所有活动状态
        document.querySelectorAll('.sidebar-menu-link').forEach(l => l.classList.remove('active'));
        document.querySelectorAll('.content-section').forEach(section => section.classList.remove('active'));
        const welcomeCard = document.querySelector('.welcome-card');
        if (welcomeCard) {
            welcomeCard.classList.remove('active');
        }
        
        // 添加当前活动状态
        // 检查两种链接格式：直接锚点和包含URL的锚点
        let targetLink = document.querySelector(`[href="#${hash}"]`);
        if (!targetLink) {
            // 尝试匹配包含URL的链接
            targetLink = document.querySelector(`[href*="#${hash}"]`);
        }
        if (targetLink) {
            targetLink.classList.add('active');
        }
        const targetSection = document.getElementById(hash + '-content');
        if (targetSection) {
            targetSection.classList.add('active');
        }
    }
});

// 监听侧边栏链接点击
document.querySelectorAll('.sidebar-menu-link').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        
        // 获取目标ID
        const targetId = this.getAttribute('href').substring(1);
        
        // 移除所有活动状态
        document.querySelectorAll('.sidebar-menu-link').forEach(l => l.classList.remove('active'));
        document.querySelectorAll('.content-section').forEach(section => section.classList.remove('active'));
        const welcomeCard = document.querySelector('.welcome-card');
        if (welcomeCard) {
            welcomeCard.classList.remove('active');
        }
        
        // 添加当前活动状态
        this.classList.add('active');
        const targetSection = document.getElementById(targetId + '-content');
        if (targetSection) {
            targetSection.classList.add('active');
        }
    });
});