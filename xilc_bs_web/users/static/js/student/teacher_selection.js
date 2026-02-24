// 教师选择页面JavaScript

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 变量初始化
    let selectedTopicId = null;
    let selectedTeacherCard = null;
    let selectedTopicItem = null;
    
    // 获取元素
    const teacherCards = document.querySelectorAll('.teacher-card');
    const selectBtn = document.getElementById('select-btn');
    const errorMessage = document.getElementById('error-message');
    const successMessage = document.getElementById('success-message');
    const form = document.getElementById('selection-form');
    const topicIdInput = document.getElementById('topic_id');
    
    // 教师卡片点击事件
    teacherCards.forEach(card => {
        const topicItems = card.querySelectorAll('.topic-item');
        
        // 课题项点击事件
        topicItems.forEach(item => {
            item.addEventListener('click', function() {
                // 移除所有选中状态
                document.querySelectorAll('.teacher-card').forEach(c => c.classList.remove('selected'));
                document.querySelectorAll('.topic-item').forEach(i => i.classList.remove('selected'));
                
                // 添加选中状态
                card.classList.add('selected');
                item.classList.add('selected');
                
                // 更新选中的课题ID
                selectedTopicId = this.dataset.topicId;
                selectedTeacherCard = card;
                selectedTopicItem = item;
                
                // 更新隐藏字段
                topicIdInput.value = selectedTopicId;
                
                // 启用选择按钮
                selectBtn.disabled = false;
                
                // 隐藏消息
                hideMessages();
            });
        });
    });
    
    // 选择按钮点击事件
    selectBtn.addEventListener('click', function() {
        if (!selectedTopicId) {
            showError('请选择一个课题');
            return;
        }
        
        // 发送AJAX请求
        sendSelectionRequest();
    });
    
    // 发送课题选择请求
    function sendSelectionRequest() {
        // 获取表单数据
        const formData = new FormData(form);
        
        // 显示加载状态
        selectBtn.disabled = true;
        selectBtn.textContent = '正在提交...';
        
        // 发送POST请求
        fetch(form.action, {
            method: 'POST',
            body: formData,
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => response.json())
        .then(data => {
            // 恢复按钮状态
            selectBtn.disabled = false;
            selectBtn.textContent = '确认选择';
            
            if (data.success) {
                // 成功时弹窗提示
                alert(data.message);
                // 返回教师选择页面（刷新当前页面）
                window.location.href = window.location.href;
            } else {
                // 失败时弹窗提示
                alert(data.message);
                // 让学生重新选择，保持在当前页面
            }
        })
        .catch(error => {
            // 恢复按钮状态
            selectBtn.disabled = false;
            selectBtn.textContent = '确认选择';
            
            // 显示网络错误
            alert('网络错误，请稍后重试');
        });
    }
    
    // 显示错误消息
    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        successMessage.style.display = 'none';
    }
    
    // 显示成功消息
    function showSuccess(message) {
        successMessage.textContent = message;
        successMessage.style.display = 'block';
        errorMessage.style.display = 'none';
    }
    
    // 隐藏所有消息
    function hideMessages() {
        errorMessage.style.display = 'none';
        successMessage.style.display = 'none';
    }
});