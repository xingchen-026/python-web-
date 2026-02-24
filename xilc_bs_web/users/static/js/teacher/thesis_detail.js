// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const statusForm = document.getElementById('status-form');
    const downloadButtons = document.querySelectorAll('a[download]');
    const statusMessage = document.getElementById('status-message');
    
    // 状态更新表单提交事件 - 移除，改为通过快捷按钮直接提交
    if (statusForm) {
        statusForm.addEventListener('submit', function(e) {
            // 阻止表单的默认提交行为，改为手动处理
            e.preventDefault();
            
            // 获取表单数据
            const formData = new FormData(statusForm);
            
            // 隐藏之前的消息
            hideStatusMessage();
            
            // 发送AJAX请求
            fetch(statusForm.action, {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // 显示成功消息
                    showStatusMessage('状态更新成功', 'success');
                    
                    // 更新页面上的状态显示
                    updateStatusDisplay(data.new_status);
                } else {
                    // 显示错误消息
                    showStatusMessage(data.message || '状态更新失败', 'error');
                }
            })
            .catch(error => {
                // 显示网络错误消息
                showStatusMessage('网络错误，请稍后重试', 'error');
            });
        });
    }
    
    // 更新状态显示
    function updateStatusDisplay(newStatus) {
        // 获取状态显示元素
        const statusElements = document.querySelectorAll('.info-value');
        statusElements.forEach(element => {
            if (element.classList.contains('status-draft') || 
                element.classList.contains('status-submitted') || 
                element.classList.contains('status-reviewed') || 
                element.classList.contains('status-rejected') || 
                element.classList.contains('status-approved')) {
                
                // 更新状态文本
            const statusText = {
                'draft': '草稿',
                'submitted': '待审批',
                'reviewed': '已审核',
                'rejected': '已驳回',
                'approved': '已通过'
            };
                
                // 更新状态文本和类名
                element.textContent = statusText[newStatus];
                element.className = `info-value status-${newStatus}`;
            }
        });
        
        // 更新隐藏的状态输入框值
        const statusInput = document.getElementById('status');
        if (statusInput) {
            statusInput.value = newStatus;
        }
    }
    
    // 文件下载前的处理
    downloadButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            // 显示按钮加载状态
            this.innerHTML = '<span class="btn-text">下载中...</span>';
            this.disabled = true;
            
            // 3秒后恢复按钮状态
            setTimeout(() => {
                this.innerHTML = '<span class="btn-text">下载论文</span>';
                this.disabled = false;
            }, 3000);
        });
    });
    
    // 显示按钮加载状态
    function showButtonLoading(button) {
        button.classList.add('loading');
        button.disabled = true;
    }
    
    // 隐藏按钮加载状态
    function hideButtonLoading(button) {
        button.classList.remove('loading');
        button.disabled = false;
    }
    
    // 显示状态消息
    function showStatusMessage(message, type) {
        if (statusMessage) {
            statusMessage.textContent = message;
            statusMessage.className = `status-message ${type}`;
            statusMessage.style.display = 'block';
            
            // 添加淡入效果
            statusMessage.style.opacity = '0';
            statusMessage.style.transform = 'translateY(-10px)';
            
            setTimeout(() => {
                statusMessage.style.transition = 'all 0.3s ease';
                statusMessage.style.opacity = '1';
                statusMessage.style.transform = 'translateY(0)';
            }, 10);
            
            // 5秒后自动隐藏消息
            setTimeout(() => {
                hideStatusMessage();
            }, 5000);
        }
    }
    
    // 隐藏状态消息
    function hideStatusMessage() {
        if (statusMessage) {
            statusMessage.style.opacity = '0';
            statusMessage.style.transform = 'translateY(-10px)';
            
            setTimeout(() => {
                statusMessage.style.display = 'none';
                statusMessage.className = 'status-message';
            }, 300);
        }
    }
    
    // 移除了JavaScript鼠标事件处理器，改为由CSS处理所有悬停效果
    // 这样可以避免内联样式覆盖CSS中定义的边框效果
    
    // 快捷操作按钮功能
    const quickActionBtns = document.querySelectorAll('.quick-action-btn');
    const statusInput = document.getElementById('status');
    
    quickActionBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // 获取按钮对应的状态值和文本
            const status = this.getAttribute('data-status');
            const statusText = this.textContent;
            
            // 显示确认弹窗
            if (confirm(`确定要将此论文状态更改为"${statusText}"吗？`)) {
                // 设置隐藏输入框的值
                if (statusInput) {
                    statusInput.value = status;
                }
                
                // 显示当前点击按钮的加载状态
                showButtonLoading(this);
                
                // 隐藏之前的消息
                hideStatusMessage();
                
                // 发送AJAX请求更新状态
                const formData = new FormData(statusForm);
                fetch(statusForm.action, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                })
                .then(response => response.json())
                .then(data => {
                    // 隐藏按钮加载状态
                    hideButtonLoading(btn);
                    
                    if (data.success) {
                        // 显示成功消息
                        showStatusMessage('状态更新成功', 'success');
                        
                        // 更新页面上的状态显示
                        updateStatusDisplay(data.new_status);
                        
                        // 更新快捷操作按钮的激活状态
                        quickActionBtns.forEach(b => {
                            b.classList.remove('active');
                        });
                        btn.classList.add('active');
                    } else {
                        // 显示错误消息
                        alert(data.message || '状态更新失败');
                    }
                })
                .catch(error => {
                    // 隐藏按钮加载状态
                    hideButtonLoading(btn);
                    
                    // 显示网络错误消息
                    alert('网络错误，请稍后重试');
                });
            }
        });
    });
    
    // 返回按钮点击事件
    const backButton = document.querySelector('.back-btn-container .btn');
    if (backButton) {
        backButton.addEventListener('click', function() {
            // 执行返回操作
            window.history.back();
        });
    }
    
    // 添加页面加载动画效果
    const container = document.querySelector('.thesis-detail-section');
    if (container) {
        container.style.opacity = '0';
        container.style.transform = 'translateY(20px)';
        container.style.transition = 'all 0.6s ease';
        
        setTimeout(() => {
            container.style.opacity = '1';
            container.style.transform = 'translateY(0)';
        }, 100);
    }
    
    // 添加卡片进入动画
    const statusCard = document.querySelector('.status-card');
    if (statusCard) {
        statusCard.style.opacity = '0';
        statusCard.style.transform = 'translateY(20px)';
        statusCard.style.transition = 'all 0.8s ease 0.3s';
        
        setTimeout(() => {
            statusCard.style.opacity = '1';
            statusCard.style.transform = 'translateY(0)';
        }, 400);
    }
});