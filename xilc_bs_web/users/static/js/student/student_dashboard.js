// 页面加载时检查URL锚点
document.addEventListener('DOMContentLoaded', function() {
    // 获取当前页面的URL路径
    const currentPath = window.location.pathname;
    
    // 检查是否是独立页面（非学生首页）
    const isIndependentPage = currentPath.includes('student_profile') || currentPath.includes('upload_thesis');
    
    // 只有在学生首页（非独立页面）才执行基于localStorage和URL锚点的导航逻辑
    if (!isIndependentPage) {
        // 检查页面中是否有content-section元素，只有学生首页才有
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
                // 匹配所有href属性以"#teacher-selection"或"#thesis-management"结尾的链接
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
            
            // 提取锚点部分（如#teacher-selection）
            const hashIndex = href.indexOf('#');
            const anchor = hashIndex !== -1 ? href.substring(hashIndex) : href;
            
            // 检查是否是外部链接或完整URL
            if (href.startsWith('http') || href.startsWith('/') || href.startsWith('{% url')) {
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
    
    // 检查学生是否已经选择了课题
    function checkStudentSelection() {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', '/users/check_selection/', true);
            xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
            
            xhr.onload = function() {
                if (xhr.status === 200) {
                    const response = JSON.parse(xhr.responseText);
                    resolve(response.has_selection);
                } else {
                    reject(new Error('请求失败'));
                }
            };
            
            xhr.onerror = function() {
                reject(new Error('网络错误'));
            };
            
            xhr.send();
        });
    }
    
    // 监听功能卡片里的链接点击
    document.querySelectorAll('.function-card a').forEach(link => {
        link.addEventListener('click', async function(e) {
            // 先阻止所有默认跳转行为
            e.preventDefault();
            
            // 找到当前活动的侧边栏链接
            const activeLink = document.querySelector('.sidebar-menu-link.active');
            if (activeLink) {
                // 提取锚点部分（如#thesis-management）
                const href = activeLink.getAttribute('href');
                const hashIndex = href.indexOf('#');
                const anchor = hashIndex !== -1 ? href.substring(hashIndex) : href;
                // 保存锚点部分到本地存储
                localStorage.setItem('activeSidebarLink', anchor);
            }
            
            // 检查是否是"选择教师"链接
            if (this.textContent.trim() === '选择教师') {
                try {
                    // 检查学生是否已经选择了课题
                    const hasSelection = await checkStudentSelection();
                    if (hasSelection) {
                        // 如果已经选择，显示弹窗提示
                        alert('您已完成课题选择，请等待教师确认');
                        return;
                    } else {
                        // 如果未选择，手动跳转到教师选择页面
                        window.location.href = this.getAttribute('href');
                    }
                } catch (error) {
                    console.error('检查课题选择状态失败:', error);
                    // 检查失败时，显示错误提示
                    alert('检查课题选择状态失败，请刷新页面重试');
                    return;
                }
            } else {
                // 如果不是"选择教师"链接，手动跳转到目标页面
                window.location.href = this.getAttribute('href');
            }
        });
    });
    
    // 监听页面卸载事件，确保在页面关闭或刷新前保存选中状态
    window.addEventListener('beforeunload', function() {
        // 找到当前活动的侧边栏链接
        const activeLink = document.querySelector('.sidebar-menu-link.active');
        if (activeLink) {
            // 提取锚点部分（如#teacher-selection）
            const href = activeLink.getAttribute('href');
            const hashIndex = href.indexOf('#');
            const anchor = hashIndex !== -1 ? href.substring(hashIndex) : href;
            // 保存锚点部分到本地存储
            localStorage.setItem('activeSidebarLink', anchor);
        }
    });
});