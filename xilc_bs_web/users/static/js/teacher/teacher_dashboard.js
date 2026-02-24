// 页面加载时检查URL锚点
document.addEventListener('DOMContentLoaded', function() {
    // 获取当前页面的URL路径
    const currentPath = window.location.pathname;
    
    // 检查是否是独立页面（非教师首页）
    const isIndependentPage = currentPath.includes('my_topics') || currentPath.includes('topic_detail') || currentPath.includes('teacher_profile') || currentPath.includes('teacher_profile_new') || currentPath.includes('add_topic') || currentPath.includes('edit_topic') || currentPath.includes('thesis_list') || currentPath.includes('thesis_detail');
    
    // 为了调试，打印当前路径和是否为独立页面
    console.log('Current Path:', currentPath);
    console.log('Is Independent Page:', isIndependentPage);
    
    // 只有在教师首页（非独立页面）才执行基于localStorage和URL锚点的导航逻辑
    if (!isIndependentPage) {
        // 检查页面中是否有content-section元素，只有教师首页才有
        const hasContentSections = document.querySelector('.content-section');
        if (hasContentSections) {
            // 获取URL锚点
            const hash = window.location.hash.substring(1);
            
            // 移除所有活动状态，包括欢迎卡片
            document.querySelectorAll('.sidebar-menu-link').forEach(l => l.classList.remove('active'));
            document.querySelectorAll('.content-section').forEach(section => section.classList.remove('active'));
            const welcomeCard = document.querySelector('.welcome-card');
            if (welcomeCard) {
                welcomeCard.classList.remove('active');
            }
            
            if (hash) {
                // 如果有锚点，显示对应的内容区域
                // 添加当前活动状态
                // 匹配所有href属性以"#topic-management"结尾的链接
                const targetLink = document.querySelector(`.sidebar-menu-link[href$="#${hash}"]`);
                if (targetLink) {
                    targetLink.classList.add('active');
                }
                const targetSection = document.getElementById(hash + '-content');
                if (targetSection) {
                    targetSection.classList.add('active');
                }
            } else {
                // 强制显示欢迎卡片，无论本地存储中是否有保存的活动状态
                if (welcomeCard) {
                    welcomeCard.classList.add('active');
                }
                
                // 移除所有侧边栏链接的active类
                document.querySelectorAll('.sidebar-menu-link').forEach(l => l.classList.remove('active'));
            }
        }
    } else {
        // 对于独立页面，只设置当前页面的侧边栏链接为active，不执行其他导航逻辑
        const currentPageLink = document.querySelector('.sidebar-menu-link.active');
        if (currentPageLink) {
            // 移除所有活动状态
            document.querySelectorAll('.sidebar-menu-link').forEach(l => l.classList.remove('active'));
            // 添加当前页面的活动状态
            currentPageLink.classList.add('active');
        }
        // 独立页面刷新时，不执行基于localStorage的导航，保持在当前页面
    }
    
    // 监听侧边栏链接点击
    document.querySelectorAll('.sidebar-menu-link').forEach(link => {
        link.addEventListener('click', function(e) {
            // 获取链接的href属性
            const href = this.getAttribute('href');
            
            // 提取锚点部分（如#topic-management）
            const hashIndex = href.indexOf('#');
            const anchor = hashIndex !== -1 ? href.substring(hashIndex) : href;
            
            // 检查是否是外部链接或完整URL
            if (href.startsWith('http') || href.startsWith('/')) {
                // 如果是完整URL，保存锚点部分到本地存储
                localStorage.setItem('activeSidebarLink', anchor);
                // 不阻止默认行为，允许正常跳转
                return;
            }
            
            // 阻止默认行为
            e.preventDefault();
            
            // 获取目标ID
            const targetId = anchor.substring(1);
            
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
            
            // 保存锚点部分到本地存储
            localStorage.setItem('activeSidebarLink', anchor);
        });
    });
    
    // 监听功能卡片里的链接点击
    document.querySelectorAll('.function-card .btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            // 找到当前活动的侧边栏链接
            const activeLink = document.querySelector('.sidebar-menu-link.active');
            if (activeLink) {
                // 提取锚点部分（如#topic-management）
                const href = activeLink.getAttribute('href');
                const hashIndex = href.indexOf('#');
                const anchor = hashIndex !== -1 ? href.substring(hashIndex) : href;
                // 保存锚点部分到本地存储
                localStorage.setItem('activeSidebarLink', anchor);
            }
            // 不阻止默认行为，允许正常跳转
        });
    });
    
    // 监听页面卸载事件，确保在页面关闭或刷新前保存选中状态
    window.addEventListener('beforeunload', function() {
        // 找到当前活动的侧边栏链接
        const activeLink = document.querySelector('.sidebar-menu-link.active');
        if (activeLink) {
            // 提取锚点部分（如#topic-management）
            const href = activeLink.getAttribute('href');
            const hashIndex = href.indexOf('#');
            const anchor = hashIndex !== -1 ? href.substring(hashIndex) : href;
            // 保存锚点部分到本地存储
            localStorage.setItem('activeSidebarLink', anchor);
        }
    });
});