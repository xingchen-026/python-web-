// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 获取论文标题表单
    const thesisTitleForm = document.getElementById('thesis-title-form');
    
    // 如果论文标题表单存在，添加提交事件监听
    if (thesisTitleForm) {
        thesisTitleForm.addEventListener('submit', function(e) {
            e.preventDefault(); // 阻止表单默认提交
            
            // 获取表单数据
            const formData = new FormData(thesisTitleForm);
            const thesisTitle = formData.get('thesis_title').trim();
            
            // 验证表单数据
            if (!thesisTitle) {
                alert('请输入论文标题');
                return;
            }
            
            // 获取提交按钮
            const submitBtn = thesisTitleForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            
            // 显示加载状态
            submitBtn.textContent = '提交中...';
            submitBtn.disabled = true;
            
            // 发送AJAX请求提交论文标题
            fetch('/users/submit_thesis_title/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken(),
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({ thesis_title: thesisTitle })
            })
            .then(response => response.json())
            .then(data => {
                // 恢复按钮状态
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
                
                if (data.success) {
                    // 显示成功消息并刷新页面
                    alert(data.message);
                    window.location.reload();
                } else {
                    // 显示错误消息
                    alert(data.message || '提交论文标题失败，请稍后重试');
                }
            })
            .catch(error => {
                // 恢复按钮状态
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
                
                // 显示网络错误
                alert('网络错误，请稍后重试');
            });
        });
    }
    
    // 获取CSRF令牌函数
    function getCSRFToken() {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.startsWith('csrftoken=')) {
                return cookie.substring('csrftoken='.length, cookie.length);
            }
        }
        return '';
    }
});