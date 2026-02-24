// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 获取表单元素
    const topicForm = document.getElementById('topic-form');
    
    // 表单提交事件监听
    topicForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // 表单验证
        if (!validateForm()) {
            return;
        }
        
        // 获取表单数据
        const formData = new FormData(topicForm);
        
        // 显示加载状态
        const submitBtn = topicForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = '提交中...';
        submitBtn.disabled = true;
        
        // 发送AJAX请求
        fetch(topicForm.action, {
            method: 'POST',
            body: formData,
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => response.json())
        .then(data => {
            // 恢复按钮状态
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
            
            if (data.success) {
                // 显示成功消息（使用alert）
                alert(data.message);
                // 清空表单
                topicForm.reset();
            } else {
                // 显示错误消息（使用alert）
                alert(data.message);
            }
        })
        .catch(error => {
            // 恢复按钮状态
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
            
            // 显示网络错误（使用alert）
            alert('网络错误，请稍后重试');
        });
    });
    
    // 表单验证函数
    function validateForm() {
        let isValid = true;
        
        // 验证论文标题
        const thesisTitle = document.getElementById('thesis_title').value.trim();
        if (!thesisTitle) {
            alert('请输入论文标题');
            isValid = false;
        } else if (thesisTitle.length < 5 || thesisTitle.length > 150) {
            alert('论文标题长度应在5-150个字符之间');
            isValid = false;
        }
        
        return isValid;
    }
});